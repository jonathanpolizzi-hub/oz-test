// Serveur du poker chinois : mélange et distribue, chacun ne reçoit que ses cartes
import * as E from "./core.js";
import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
const tables = () => db.from("poker_tables");
const groups = () => db.from("poker_groups");
const txt = (t, n) => String(t ?? "").replace(/[<>&"]/g, "").trim().slice(0, n);
const gcode = (c) => String(c || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
const int = (v) => (Number.isFinite(v) ? Math.max(-1e6, Math.min(1e6, Math.round(v))) : 0);
// ne garde que les champs attendus d'une partie envoyée par un téléphone
function cleanGame(g) {
  if (g && Number.isFinite(g.id) && g.pay) {
    const from = txt(g.pay.from, 14), to = txt(g.pay.to, 14), c = int(g.pay.c);
    return from && to && from !== to && c > 0 ? { id: g.id, src: "paiement", r: g.r ? 1 : 0, p: [], pv: 0, rd: {}, pay: { from, to, c } } : null;
  }
  if (!g || !Number.isFinite(g.id) || !Array.isArray(g.p) || g.p.length < 2 || g.p.length > 5) return null;
  const rd = {};
  for (const [k, v] of Object.entries(g.rd || {}).slice(0, 100)) {
    const b = v?.best;
    rd[int(+k)] = {
      d: (Array.isArray(v?.d) ? v.d : []).slice(0, 6).map((x) => [txt(x?.[0], 14), txt(x?.[1], 14), int(x?.[2])]),
      best: b ? { n: txt(b.n, 14), pts: int(b.pts), t: txt(b.t, 40) } : null,
    };
  }
  return { id: g.id, src: g.src === "en ligne" ? "en ligne" : "vraies cartes", r: int(g.r), p: g.p.map((p) => ({ n: txt(p?.n, 14), s: int(p?.s) })), pv: Math.max(0, Math.min(100000, int(g.pv))), rd };
}
// ---------- carnet commun : les mêmes comptes pour tous ceux qui jouent ensemble ----------
const ledger = () => db.from("poker_ledger");
// identifiant secret de l'appareil : le même joueur même s'il change de pseudo
const pid = (v) => (/^[a-z0-9]{16,32}$/.test(String(v || "")) ? String(v) : "");
// une personne = un seul compte : l'appareil renvoie vers le compte retenu
async function alias(dev) {
  const { data } = await db.from("poker_alias").select("who").eq("dev", dev).maybeSingle();
  return data?.who || dev;
}
const link = async (dev, who) => {
  const { error } = await db.from("poker_alias").upsert({ dev, who });
  if (error) throw error;
};
const low = (n) => String(n || "").trim().toLowerCase();
// même prénom, parmi ceux qui jouent déjà ensemble, jamais vus tous les deux à la même table = même personne
async function identities(players, names) {
  const raw = players.map((p) => p.uid || p.pid || p.id);
  const known = [];
  for (const k of raw) known.push(isId(k) ? k : await alias(k));
  // avec un profil : les parties déjà jouées sur cet appareil lui reviennent
  for (const p of players) {
    if (!p.uid || !p.pid) continue;
    const old = await alias(p.pid);
    await claim(p.pid, p.uid);
    if (old !== p.pid && !isId(old)) await claim(old, p.uid);
  }
  const rows = [], seen = {};
  for (const k of known) {
    const { data, error } = await ledger().select("id,data,pids").contains("pids", [k]).limit(5000);
    if (error) throw error;
    for (const r of data) if (!seen[r.id]) { seen[r.id] = 1; rows.push(r); }
  }
  const count = {}, name = {};
  for (const r of rows.sort((a, b) => a.data.id - b.data.id)) for (const p of r.data.p) { count[p.k] = (count[p.k] || 0) + 1; name[p.k] = low(p.n); }
  const together = (a, b) => rows.some((r) => r.pids.includes(a) && r.pids.includes(b));
  const taken = new Set(known), out = [];
  for (let j = 0; j < players.length; j++) {
    let k = known[j];
    const same = Object.keys(count).filter((c) => c !== k && !taken.has(c) && name[c] === low(names[j]) && !together(c, k));
    if (isId(k)) {
      for (const old of same.filter((c) => !isId(c))) { await claim(old, k); await link(old, k); }
    } else {
      const best = same.sort((a, b) => isId(b) - isId(a) || count[b] - count[a])[0];
      if (best && (isId(best) || count[best] >= (count[k] || 0))) {
        await claim(k, best); await link(k, best);
        if (raw[j] !== k) await link(raw[j], best);
        k = best;
      }
    }
    taken.add(k); out.push(k);
  }
  return out;
}
async function record(T) {
  if (T.players.some((p) => p.bot)) return;
  E.setG(T.G);
  const s = E.summary(), id = String(s.id);
  const keys = await identities(T.players.slice(0, s.p.length), s.p.map((x) => x.n));
  const { data: row, error } = await ledger().select("data").eq("id", id).maybeSingle();
  if (error) throw error;
  if (row && row.data.r > s.r) return;
  const p = s.p.map((x, j) => ({ k: keys[j], n: x.n, s: x.s }));
  const data = { id: s.id, src: "en ligne", r: s.r, pv: s.pv, p, rd: { ...(row?.data.rd || {}), [s.r]: s.data } };
  const { error: e2 } = await ledger().upsert({ id, data, pids: p.map((x) => x.k), updated_at: new Date().toISOString() });
  if (e2) throw e2;
}
// profil (prénom + code) : on vérifie sa clé avant de lui rattacher des comptes
const isId = (t) => /^[0-9a-f-]{36}$/.test(String(t));
const hash = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
async function account(a) {
  if (!a || !isId(a.id)) return "";
  const { data: u } = await db.from("poker_users").select("id,key_hash").eq("id", a.id).maybeSingle();
  if (!u) return "";
  const h = await hash(String(a.key));
  if (u.key_hash === h) return u.id;
  const { data: k } = await db.from("poker_keys").select("uid").eq("key_hash", h).eq("uid", u.id).maybeSingle();
  return k ? u.id : "";
}
// les lignes notées sur cet appareil avant le profil deviennent celles du profil
async function claim(dev, uid) {
  const { data: rows, error } = await ledger().select("id,data,pids").contains("pids", [dev]).limit(5000);
  if (error) throw error;
  for (const r of rows) {
    if (r.pids.includes(uid)) continue; // deux places dans la même partie : on n'y touche pas
    const to = (k) => (k === dev ? uid : k), d = r.data;
    const data = { ...d, p: d.p.map((p) => ({ ...p, k: to(p.k) })), ...(d.pay ? { pay: { ...d.pay, fk: to(d.pay.fk), tk: to(d.pay.tk) } } : {}) };
    const { error: e2 } = await ledger().upsert({ id: r.id, data, pids: r.pids.map(to), updated_at: new Date().toISOString() });
    if (e2) throw e2;
  }
}
async function who(b) {
  const uid = await account(b.acc), dev = pid(b.pid);
  const same = dev ? await alias(dev) : "";
  if (uid && dev) {
    await claim(dev, uid);
    if (same !== dev && !isId(same)) await claim(same, uid);
  }
  return uid || same;
}
// seulement les parties où j'ai joué, et les remboursements qui me concernent
async function mine(me) {
  const { data: rows, error } = await ledger().select("id,data,pids").contains("pids", [me]).limit(5000);
  if (error) throw error;
  const list = [...rows].sort((a, b) => a.data.id - b.data.id), name = {};
  for (const r of list) for (const p of r.data.p) name[p.k] = p.n; // le pseudo le plus récent
  // avec un profil, c'est le prénom du profil qui compte, quel que soit le pseudo de la soirée
  const ids = Object.keys(name).filter(isId);
  if (ids.length) {
    const { data: users } = await db.from("poker_users").select("id,name").in("id", ids);
    for (const u of users || []) name[u.id] = u.name;
  }
  const vus = {};
  for (const k of Object.keys(name).sort()) { const n = name[k]; vus[n] = (vus[n] || 0) + 1; if (vus[n] > 1) name[k] = n + " " + vus[n]; }
  return { list, name };
}
async function shown(me) {
  const { list, name } = await mine(me);
  const games = list.map(({ data: g }) => {
    if (g.pay) return { id: g.id, src: g.src, r: 1, p: [], pay: { from: name[g.pay.fk] || g.pay.from, to: name[g.pay.tk] || g.pay.to, c: g.pay.c } };
    const now = {};
    for (const p of g.p) now[p.n] = name[p.k];
    const rd = {};
    for (const [k, v] of Object.entries(g.rd)) rd[k] = { d: v.d.map(([a, b, x]) => [now[a] || a, now[b] || b, x]), best: v.best && { ...v.best, n: now[v.best.n] || v.best.n } };
    return { id: g.id, src: g.src, r: g.r, pv: g.pv, p: g.p.map((p) => ({ n: name[p.k], s: p.s })), rd };
  }).reverse();
  return { games, me: name[me] || "" };
}
async function pay(me, game) {
  if (!game || !Number.isFinite(game.id)) return false;
  const id = "pay-" + game.id, { list, name } = await mine(me);
  if (!game.r) {
    if (!list.some((r) => r.id === id)) return false;
    const { error } = await ledger().delete().eq("id", id);
    if (error) throw error;
    return true;
  }
  const g = cleanGame(game), key = (n) => Object.keys(name).find((k) => name[k] === n);
  if (!g?.pay) return false;
  const fk = key(g.pay.from), tk = key(g.pay.to);
  if (!fk || !tk || (me !== fk && me !== tk)) return false;
  const { error } = await ledger().upsert({ id, data: { id: g.id, src: "paiement", r: 1, p: [], pay: { ...g.pay, fk, tk } }, pids: [fk, tk], updated_at: new Date().toISOString() });
  if (error) throw error;
  return true;
}
// ajoute ou met à jour une partie dans un groupe (recommence si deux écritures se croisent)
async function saveInGroup(code, id, make) {
  for (let essai = 0; essai < 4; essai++) {
    const { data: row, error } = await groups().select("games,version").eq("code", code).maybeSingle();
    if (error) throw error;
    if (!row) return false;
    const old = row.games.find((x) => x.id === id), next = make(old);
    const games = row.games.filter((x) => x.id !== id);
    if (next && next.r > 0) games.push(next);
    games.sort((a, b) => b.id - a.id);
    const { data, error: e2 } = await groups().update({ games: games.slice(0, 1000), version: row.version + 1 }).eq("code", code).eq("version", row.version).select("code");
    if (e2) throw e2;
    if (data.length) return true;
  }
  return false;
}
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "apikey,authorization,content-type", "Access-Control-Allow-Methods": "POST,GET,OPTIONS" };
const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
function view(T, i) {
  if (!T.G) return { t: "lobby", host: i === 0, names: T.players.map((p) => p.name), n: T.n || 3, bots: T.players.map((p) => !!p.bot), pv: T.pv, gr: T.gr };
  E.setG(T.G);
  const cur = T.G.cur;
  return { ...E.viewOf(i), gr: T.gr, host: i === 0, bot: cur !== null && !!T.G.P[cur].bot };
}
// spectateur : seulement les cartes posées ; jamais les mains, ni une Fantasy avant la fin de la donne
function watch(T) {
  const G = T.G;
  if (!G) return { t: "lobby", names: T.players.map((p) => p.name) };
  return { t: "watch", round: G.rounds, done: G.done, cur: G.cur, pv: G.pv, res: G.done ? { rows: G.res.rows } : null,
    P: G.P.map((p) => ({ name: p.name, bot: !!p.bot, late: !!p.late, off: p.off, out: !!p.out, score: p.score, fan: p.f ? p.f.n : 0,
      board: !G.done && p.f && !p.off ? [3, 5, 5].map((n) => Array(n).fill(-1)) : p.board })) };
}
function begin(T) {
  T.G = { id: Date.now(), rounds: 0, mode: T.mode, rs: T.rs, nb: T.nb, pv: T.pv, P: T.players.map((p) => ({ name: p.name, bot: !!p.bot, score: 0, f: null })) };
  E.setG(T.G); E.newRound();
}
// connecté = l'appli ouverte ; au-delà de 2 minutes sans nouvelles, la main saute et on ne reçoit plus de cartes
const ABSENT = 120000;
function presence(T, i) {
  const now = Date.now(); let save = false, changed = false;
  T.seen = T.seen || {};
  T.players.forEach((p, j) => { if (!p.bot && (!T.seen[p.id] || (j === i && now - T.seen[p.id] > 20000))) { T.seen[p.id] = now; save = true; } });
  const G = T.G;
  if (!G) return { save, changed };
  G.P.forEach((q, j) => { const p = T.players[j]; q.absent = !!p && !p.bot && now - T.seen[p.id] > ABSENT; });
  E.setG(G);
  for (let k = 0; k < G.P.length && !G.done; k++) {
    const j = G.P.findIndex((q, n) => q.absent && !q.off && !q.out && (G.cur === n || (q.f && !q.sub)));
    if (j < 0) break;
    E.forfeit(j); changed = true;
  }
  return { save: save || changed, changed };
}
// renvoie vrai si la table a changé
function act(T, b, i) {
  if (T.G) E.setG(T.G);
  const G = T.G, host = i === 0;
  if (b.a === "addbot" && host && !G && T.players.length < 5) {
    T.players.push({ name: ["Léa", "Max", "Zoé", "Tom"].find((n) => !T.players.some((p) => p.name === n)) || "Bot", bot: true });
    if (T.players.length >= (T.n || 3)) begin(T);
    return true;
  }
  if (b.a === "start" && host && !G && T.players.length > 1) {
    begin(T); return true;
  }
  if (b.a === "put" && G && b.round === G.rounds) return E.submit(i, b.put);
  if (b.a === "tick" && G && !G.done && G.cur !== null && G.cur === b.cur && G.P[G.cur].bot) { E.botTurn(); return true; }
  // donne finie : la suivante part toute seule après 20 secondes, le temps de voir les points
  if (b.a === "get" && G && G.done) {
    if (!G.fin) { G.fin = Date.now(); return true; }
    if (Date.now() - G.fin >= 20000 && G.P.filter((p) => !p.absent).length >= 2) { E.newRound(); return true; }
    return false;
  }
  if (b.a === "next" && host && G && G.done) { E.newRound(); return true; }
  return false;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method === "GET") return out({ ok: true });
  try {
    const text = await req.text();
    if (text.length > 30000) return out({ error: "trop grand" }, 413);
    const b = JSON.parse(text);
    if (b.a === "gcreate") {
      const { count } = await groups().select("code", { count: "exact", head: true });
      if (count > 500) return out({ error: "complet" }, 429);
      const code = E.newId(12), name = txt(b.name, 24) || "Groupe";
      const { error } = await groups().insert({ code, name, games: [], version: 1 });
      if (error) throw error;
      return out({ g: code, name });
    }
    if (b.a === "gget") {
      const { data: row, error } = await groups().select("name,games").eq("code", gcode(b.g)).maybeSingle();
      if (error) throw error;
      return out(row ? { name: row.name, games: row.games } : { error: "gone" });
    }
    if (b.a === "gput") {
      const game = cleanGame(b.game);
      if (!game) return out({ error: "partie invalide" }, 400);
      return out({ ok: await saveInGroup(gcode(b.g), game.id, () => game) });
    }
    if (b.a === "ledger") { const me = await who(b); return out(me ? await shown(me) : { games: [], me: "" }); }
    if (b.a === "lpay") { const me = await who(b); return out({ ok: me ? await pay(me, b.game) : false }); }
    if (b.a === "create") {
      // une partie en attente est gardée 7 jours après le dernier coup
      await tables().delete().lt("updated_at", new Date(Date.now() - 7 * 864e5).toISOString());
      const { count } = await tables().select("code", { count: "exact", head: true });
      if (count > 300) return out({ error: "complet" }, 429);
      const me = { id: E.newId(), key: E.newId(24), name: E.clean(b.name) || "Hôte", pid: pid(b.pid), uid: await account(b.acc) };
      let gr = null;
      if (gcode(b.g)) {
        const { data: row } = await groups().select("name").eq("code", gcode(b.g)).maybeSingle();
        if (row) gr = { c: gcode(b.g), n: row.name };
      }
      const code = E.newId(6), T = { gr, mode: [0, 1, 2].includes(b.mode) ? b.mode : 1, rs: b.rs === 0 ? 0 : 1, nb: !!b.nb, pv: Number.isInteger(b.pv) && b.pv > 0 && b.pv <= 100000 ? b.pv : 0, n: [3, 4, 5].includes(b.n) ? b.n : 2, players: [me], G: null };
      const { error } = await tables().insert({ code, state: T, version: 1 });
      if (error) throw error;
      return out({ code, id: me.id, key: me.key, ver: 1, view: view(T, 0) });
    }
    // regarder une table avec son code : lecture seule, rien n'est enregistré
    if (b.a === "watch") {
      const { data: row, error } = await tables().select("state").eq("code", String(b.code)).maybeSingle();
      if (error) throw error;
      return out(row ? { view: watch(row.state) } : { error: "gone" });
    }
    // les donnes terminées d'une table : lecture seule
    if (b.a === "hist") {
      const { data: row, error } = await tables().select("state").eq("code", String(b.code)).maybeSingle();
      if (error) throw error;
      return out(row ? { hist: row.state.G?.hist || [] } : { error: "gone" });
    }
    for (let essai = 0; essai < 4; essai++) {
      const { data: row, error } = await tables().select("state,version").eq("code", String(b.code)).eq("code", String(b.code)).maybeSingle();
      if (error) throw error;
      if (!row) return out({ error: "gone" });
      const T = row.state;
      let i = T.players.findIndex((p) => !p.bot && p.id === b.id && p.key === b.key), changed = false, me = null;
      if (b.a === "join" && i < 0) {
        if (T.players.length >= 5) return out({ error: "full" });
        let name = E.clean(b.name) || "Invité", n = 2;
        while (T.players.some((p) => p.name === name)) name = E.clean(b.name).slice(0, 10) + " " + n++;
        me = { id: E.newId(), key: E.newId(24), name, pid: pid(b.pid), uid: await account(b.acc) };
        T.players.push(me); i = T.players.length - 1; changed = true;
        // partie déjà commencée : on s'assoit et on joue à partir de la donne suivante
        if (T.G) T.G.P.push({ name, bot: false, score: 0, f: null, off: true, late: true, board: [[], [], []], dis: [], hand: [], sub: false, pending: null });
        // table complète : la partie s'ouvre tout de suite, sans attendre l'hôte
        else if (T.players.length >= (T.n || 3)) begin(T);
      }
      if (i < 0) return out({ error: "inconnu" }, 403);
      if (b.a === "end" && i === 0) { await tables().delete().eq("code", b.code); return out({ error: "gone", changed: true }); }
      const here = presence(T, i);
      if (pid(b.pid) && !T.players[i].pid) { T.players[i].pid = pid(b.pid); here.save = true; }
      if (b.acc && !T.players[i].uid) { const uid = await account(b.acc); if (uid && !T.players.some((p) => p.uid === uid)) { T.players[i].uid = uid; here.save = true; } }
      if (b.a !== "join") changed = act(T, b, i) || here.changed;
      let ver = row.version;
      // la simple présence est notée sans changer la version : personne n'a rien à redessiner
      if (!changed && here.save) {
        const { data, error: e3 } = await tables().update({ state: T }).eq("code", b.code).eq("version", ver).select("code");
        if (e3) throw e3;
        if (!data.length) continue;
      }
      if (changed) {
        const { data, error: e2 } = await tables().update({ state: T, version: ver + 1, updated_at: new Date().toISOString() }).eq("code", b.code).eq("version", ver).select("code");
        if (e2) throw e2;
        if (!data.length) continue; // quelqu'un a joué en même temps : on recommence
        ver++;
        if (T.G?.done) await record(T).catch((e) => console.error(e)); // le carnet ne doit jamais bloquer la partie
        // donne terminée dans une table de groupe : on l'inscrit dans l'historique partagé
        if (T.gr && T.G?.done && ["put", "tick", "start", "next", "get"].includes(b.a)) {
          E.setG(T.G);
          const s = E.summary();
          await saveInGroup(T.gr.c, s.id, (old) => cleanGame({ ...s, src: "en ligne", rd: { ...(old?.rd || {}), [s.r]: s.data } }));
        }
      }
      return out({ ver, changed, ...(me ? { id: me.id, key: me.key } : {}), view: view(T, i) });
    }
    return out({ error: "occupé" }, 409);
  } catch (e) {
    console.error(e);
    return out({ error: "serveur" }, 500);
  }
});
