// Qui suis-je, Le menteur, L'intrus, Tu préfères : parties gardées côté serveur
import { createClient } from "npm:@supabase/supabase-js@2";
import { create, join, act, tick, view, AWAY } from "./moteur.js";
const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, apikey, authorization", "access-control-allow-methods": "POST, OPTIONS" };
const out = (d) => new Response(JSON.stringify(d), { headers: { ...CORS, "content-type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const b = await req.json();
    if (b.a === "create") {
      const r = create(b.game, b.name, b.u, b.opts);
      if (!r) return out({ error: "jeu" });
      await db.from("jeu_rooms").delete().lt("at", new Date(Date.now() - 2 * 864e5).toISOString());
      const { error } = await db.from("jeu_rooms").insert({ code: r.S.code, state: r.S, v: 1 });
      return error ? out({ error: "base" }) : out({ pid: r.me.id, key: r.me.key, view: view(r.S, r.me) });
    }
    const code = String(b.code || "").slice(0, 8);
    // verrou simple : on réécrit seulement si personne n'a écrit entre-temps
    for (let i = 0; i < 12; i++) {
      const { data: row } = await db.from("jeu_rooms").select("state,v").eq("code", code).maybeSingle();
      if (!row) return out({ error: "partie" });
      const S = row.state, now = Date.now();
      let me, dirty = false, changed = false;
      if (b.a === "join") {
        const r = join(S, b.name, b.u, now);
        if (r.error) return out({ error: r.error });
        me = r.me; dirty = changed = true;
      } else {
        me = S.players.find((p) => p.id === b.pid && p.key === b.key);
        if (!me) return out({ error: "exclu" });
        if (now - me.seen > AWAY / 3) { me.seen = now; dirty = true; }
        if (b.a === "act") { const before = JSON.stringify(S); act(S, me, b, now); changed = before !== JSON.stringify(S); dirty ||= changed; }
      }
      if (tick(S, now)) dirty = changed = true;
      if (dirty) {
        const { data: ok } = await db.from("jeu_rooms").update({ state: S, v: row.v + 1, at: new Date().toISOString() }).eq("code", code).eq("v", row.v).select("code");
        if (!ok?.length) { await new Promise((r) => setTimeout(r, 30 + Math.random() * 120)); continue; }
      }
      return out({ pid: me.id, key: b.a === "join" ? me.key : undefined, changed, view: view(S, me, now) });
    }
    return out({ error: "occupé" });
  } catch (e) {
    console.error(e);
    return out({ error: "serveur" });
  }
});
