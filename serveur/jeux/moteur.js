// Moteur des 4 jeux : le serveur garde les secrets, chaque joueur ne reçoit que sa vue.
import { QUI, MENTEUR, INTRUS, PREFERE } from "./banque.js";
const clean = (t, n) => String(t ?? "").replace(/[<>&"']/g, (c) => (c === "'" ? "’" : "")).trim().slice(0, n);
const rand = (n) => Math.floor(Math.random() * n);
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rid = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
export const AWAY = 15000;
export const MIN = { qui: 2, menteur: 3, intrus: 3, prefere: 2 };
const one = (v, list) => (list.includes(v) ? v : list[0]);
function options(game, o = {}) {
  if (game === "qui") return { cat: one(o.cat, ["tout", ...Object.keys(QUI)]), level: one(o.level, [0, 1]), du: one(o.du, [90, 60, 120]), rounds: one(o.rounds, [2, 1, 3]), teams: !!o.teams };
  if (game === "menteur") return { du: one(o.du, [60, 45, 90]), rounds: one(o.rounds, [5, 3, 10]) };
  if (game === "intrus") return { level: one(o.level, ["facile", "difficile"]), du: one(o.du, [30, 45, 60]), rounds: one(o.rounds, [3, 5, 8]), many: o.many !== false, guess: !!o.guess };
  return { cat: one(o.cat, ["tout", ...Object.keys(PREFERE)]), du: one(o.du, [30, 45, 60]), rounds: one(o.rounds, [10, 5, 15]), points: !!o.points };
}
function addPlayer(S, name, u, now, bot) {
  let n = clean(name, 12) || "Ami"; const base = n; let i = 2;
  while (S.players.some((p) => p.name === n)) n = base + " " + i++;
  const p = { id: (bot ? "bot" : "") + rid(), key: rid(20), name: n, u: /^[0-9a-f-]{36}$/.test(u) ? u : undefined, seen: now, bot: !!bot, pts: 0 };
  S.players.push(p); return p;
}
export function create(game, name, u, opts, now = Date.now()) {
  if (!MIN[game]) return null;
  const code = rid(5);
  const S = { code, game, opts: options(game, opts), players: [], out: [], phase: "lobby", round: 0, step: 1, used: [], d: {}, paused: 0, endAt: 0, teamPts: [0, 0], gid: code + "-" + rid() };
  const p = addPlayer(S, name, u, now); S.host = p.id;
  return { S, me: p };
}
export function join(S, name, u, now = Date.now()) {
  if (S.players.length >= 12) return { error: "plein" };
  if (S.phase === "end") return { error: "finie" };
  const p = addPlayer(S, name, u, now);
  if (S.opts.teams && S.phase !== "lobby") { const c = [0, 1].map((t) => S.players.filter((x) => x.team === t).length); p.team = c[0] <= c[1] ? 0 : 1; }
  if (S.game === "qui" && S.phase !== "lobby") S.d.order.push(p.id);
  return { me: p };
}
const P = (S, id) => S.players.find((p) => p.id === id);
// même nom, sans tenir compte des accents, majuscules, tirets et articles
const norm = (s) => String(s ?? "").normalize("NFD").toLowerCase().replace(/^(le |la |les |l[’' ]|un |une )/, "").replace(/[^a-z0-9]/g, "").replace(/s$/, "");
const same = (a, b) => norm(a) !== "" && (norm(a) === norm(b) || (norm(a).length > 3 && String(b).split(/[ -]/).some((w) => norm(w) === norm(a) && w.length > 4)));
const here = (S, now) => S.players.filter((p) => !p.bot && now - p.seen < AWAY);
function setPhase(S, phase, sec, now) { S.phase = phase; S.step++; S.endAt = sec ? now + sec * 1000 : 0; }
// tire un contenu pas encore servi
function draw(S, list, key) {
  let left = list.filter((x) => !S.used.includes(key(x)));
  if (!left.length) { S.used = []; left = list; }
  const x = left[rand(left.length)]; S.used.push(key(x)); return x;
}
function end(S) { S.phase = "end"; S.step++; S.endAt = 0; S.paused = 0; }

/* ---------- Qui suis-je ---------- */
function identity(S) {
  const cats = S.opts.cat === "tout" ? Object.keys(QUI) : [S.opts.cat];
  return draw(S, [...new Set(cats.flatMap((c) => QUI[c][S.opts.level]))], (x) => x);
}
function quiTurn(S, now) {
  const d = S.d;
  d.order = d.order.filter((id) => P(S, id));
  if (d.i >= d.order.length) { d.i = 0; S.round++; if (S.round > S.opts.rounds) return end(S); }
  d.who = d.order[d.i]; d.secret = identity(S); d.result = null; d.miss = 0;
  setPhase(S, "ask", S.opts.du, now);
}
function quiDone(S, found, by, now) {
  const d = S.d; let pts = 0;
  if (found) { const left = (S.endAt - now) / (S.opts.du * 1000); pts = left > 2 / 3 ? 3 : left > 1 / 3 ? 2 : 1; const p = P(S, d.who); p.pts += pts; if (S.opts.teams) S.teamPts[p.team] += pts; }
  d.result = { found, pts, by };
  setPhase(S, "reveal", 0, now);
}

/* ---------- Le menteur ---------- */
function liarRound(S, now) {
  S.round++; if (S.round > S.opts.rounds) return end(S);
  const q = draw(S, MENTEUR, (x) => x);
  const liar = S.players[rand(S.players.length)].id;
  S.d = { q, liar, ids: S.players.map((p) => p.id), ans: {}, votes: {} };
  for (const p of S.players) if (p.bot) S.d.ans[p.id] = ["Une limace au chocolat", "Danser avec une chèvre", "Acheter un château gonflable", "Me cacher dans le frigo", "Mon voisin", "Des chaussettes au fromage"][rand(6)];
  setPhase(S, "write", S.opts.du, now);
}
function liarShow(S, now) {
  if (Object.keys(S.d.ans).length < 2) return liarRound(S, now);
  S.d.order = mix(Object.keys(S.d.ans));
  for (const p of S.players) if (p.bot) S.d.votes[p.id] = mix(S.d.order.filter((x) => x !== p.id))[0];
  setPhase(S, "vote", S.opts.du, now);
}
function liarScore(S, now) {
  const d = S.d, gain = {};
  const add = (id, n) => { const p = P(S, id); if (p) { p.pts += n; gain[id] = (gain[id] || 0) + n; } };
  for (const [v, t] of Object.entries(d.votes)) if (v !== d.liar) { if (t === d.liar) add(v, 1); else add(d.liar, 1); }
  d.gain = gain; setPhase(S, "reveal", 0, now);
}

/* ---------- L'intrus ---------- */
function intrusRound(S, now) {
  S.round++; if (S.round > S.opts.rounds) return end(S);
  const pair = draw(S, INTRUS[S.opts.level], (x) => x[0]), swap = rand(2);
  const major = pair[swap], minor = pair[1 - swap], ids = S.players.map((p) => p.id);
  const bad = mix(ids).slice(0, S.opts.many && ids.length >= 7 ? 2 : 1);
  S.d = { major, minor, bad, ids, words: Object.fromEntries(ids.map((id) => [id, bad.includes(id) ? minor : major])), order: mix(ids), i: 0, votes: {}, guesses: {} };
  setPhase(S, "clue", S.opts.du, now);
}
function intrusClue(S, now) {
  const d = S.d; d.i++;
  while (d.i < d.order.length && !P(S, d.order[d.i])) d.i++;
  if (d.i < d.order.length) return setPhase(S, "clue", S.opts.du, now);
  const ids = d.ids.filter((id) => P(S, id));
  for (const p of S.players) if (p.bot && d.ids.includes(p.id)) d.votes[p.id] = mix(ids.filter((x) => x !== p.id))[0];
  setPhase(S, "vote", 60, now);
}
function intrusCount(S, now) {
  const d = S.d, n = {};
  for (const t of Object.values(d.votes)) n[t] = (n[t] || 0) + 1;
  // démasqué : assez de voix pour être dans les premiers, sans égalité avec un innocent
  d.caught = d.bad.filter((id) => n[id] && d.ids.filter((x) => x !== id && !d.bad.includes(x) && (n[x] || 0) >= n[id]).length === 0);
  d.count = n;
  if (S.opts.guess && d.bad.some((id) => P(S, id))) { for (const id of d.bad) if (P(S, id)?.bot) d.guesses[id] = "?"; return setPhase(S, "guess", 45, now); }
  intrusScore(S, now);
}
function intrusScore(S, now) {
  const d = S.d, gain = {};
  const add = (id, k) => { const p = P(S, id); if (p) { p.pts += k; gain[id] = (gain[id] || 0) + k; } };
  for (const id of d.bad) if (!d.caught.includes(id)) add(id, 2);
  if (d.caught.length) for (const id of d.ids) if (!d.bad.includes(id)) add(id, 1);
  d.right = Object.keys(d.guesses).filter((id) => same(d.guesses[id], d.major));
  for (const id of d.right) add(id, 1);
  d.gain = gain; setPhase(S, "reveal", 0, now);
}

/* ---------- Tu préfères ---------- */
function prefRound(S, now) {
  S.round++; if (S.round > S.opts.rounds) return end(S);
  const cats = S.opts.cat === "tout" ? Object.keys(PREFERE) : [S.opts.cat];
  const cat = cats[rand(cats.length)];
  const [a, b] = draw(S, PREFERE[cat], (x) => x[0]);
  S.d = { cat, a, b, votes: {}, talk: null };
  for (const p of S.players) if (p.bot) S.d.votes[p.id] = rand(2);
  setPhase(S, "vote", S.opts.du, now);
}
function prefShow(S, now) {
  const d = S.d, ids = Object.keys(d.votes).filter((id) => P(S, id));
  const side = [0, 1].map((k) => ids.filter((id) => d.votes[id] === k));
  d.gain = {};
  if (S.opts.points && side[0].length && side[1].length && side[0].length !== side[1].length)
    for (const id of side[side[0].length < side[1].length ? 0 : 1]) { P(S, id).pts++; d.gain[id] = 1; }
  setPhase(S, "reveal", 0, now);
}

const NEXT = { qui: (S, now) => { S.d.i++; quiTurn(S, now); }, menteur: liarRound, intrus: intrusRound, prefere: prefRound };
// passe à la suite quand le temps est fini ou que tous les présents ont répondu
export function tick(S, now = Date.now()) {
  if (S.paused || S.phase === "lobby" || S.phase === "end" || S.phase === "reveal") return false;
  const step = S.step, d = S.d, over = S.endAt && now >= S.endAt;
  const all = (ids, got) => {
    const humans = ids.filter((id) => P(S, id) && !P(S, id).bot), on = humans.filter((id) => here(S, now).some((p) => p.id === id));
    return !humans.length || (on.length > 0 && on.every((id) => got[id] !== undefined));
  };
  if (S.game === "qui") {
    if (!P(S, d.who)) { d.order = d.order.filter((id) => P(S, id)); quiTurn(S, now); }
    else if (over) quiDone(S, false, null, now);
  } else if (S.game === "menteur") {
    if (S.phase === "write" && (over || all(d.ids, d.ans))) liarShow(S, now);
    else if (S.phase === "vote" && (over || all(d.ids, d.votes))) liarScore(S, now);
  } else if (S.game === "intrus") {
    if (S.phase === "clue" && (over || !P(S, d.order[d.i]))) intrusClue(S, now);
    else if (S.phase === "vote" && (over || all(d.ids, d.votes))) intrusCount(S, now);
    else if (S.phase === "guess" && (over || all(d.bad, d.guesses))) intrusScore(S, now);
  } else if (S.phase === "vote" && (over || all(S.players.map((p) => p.id), d.votes))) prefShow(S, now);
  return S.step !== step;
}
export function remove(S, id, now = Date.now()) {
  S.players = S.players.filter((p) => p.id !== id);
  const d = S.d;
  if (d.votes) delete d.votes[id];
  if (d.ans) delete d.ans[id];
  if (!S.players.some((p) => !p.bot)) return end(S);
  if (S.host === id) S.host = S.players.find((p) => !p.bot).id;
  if (S.phase !== "lobby" && S.phase !== "end") {
    if (S.players.length < 2) return end(S);
    if (S.game === "qui") { const k = d.order.indexOf(id); d.order = d.order.filter((x) => x !== id); if (k >= 0 && k < d.i) d.i--; if (d.who === id) quiTurn(S, now); }
    // le menteur ou l'intrus est parti : on relance la manche
    if ((S.game === "menteur" && d.liar === id) || (S.game === "intrus" && d.bad.includes(id))) if (S.phase !== "reveal") { S.round--; NEXT[S.game](S, now); }
  }
}
export function act(S, me, a, now = Date.now()) {
  const host = me.id === S.host, d = S.d, t = a.t;
  if (t === "leave") return remove(S, me.id, now);
  if (t === "takeover") { const h = P(S, S.host); if (!h || now - h.seen > AWAY) { S.host = me.id; S.step++; } return; }
  if (host) {
    if (t === "remove" && a.id !== me.id) return remove(S, a.id, now);
    if (t === "bot" && S.players.length < 12) { const n = ["Léa","Max","Zoé","Tom","Inès","Hugo","Nina","Paul","Lou","Sam","Eva"].find((x) => !S.players.some((p) => p.name === x)) || "Ami"; const r = join(S, n, null, now); if (r.me) { r.me.bot = true; const old = r.me.id; r.me.id = "bot" + old; if (d.order) d.order = d.order.map((x) => (x === old ? r.me.id : x)); } return; }
    if (t === "stop") return end(S);
    if (t === "pause" && S.phase !== "lobby" && S.phase !== "end") { if (S.paused) { if (S.endAt) S.endAt += now - S.paused; S.paused = 0; } else S.paused = now; S.step++; return; }
    if (t === "du" && [30, 45, 60, 90, 120].includes(a.v)) { S.opts.du = a.v; return; }
    if (t === "again" && S.phase === "end") { S.phase = "lobby"; S.round = 0; S.step++; S.d = {}; S.teamPts = [0, 0]; S.gid = S.code + "-" + rid(); for (const p of S.players) p.pts = 0; return; }
    if (t === "start" && S.phase === "lobby") {
      if (S.players.length < MIN[S.game]) return;
      if (S.game === "qui") {
        const order = mix(S.players.map((p) => p.id));
        if (S.opts.teams) order.forEach((id, i) => (P(S, id).team = i % 2));
        S.d = { order, i: 0 }; S.round = 1; return quiTurn(S, now);
      }
      return NEXT[S.game](S, now);
    }
  }
  if (S.paused || a.step !== S.step) return;
  if (t === "next" && S.phase === "reveal" && (host || (S.game === "qui" && me.id === d.who))) return NEXT[S.game](S, now);
  if (t === "force" && host) { S.endAt = now; return void tick(S, now); }
  if (S.game === "qui" && S.phase === "ask") {
    if (t === "found" && (me.id !== d.who || (host && P(S, d.who).bot))) return quiDone(S, true, me.name, now);
    if (t === "giveup" && (me.id === d.who || host)) return quiDone(S, false, null, now);
    // le joueur peut aussi proposer lui-même un nom : personne ne reste bloqué
    if (t === "guess" && me.id === d.who) { if (same(a.v, d.secret)) return quiDone(S, true, me.name, now); if (clean(a.v, 30)) d.miss++; return; }
  }
  if (S.game === "menteur") {
    if (t === "answer" && S.phase === "write" && d.ids.includes(me.id)) { const v = clean(a.v, 60); if (v) d.ans[me.id] = v; }
    if (t === "vote" && S.phase === "vote" && a.v !== me.id && d.order.includes(a.v)) d.votes[me.id] = a.v;
  }
  if (S.game === "intrus") {
    if (t === "said" && S.phase === "clue" && (me.id === d.order[d.i] || host)) return intrusClue(S, now);
    if (t === "vote" && S.phase === "vote" && d.ids.includes(me.id) && a.v !== me.id && d.ids.includes(a.v) && P(S, a.v)) d.votes[me.id] = a.v;
    if (t === "guess" && S.phase === "guess" && d.bad.includes(me.id)) { const v = clean(a.v, 30); if (v) d.guesses[me.id] = v; }
  }
  if (S.game === "prefere") {
    if (t === "vote" && S.phase === "vote" && (a.v === 0 || a.v === 1)) d.votes[me.id] = a.v;
    if (t === "talk" && host && S.phase === "reveal") { const c = S.players.filter((p) => !p.bot && p.id !== d.talk); if (c.length) d.talk = c[rand(c.length)].id; }
  }
  tick(S, now);
}
// ce que CE joueur a le droit de voir
export function view(S, me, now = Date.now()) {
  const d = S.d, reveal = S.phase === "reveal", g = S.game;
  const v = { code: S.code, game: g, opts: S.opts, phase: S.phase, round: S.round, step: S.step, gid: S.gid, host: S.host, me: me.id, paused: !!S.paused,
    left: S.endAt ? Math.max(0, S.endAt - (S.paused || now)) : 0, teamPts: S.teamPts, min: MIN[g],
    players: S.players.map((p) => ({ id: p.id, name: p.name, u: p.u, pts: p.pts, team: p.team, bot: p.bot, on: p.bot || now - p.seen < AWAY })) };
  if (S.phase === "lobby" || S.phase === "end") return v;
  if (g === "qui") { v.who = d.who; if (reveal) { v.secret = d.secret; v.result = d.result; } else { if (me.id !== d.who) v.secret = d.secret; v.miss = d.miss; } }
  if (g === "menteur") {
    v.q = d.q; v.playing = d.ids.includes(me.id); v.liarMe = me.id === d.liar;
    v.done = Object.keys(S.phase === "write" ? d.ans : d.votes); v.mine = S.phase === "write" ? d.ans[me.id] : d.votes[me.id];
    if (S.phase !== "write") v.answers = d.order.map((id) => ({ id, t: d.ans[id] })).filter((x) => x.t);
    if (reveal) Object.assign(v, { liar: d.liar, votes: d.votes, gain: d.gain });
  }
  if (g === "intrus") {
    v.playing = d.ids.includes(me.id); v.word = d.words[me.id]; v.ids = d.ids; v.speaker = d.order[d.i]; v.order = d.order;
    v.done = Object.keys(S.phase === "guess" ? d.guesses : d.votes); v.mine = d.votes[me.id];
    if (S.phase === "guess") { v.bad = d.bad; v.word = d.bad.includes(me.id) ? d.minor : d.words[me.id]; v.badMe = d.bad.includes(me.id); }
    if (reveal) Object.assign(v, { bad: d.bad, major: d.major, minor: d.minor, count: d.count, caught: d.caught, right: d.right, guesses: d.guesses, gain: d.gain });
  }
  if (g === "prefere") {
    Object.assign(v, { cat: d.cat, a: d.a, b: d.b, done: Object.keys(d.votes), mine: d.votes[me.id] });
    if (reveal) Object.assign(v, { votes: d.votes, gain: d.gain, talk: d.talk });
  }
  return v;
}
