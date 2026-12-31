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
async function profile(u) {
  const { data: links } = await db.from("poker_friends").select("b").eq("a", u.id);
  const ids = (links || []).map((l) => l.b);
  const since = new Date(Date.now() - 12 * 3600e3).toISOString();
  const [{ data: friends }, { data: subs }, { data: invites }] = await Promise.all([
    db.from("poker_users").select("id,name").in("id", ids),
    db.from("poker_push").select("uid").in("uid", ids),
    db.from("poker_invites").select("frm,table_code,at").eq("dest", u.id).gte("at", since).order("at", { ascending: false }),
  ]);
  const ring = new Set((subs || []).map((s) => s.uid)), names = Object.fromEntries((friends || []).map((f) => [f.id, f.name]));
  return {
    name: u.name, code: u.code, vapid: (await vapid()).pub,
    friends: (friends || []).map((f) => ({ id: f.id, name: f.name, notif: ring.has(f.id) })).sort((x, y) => x.name.localeCompare(y.name)),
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
    if (!isId(b.id)) return out({ error: "compte" });
    const { data: u } = await db.from("poker_users").select("id,name,code,key_hash").eq("id", b.id).maybeSingle();
    if (!u || u.key_hash !== (await hash(String(b.key)))) return out({ error: "compte" });
    if (b.a === "me") {
      const name = txt(b.name);
      if (name && name !== u.name) { await db.from("poker_users").update({ name }).eq("id", u.id); u.name = name; }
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
      const table = low(b.table), ask = (Array.isArray(b.friends) ? b.friends : []).filter(isId).slice(0, 3);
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
