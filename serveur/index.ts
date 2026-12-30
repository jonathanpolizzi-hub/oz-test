// Serveur du poker chinois : mélange et distribue, chacun ne reçoit que ses cartes
import * as E from "./core.js";
import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
const tables = () => db.from("poker_tables");
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "apikey,authorization,content-type", "Access-Control-Allow-Methods": "POST,GET,OPTIONS" };
const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
function view(T, i) {
  if (!T.G) return { t: "lobby", host: i === 0, names: T.players.map((p) => p.name), bots: T.players.map((p) => !!p.bot), pv: T.pv };
  E.setG(T.G);
  const cur = T.G.cur;
  return { ...E.viewOf(i), host: i === 0, bot: cur !== null && !!T.G.P[cur].bot };
}
// renvoie vrai si la table a changé
function act(T, b, i) {
  if (T.G) E.setG(T.G);
  const G = T.G, host = i === 0;
  if (b.a === "addbot" && host && !G && T.players.length < 3) {
    T.players.push({ name: ["Léa", "Max"].find((n) => !T.players.some((p) => p.name === n)) || "Bot", bot: true });
    return true;
  }
  if (b.a === "start" && host && !G && T.players.length > 1) {
    T.G = { id: Date.now(), rounds: 0, mode: T.mode, rs: T.rs, nb: T.nb, pv: T.pv, P: T.players.map((p) => ({ name: p.name, bot: !!p.bot, score: 0, f: null })) };
    E.setG(T.G); E.newRound(); return true;
  }
  if (b.a === "put" && G && b.round === G.rounds) return E.submit(i, b.put);
  if (b.a === "tick" && G && !G.done && G.cur !== null && G.cur === b.cur && G.P[G.cur].bot) { E.botTurn(); return true; }
  if (b.a === "next" && host && G && G.done) { E.newRound(); return true; }
  return false;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method === "GET") return out({ ok: true });
  try {
    const text = await req.text();
    if (text.length > 4000) return out({ error: "trop grand" }, 413);
    const b = JSON.parse(text);
    if (b.a === "create") {
      await tables().delete().lt("updated_at", new Date(Date.now() - 864e5).toISOString());
      const { count } = await tables().select("code", { count: "exact", head: true });
      if (count > 300) return out({ error: "complet" }, 429);
      const me = { id: E.newId(), key: E.newId(24), name: E.clean(b.name) || "Hôte" };
      const code = E.newId(6), T = { mode: [0, 1, 2].includes(b.mode) ? b.mode : 1, rs: b.rs === 0 ? 0 : 1, nb: !!b.nb, pv: Number.isInteger(b.pv) && b.pv > 0 && b.pv <= 100000 ? b.pv : 0, players: [me], G: null };
      const { error } = await tables().insert({ code, state: T, version: 1 });
      if (error) throw error;
      return out({ code, id: me.id, key: me.key, ver: 1, view: view(T, 0) });
    }
    for (let essai = 0; essai < 4; essai++) {
      const { data: row, error } = await tables().select("state,version").eq("code", String(b.code)).maybeSingle();
      if (error) throw error;
      if (!row) return out({ error: "gone" });
      const T = row.state;
      let i = T.players.findIndex((p) => !p.bot && p.id === b.id && p.key === b.key), changed = false, me = null;
      if (b.a === "join" && i < 0) {
        if (T.G || T.players.length >= 3) return out({ error: "full" });
        let name = E.clean(b.name) || "Invité", n = 2;
        while (T.players.some((p) => p.name === name)) name = E.clean(b.name).slice(0, 10) + " " + n++;
        me = { id: E.newId(), key: E.newId(24), name };
        T.players.push(me); i = T.players.length - 1; changed = true;
      }
      if (i < 0) return out({ error: "inconnu" }, 403);
      if (b.a === "end" && i === 0) { await tables().delete().eq("code", b.code); return out({ error: "gone", changed: true }); }
      if (b.a !== "join") changed = act(T, b, i);
      let ver = row.version;
      if (changed) {
        const { data, error: e2 } = await tables().update({ state: T, version: ver + 1, updated_at: new Date().toISOString() }).eq("code", b.code).eq("version", ver).select("code");
        if (e2) throw e2;
        if (!data.length) continue; // quelqu'un a joué en même temps : on recommence
        ver++;
      }
      return out({ ver, changed, ...(me ? { id: me.id, key: me.key } : {}), view: view(T, i) });
    }
    return out({ error: "occupé" }, 409);
  } catch (e) {
    console.error(e);
    return out({ error: "serveur" }, 500);
  }
});
