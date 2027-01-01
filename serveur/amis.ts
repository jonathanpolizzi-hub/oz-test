// Comptes, amis et invitations du poker chinois
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
const SITE = "https://chinozpoker.fr/";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, apikey, authorization", "access-control-allow-methods": "POST, OPTIONS" };
const out = (d) => new Response(JSON.stringify(d), { headers: { ...CORS, "content-type": "application/json" } });
const txt = (t) => String(t ?? "").replace(/[<>&"']/g, "").trim().slice(0, 12);
const low = (t) => String(t ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10);
const isId = (t) => /^[0-9a-f-]{36}$/.test(String(t));
const hash = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
const random = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
// seuls les services de notification connus sont acceptés
const pushHost = (u) => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(x.hostname); } catch { return false; } };
async function vapid() {
  let { data } = await db.from("poker_vapid").select("pub,priv").eq("id", 1).maybeSingle();
  if (!data) {
    const k = webpush.generateVAPIDKeys();
    await db.from("poker_vapid").insert({ id: 1, pub: k.publicKey, priv: k.privateKey });
    ({ data } = await db.from("poker_vapid").select("pub,priv").eq("id", 1).single());
  }
  return data;
}
// connecté = l'appli ouverte depuis moins de 2 minutes
const online = (t) => !!t && Date.now() - Date.parse(t) < 120000;
// table en cours d'un ami, seulement si TOUS les joueurs de la table ont autorisé leurs amis à regarder
async function watchable(ids) {
  if (!ids.length) return {};
  const { data: rows } = await db.from("poker_tables").select("code,state").gte("updated_at", new Date(Date.now() - 10 * 60e3).toISOString()).order("updated_at", { ascending: false }).limit(100);
  const open = (rows || []).filter((r) => r.state.G).map((r) => ({ code: r.code, humans: r.state.players.filter((p) => !p.bot) })).filter((t) => t.humans.some((p) => ids.includes(p.uid)) && t.humans.every((p) => p.uid));
  if (!open.length) return {};
  const { data: users } = await db.from("poker_users").select("id,watch").in("id", open.flatMap((t) => t.humans.map((p) => p.uid)));
  const yes = new Set((users || []).filter((x) => x.watch).map((x) => x.id)), found = {};
  for (const t of open) if (t.humans.every((p) => yes.has(p.uid))) for (const p of t.humans) if (ids.includes(p.uid) && !found[p.uid]) found[p.uid] = t.code;
  return found;
}
async function profile(u) {
  const { data: links } = await db.from("poker_friends").select("b").eq("a", u.id);
  const ids = (links || []).map((l) => l.b);
  const since = new Date(Date.now() - 12 * 3600e3).toISOString();
  const [{ data: friends }, { data: subs }, { data: invites }] = await Promise.all([
    db.from("poker_users").select("id,name,seen").in("id", ids),
    db.from("poker_push").select("uid").in("uid", ids),
    db.from("poker_invites").select("frm,table_code,at").eq("dest", u.id).gte("at", since).order("at", { ascending: false }),
  ]);
  const ring = new Set((subs || []).map((s) => s.uid)), names = Object.fromEntries((friends || []).map((f) => [f.id, f.name]));
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const tables = await watchable((friends || []).map((f) => f.id));
  const [{ data: seats }, { data: own }] = await Promise.all([
    db.from("poker_seats").select("code,pid,seat").eq("uid", u.id).gte("at", week),
    db.from("poker_users").select("pin_hash,watch").eq("id", u.id).maybeSingle(),
  ]);
  return {
    seats: seats || [], pin: !!own?.pin_hash, watch: !!own?.watch, name: u.name, code: u.code, vapid: (await vapid()).pub,
    friends: (friends || []).map((f) => ({ id: f.id, name: f.name, notif: ring.has(f.id), online: online(f.seen), table: tables[f.id] || "" })).sort((x, y) => x.name.localeCompare(y.name)),
    invites: (invites || []).filter((i) => names[i.frm]).map((i) => ({ from: i.frm, name: names[i.frm], table: i.table_code })),
  };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const b = await req.json();
    if (b.a === "register") {
      const name = txt(b.name);
      if (!name) return out({ error: "nom" });
      const key = random(32), code = random(8);
      const { data, error } = await db.from("poker_users").insert({ name, code, key_hash: await hash(key) }).select("id").single();
      return out(error ? { error: "base" } : { id: data.id, key, code, name });
    }
    if (b.a === "who") {
      const { data } = await db.from("poker_users").select("name").eq("code", low(b.code)).maybeSingle();
      return out(data ? { name: data.name } : { error: "inconnu" });
    }
    if (b.a === "login") {
      const name = txt(b.name), who = name.toLowerCase(), pin = String(b.pin ?? "");
      if (!name || !/^\d{6}$/.test(pin)) return out({ error: "refus" });
      // 5 essais ratés pour un prénom : 15 minutes d'attente
      // compteur tenu par la base : des essais envoyés en même temps sont tous comptés
      const { data: n, error: err } = await db.rpc("poker_try", { p: who });
      if (err) return out({ error: "serveur" });
      if (n > 5) return out({ error: "bloque" });
      const { data: list } = await db.from("poker_users").select("id,name,code,pin_hash").ilike("name", name.replace(/[%_\\]/g, "\\$&")).limit(50);
      for (const u of list || []) {
        if (u.pin_hash && u.pin_hash === (await hash(u.id + ":" + pin))) {
          const key = random(32);
          await db.from("poker_keys").insert({ uid: u.id, key_hash: await hash(key) });
          await db.from("poker_tries").delete().eq("name", who);
          return out({ id: u.id, key, ...(await profile(u)) });
        }
      }
      return out({ error: "refus" });
    }
    if (!isId(b.id)) return out({ error: "compte" });
    const { data: u } = await db.from("poker_users").select("id,name,code,key_hash").eq("id", b.id).maybeSingle();
    if (!u) return out({ error: "compte" });
    const given = await hash(String(b.key));
    if (u.key_hash !== given) {
      const { data: k } = await db.from("poker_keys").select("uid").eq("key_hash", given).eq("uid", u.id).maybeSingle();
      if (!k) return out({ error: "compte" });
    }
    await db.from("poker_users").update({ seen: new Date().toISOString() }).eq("id", u.id);
    if (b.a === "ping") return out({ ok: true });
    if (b.a === "watchok") {
      await db.from("poker_users").update({ watch: !!b.on }).eq("id", u.id);
    } else if (b.a === "me") {
      const name = txt(b.name);
      if (name && name !== u.name) { await db.from("poker_users").update({ name }).eq("id", u.id); u.name = name; }
    } else if (b.a === "setcode") {
      const pin = String(b.pin ?? "");
      if (!/^\d{6}$/.test(pin)) return out({ error: "code" });
      await db.from("poker_users").update({ pin_hash: await hash(u.id + ":" + pin) }).eq("id", u.id);
    } else if (b.a === "seat") {
      const code = low(b.code);
      if (code.length >= 4) await db.from("poker_seats").upsert({ uid: u.id, code, pid: String(b.pid).slice(0, 40), seat: String(b.seat).slice(0, 40), at: new Date().toISOString() });
      return out({ ok: true });
    } else if (b.a === "unseat") {
      await db.from("poker_seats").delete().eq("uid", u.id).eq("code", low(b.code));
      return out({ ok: true });
    } else if (b.a === "add") {
      const { data: f } = await db.from("poker_users").select("id").eq("code", low(b.code)).maybeSingle();
      if (!f) return out({ error: "inconnu" });
      if (f.id === u.id) return out({ error: "toi" });
      await db.from("poker_friends").upsert([{ a: u.id, b: f.id }, { a: f.id, b: u.id }]);
    } else if (b.a === "remove" && isId(b.friend)) {
      await db.from("poker_friends").delete().eq("a", u.id).eq("b", b.friend);
      await db.from("poker_friends").delete().eq("a", b.friend).eq("b", u.id);
    } else if (b.a === "subscribe") {
      if (!pushHost(b.sub?.endpoint)) return out({ error: "notif" });
      await db.from("poker_push").upsert({ endpoint: b.sub.endpoint, uid: u.id, sub: b.sub, at: new Date().toISOString() });
    } else if (b.a === "seen" && isId(b.from)) {
      await db.from("poker_invites").delete().eq("frm", b.from).eq("dest", u.id);
    } else if (b.a === "invite") {
      const table = low(b.table), ask = (Array.isArray(b.friends) ? b.friends : []).filter(isId).slice(0, 4);
      if (table.length < 4) return out({ error: "table" });
      const { data: links } = await db.from("poker_friends").select("b").eq("a", u.id).in("b", ask);
      const k = await vapid();
      webpush.setVapidDetails(SITE, k.pub, k.priv);
      let rung = 0;
      for (const { b: dest } of links || []) {
        const { data: old } = await db.from("poker_invites").select("at").eq("frm", u.id).eq("dest", dest).maybeSingle();
        if (old && Date.now() - Date.parse(old.at) < 30e3) continue;
        await db.from("poker_invites").upsert({ frm: u.id, dest, table_code: table, at: new Date().toISOString() });
        const { data: subs } = await db.from("poker_push").select("endpoint,sub").eq("uid", dest).order("at", { ascending: false }).limit(3);
        let ok = false;
        for (const s of subs || []) {
          try {
            await webpush.sendNotification(s.sub, JSON.stringify({ title: "Poker chinois ♠", body: u.name + " t’invite à jouer", url: SITE + "?t=" + table }), { TTL: 3600, urgency: "high" });
            ok = true;
          } catch (e) {
            console.error("push", e.statusCode || e.message);
            if (e.statusCode === 404 || e.statusCode === 410) await db.from("poker_push").delete().eq("endpoint", s.endpoint);
          }
        }
        if (ok) rung++;
      }
      return out({ ok: true, invited: (links || []).length, rung });
    } else if (b.a !== "me") return out({ error: "action" });
    return out(await profile(u));
  } catch (e) {
    console.error(e);
    return out({ error: "serveur" });
  }
});
