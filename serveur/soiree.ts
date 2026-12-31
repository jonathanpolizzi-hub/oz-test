// Historique des jeux de soirée (mêmes comptes que le poker)
import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, apikey, authorization", "access-control-allow-methods": "POST, OPTIONS" };
const out = (d) => new Response(JSON.stringify(d), { headers: { ...CORS, "content-type": "application/json" } });
const txt = (t, n) => String(t ?? "").replace(/[<>&"']/g, "").trim().slice(0, n);
const isId = (t) => /^[0-9a-f-]{36}$/.test(String(t));
const hash = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const b = await req.json();
    if (!isId(b.id)) return out({ error: "compte" });
    const { data: u } = await db.from("poker_users").select("id,key_hash").eq("id", b.id).maybeSingle();
    if (!u) return out({ error: "compte" });
    const given = await hash(String(b.key));
    if (u.key_hash !== given) {
      const { data: k } = await db.from("poker_keys").select("uid").eq("key_hash", given).eq("uid", u.id).maybeSingle();
      if (!k) return out({ error: "compte" });
    }
    if (b.a === "save") {
      const ref = txt(b.ref, 30), uids = [...new Set((Array.isArray(b.uids) ? b.uids : []).filter(isId))].slice(0, 12);
      if (!ref) return out({ error: "partie" });
      if (!uids.includes(u.id)) uids.push(u.id);
      // seul un joueur de la partie peut la réécrire
      const { data: old } = await db.from("soiree_games").select("uids").eq("ref", ref).maybeSingle();
      if (old && !old.uids.includes(u.id)) return out({ error: "partie" });
      const { error } = await db.from("soiree_games").upsert({ ref, game: txt(b.game, 20), players: (Array.isArray(b.players) ? b.players : []).slice(0, 12).map((p) => txt(p, 16)), uids, winner: txt(b.winner, 120), score: txt(b.score, 40) }, { onConflict: "ref" });
      return out(error ? { error: "base" } : { ok: true });
    }
    if (b.a === "list") {
      const { data, error } = await db.from("soiree_games").select("game,players,winner,score,at").contains("uids", [u.id]).order("at", { ascending: false }).limit(30);
      return out(error ? { error: "base" } : { games: data });
    }
    return out({ error: "action" });
  } catch (e) {
    console.error(e);
    return out({ error: "serveur" });
  }
});
