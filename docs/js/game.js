/* ============================================================
   RAP MANAGER — moteur de jeu + interface
   ============================================================ */
(function () {
"use strict";

// ---------------------------------------------------------------- utils
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pickR = arr => arr[Math.floor(Math.random() * arr.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slug = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
function fmtE(n) {
  const s = n < 0 ? "−" : "", a = Math.abs(n);
  if (a >= 1e6) return s + (a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace(".", ",") + " M€";
  if (a >= 1e4) return s + Math.round(a / 1e3) + " k€";
  if (a >= 1e3) return s + (a / 1e3).toFixed(1).replace(".", ",") + " k€";
  return s + Math.round(a) + " €";
}
function fmtN(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(".", ",") + " Md";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(".", ",") + " M";
  if (n >= 1e4) return Math.round(n / 1e3) + " k";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(".", ",") + " k";
  return Math.round(n) + "";
}
const VERSION = "1.13.0";
const OLD_SAVE_KEY = "rapmanager:save:v1";
const SLOTS = [1, 2, 3];
const slotKey = n => "rapmanager:slot:" + n;
const metaKey = n => "rapmanager:meta:" + n;
let SLOT = 1;
try {
  SLOT = +localStorage.getItem("rapmanager:lastslot") || 1;
  // ancienne sauvegarde unique -> emplacement 1
  if (localStorage.getItem(OLD_SAVE_KEY) && !localStorage.getItem(slotKey(1))) { localStorage.setItem(slotKey(1), localStorage.getItem(OLD_SAVE_KEY)); localStorage.removeItem(OLD_SAVE_KEY); }
} catch (e) {}
// Difficulté : joue sur l'économie (revenus et dépenses)
const DIFFS = {
  easy: { n: "Indé friendly", d: "500 k€ · revenus +40 %, dépenses −25 %, progression rapide", cash: 500000, inc: 1.4, exp: 0.75, pop: 1.6, rep: 1.6, dem: 1.25 },
  normal: { n: "Normal", d: "250 k€ · revenus +20 %, dépenses −10 %", cash: 250000, inc: 1.2, exp: 0.9, pop: 1.35, rep: 1.35, dem: 1.12 },
  hard: { n: "Hardcore", d: "60 k€ · revenus −15 %, dépenses +25 %", cash: 60000, inc: 0.85, exp: 1.25, pop: 1, rep: 1, dem: 1 },
  legend: { n: "Légende de la rue", d: "30 k€ · revenus −25 %, dépenses +45 %", cash: 30000, inc: 0.75, exp: 1.45, pop: 0.9, rep: 0.9, dem: 0.95 }
};
const DIFF = () => DIFFS[S && S.diff] || DIFFS.normal;
const START_YEAR = 2027;

// ---------------------------------------------------------------- data
const STYLE_COL = { "Trap": "#2a1f45", "Drill": "#3d1624", "Mélodique": "#123a35", "Boom bap": "#3a2a14", "Conscient": "#14283d", "Cloud": "#2a2340", "Rap-chanté": "#3d1a33", "Afro": "#3a2a10", "Hardcore": "#2c1414", "Old school": "#262626", "Hyperpop": "#3d1450", "Rage": "#401018", "Plugg": "#16304a" };
const ACTS = {
  studio: { n: "Studio", e: "🎙️", lbl: "En studio" },
  repos: { n: "Repos", e: "😴", lbl: "Au repos" },
  concert: { n: "Scène", e: "🎤", lbl: "En concert" },
  promo: { n: "Promo", e: "📱", lbl: "En promo" },
  libre: { n: "Libre", e: "🧢", lbl: "Quartier libre" }
};
const promoCost = (i, id) => Math.round(PROMOS[i].c * (0.5 + W(id).pop / 70) / 500) * 500;
const PROMOS = [
  { n: "Aucune", c: 0, m: 1, h: 0 },
  { n: "Réseaux", c: 4000, m: 1.1, h: 8 },
  { n: "Clip", c: 20000, m: 1.25, h: 15 },
  { n: "Campagne", c: 75000, m: 1.4, h: 24 },
  { n: "Massive", c: 220000, m: 1.6, h: 35 }
];
const TYPES = {
  single: { n: "Single", min: 1, max: 2, w: 1.6 },
  etb: { n: "Empty the bin", min: 2, max: 15, w: 0.8 },
  ep: { n: "EP", min: 4, max: 8, w: 2.6 },
  album: { n: "Album", min: 10, max: 18, w: 4.2 }
};
// Améliorations d'artiste (5 niveaux chacune, une par semaine et par artiste)
const UPGRADES = [
  { k: "plume", e: "✍️", n: "Atelier d'écriture", d: "+4 Plume par niveau", base: 12000 },
  { k: "hit", e: "🎶", n: "Coach vocal & topline", d: "+4 Hit par niveau", base: 12000 },
  { k: "team", e: "🎛️", n: "Beatmakers attitrés", d: "+3 qualité des sons, +10 % de sons en studio", base: 20000 },
  { k: "cardio", e: "💪", n: "Préparateur physique", d: "−12 % de fatigue, +5 de récupération au repos", base: 8000 },
  { k: "media", e: "📸", n: "Image & stylisme", d: "+15 % d'effet promo, +6 hype, +1 popularité", base: 10000 },
  { k: "mentor", e: "🧠", n: "Mentor", d: "+5 de potentiel max", base: 25000 }
];
const UP_MAX = 5;
const upLvl = (r, k) => (r.up && r.up[k]) || 0;
const upCost = (id, k, lvl) => { const u = UPGRADES.find(x => x.k === k); return Math.round(u.base * Math.pow(lvl + 1, 1.7) * (0.6 + W(id).pop / 100) / 500) * 500; };
const ovr = id => { const w = W(id); return Math.round(w.plume * 0.35 + w.hit * 0.35 + w.pop * 0.3); };
const fatigue = r => 1 - upLvl(r, "cardio") * 0.12;

// Singles : un type de sortie à part (un seul son, clip, push réseaux, chance de viral)
const CLIPS = [
  { n: "Pas de clip", c: 0, m: 1, h: 0 },
  { n: "Clip simple", c: 6000, m: 1.2, h: 6 },
  { n: "Gros clip", c: 35000, m: 1.5, h: 14 }
];
const PUSHES = [
  { n: "Aucun", c: 0, m: 1, h: 0, d: "" },
  { n: "TikTok", c: 5000, m: 1, h: 4, d: "Chance de buzz viral (×2,3)" },
  { n: "Playlists & radio", c: 20000, m: 1.3, h: 4, d: "Effet sûr : +30 % de streams" }
];
const viralChance = id => clamp(0.18 + W(id).hit / 400, 0.18, 0.45);
const TRACK_W = ["Nuit", "Bendo", "Zone", "Kichta", "Mélo", "Solo", "Vroum", "Paname", "Sans toi", "Tempête", "Rari", "Ciel", "Bimbo", "Loin", "Gang", "Miroir", "Flash", "Lumière", "Pétale", "Chrome", "Ice", "Sakura", "Matrix", "Drip", "Nuage", "Larmes", "Vibe", "Daron", "Tchoin", "Hors-série", "Comète", "Bolide", "Fantôme", "Néon", "Gelato", "Tunnel", "Cartel", "Salut", "Wesh", "Ninja",
  "Tokyo", "Medellín", "Dubaï", "Miami", "Los Santos", "Lamborghini", "Bugatti", "Rolex", "Patek", "Moncler", "Prada", "Gucci", "Balenciaga", "Purple", "Lean", "Xanax", "Molly", "Sprite", "Codéine", "Glock", "Kalash", "Mula", "Bénef", "Oseille", "Liasse", "Biff", "Tempo", "Bébé", "Chérie", "Mon amour", "Ma belle", "Habibi", "Mi amor", "Mamacita", "Papillon", "Hiboux", "Loups", "Corbeau", "Panthère", "Cobra", "Scorpion", "Shinigami", "Naruto", "Sasuke", "Goku", "Vegeta", "Zoro", "Itachi", "Madara", "Akatsuki", "Kakashi", "Hokage", "Bankai", "Saiyan", "Pokémon", "Mario Kart", "GTA", "Fortnite", "Matrix", "Neo", "Joker", "Batman", "Venom", "Thanos", "Wakanda", "Gotham", "Sablier", "Freestyle", "Intro", "Outro", "Interlude", "Booska", "Planète Rap", "Code Promo", "En boucle", "En bas d'chez moi", "J'ai mal", "Ça va aller", "Pas comme eux", "Toute la night", "Jusqu'au matin", "Dans la zone", "Sur la tête", "Validé", "Bénie", "Bling", "Twerk", "Pogo", "Jump", "Rage", "Plug", "Dodo", "Insomnie", "Sad boy", "Lonely", "Heartless", "Cold", "Frozen", "Ghost", "Demon", "Angel", "666", "777", "911", "4x4", "AMG", "RS6", "TMAX", "Cross", "Bécane", "Bolide allemand", "Gros bébé", "Petit frère", "Grand frère", "La mif", "Mama", "Papa", "Tonton", "Cousin", "Le S", "Le bloc", "Le hall", "Le four", "La cité", "Paname", "Marseille", "Le 93", "Le 91", "Le 13"];
const TRACK_SFX = [" #2", " Remix", " Freestyle", " Interlude", " (Intro)", " Part. II", " (Outro)", " Pt. 3", " (feat. ?)", " (Version longue)", " Sped Up", " Slowed", " 2025", " Bonus"];
function trackTitle() {
  const r = Math.random();
  let t = pickR(TRACK_W);
  if (r < 0.12) t = pickR(TRACK_W) + " " + pickR(TRACK_W);
  else if (r < 0.2) t = caps(t);
  else if (r < 0.26) t = t.toLowerCase();
  else if (r < 0.32) t = pickR(["Plus", "Pas", "Trop", "Jamais", "Toujours", "Encore", "Que"]) + " " + pickR(["d'amour", "de temps", "de love", "de regrets", "de sous", "la même", "comme avant", "pareil", "fort", "loin"]);
  if (Math.random() < 0.22) t += pickR(TRACK_SFX);
  return t;
}
// Empty the bin : sert de promo au prochain EP/album sorti dans les 12 semaines
const etbBoost = id => { const e = W(id).etb; return e && S.week - e.week <= 12 ? 1 + Math.min(0.3, 0.035 * e.n) : 1; };
const hasOut = r => r.rel.length > 0 || (r.singles && r.singles.length > 0);

// ---- Direction artistique
const THEMES = [
  { k: "street", n: "Street", e: "🏙️", styles: ["Trap", "Drill", "Hardcore"] },
  { k: "intro", n: "Introspectif", e: "🌙", styles: ["Conscient", "Cloud", "Boom bap", "Mélodique"] },
  { k: "club", n: "Festif / club", e: "🪩", styles: ["Afro", "Mélodique", "Rap-chanté"] },
  { k: "love", n: "Love", e: "💘", styles: ["Rap-chanté", "Mélodique", "Afro", "Cloud"] },
  { k: "ego", n: "Egotrip", e: "👑", styles: ["Trap", "Rage", "Plugg", "Drill", "Hardcore"] },
  { k: "concept", n: "Concept album", e: "📖", styles: ["Conscient", "Boom bap", "Cloud", "Old school"] },
  { k: "exp", n: "Expérimental", e: "🧪", styles: ["Hyperpop", "Rage", "Plugg", "Cloud"] }
];
const defTheme = style => (THEMES.find(t => t.styles[0] === style) || THEMES.find(t => t.styles.includes(style)) || THEMES[0]).k;
const OUTLETS = ["Rimes & Basses", "Le Mag du Bitume", "Haute Fréquence", "Zone Critique", "Le Carnet Rap"];
const pressQuote = n => n >= 8.5 ? "Un classique instantané." : n >= 7 ? "Solide, avec de vrais moments forts." : n >= 5.5 ? "Correct, mais sans surprise." : n >= 4 ? "Inégal, il manque une direction." : "Une vraie déception.";
// ---- Tournées
const VENUES = [
  { k: "bar", n: "Petite salle", cap: 300, cost: 2000, ticket: 20, tier: 0 },
  { k: "cigale", n: "La Cigale", cap: 1400, cost: 15000, ticket: 32, tier: 1 },
  { k: "olympia", n: "L'Olympia", cap: 2000, cost: 30000, ticket: 42, tier: 2 },
  { k: "zenith", n: "Zénith de Paris", cap: 6000, cost: 90000, ticket: 48, tier: 3 },
  { k: "bercy", n: "Accor Arena", cap: 20000, cost: 350000, ticket: 58, tier: 4 },
  { k: "sdf", n: "Stade de France", cap: 80000, cost: 1500000, ticket: 72, tier: 5 }
];
// ---- Beatmakers maison (fictifs)
const BEATS = [
  { k: "mosaik", n: "Mosaïk", e: "🎹", q: 3, sp: 0.1, sal: 5000, styles: ["Trap", "Drill", "Hardcore"] },
  { k: "oldsoul", n: "Old Soul", e: "📼", q: 4, sp: 0.05, sal: 8000, styles: ["Boom bap", "Conscient", "Old school"] },
  { k: "nuitfauve", n: "Nuit Fauve", e: "🌙", q: 4, sp: 0.08, sal: 9000, styles: ["Cloud", "Mélodique", "Rap-chanté"] },
  { k: "lazer", n: "Lazer 808", e: "⚡", q: 5, sp: 0.12, sal: 14000, styles: ["Rage", "Plugg", "Hyperpop"] },
  { k: "vortex", n: "Vortex Beatz", e: "🌀", q: 6, sp: 0.15, sal: 22000, styles: ["Afro", "Mélodique", "Trap"] }
];
const BEAT_MAX = 3;
const beatBonus = r => (S.empire && S.empire.beats || []).reduce((t, k) => { const b = BEATS.find(x => x.k === k); return t + (b ? b.q + (b.styles.includes(A(r.id).style) ? 3 : 0) : 0); }, 0);
const beatSpeed = () => (S.empire && S.empire.beats || []).reduce((t, k) => t + ((BEATS.find(x => x.k === k) || {}).sp || 0), 0);
const OWN_VENUE = { k: "own", n: "Ta salle", cap: 3000, cost: 0, ticket: 38, tier: 2 };
const venuesFor = () => (S.empire && S.empire.venue ? [OWN_VENUE] : []).concat(VENUES);
// ---- Organisateur de concerts
const ORGA = { cost: 120000, sal: 4000, rep: 15 };
const ORGA_EVERY = [[8, "8 sem."], [12, "3 mois"], [16, "4 mois"], [26, "6 mois"]];
const VSHORT = ["Petite salle", "Cigale", "Olympia", "Zénith", "Arena", "Stade"];
const orgaCfg = id => { const E = S.empire || {}; E.orgaCfg = E.orgaCfg || {}; return E.orgaCfg[id] || (E.orgaCfg[id] = { on: false, every: 12, max: 5 }); };
const lastShowOf = r => (r.showLog || []).slice(-1)[0] ?? -99;
function orgaPick(r, cfg) {
  const dem = showDemand(r.id), share = r.contract.d360 ? 0.55 : 0.4;
  let best = null;
  venuesFor().forEach(v => {
    if (v.tier > cfg.max) return;
    const cost = v.cost * DIFF().exp;
    if (cost > S.label.cash * 0.6) return;
    const fill = Math.min(1, dem / v.cap);
    if (fill < (v.tier === 0 ? 0.55 : 0.8)) return;
    const profit = v.cap * fill * v.ticket * share + (v.k === "own" ? v.cap * fill * v.ticket * 0.2 : 0) - cost;
    const score = profit + (fill >= 0.97 ? v.tier * 3000 : 0);
    if (profit > 0 && (!best || score > best.score)) best = { v, fill, profit, score };
  });
  return best;
}
// statut lisible pour l'écran de l'organisateur
function orgaStatus(r, cfg) {
  if (r.show) return `🎟️ ${venuesFor().find(v => v.k === r.show.venue).n} · ${dateLbl(r.show.week)}${r.show.auto ? "" : " (réservé par toi)"}`;
  if (!cfg.on) return "En pause";
  const wait = Math.max(4 - (S.week - lastShowOf(r)), cfg.every - 4 - (S.week - lastShowOf(r)));
  if (wait > 0) return `⏳ Prochaine réservation dans ${wait} sem.`;
  if (r.forced || r.energy < 35) return "😮‍💨 Attend que l'artiste reprenne de l'énergie";
  if (r.contract.end - S.week <= 6) return "📜 Contrat bientôt fini : pas de réservation";
  const b = orgaPick(r, cfg);
  return b ? `✅ Réservera ${b.v.n} (~${Math.round(b.fill * 100)} %)` : "🔍 Aucune salle rentable pour l'instant";
}
function orgaTick() {
  const E = S.empire; if (!E || !E.orga) return;
  S.roster.forEach(r => {
    const cfg = orgaCfg(r.id);
    if (!cfg.on || r.show || r.forced || r.energy < 35 || r.contract.end - S.week <= 6) return;
    const last = lastShowOf(r);
    if (S.week - last < 4 || S.week + 4 - last < cfg.every) return;
    const b = orgaPick(r, cfg); if (!b) return;
    bookShow(r.id, b.v.k);
    if (r.show) { r.show.auto = true; E.orgaBooked = (E.orgaBooked || 0) + 1; }
  });
}
function orgaHtml() {
  const E = S.empire || {};
  if (!E.orga) {
    const ok = S.label.rep >= ORGA.rep && S.label.cash >= ORGA.cost;
    return `${S.roster.length ? momentHtml({ id: S.roster[0].id, kind: "stadium", tone: "acc", badge: "🗓️ Amélioration", title: "Organisateur de concerts" }) : `<h2>🗓️ Organisateur de concerts</h2>`}
      <div class="card"><p style="margin:0">Il réserve les concerts de tes artistes à ta place, <b>au rythme que tu choisis</b> et <b>pour les artistes que tu décides</b>.</p>
      <ul class="olist"><li>Il choisit la salle la plus rentable qu'il peut remplir à au moins 80 %.</li><li>Tu fixes la salle maximum pour chaque artiste.</li><li>Il ne programme pas un artiste épuisé ou en fin de contrat.</li><li>Les concerts sans surprise sont résumés dans une notification.</li></ul>
      <div class="flex between mt8"><span class="muted">Embauche</span><b class="num">${fmtE(ORGA.cost)}</b></div><div class="flex between mt8"><span class="muted">Salaire</span><b class="num">${fmtE(ORGA.sal)}/sem</b></div>${S.label.rep < ORGA.rep ? `<div class="flex between mt8"><span class="muted">Réputation requise</span><b class="num down">${ORGA.rep}</b></div>` : ""}</div>
      <button class="btn pri block mt12" data-act="orgahire" ${ok ? "" : "disabled"}>Embaucher · ${fmtE(ORGA.cost)}</button>`;
  }
  const on = S.roster.filter(r => orgaCfg(r.id).on).length;
  return `<h2>🗓️ Organisateur</h2><p class="muted" style="margin:0">${on ? `Il gère les concerts de ${on} artiste${on > 1 ? "s" : ""}.` : "Active-le pour les artistes de ton choix."} ${E.orgaBooked ? `${E.orgaBooked} concert(s) réservé(s) jusqu'ici.` : ""} Salaire ${fmtE(ORGA.sal)}/sem.</p>
    ${S.roster.map(r => { const c = orgaCfg(r.id); return `<div class="card orgac ${c.on ? "on" : ""} mt12">
      <div class="flex between" style="gap:10px">${portrait(r.id)}<div style="flex:1;min-width:0"><b>${esc(A(r.id).name)}</b><small class="muted" style="display:block;font-size:12px">${orgaStatus(r, c)}</small></div><button class="tg ${c.on ? "on" : ""}" data-act="orgaon" data-id="${r.id}" aria-label="Activer"></button></div>
      ${c.on ? `<div class="olbl">Rythme : un concert toutes les…</div><div class="chips wrapchips">${ORGA_EVERY.map(([n, l]) => `<button class="chip ${c.every === n ? "on" : ""}" data-act="orgaevery" data-id="${r.id}" data-v="${n}">${l}</button>`).join("")}</div>
      <div class="olbl">Salle maximum</div><div class="chips wrapchips">${VSHORT.map((l, i) => `<button class="chip ${c.max === i ? "on" : ""}" data-act="orgamax" data-id="${r.id}" data-v="${i}">${l}</button>`).join("")}</div>` : ""}
    </div>`; }).join("") || `<div class="empty">Aucun artiste signé.</div>`}
    <button class="btn danger block mt16" data-act="orgafire">Licencier l'organisateur</button>`;
}
const EMPIRE = { venue: 2500000, venueRep: 35, festival: 1200000, festivalRep: 50, festivalYear: 400000 };

// ---- Médias
const MEDIAS = [
  { k: "twitch", e: "🎮", n: "Live Twitch", c: 0, en: 4, min: 0, stat: "envie", d: "Gratuit, petit public fidèle" },
  { k: "booska", e: "🎤", n: "Freestyle Booska-P", c: 2000, en: 8, min: 15, stat: "plume", d: "Tout repose sur la plume" },
  { k: "interview", e: "🎧", n: "Interview longue", c: 1000, en: 6, min: 20, stat: "calme", d: "Bon pour l'image, risqué si gros ego" },
  { k: "planete", e: "📻", n: "Planète Rap", c: 3000, en: 10, min: 35, stat: "hit", d: "Une semaine de radio, gros public" },
  { k: "session", e: "📹", n: "Session live filmée", c: 15000, en: 8, min: 25, stat: "hit", d: "Un live qui peut tourner partout" },
  { k: "tv", e: "📺", n: "Plateau télé", c: 5000, en: 8, min: 40, stat: "mix", d: "Énorme exposition, gros risque" }
];
// ---- Cadeaux
const GIFTS = [
  { k: "console", e: "🎮", n: "Console + jeux", c: 800, m: 3 },
  { k: "sneakers", e: "👟", n: "Paire rare", c: 1500, m: 4 },
  { k: "mama", e: "💐", n: "Cadeau pour sa mère", c: 3000, m: 8, loyal: 12 },
  { k: "chain", e: "⛓️", n: "Chaîne en or", c: 12000, m: 10, lux: 1 },
  { k: "trip", e: "🏝️", n: "Vacances à Dubaï", c: 15000, m: 12, energy: 40 },
  { k: "watch", e: "⌚", n: "Montre de luxe", c: 40000, m: 16, lux: 1 },
  { k: "homestudio", e: "🎛️", n: "Home studio", c: 60000, m: 12, home: 1 },
  { k: "car", e: "🏎️", n: "Voiture de sport", c: 150000, m: 26, lux: 1 }
];

const STUDIO = [
  { n: "Home studio", fee: 600, q: 0, cost: 0, ups: 1 },
  { n: "Studio Pro", fee: 3500, q: 6, cost: 120000, ups: 2 },
  { n: "Studio Légende", fee: 8000, q: 12, cost: 500000, ups: 3 }
];
// améliorations d'artiste possibles par semaine (selon le studio)
const upPerWeek = () => (STUDIO[S.label.studio] || STUDIO[0]).ups;
const upUsed = r => r.upWeek === S.week ? (r.upN || 1) : 0;
// ---- Générateur de titres d'albums / EP, dans le style des vraies sorties rap FR
const T_MONO = ["Destin", "Bitume", "Couronne", "Mirage", "Sablier", "Capitale", "Vertige", "Empire", "Odyssée", "Éclipse", "Gravité", "Ascension", "Équinoxe", "Mélancolie", "Fièvre", "Survie", "Horizon", "Électrochoc", "Paradoxe", "Prophétie", "Dynastie", "Monarchie", "Anomalie", "Genèse", "Exode", "Nébuleuse", "Labyrinthe", "Requiem", "Utopie", "Dystopie", "Ivresse", "Insomnie", "Catharsis", "Euphorie", "Chimère", "Amnésie", "Héritage", "Renaissance", "Sanctuaire", "Purgatoire", "Inferno", "Mausolée", "Abysse", "Ombre", "Totem", "Spectre", "Vestige", "Crépuscule", "Zénith", "Apogée"];
const T_LAT = ["Nemesis", "Ultima", "Genesis", "Exodus", "Mortem", "Veritas", "Imperium", "Omega", "Aeternum", "Nocturne", "Infinity", "Solaris", "Valhalla", "Tenebris", "Lux", "Vendetta", "Fortuna", "Tempus", "Carnaval", "Mafioso", "Bandolero", "Vida Loca", "Fuego", "Plata", "Dolce Vita", "Kamikaze", "Shinobi", "Ronin", "Akira", "Tokyo Drift", "Neo", "Cyber", "Matrix", "Chrome", "Overdrive", "Afterlife", "Blackout", "Nightcall", "Lowkey", "Highway", "Midnight", "Starboy", "Lost Boy", "Heartbreak", "Paranoia", "Nostalgia", "Dopamine", "Adrénaline", "Kryptonite", "Purple Rain"];
const T_ART = ["La Nuit", "Le Bruit", "Les Étoiles", "Le Silence", "La Rue", "Le Ciel", "La Zone", "Les Ombres", "Le Temps", "La Fumée", "Le Sang", "La Pluie", "Les Lumières", "Le Vide", "L'Envers", "La Chute", "Le Bloc", "La Mif", "Le Trône", "La Couronne"];
const T_ART2 = ["du Bendo", "d'en bas", "du Nord", "du Sud", "des Anges", "des Rois", "de la Ville", "du Quartier", "sans fin", "d'après", "du Destin", "de minuit", "du Ghetto", "de l'Ouest", "des Loups", "du Béton", "d'Hiver", "de Paname", "des Damnés", "du Diable"];
const T_PHRASE = ["Comme d'habitude", "Rien à perdre", "Pas le temps", "Tout pour la mif", "Jamais deux sans trois", "Loin d'ici", "Avant l'aube", "Après la pluie", "Sous les néons", "Entre deux mondes", "Sans filtre", "Hors catégorie", "Plus jamais pareil", "Rien n'a changé", "Tout est écrit", "Au-delà du réel", "Toujours debout", "Pas d'regrets", "Ni vu ni connu", "Dernier round", "Jusqu'au bout", "En apesanteur", "Mode avion", "Mode survie", "Ça va aller", "Plus haut que le ciel", "Fils de la rue", "Enfant du béton", "Né pour briller", "Vivre ou mourir"];
const T_NUM = ["1997", "2001", "2003", "94", "93 Empire", "Code 91", "Zone 13", "140 BPM", "4h44", "00h00", "Bloc 7", "Bât. B", "RER D", "A86", "Ligne 13", "Tour 23", "Km 0", "99 problèmes", "24/7", "360°"];
const T_SUFX = [" Vol. 1", " Vol. 2", " Vol. 3", " II", " III", " Deluxe", " (Réédition)", " Saison 2", " Chapitre I", " Chapitre II", " Part. 1", " Part. 2", " 2.0", " Prequel", " Reloaded", " — Côté obscur", " — L'épilogue", ": la suite"];
const acronym = () => Array.from({ length: ri(3, 5) }, () => pickR("ABCDEFGHIJKLMNOPRSTVXZ".split(""))).join(".");
const caps = s => s.toUpperCase();
function newTitle() {
  const r = Math.random();
  let t;
  if (r < 0.14) t = pickR(T_MONO);
  else if (r < 0.26) t = pickR(T_LAT);
  else if (r < 0.34) t = caps(pickR(Math.random() < 0.5 ? T_MONO : T_LAT));
  else if (r < 0.42) t = acronym();
  else if (r < 0.55) t = pickR(T_ART) + " " + pickR(T_ART2);
  else if (r < 0.68) t = pickR(T_PHRASE);
  else if (r < 0.76) t = pickR(T_NUM);
  else if (r < 0.84) t = pickR(["Deux", "Trois", "Mille", "Cent", "Zéro"]) + " " + pickR(["frères", "mondes", "vies", "visages", "saisons", "étoiles", "nuits", "raisons", "fantômes", "rêves"]);
  else if (r < 0.92) t = pickR(["Mode", "Projet", "Opération", "Dossier", "Code", "Section", "Fréquence"]) + " " + pickR(["Akimbo", "Noir", "Fantôme", "Ultra", "Zéro", "Omega", "Delta", "Cobra", "Phoenix", "Minuit", "Kamikaze", "Diamant", "Requiem", "Shadow", "Vortex"]);
  else t = pickR(T_LAT) + " " + pickR(["x", "&", "//"]) + " " + pickR(T_MONO);
  if (Math.random() < 0.22) t += pickR(T_SUFX);
  return t;
}
const genLabel = d => d < 2000 ? "Légende" : d < 2010 ? "Années 2000" : d < 2018 ? "Années 2010" : "Nouvelle école";

const DB = {};
function parseRaw() {
  (window.RAPPERS_RAW || []).forEach(line => {
    const [name, debut, city, style, pop, plume, hit, projects, envie, ego, look] = line.split("|");
    const id = slug(name);
    if (DB[id]) return;
    // Rythme = moyenne de projets sortis par an depuis le début de carrière
    const rate = Math.max(0.05, Math.round(+projects / Math.max(1, 2026 - +debut) * 100) / 100);
    DB[id] = { id, name, debut: +debut, city, style, basePop: +pop, plume: +plume, hit: +hit, rate, projects: +projects, envie: +envie, ego: +ego, look: look || "", real: true, prom: (window.PROMETTEURS || []).includes(id) };
  });
}
parseRaw();

// Talents fictifs
const FN = ["Kenzo", "Nesko", "Zayn", "Saïko", "Rami", "Yanis", "Moussa", "Ilan", "Wassim", "Tony", "Bakary", "Sékou", "Naël", "Amine", "Lenny", "Djibril", "Ryad", "Elio", "Mehdi", "Issa", "Soan", "Malik", "Inès", "Maya", "Lina", "Nora", "Kenza", "Yasmine", "Oumar", "Teddy", "Wally", "Jordy", "Kaïs", "Sami", "Noé", "Rayan", "Aïcha", "Sofia", "Milo", "Enzo",
  "Sacha", "Nassim", "Ibra", "Lassana", "Mamadou", "Yacine", "Bilal", "Hamid", "Ziggy", "Jaden", "Kylian", "Nolan", "Timéo", "Akim", "Omar", "Souleymane", "Ismaël", "Ali", "Kader", "Djaz", "Luka", "Nino", "Valentin", "Léo", "Hugo", "Aaron", "Mathis", "Liam", "Kenji", "Tao", "Shay", "Lyna", "Jade", "Imane", "Myriam", "Selma", "Zoé"];
const NICK = ["Sanji", "Zoro", "Kaizen", "Shinra", "Kurama", "Rengoku", "Itachi", "Madara", "Ryuk", "Gojo", "Nami", "Kenpachi", "Byakuya", "Akaza", "Senku", "Light", "Vash", "Spike", "Jinx", "Vi", "Ekko", "Kayn", "Yasuo", "Akali", "Sion", "Vex", "Nyx", "Hades", "Ares", "Kronos", "Orion", "Zephyr", "Phoenix", "Corvo", "Raven", "Ghost", "Shadow", "Venom", "Blade", "Reaper", "Saint", "Prince", "Roi", "Lion", "Loup", "Tigre", "Cobra", "Gecko", "Moustique", "Fennec", "Pharaon", "Sultan", "Shogun", "Ronin", "Samouraï", "Kami", "Yokai", "Oni", "Neko", "Kitsune"];
const SUF = ["", "", "", " La Menace", " Mula", " Cash", " Lux", " Noir", " Nova", " Saphir", " 404", " Blanco", " Zéro", " Kaïra", " du Sud", " Vibes", " Prime", " le Sauvage", " Sensei", " Baby", " Boy", " Kid", " Jr", " 2x", " 9.3"];
const PRE = ["", "", "", "", "Lil ", "Young ", "Big ", "MC ", "Petit ", "Jeune ", "Bloody", "Yung ", "Saint ", "King ", "Don "];
const leet = w => w.replace(/a/i, m => Math.random() < 0.5 ? "4" : m).replace(/e/i, m => Math.random() < 0.4 ? "3" : m).replace(/i/i, m => Math.random() < 0.4 ? "1" : m).replace(/o/i, m => Math.random() < 0.4 ? "0" : m);
const FCITIES = ["Marseille", "Lyon", "Lille", "Toulouse", "Bordeaux", "Nantes", "Nice", "Montpellier", "Strasbourg", "Rennes", "Saint-Denis", "Évry", "Sarcelles", "Grigny", "Le Havre", "Reims", "Rouen", "Grenoble", "Clermont", "Nîmes"];
const FSTYLES = ["Trap", "Drill", "Mélodique", "Boom bap", "Conscient", "Cloud", "Rap-chanté", "Afro", "Hyperpop", "Rage", "Plugg"];
function rookieName() {
  const r = Math.random(), fn = pickR(FN), nk = pickR(NICK);
  if (r < 0.2) return (pickR(PRE) + fn + pickR(SUF)).trim();
  if (r < 0.32) return pickR(["Bloody", "Lil ", "Young ", "Jeune ", "Saint ", "Yung "]) + nk;
  if (r < 0.44) return leet(fn.toLowerCase()) + pickR(["", "", "01", "23", "77", "93", "91", "13", "06", "x"]);
  if (r < 0.54) return pickR(["", "", ""]) + ri(2, 99) + fn.toLowerCase().slice(0, ri(3, 5)) + pickR(["y", "ky", "o", "a", ""]);
  if (r < 0.64) return fn.charAt(0) + ri(2, 9) + fn.slice(1, 3).toLowerCase() + pickR(["l", "n", "s", "x", ""]);
  if (r < 0.74) return nk + " " + pickR(["Gang", "Mafia", "2x", "Baby", "Kid", "Sensei", "Prime", "Le Sauvage", "La Menace"]);
  if (r < 0.84) return pickR(["Lek", "Gem", "Dja", "Zak", "Sky", "Nek", "Yko", "Kay", "Rak", "Vex", "Sos", "Lyz", "Mok"]) + pickR(["chan", "roz", "ky", "zo", "lia", "neo", "ra", "x", "mo", "ji", "ko"]);
  if (r < 0.92) return fn + " " + nk;
  return pickR(["Au", "Bo", "Ka", "Mi", "Le", "Sa", "Zé"]) + pickR(["pinard", "zinho", "balou", "chito", "fedo", "mbappé", "ricco", "carlo"]);
}
function makeRookie(opts = {}) {
  let name, tries = 0;
  do { name = rookieName(); tries++; }
  while ((DB[slug(name)] || (S && S.gen.some(g => g.name === name))) && tries < 60);
  const female = ["Inès", "Maya", "Lina", "Nora", "Kenza", "Yasmine", "Aïcha", "Sofia", "Lyna", "Jade", "Imane", "Myriam", "Selma", "Zoé", "Nami", "Jinx", "Vi", "Akali"].some(f => name.includes(f));
  const yr = S ? curYear() : START_YEAR;
  const pot = opts.pot || ri(55, 96);
  const plume = opts.plume || ri(32, 62), hit = opts.hit || ri(32, 66);
  const d = {
    id: "g" + Math.random().toString(36).slice(2, 8), name, debut: yr, city: pickR(FCITIES), style: pickR(FSTYLES),
    basePop: opts.pop || ri(3, 16), plume, hit, rate: +(rnd(0.6, 1.6)).toFixed(1), envie: ri(60, 98), ego: ri(15, 55),
    look: female ? "f" : "", real: false, pot
  };
  return d;
}

// ---------------------------------------------------------------- state
let S = null;
const curYear = () => START_YEAR + Math.floor(S.week / 52);
const curWk = () => (S.week % 52) + 1;
const dateLbl = (w = S.week) => `S${(w % 52) + 1} · ${START_YEAR + Math.floor(w / 52)}`;

function resetGen() { Object.keys(DB).forEach(k => { if (!DB[k].real) delete DB[k]; }); }
function newGame(labelName, diff) {
  resetGen();
  const cash = (DIFFS[diff] || DIFFS.normal).cash;
  S = {
    v: 1, week: 0, diff,
    label: { name: labelName || "Mon Label", cash, rep: 8, studio: 0 },
    w: {}, gen: [], roster: [], releases: [], npc: [], news: [], cashHist: [cash],
    lastIncome: 0, lastCost: 0, stats: { releases: 0, certs: 0, n1: 0, bestRank: 999, totalSales: 0 },
    objectives: {}, ach: {}, yearStats: {}, yearBest: null, palmares: [],
    settings: { realistic: true }, tut: { step: 0, done: false }, ranks: {}, prevRanks: {}, scoutRefresh: 0
  };
  for (let i = 0; i < 10; i++) addGen(makeRookie());
  Object.values(DB).forEach(initWorld);
  // Premier artiste offert
  const first = makeRookie({ pop: 12, pot: 86, plume: 52, hit: 58 });
  first.rate = 1.2; first.envie = 88; first.ego = 30;
  addGen(first); initWorld(first);
  signArtist(first.id, { years: 2, royalty: 15, advance: 0 }, true);
  const ra = rosterOf(first.id);
  ra.tracks = [mkTrack(first.id, 58), mkTrack(first.id, 54)];
  initRivals();
  news("🏷️", `${S.label.name} est né. ${first.name} est ta première signature.`);
  computeRanks(); computeRanks();
  S.popYear = {}; Object.keys(S.w).forEach(x => S.popYear[x] = S.w[x].pop);
  save();
}
function addGen(d) { S.gen.push(d); DB[d.id] = d; }
const PROM_TAG = '<span class="tag prom">🌟 Prometteur</span>';
function initWorld(d) {
  if (S.w[d.id]) {
    // artiste prometteur : potentiel +6 (appliqué une seule fois, même sur une ancienne sauvegarde)
    if (d.prom && !S.w[d.id].promB) { S.w[d.id].pot = clamp(S.w[d.id].pot + 6, 0, 99); S.w[d.id].promB = 1; }
    return;
  }
  S.w[d.id] = { pop: d.basePop, hype: ri(10, 40), mom: 0, plume: d.plume, hit: d.hit, pot: clamp((d.pot || clamp(Math.max(d.plume, d.hit) + ri(2, 10), 0, 99)) + (d.prom ? 6 : 0), 0, 99), promB: d.prom ? 1 : 0, cool: 0, lastRel: -99, owner: null };
}
// Artiste introuvable (retiré de la base) : on affiche un remplaçant au lieu de planter
const GHOSTS = {};
const A = id => DB[id] || GHOSTS[id] || (GHOSTS[id] = { id, name: "Artiste retiré", debut: 2020, city: "—", style: "Trap", basePop: 10, plume: 40, hit: 40, rate: 0.5, envie: 50, ego: 40, look: "", real: true, ghost: true });
const W = id => S.w[id];
const rosterOf = id => S.roster.find(r => r.id === id);

const metaOf = st => ({ label: st.label.name, week: st.week, cash: Math.round(st.label.cash), rep: Math.round(st.label.rep), best: st.stats.bestRank, roster: st.roster.length, diff: st.diff, ts: Date.now() });
function save() {
  if (!S) return;
  try {
    localStorage.setItem(slotKey(SLOT), JSON.stringify(S));
    localStorage.setItem(metaKey(SLOT), JSON.stringify(metaOf(S)));
    localStorage.setItem("rapmanager:lastslot", SLOT);
  } catch (e) {}
}
function slotMeta(n) {
  try {
    const raw = localStorage.getItem(slotKey(n)); if (!raw) return null;
    const m = localStorage.getItem(metaKey(n)); if (m) return JSON.parse(m);
    return metaOf(JSON.parse(raw));
  } catch (e) { return null; }
}
function load(n = SLOT) {
  try {
    const raw = localStorage.getItem(slotKey(n)); if (!raw) return false;
    resetGen();
    S = JSON.parse(raw); SLOT = n;
    S.gen.forEach(g => DB[g.id] = g);
    cleanSave();
    Object.values(DB).forEach(initWorld);
    migrate();
    try { localStorage.setItem("rapmanager:lastslot", SLOT); } catch (e) {}
    return true;
  } catch (e) { return false; }
}
// mises à jour d'une ancienne sauvegarde
function migrate() {
  if (!S.labels) initRivals();
  S.roster.forEach(r => { if (r.loyalty === undefined) r.loyalty = 50; });
  S.stats.venues = S.stats.venues || {};
}

// Nettoie une sauvegarde des artistes qui n'existent plus dans la base
function cleanSave() {
  const ok = id => !!DB[id];
  Object.keys(S.w || {}).forEach(id => { if (!ok(id)) delete S.w[id]; });
  S.roster = (S.roster || []).filter(r => ok(r.id));
  S.npc = (S.npc || []).filter(r => ok(r.aid) && (!r.feat || ok(r.feat)));
  (S.releases || []).forEach(r => { if (r.feat && !ok(r.feat)) r.feat = null; });
  Object.keys(S.yearStats || {}).forEach(id => { if (!ok(id)) delete S.yearStats[id]; });
  (S.palmares || []).forEach(p => { p.top = (p.top || []).filter(ok); if (p.mine && !ok(p.mine)) p.mine = null; if (p.riser && !ok(p.riser[0])) p.riser = null; if (p.faller && !ok(p.faller[0])) p.faller = null; });
  if (S.yearBest && !ok(S.yearBest.aid)) S.yearBest = null;
  if (S.rankList) S.rankList = S.rankList.filter(ok);
  ["ranks", "prevRanks", "popYear"].forEach(k => { if (S[k]) Object.keys(S[k]).forEach(id => { if (!ok(id)) delete S[k][id]; }); });
  if (S.everSigned) S.everSigned = S.everSigned.filter(ok);
}

// ---------------------------------------------------------------- labels rivaux
const RIVALS = [
  { id: "r1", name: "Nuit Blanche Records", col: "#5aa8ff" },
  { id: "r2", name: "Bitume Music", col: "#ff8a3d" },
  { id: "r3", name: "Kaïra Corp", col: "#2ee6a6" },
  { id: "r4", name: "Diamant Noir Musique", col: "#c9ccd3" },
  { id: "r5", name: "Sablier Prod", col: "#ffc94d" }
];
const labelOf = owner => (S.labels || []).find(l => l.id === owner);
const ownerName = owner => owner === "me" ? S.label.name : owner && labelOf(owner) ? labelOf(owner).name : null;
function initRivals() {
  S.labels = RIVALS.map(l => Object.assign({}, l, { rep: ri(35, 75) }));
  const pool = Object.keys(S.w).filter(id => S.w[id].owner == null && DB[id] && DB[id].real && S.w[id].pop >= 25 && S.w[id].pop <= 88);
  pool.sort(() => Math.random() - 0.5);
  S.labels.forEach((l, i) => pool.slice(i * 7, i * 7 + 7).forEach(id => { S.w[id].owner = l.id; S.w[id].cEnd = S.week + ri(20, 160); }));
}
function calendarTick() {
  S.cal = (S.cal || []).filter(c => c.week >= S.week - 1);
  // les labels rivaux annoncent leurs gros albums quelques semaines à l'avance
  if (S.labels && S.cal.filter(c => c.week > S.week).length < 3 && Math.random() < 0.12) {
    const l = pickR(S.labels);
    const ids = Object.keys(S.w).filter(id => S.w[id].owner === l.id && S.w[id].pop >= 50 && DB[id] && !S.cal.some(c => c.aid === id)).sort((x, y) => S.w[y].pop - S.w[x].pop);
    if (ids.length) {
      const aid = ids[Math.floor(Math.random() * Math.min(3, ids.length))];
      const c = { id: Math.random().toString(36).slice(2, 8), lab: l.id, aid, title: newTitle(), week: S.week + ri(5, 12) };
      S.cal.push(c);
      news("📣", `${l.name} annonce l'album de ${A(aid).name}, « ${c.title} », pour ${dateLbl(c.week)}.`);
    }
  }
  // les sorties annoncées tombent
  S.cal.filter(c => c.week === S.week && !c.done).forEach(c => {
    c.done = true; const w = W(c.aid); if (!w || !DB[c.aid]) return;
    const rel = createRelease({ owner: "npc", aid: c.aid, type: "album", q: clamp((w.plume + w.hit) / 2 + 8 + rnd(-6, 6), 30, 99), promo: 4, title: c.title, extra: 1.15 });
    rel.lab = c.lab; rel.atk = true; S.npc.push(rel);
    news("💥", `« ${c.title} » de ${A(c.aid).name} (${labelOf(c.lab) ? labelOf(c.lab).name : "label rival"}) sort aujourd'hui.`);
  });
  // tes sorties programmées
  const due = (S.planned || []).filter(x => x.week <= S.week);
  S.planned = (S.planned || []).filter(x => x.week > S.week);
  due.forEach(performRelease);
}
function rivalsTick() {
  if (!S.labels) return;
  Object.keys(S.w).forEach(id => {
    const w = S.w[id];
    if (!w.owner || w.owner === "me" || !DB[id]) return;
    if ((w.cEnd || 0) <= S.week) {
      if (Math.random() < 0.55) w.cEnd = S.week + ri(52, 156);
      else { const l = labelOf(w.owner); w.owner = null; if (w.pop >= 50 && l) news("🔓", `${A(id).name} quitte ${l.name} : il est libre au Mercato.`); }
    }
  });
  S.labels.forEach(l => {
    const mine = Object.keys(S.w).filter(id => S.w[id].owner === l.id);
    if (mine.length < 12 && Math.random() < 0.07) {
      const cands = Object.keys(S.w).filter(id => S.w[id].owner == null && DB[id] && S.w[id].pop <= l.rep + 20 && S.w[id].pop >= 8)
        .sort((x, y) => (S.w[y].pop + S.w[y].pot * 0.3 + S.w[y].hype * 0.2) - (S.w[x].pop + S.w[x].pot * 0.3 + S.w[x].hype * 0.2)).slice(0, 6);
      if (cands.length) {
        const id = pickR(cands); S.w[id].owner = l.id; S.w[id].cEnd = S.week + ri(78, 208);
        if (S.w[id].pop >= 35) news("🏷️", `${A(id).name} signe chez ${l.name}.`);
      }
    }
    if (mine.length) {
      const top = mine.map(id => S.w[id].pop).sort((a, b) => b - a).slice(0, 5);
      const target = top.reduce((a, b) => a + b, 0) / top.length;
      l.rep = clamp(l.rep + (target - l.rep) * 0.01, 10, 95);
    }
  });
}
// prix : un artiste sous contrat chez un rival se rachète plus cher
const buyout = id => { const w = W(id); return w.owner && w.owner !== "me" ? 1.7 : 1; };
const priceFor = id => Math.round(price(id) * buyout(id) / 500) * 500;

function news(icon, text) { S.news.unshift({ i: icon, t: text, w: S.week }); S.news = S.news.slice(0, 40); }

// ---------------------------------------------------------------- économie
const price = id => { const a = A(id), w = W(id); return Math.round((2000 + 4200000 * Math.pow(w.pop / 100, 3.3) * (0.75 + a.ego / 200)) / 500) * 500; };
const royaltyDemand = id => { const a = A(id), w = W(id); return Math.round(10 + w.pop * 0.25 + a.ego * 0.08); };
const repNeeded = id => Math.max(0, Math.round(W(id).pop - 22));
const maxProj = id => Math.max(1, Math.round(A(id).rate * 1.3 + 0.4));

function acceptChance(id, off) {
  const a = A(id), w = W(id);
  const rA = off.advance / Math.max(1, priceFor(id));
  const rR = off.royalty / royaltyDemand(id);
  let s = 0.55 * Math.min(rA, 1.8) + 0.45 * Math.min(rR, 1.6) + (S.label.rep - w.pop) / 220 - (off.years - 2) * 0.03 * (a.ego / 50);
  if (S.label.rep < repNeeded(id)) s -= 0.6;
  if (w.owner && w.owner !== "me") s -= 0.1;
  if (off.rival && off.advance < off.rival.bid) s -= 0.45;
  if (off.albums !== undefined) s -= Math.max(0, off.albums - 2) * 0.06 * (a.ego / 50) - (off.albums === 0 ? 0.04 : 0);
  if (off.d360) s -= 0.15;
  if (off.clause !== undefined) s -= (off.clause - 1) * 0.04;
  return clamp((s - 0.72) / 0.36, 0, 0.97);
}

function signArtist(id, off, free) {
  const w = W(id);
  const from = w.owner && w.owner !== "me" ? labelOf(w.owner) : null;
  if (from && !free) news("🔁", `${A(id).name} quitte ${from.name} pour rejoindre ${S.label.name}.`);
  S.everSigned = S.everSigned || []; if (!S.everSigned.includes(id)) S.everSigned.push(id);
  w.owner = "me";
  if (!free) { S.label.cash -= off.advance; S.label.rep = clamp(S.label.rep + w.pop / 70, 0, 100); }
  S.roster.push({
    id, energy: 90, morale: 75, act: "studio", tracks: [], auto: false,
    lim: { minEnergy: 25, maxYear: maxProj(id), stock: 12 },
    contract: { start: S.week, end: S.week + off.years * 52, royalty: off.royalty, advance: off.advance, albums: off.albums || 0, delivered: 0, d360: !!off.d360, clause: off.clause ? Math.round(price(id) * off.clause / 500) * 500 : 0 },
    rel: [], lowMoraleWk: 0, forced: 0, idle: 0, xpPlume: 0, up: {}, upWeek: -1, loyalty: 50
  });
}

function mkTrack(id, q) { return { q: Math.round(q), id: Math.random().toString(36).slice(2, 7), t: trackTitle() }; }
const tTitle = t => t.t || (t.t = trackTitle());

function trackQuality(r) {
  const a = A(r.id), w = W(r.id);
  const base = w.plume * 0.5 + w.hit * 0.5;
  return clamp(base * (0.78 + 0.3 * r.morale / 100) + STUDIO[S.label.studio].q + upLvl(r, "team") * 3 + beatBonus(r) + rnd(-12, 12) - (r.energy < 25 ? 8 : 0), 8, 100);
}

function projBase(pop) { return 70000 * Math.pow(pop / 100, 3.2) + 600; }
function singleBase(pop) { return 5500000 * Math.pow(pop / 100, 2.4) + 25000; }
const qMult = q => 0.45 + Math.pow(q / 100, 1.5) * 1.1;

function createRelease({ owner, aid, type, q, promo = 0, feat = null, title, extra = 1, hypeBonus = 0 }) {
  const w = W(aid);
  const p = PROMOS[promo];
  let pop = w.pop;
  if (feat) pop = Math.min(100, pop + W(feat).pop * 0.18);
  const hM = 0.75 + w.hype / 100 * 0.6;
  const sLike = type === "single" || type === "etb";
  const fatigue = sLike ? ((S.week - (w.lastSingle ?? -99)) < 3 ? 0.7 : 1) : ((S.week - w.lastRel) < 6 ? 0.75 : 1);
  let clashRel = null;
  if (!sLike) clashRel = S.releases.concat(S.npc).find(x => x.week === S.week && x.unit === "eq" && x.owner !== owner && x.aid !== aid && W(x.aid) && W(x.aid).pop >= w.pop * 0.75 && W(x.aid).pop >= 45);
  const mult = qMult(q) * hM * p.m * fatigue * extra * rnd(0.82, 1.2) * (clashRel ? 0.8 : 1);
  let first, unit;
  if (sLike) { first = singleBase(pop) * mult * (type === "etb" ? 0.32 : 1); unit = "streams"; }
  else { first = projBase(pop) * mult * (type === "ep" ? 0.38 : 1); unit = "eq"; }
  const baseline = sLike ? singleBase(w.pop) * (type === "etb" ? 0.32 : 1) : projBase(w.pop) * (type === "ep" ? 0.38 : 1);
  const perf = first / baseline;
  const rel = { id: Math.random().toString(36).slice(2, 9), owner, aid, type, q: Math.round(q), title: title || (type === "single" ? trackTitle() : newTitle()), week: S.week, cur: first, total: 0, age: 0, cert: 0, feat, promo, alive: true, unit, perf: +perf.toFixed(2), peak: 99 };
  rel.hypeAt = Math.round(w.hype); rel.fatigued = fatigue < 1;
  if (clashRel) { rel.clash = { title: clashRel.title, aid: clashRel.aid }; clashRel.cur *= 0.85; clashRel.clash = clashRel.clash || { title: rel.title, aid }; }
  // popularité + hype
  const expected = baseline * hM * p.m * extra;
  const perfX = first / Math.max(1, expected);
  const gain = TYPES[type].w * (0.45 + clamp(Math.log2(Math.max(0.05, perf * 0.6 + perfX * 0.4)), -1, 1.3) * 0.7) * Math.pow(Math.max(0, 1 - w.pop / 105), 2) + (w.pop < 35 ? (35 - w.pop) * 0.03 * TYPES[type].w / 3 : 0);
  const dg = owner === "me" && gain > 0 ? DIFF().pop || 1 : 1;
  w.pop = clamp(w.pop + gain * dg, 1, 100);
  w.hype = clamp(w.hype + 22 + p.h + hypeBonus, 0, 100);
  if (sLike) w.lastSingle = S.week; else w.lastRel = S.week;
  if (feat) { W(feat).hype = clamp(W(feat).hype + 8, 0, 100); }
  rel.gain = +(gain * dg).toFixed(1);
  return rel;
}

// ---------------------------------------------------------------- simulation
const CERTS_ALBUM = [[500000, "Diamant", "dia"], [300000, "Triple Platine", "pla"], [200000, "Double Platine", "pla"], [100000, "Platine", "pla"], [50000, "Or", "or"]];
const CERTS_SINGLE = [[50000000, "Diamant", "dia"], [30000000, "Platine", "pla"], [15000000, "Or", "or"]];
function certOf(rel) {
  const list = rel.unit === "streams" ? CERTS_SINGLE : CERTS_ALBUM;
  for (let i = 0; i < list.length; i++) if (rel.total >= list[i][0]) return { lvl: list.length - i, name: list[i][1], cls: list[i][2] };
  return null;
}

let modalQueue = [];

function nextWeek() {
  if (sheetOpen()) {
    // une fenêtre est ouverte : on la ferme plutôt que de bloquer le bouton
    const locked = $(".sheet-bg") && !$(".sheet .close");
    if (!locked) { closeSheet(); return; }
    return;
  }
  nextWeek.running = true;
  try { nextWeekInner(); }
  catch (e) { console.error(e); toast("Erreur pendant la semaine : " + (e && e.message ? e.message : e), "⚠️"); }
  finally { nextWeek.running = false; }
}
function nextWeekInner() {
  let income = 0, cost = 0;
  const L = S.label;

  // --- artistes du label
  S.roster.forEach(r => {
    const a = A(r.id), w = W(r.id);
    // auto-pilote / limites
    if (r.forced > 0) { r.act = "repos"; r.forced--; }
    else if (r.auto) {
      if (r.energy < r.lim.minEnergy || (r.act === "repos" && r.energy < 80)) r.act = "repos";
      else if (r.tracks.length < r.lim.stock) r.act = "studio";
      else if (w.hype < 40) r.act = "promo";
      else if (hasOut(r)) r.act = "concert";
      else r.act = "studio";
    } else if (r.energy < r.lim.minEnergy && r.act !== "repos" && r.act !== "libre") {
      r.act = "repos"; news("🛌", `${a.name} est à bout : repos forcé (limite d'énergie ${r.lim.minEnergy}%).`);
    }
    switch (r.act) {
      case "studio": {
        const fee = STUDIO[L.studio].fee; cost += fee;
        let n = (0.35 + a.rate * 0.55) * (0.5 + a.envie / 100) * (r.energy > 30 ? 1 : 0.6) * (1 + upLvl(r, "team") * 0.1 + beatSpeed());
        r.acc = (r.acc || 0) + n;
        while (r.acc >= 1) { r.tracks.push(mkTrack(r.id, trackQuality(r))); r.acc -= 1; }
        r.energy -= 10 * fatigue(r);
        // progression de la plume / du sens du hit
        if (w.plume < w.pot) w.plume = Math.min(w.pot, w.plume + 0.12 + (w.pot - w.plume) * 0.006);
        if (w.hit < w.pot) w.hit = Math.min(w.pot, w.hit + 0.12 + (w.pot - w.hit) * 0.006);
        r.idle = 0;
        r.morale += a.envie > 70 ? 1 : (a.envie < 40 ? -1.5 : 0);
        break;
      }
      case "repos": r.energy += 28 + upLvl(r, "cardio") * 5; r.morale += 3; r.idle++; break;
      case "libre": r.energy += 14; r.morale += a.envie > 75 ? -1 : 1; r.idle++; break;
      case "concert": {
        if (!hasOut(r)) { r.act = "promo"; }
        else {
          const gross = 4500 + 260000 * Math.pow(w.pop / 100, 2.6) * (0.7 + w.hype * 0.006);
          income += gross * (r.contract.d360 ? 0.5 : 0.35);
          w.hype = clamp(w.hype + 4, 0, 100);
          w.pop = clamp(w.pop + 0.18 * Math.max(0, 1 - w.pop / 110), 0, 100);
          r.energy -= 16 * fatigue(r); r.morale += 1; r.idle = 0;
          break;
        }
      }
      // falls through
      case "promo": {
        const c = 1500 + w.pop * 150; cost += c;
        w.hype = clamp(w.hype + 10 * (1 + upLvl(r, "media") * 0.15), 0, 100);
        w.pop = clamp(w.pop + 0.12 * Math.max(0, 1 - w.pop / 110), 0, 100);
        r.energy -= 7 * fatigue(r); r.morale += a.ego > 70 ? 2 : 0; r.idle = 0;
        break;
      }
    }
    if (r.show && r.show.week <= S.week) {
      const auto = r.show.auto, res = resolveShow(r);
      if (res) {
        income += res.rev;
        const v = venuesFor().find(y => y.k === res.venue);
        if (auto && !(res.fill < 0.5 || (res.fill >= 0.97 && v && v.tier >= 3))) { S.orgaWeek = S.orgaWeek || []; S.orgaWeek.push(res); }
        else modalQueue.push({ type: "show", res });
      }
    }
    wishTick(r);
    if ((S.planned || []).some(x => x.aid === r.id && x.week > S.week)) w.hype = clamp(w.hype + 2.5, 0, 100);
    if (r.merch && r.merch.stock > 0) {
      const sold = Math.min(r.merch.stock, Math.round(merchDemand(r.id) * rnd(0.8, 1.2)));
      r.merch.stock = Math.floor((r.merch.stock - sold) * 0.99); r.merch.sold += sold;
      income += sold * 35 * (r.contract.d360 ? 1 : 0.7);
    }
    if (r.idle > 6 && a.envie > 70) r.morale -= 2;
    if (r.energy < 20) r.morale -= 3;
    if (r.energy <= 0) { r.forced = 2; r.morale -= 10; news("🚑", `${a.name} fait un burn-out ! 2 semaines d'arrêt.`); SFX.play("warning-buzz"); }
    r.energy = clamp(r.energy, 0, 100); r.morale = clamp(r.morale, 0, 100);
    r.lowMoraleWk = r.morale < 12 ? r.lowMoraleWk + 1 : 0;
    if (r.lowMoraleWk >= 6) { r.lowMoraleWk = 0; modalQueue.push({ type: "quit", id: r.id }); }
    // inactivité
    if (S.week - w.lastRel > 30) w.pop = Math.max(1, w.pop - 0.05);
    if (w.pop > 70) w.pop -= (w.pop - 70) * 0.01; // la concurrence au sommet
    // contrat
    if (S.week + 1 >= r.contract.end && r.contract.albums && (r.contract.delivered || 0) < r.contract.albums && (r.contract.ext || 0) < 2) {
      r.contract.end += 26; r.contract.ext = (r.contract.ext || 0) + 1; r.morale = clamp(r.morale - 10, 0, 100);
      news("📜", `${a.name} doit encore ${r.contract.albums - (r.contract.delivered || 0)} album(s) : son contrat est prolongé de 6 mois.`);
    }
    if (S.week + 1 >= r.contract.end && !r.renewAsked) { r.renewAsked = true; modalQueue.push({ type: "renew", id: r.id }); }
  });
  if (S.empire) {
    if (S.empire.venue) income += 6000;
    cost += (S.empire.beats || []).reduce((t, k) => t + ((BEATS.find(x => x.k === k) || {}).sal || 0), 0);
    if (S.empire.orga) { cost += ORGA.sal; orgaTick(); }
    if (S.empire.festival && S.week % 52 === 26 && S.empire.festLast !== curYear()) {
      S.empire.festLast = curYear();
      const tops = S.roster.map(r => W(r.id).pop).sort((x, y) => y - x).slice(0, 3);
      const avg = tops.length ? tops.reduce((x, y) => x + y, 0) / tops.length : 0;
      const att = Math.round(Math.min(45000, 500 * Math.exp(avg / 18)) * rnd(0.85, 1.1));
      const rev = att * 65 * 0.6;
      cost += EMPIRE.festivalYear; income += rev;
      S.roster.forEach(r => { W(r.id).hype = clamp(W(r.id).hype + 15, 0, 100); r.morale = clamp(r.morale + 8, 0, 100); });
      S.label.rep = clamp(S.label.rep + 1.5, 0, 100);
      modalQueue.push({ type: "festival", att, rev, cost: EMPIRE.festivalYear });
      news("🎪", `Le festival du label réunit ${fmtN(att)} personnes.`);
    }
  }
  const staff = S.roster.reduce((t, r) => t + Math.pow(W(r.id).pop, 3) * 0.025, 0);
  S.staffCost = staff;
  cost += 400 + 300 * S.roster.length + staff;

  // --- monde (PNJ)
  const yrs = S.week / 52;
  let shockNews = 0;
  Object.keys(S.w).forEach(id => {
    const w = S.w[id], a = DB[id];
    if (!a) return;
    w.hype = Math.max(0, w.hype * 0.96);
    w.mom = w.mom * 0.7;
    // chocs aléatoires : buzz des petits, chutes des gros, rares bad buzz énormes
    w.shift = (w.shift || 0) * 0.996;
    const mine = w.owner === "me", k = mine ? 0.5 : 1;
    if (w.pop < 55 && Math.random() < 0.0035 * k) {
      const x = rnd(6, 15); w.shift += x; w.pop = clamp(w.pop + x * 0.6, 1, 100); w.hype = Math.min(100, w.hype + 30);
      if ((mine || w.pop > 35) && !shockNews) { shockNews = 1; news("📈", `${a.name} buzze de nulle part : +${Math.round(x * 0.6)} de popularité.`); }
    } else if (w.pop >= 70 && Math.random() < 0.003 * k) {
      const x = rnd(4, 9); w.shift -= x; w.pop = clamp(w.pop - x * 0.5, 1, 100);
      if (mine || !shockNews) { shockNews = 1; news("📉", `${a.name} perd du terrain : −${Math.round(x * 0.5)} de popularité.`); }
    } else if (w.pop > 40 && Math.random() < 0.0003 * k) {
      const x = rnd(15, 28); w.shift -= x; w.pop = clamp(w.pop - x * 0.7, 1, 100); w.mom = 0; w.hype = 0;
      news("💥", `Énorme bad buzz pour ${a.name} : −${Math.round(x * 0.7)} de popularité, les écoutes s'effondrent.`);
      if (mine) { S.label.rep = clamp(S.label.rep - 3, 0, 100); toast(`Bad buzz pour ${a.name} !`, "💥"); }
    }
    if (mine) return;
    const drift = a.debut < 2010 ? 1.1 : a.debut < 2018 ? 0.5 : (a.real ? -0.9 : -0.3);
    const target = clamp(a.basePop - yrs * drift + w.shift, 3, 99);
    w.pop = clamp(w.pop + (target - w.pop) * 0.03 + rnd(-0.25, 0.25), 1, 100);
    const activity = a.envie > 15 ? 1 : 0.2;
    if (Math.random() < a.rate / 52 * activity && S.week - w.lastRel > 8) {
      const r = Math.random();
      const type = r < 0.55 ? "album" : r < 0.8 ? "ep" : "single";
      const rel = createRelease({ owner: "npc", aid: id, type, q: clamp((w.plume + w.hit) / 2 + rnd(-10, 12), 10, 99), promo: w.pop > 70 ? 3 : w.pop > 40 ? 2 : 1 });
      S.npc.push(rel);
    } else if (Math.random() < a.rate * 1.2 / 52 * activity) {
      const rel = createRelease({ owner: "npc", aid: id, type: "single", q: clamp((w.plume + w.hit) / 2 + rnd(-10, 12), 10, 99), promo: 1 });
      S.npc.push(rel);
    }
  });

  // --- ventes
  const certEvents = [];
  const all = S.releases.concat(S.npc);
  const firstWeek = [];
  all.forEach(rel => {
    if (!rel.alive) return;
    if (rel.age > 0) {
      const d = rel.unit === "streams" ? (rel.age === 1 ? 0.7 : 0.84) : (rel.age === 1 ? 0.45 : rel.age < 6 ? 0.72 : 0.88);
      rel.cur *= d;
    }
    rel.age++;
    if (rel.age === 1) {
      rel.w1 = rel.cur; if (rel.owner === "me") firstWeek.push(rel);
      if (rel.type === "album" || rel.type === "single") { S.yearRel = (S.yearRel || []).concat({ t: rel.title, aid: rel.aid, owner: rel.owner, type: rel.type, w1: rel.cur, press: rel.press || 0 }); if (S.yearRel.length > 400) S.yearRel = S.yearRel.sort((x, y) => y.w1 - x.w1).slice(0, 200); }
    }
    rel.total += rel.cur;
    const eq = rel.unit === "streams" ? rel.cur / 1500 : rel.cur;
    const w = W(rel.aid);
    w.mom += eq;
    S.yearStats[rel.aid] = (S.yearStats[rel.aid] || 0) + eq;
    if (rel.owner === "me") {
      const r = rosterOf(rel.aid);
      const roy = r ? r.contract.royalty : 20;
      const gross = rel.unit === "streams" ? rel.cur * 0.0026 : rel.cur * 3.8;
      income += gross * (1 - roy / 100);
      S.stats.totalSales += eq;
      const c = certOf(rel);
      if (c && c.lvl > rel.cert) {
        rel.cert = c.lvl; S.stats.certs++;
        certEvents.push({ rel, c });
        const bonus = c.cls === "dia" ? 3 : c.cls === "pla" ? 1.2 : 0.6;
        if (rel.unit === "eq" || c.cls === "dia") L.rep = clamp(L.rep + bonus * 0.35 * (DIFF().rep || 1) * Math.max(0.15, 1 - L.rep / 100), 0, 100);
        w.pop = clamp(w.pop + bonus * 0.15 * Math.max(0, 1 - w.pop / 105), 0, 100);
        if (r) r.morale = clamp(r.morale + 12, 0, 100);
      }
      if (!S.yearBest || eq > 0 && rel.total > (S.yearBest.total || 0) && START_YEAR + Math.floor(rel.week / 52) === curYear()) {
        if (rel.unit === "eq") S.yearBest = { title: rel.title, aid: rel.aid, total: rel.total, type: rel.type };
      }
    }
    if ((rel.unit === "streams" && rel.cur < 15000) || (rel.unit === "eq" && rel.cur < 25) || rel.age > 156) rel.alive = false;
  });
  S.npc = S.npc.filter(r => r.alive || S.week - r.week < 3);
  firstWeek.forEach(rel => {
    const rivalRel = all.filter(x => x.owner !== "me" && x.age === 1 && x.unit === rel.unit && x.cur > rel.cur * 0.8).sort((x, y) => y.cur - x.cur)[0];
    if (rivalRel) rel.comp = { title: rivalRel.title, aid: rivalRel.aid };
    modalQueue.push({ type: "bilan", id: rel.id });
  });

  // --- charts de la semaine (n°1 projets)
  const weekProjects = all.filter(r => r.alive && r.unit === "eq").sort((a, b) => b.cur - a.cur);
  weekProjects.forEach((r, i) => { if (i + 1 < r.peak) r.peak = i + 1; });
  if (weekProjects[0] && weekProjects[0].owner === "me" && weekProjects[0].age === 1) {
    L.rep = clamp(L.rep + 0.6, 0, 100);
    news("🥇", `« ${weekProjects[0].title} » de ${A(weekProjects[0].aid).name} est n°1 des ventes cette semaine !`);
    SFX.play("achievement");
  }

  // --- réputation : tire vers la popularité moyenne du roster
  if (S.roster.length) {
    const top = Math.max(...S.roster.map(r => W(r.id).pop));
    if (top * 0.6 > L.rep) L.rep = clamp(L.rep + 0.06 * (DIFF().rep || 1), 0, 100);
  }

  // --- fin de semaine
  income *= DIFF().inc; cost *= DIFF().exp;
  L.cash += income - cost;
  S.lastIncome = income; S.lastCost = cost;
  S.cashHist.push(Math.round(L.cash)); if (S.cashHist.length > 60) S.cashHist.shift();
  S.week++;
  rivalsTick();
  calendarTick();
  computeRanks();

  // cooldowns, talents
  if (S.week % 13 === 0) {
    for (let i = 0; i < 3; i++) { const g = makeRookie(); addGen(g); initWorld(g); }
    news("🔎", "Nouveaux talents repérés dans le Mercato.");
  }

  // événements aléatoires
  if (S.roster.length && Math.random() < 0.18 && S.tut.done) modalQueue.push({ type: "event" });
  certEvents.forEach(ce => modalQueue.push({ type: "cert", ...ce }));

  // fin d'année
  if (S.week % 52 === 0) { modalQueue.push({ type: "victoires", res: computeVictoires(curYear() - 1) }); modalQueue.push({ type: "year", year: curYear() - 1 }); }
  if (S.week === 520) modalQueue.push({ type: "final" });

  checkObjectives();
  nextWeek.running = false;
  if (L.cash < -50000) modalQueue.push({ type: "bankrupt" });

  save();
  render();
  toast(`${dateLbl()} — ${income - cost >= 0 ? "+" : ""}${fmtE(income - cost)}`, income - cost >= 0 ? "💸" : "📉");
  if (S.orgaWeek && S.orgaWeek.length) {
    const ow = S.orgaWeek; S.orgaWeek = [];
    ow.forEach(x => news("🗓️", `${A(x.id).name} à ${venuesFor().find(v => v.k === x.venue).n} : ${Math.round(x.fill * 100)} % de remplissage, +${fmtE(x.rev)}.`));
    toast(ow.length === 1 ? `Organisateur : ${A(ow[0].id).name} a joué (${Math.round(ow[0].fill * 100)} %, +${fmtE(ow[0].rev)})` : `Organisateur : ${ow.length} concerts, +${fmtE(ow.reduce((t, x) => t + x.rev, 0))}`, "🗓️");
  }
  SFX.play(income > cost ? "coin-collect" : "click-crisp-primary");
  tutEvent("week");
  setTimeout(flushModals, 250);
}

function computeRanks() {
  S.prevRanks = S.ranks || {};
  const list = Object.keys(S.w).filter(id => DB[id]).map(id => {
    const w = S.w[id];
    const score = w.pop * 0.8 + w.hype * 0.06 + Math.min(30, 4.2 * Math.log10(1 + w.mom / 80) * 3);
    w.score = score;
    return { id, score };
  }).sort((a, b) => b.score - a.score);
  S.ranks = {};
  list.forEach((x, i) => S.ranks[x.id] = i + 1);
  S.rankList = list.map(x => x.id);
  S.roster.forEach(r => {
    const rk = S.ranks[r.id];
    if (rk < S.stats.bestRank) S.stats.bestRank = rk;
    if (rk === 1 && S.prevRanks[r.id] !== 1 && S.week > 0) { S.stats.n1++; news("👑", `${A(r.id).name} est N°1 du classement live !`); modalQueue.push({ type: "n1", id: r.id }); }
  });
}

// ---------------------------------------------------------------- objectifs
const OBJECTIVES = [
  { id: "rel1", t: "Sortir ton premier son", ok: () => S.stats.releases >= 1, rw: 10000 },
  { id: "sign2", t: "Avoir 2 artistes signés", ok: () => S.roster.length >= 2, rw: 15000 },
  { id: "ep1", t: "Sortir un EP ou un album", ok: () => S.releases.some(r => r.type !== "single"), rw: 20000 },
  { id: "rep20", t: "Atteindre 20 de réputation", ok: () => S.label.rep >= 20, rw: 30000 },
  { id: "top100", t: "Un artiste dans le top 100 live", ok: () => S.stats.bestRank <= 100, rw: 30000 },
  { id: "or", t: "Décrocher un disque d'or", ok: () => S.releases.some(r => r.cert >= 1), rw: 60000 },
  { id: "studio2", t: "Passer au Studio Pro", ok: () => S.label.studio >= 1, rw: 25000 },
  { id: "top50", t: "Un artiste dans le top 50 live", ok: () => S.stats.bestRank <= 50, rw: 80000 },
  { id: "rep40", t: "Atteindre 40 de réputation", ok: () => S.label.rep >= 40, rw: 120000 },
  { id: "top10", t: "Un artiste dans le top 10", ok: () => S.stats.bestRank <= 10, rw: 250000 },
  { id: "dia", t: "Décrocher un disque de diamant", ok: () => S.releases.some(r => r.cert && certOf(r) && certOf(r).cls === "dia"), rw: 400000 },
  { id: "rep70", t: "Atteindre 70 de réputation", ok: () => S.label.rep >= 70, rw: 500000 },
  { id: "n1", t: "Un artiste N°1 du classement live", ok: () => S.stats.bestRank <= 1, rw: 1500000 }
];
function checkObjectives() {
  checkAchievements();
  OBJECTIVES.forEach(o => {
    if (!S.objectives[o.id] && o.ok()) {
      S.objectives[o.id] = S.week;
      S.label.cash += o.rw;
      news("🎯", `Objectif atteint : ${o.t} (+${fmtE(o.rw)})`);
      toast(`Objectif : ${o.t} · +${fmtE(o.rw)}`, "🎯");
      SFX.play("level-up");
    }
  });
}

// ---------------------------------------------------------------- succès (js/achievements.js)
const CERT_RANK = { or: 1, pla: 2, dia: 3 };
const CERT_LVL = { or: 1, platine: 2, diamant: 3 };
function matchArtist(sel, id) {
  if (!sel || sel === "any") return true;
  if (sel === "fictif") return !A(id).real;
  return id === sel;
}
function evalCond(c) {
  const ro = S.roster.map(r => r.id);
  switch (c.type) {
    case "rank": {
      const ids = ro.filter(id => matchArtist(c.artist, id));
      if (!ids.length) return { done: false, p: 0, txt: c.artist && !["any", "fictif"].includes(c.artist) ? "Pas encore signé" : "Aucun artiste concerné" };
      const best = Math.min(...ids.map(id => S.ranks[id] || 999));
      return { done: best <= c.rank, p: clamp(c.rank / best, 0, 1), txt: `Meilleur rang : #${best}` };
    }
    case "projects": {
      const kinds = { album: ["album"], ep: ["ep"], single: ["single"], etb: ["etb"], project: ["ep", "album"] }[c.kind || "project"] || ["ep", "album"];
      const specific = c.artist && !["any", "fictif"].includes(c.artist);
      const rels = S.releases.filter(r => r.owner === "me" && kinds.includes(r.type) && matchArtist(c.artist, r.aid) && (!specific || S.week - r.week < 52));
      let n = rels.length;
      if (c.artist === "fictif") { const per = {}; rels.forEach(r => per[r.aid] = (per[r.aid] || 0) + 1); n = Math.max(0, ...Object.values(per)); }
      return { done: n >= c.count, p: clamp(n / c.count, 0, 1), txt: `${Math.min(n, c.count)}/${c.count}${specific ? " sur 12 mois" : ""}` };
    }
    case "cert": {
      const lvl = CERT_LVL[c.level] || 1;
      const ok = S.releases.some(r => { const ce = certOf(r); if (!ce || CERT_RANK[ce.cls] < lvl) return false; if (c.kind === "single" && r.type !== "single") return false; if (c.kind === "project" && r.type === "single") return false; return matchArtist(c.artist, r.aid); });
      return { done: ok, p: ok ? 1 : 0, txt: ok ? "Obtenu" : "Pas encore" };
    }
    case "sign": { const ok = ro.includes(c.artist) || (S.everSigned || []).includes(c.artist); return { done: ok, p: ok ? 1 : 0, txt: ok ? "Signé" : "Pas signé" }; }
    case "roster": return { done: ro.length >= c.count, p: clamp(ro.length / c.count, 0, 1), txt: `${ro.length}/${c.count}` };
    case "cash": return { done: S.label.cash >= c.amount, p: clamp(S.label.cash / c.amount, 0, 1), txt: `${fmtE(Math.max(0, S.label.cash))} / ${fmtE(c.amount)}` };
    case "rep": return { done: S.label.rep >= c.value, p: clamp(S.label.rep / c.value, 0, 1), txt: `${Math.round(S.label.rep)}/${c.value}` };
    case "together": {
      const ids = c.artists || []; const have = ids.filter(id => ro.includes(id));
      return { done: have.length === ids.length && ids.length > 0, p: ids.length ? have.length / ids.length : 0, txt: `${have.length}/${ids.length} signés : ${ids.map(id => (ro.includes(id) ? "✓ " : "· ") + (A(id) ? A(id).name : id)).join("  ")}` };
    }
    case "feat": {
      const [x, y] = c.artists || [];
      const kinds = c.kind === "any" || !c.kind ? null : ({ project: ["ep", "album"], single: ["single"], album: ["album"], ep: ["ep"] }[c.kind] || [c.kind]);
      const ok = S.releases.some(r => r.owner === "me" && r.feat && (!kinds || kinds.includes(r.type)) && ((r.aid === x && r.feat === y) || (r.aid === y && r.feat === x)));
      const both = ro.includes(x) && ro.includes(y);
      return { done: ok, p: ok ? 1 : both ? 0.5 : (ro.includes(x) || ro.includes(y)) ? 0.25 : 0, txt: ok ? "Sorti" : both ? "Les deux sont signés : lance le feat !" : `Signe ${A(x) ? A(x).name : x} et ${A(y) ? A(y).name : y}` };
    }
    case "victories": { const n = S.stats.victories || 0; return { done: n >= c.count, p: clamp(n / c.count, 0, 1), txt: `${n}/${c.count}` }; }
    case "venue": { const v = ((S.stats.venues || {})[c.venue]) || { played: 0, full: 0 }; const ok = c.full ? v.full > 0 : v.played > 0; return { done: ok, p: ok ? 1 : 0, txt: ok ? "Fait" : c.full ? "Pas encore complet" : "Pas encore joué" }; }
    case "viral": { const n = S.releases.filter(r => r.viral && matchArtist(c.artist, r.aid)).length; return { done: n >= c.count, p: clamp(n / c.count, 0, 1), txt: `${n}/${c.count}` }; }
    case "ovr": { const ids = ro.filter(id => matchArtist(c.artist, id)); const best = ids.length ? Math.max(...ids.map(ovr)) : 0; return { done: best >= c.value, p: clamp(best / c.value, 0, 1), txt: `Meilleure note : ${best}` }; }
    case "upgrades": { const rs = S.roster.filter(r => matchArtist(c.artist, r.id)); const best = rs.length ? Math.max(...rs.map(r => UPGRADES.filter(u => upLvl(r, u.k) >= UP_MAX).length)) : 0; return { done: best >= c.count, p: clamp(best / c.count, 0, 1), txt: `${best}/${c.count} au max` }; }
    case "year": return { done: curYear() >= c.year, p: clamp((curYear() - START_YEAR) / Math.max(1, c.year - START_YEAR), 0, 1), txt: `${curYear()}/${c.year}` };
    case "sales": return { done: S.stats.totalSales >= c.amount, p: clamp(S.stats.totalSales / c.amount, 0, 1), txt: `${fmtN(S.stats.totalSales)}/${fmtN(c.amount)}` };
    case "all": { const rs = (c.of || []).map(evalCond); return { done: rs.every(x => x.done), p: rs.length ? rs.reduce((s, x) => s + x.p, 0) / rs.length : 0, txt: `${rs.filter(x => x.done).length}/${rs.length} conditions` }; }
  }
  return { done: false, p: 0, txt: "" };
}
const reqList = a => !a.requires ? [] : Array.isArray(a.requires) ? a.requires : [a.requires];
const reqMet = a => reqList(a).every(id => (S.ach || {})[id] !== undefined);
const ACH = () => (window.ACHIEVEMENTS || []).filter(x => x && x.id && x.when);
function checkAchievements() {
  if (!S) return;
  S.ach = S.ach || {};
  let got = false;
  ACH().forEach(a => {
    if (S.ach[a.id] !== undefined) return;
    if (!reqMet(a)) return;
    let res; try { res = evalCond(a.when); } catch (e) { return; }
    if (res.done) {
      S.ach[a.id] = S.week; got = true;
      if (a.reward) S.label.cash += a.reward;
      news(a.icon || "🏆", `Succès débloqué : ${a.title}${a.reward ? ` (+${fmtE(a.reward)})` : ""}`);
      modalQueue.push({ type: "ach", id: a.id });
      ACH().filter(x => reqList(x).includes(a.id) && reqMet(x)).forEach(x => modalQueue.push({ type: "achreveal", id: x.id }));
    }
  });
  if (got && !nextWeek.running) setTimeout(flushModals, 450);
}
function achHtml() {
  const list = ACH(); const n = list.filter(a => S.ach && S.ach[a.id] !== undefined).length;
  return `<h2>🏆 Succès</h2><p class="muted" style="margin:0">${n} / ${list.length} débloqués</p>
    <div class="meter" style="margin:10px 0 6px"><i style="width:${list.length ? n / list.length * 100 : 0}%"></i></div>
    ${list.map(a => {
      const done = S.ach && S.ach[a.id] !== undefined;
      if (!done && !reqMet(a)) { const miss = reqList(a).filter(id => (S.ach || {})[id] === undefined).map(id => { const x = ACH().find(y => y.id === id); return "« " + esc(x ? x.title : id) + " »"; }); return `<div class="achrow locked dream"><div class="ic">🔒</div><div class="ut"><b>${a.dream ? "Succès rêve" : "Succès verrouillé"}</b><small>Débloque ${miss.join(" et ")} pour le révéler.</small></div></div>`; }
      if (!done && a.secret) return `<div class="achrow locked"><div class="ic">❔</div><div class="ut"><b>Succès secret</b><small>Continue à jouer pour le découvrir.</small></div></div>`;
      const r = done ? null : evalCond(a.when);
      return `<div class="achrow ${done ? "done" : ""} ${a.dream ? "dream" : ""}"><div class="ic">${a.icon || "🏆"}</div><div class="ut"><b>${a.dream ? "✨ " : ""}${esc(a.title)}</b><small>${esc(a.desc || "")}</small>
        ${done ? `<span class="tag green">Débloqué · ${dateLbl(S.ach[a.id])}</span>` : `<div class="meter sm"><i style="width:${r.p * 100}%"></i></div><small class="pg">${esc(r.txt)}</small>`}</div>
        ${a.reward ? `<span class="rw ${done ? "ok" : ""}">${fmtE(a.reward)}</span>` : ""}</div>`;
    }).join("")}`;
}

// ---------------------------------------------------------------- événements
function randomEvent() {
  const r = pickR(S.roster);
  const id = r.id, a = A(id), w = W(id);
  const nm = a.name;
  const chance = p => Math.random() < p;
  const P = v => clamp(v, 0, 100);
  const badBuzz = (k) => { const x = Math.round(k * (0.7 + Math.random() * 0.6)); w.pop = clamp(w.pop - x, 1, 100); w.hype = 0; w.mom = 0; S.label.rep = clamp(S.label.rep - k / 4, 0, 100); return x; };
  const others = S.roster.filter(x => x.id !== id);
  const rival = () => { const pool = S.rankList.slice(0, 60).filter(x => S.w[x].owner !== "me"); return pickR(pool); };
  const evs = [
    () => ({ t: "Buzz sur TikTok", e: "📈", scene: "promo", d: `Un extrait de ${nm} explose sur les réseaux. Tout le monde danse dessus.`, ch: [
      { l: "Profiter de la vague (sortir le son en urgence)", f: () => { w.hype = P(w.hype + 25); w.pop = clamp(w.pop + 2, 0, 100); return "La vague est prise : hype +25, popularité +2."; } },
      { l: "Garder le mystère", f: () => { w.hype = P(w.hype + 10); r.morale = P(r.morale + 5); return "Le public en redemande. Hype +10, moral +5."; } }] }),
    () => { const rv = rival(); return { t: "Clash en vue", e: "🥊", scene: "clash", b: rv, d: `${A(rv).name} s'en prend à ${nm} dans un freestyle. Les réseaux attendent une réponse.`, ch: [
      { l: "Répondre avec un diss track", f: () => { if (chance(0.6)) { w.hype = P(w.hype + 30); w.pop = clamp(w.pop + 3, 0, 100); return "Réponse validée par le public ! Hype +30, popularité +3."; } const x = badBuzz(8); r.morale = P(r.morale - 10); return `Le clash tourne mal… popularité −${x}, moral −10.`; } },
      { l: "Ignorer avec classe", f: () => { r.morale = P(r.morale - 5); S.label.rep = clamp(S.label.rep + 1, 0, 100); return "Ton artiste fulmine (moral −5), mais le label gagne en respect (+1 réputation)."; } }] }; },
    () => ({ t: "Plateau télé polémique", e: "📺", scene: "tv", d: `Une émission de débat invite ${nm} face à un chroniqueur qui déteste le rap.`, ch: [
      { l: "Accepter le débat", f: () => { if (chance(0.55)) { w.hype = P(w.hype + 25); w.pop = clamp(w.pop + 2, 0, 100); return "Il retourne le plateau, la séquence fait le tour d'internet. Hype +25."; } const x = badBuzz(7); r.morale = P(r.morale - 8); return `Phrase sortie de son contexte, polémique. Popularité −${x}.`; } },
      { l: "Refuser poliment", f: () => { w.hype = P(w.hype - 3); return "Rien ne se passe. Hype −3."; } }] }),
    () => ({ t: "Soirée la veille du studio", e: "🪩", scene: "club", d: `${nm} veut sortir en boîte toute la nuit… alors que la séance de demain est cruciale.`, ch: [
      { l: "Le laisser sortir", f: () => { r.morale = P(r.morale + 10); r.energy = P(r.energy - 20); if (chance(0.3)) { w.hype = P(w.hype + 12); return "Photos de soirée virales : hype +12, mais énergie −20."; } return "Il revient lessivé : moral +10, énergie −20."; } },
      { l: "Interdire la sortie", f: () => { r.morale = P(r.morale - 8); r.energy = P(r.energy + 5); return "Il boude au studio : moral −8."; } },
      { l: "Organiser la soirée au label (5 k€)", f: () => { if (S.label.cash < 5000) return "Pas assez de fonds…"; S.label.cash -= 5000; r.morale = P(r.morale + 12); w.hype = P(w.hype + 5); return "Soirée privée réussie : moral +12, hype +5."; } }] }),
    () => { const fee = Math.round(20000 + w.pop * w.pop * 30); return { t: "Pub pour des paris en ligne", e: "🎰", scene: "deal", d: `Un site de paris sportifs propose ${fmtE(fee)} pour que ${nm} tourne une pub.`, ch: [
      { l: `Accepter (+${fmtE(fee)})`, f: () => { S.label.cash += fee; S.label.rep = clamp(S.label.rep - 3, 0, 100); if (chance(0.25)) { const x = badBuzz(5); return `L'argent rentre, mais les fans crient au vendu. Popularité −${x}.`; } return `+${fmtE(fee)}, réputation −3.`; } },
      { l: "Refuser", f: () => { S.label.rep = clamp(S.label.rep + 1, 0, 100); r.morale = P(r.morale + 3); return "Intègre. Réputation +1, moral +3."; } }] }; },
    () => { const cost = Math.round(15000 + w.pop * 300); return { t: "Contrôle qui dégénère", e: "🚓", scene: "police", d: `Une vidéo de ${nm} en garde à vue circule partout. Les médias s'emballent.`, ch: [
      { l: `Payer un gros avocat (${fmtE(cost)})`, f: () => { if (S.label.cash < cost) { const x = badBuzz(6); return `Pas les moyens… l'affaire traîne. Popularité −${x}.`; } S.label.cash -= cost; r.morale = P(r.morale + 5); return "Libéré dans la soirée, l'affaire est classée."; } },
      { l: "Communiqué d'excuses", f: () => { w.pop = clamp(w.pop - 2, 1, 100); w.hype = P(w.hype + 5); return "Ça passe, mais l'image en prend un coup. Popularité −2."; } },
      { l: "Assumer et en faire un son", f: () => { if (chance(0.5)) { w.hype = P(w.hype + 30); w.pop = clamp(w.pop + 3, 0, 100); r.tracks.push(mkTrack(id, Math.max(trackQuality(r), 78))); return "Le son devient un hymne : hype +30 et un titre fort ajouté au stock."; } const x = badBuzz(10); return `Énorme bad buzz : popularité −${x}, la réputation du label chute.`; } }] }; },
    () => ({ t: "Coup de mou", e: "🌧️", scene: "rain", d: `${nm} traverse une mauvaise passe. Il ne répond plus au téléphone.`, ch: [
      { l: "Lui donner 2 semaines de pause", f: () => { r.forced = 2; r.morale = P(r.morale + 20); return "Il souffle un peu : moral +20, 2 semaines de repos."; } },
      { l: "Le pousser au studio quand même", f: () => { if (chance(0.6)) { r.tracks.push(mkTrack(id, Math.max(trackQuality(r) + 15, 70))); r.morale = P(r.morale - 5); return "Il pose un son déchirant (qualité élevée), mais reste fragile."; } r.morale = P(r.morale - 15); return "Ça ne sort pas. Moral −15."; } },
      { l: "Payer un psy (8 k€)", f: () => { if (S.label.cash < 8000) return "Pas assez de fonds…"; S.label.cash -= 8000; r.morale = P(r.morale + 30); return "Il remonte la pente : moral +30."; } }] }),
    () => { if (!others.length) return null; const o = pickR(others); const b = A(o.id); return { t: "Embrouille au label", e: "😤", scene: "clash", b: o.id, d: `${nm} et ${b.name} se prennent la tête en studio. L'ambiance est électrique.`, ch: [
      { l: `Donner raison à ${nm}`, f: () => { r.morale = P(r.morale + 10); o.morale = P(o.morale - 20); return `${nm} est ravi, ${b.name} beaucoup moins (moral −20).`; } },
      { l: "Médiation au resto (10 k€)", f: () => { if (S.label.cash < 10000) return "Pas assez de fonds…"; S.label.cash -= 10000; r.morale = P(r.morale + 5); o.morale = P(o.morale + 5); return "Réconciliation autour d'une table : moral +5 pour les deux."; } },
      { l: "Laisser éclater en public", f: () => { w.hype = P(w.hype + 25); W(o.id).hype = P(W(o.id).hype + 25); r.morale = P(r.morale - 10); o.morale = P(o.morale - 10); return "Le public adore les embrouilles : hype +25 pour les deux, moral −10."; } }] }; },
    () => ({ t: "Fan en malaise", e: "🚑", scene: "concert", d: `En plein concert de ${nm}, un fan fait un malaise dans la fosse.`, ch: [
      { l: "Arrêter le concert", f: () => { S.label.rep = clamp(S.label.rep + 2, 0, 100); w.pop = clamp(w.pop + 1, 0, 100); return "Geste salué partout : réputation +2, popularité +1."; } },
      { l: "Continuer le show", f: () => { if (chance(0.35)) { const x = badBuzz(5); return `La vidéo choque : popularité −${x}.`; } w.hype = P(w.hype + 5); return "Personne n'a rien vu, le show était fou. Hype +5."; } }] }),
    () => { const cost = Math.round(20000 + w.pop * 400); return { t: "Instru d'un beatmaker star", e: "🎹", scene: "studio", d: `Un beatmaker très demandé propose une prod exclusive à ${nm} pour ${fmtE(cost)}.`, ch: [
      { l: `Acheter (${fmtE(cost)})`, f: () => { if (S.label.cash < cost) return "Pas assez de fonds…"; S.label.cash -= cost; r.tracks.push(mkTrack(id, Math.max(trackQuality(r) + 18, 82))); return "Une bombe en stock (qualité très élevée) !"; } },
      { l: "Négocier", f: () => { if (chance(0.5) && S.label.cash >= cost / 2) { S.label.cash -= Math.round(cost / 2); r.tracks.push(mkTrack(id, Math.max(trackQuality(r) + 12, 75))); return `Deal à ${fmtE(cost / 2)} : un très bon son ajouté.`; } return "Il refuse et vend l'instru à un rival."; } },
      { l: "Refuser", f: () => "Tant pis." }] }; },
    () => ({ t: "Ghostwriter", e: "✍️", scene: "deal", d: `${nm} est en panne d'inspiration. Un auteur discret propose d'écrire pour lui.`, ch: [
      { l: "Accepter (12 k€)", f: () => { if (S.label.cash < 12000) return "Pas assez de fonds…"; S.label.cash -= 12000; w.plume = Math.min(99, w.plume + 3); if (chance(0.2)) { const x = badBuzz(9); return `Le secret fuite : « il n'écrit pas ses textes ». Popularité −${x}.`; } return "Personne ne saura rien. Plume +3."; } },
      { l: "Il écrira lui-même", f: () => { r.morale = P(r.morale + 4); return "Fierté intacte : moral +4."; } }] }),
    () => ({ t: "Challenge viral", e: "📱", scene: "promo", d: `Une marque veut que ${nm} lance un challenge de danse sur TikTok.`, ch: [
      { l: "Faire le challenge", f: () => { w.hype = P(w.hype + 20); if (a.ego > 65) { r.morale = P(r.morale - 8); return "Hype +20, mais il trouve ça humiliant (moral −8)."; } return "Hype +20 !"; } },
      { l: "Rester authentique", f: () => { r.morale = P(r.morale + 5); return "Moral +5."; } }] }),
    () => { const fee = Math.round(3000 + w.pop * w.pop * 25); return { t: "Partenariat marque", e: "👟", scene: "deal", d: `Une marque de streetwear veut ${nm} pour une campagne.`, ch: [
      { l: `Accepter (+${fmtE(fee)})`, f: () => { S.label.cash += fee; w.hype = P(w.hype + 6); return `+${fmtE(fee)}, hype +6.`; } },
      { l: "Refuser", f: () => { r.morale = P(r.morale + 4); return "Ton artiste apprécie de rester authentique."; } }] }; },
    () => { const pr = price(id) * 1.8; return { t: "Offre de rachat", e: "💼", scene: "deal", d: `Une major propose ${fmtE(pr)} pour racheter le contrat de ${nm}.`, ch: [
      { l: "Vendre", f: () => { S.label.cash += pr; releaseArtist(id, true); return `+${fmtE(pr)}. ${nm} quitte le label.`; } },
      { l: "Garder", f: () => { r.morale = P(r.morale + 8); return "Ton artiste est touché par ta confiance (moral +8)."; } }] }; },
    () => ({ t: "Fuite de sons", e: "💧", scene: "promo", d: `Des maquettes de ${nm} ont fuité sur internet.`, ch: [
      { l: "Porter plainte", f: () => { const n = Math.min(r.tracks.length, 2); r.tracks.sort((x, y) => y.q - x.q).splice(0, n); return n ? `${n} son(s) perdu(s).` : "Rien de grave."; } },
      { l: "Assumer et sortir un Empty the bin surprise", f: () => { const n = Math.min(r.tracks.length, 3); r.tracks.sort((x, y) => x.q - y.q).splice(0, n); w.hype = P(w.hype + 15); return `${n} son(s) lâché(s) aux fans : hype +15.`; } }] }),
    () => { const fee = Math.round(5000 + w.pop * 900); return { t: "Festival", e: "🎪", scene: "concert", d: `${nm} est invité sur un gros festival d'été.`, ch: [
      { l: `Y aller (+${fmtE(fee)})`, f: () => { S.label.cash += fee; r.energy = P(r.energy - 15); w.hype = P(w.hype + 15); w.pop = clamp(w.pop + 1, 0, 100); return `+${fmtE(fee)}, hype +15.`; } },
      { l: "Décliner", f: () => "OK." }] }; },
    () => { const sid = rival(); const cst = Math.round(20000 + W(sid).pop * 600); return { t: "Featuring de star", e: "🤝", scene: "clash", b: sid, d: `${A(sid).name} accepte un feat avec ${nm} contre ${fmtE(cst)}.`, ch: [
      { l: "Payer le feat", f: () => { if (S.label.cash < cst) return "Pas assez de fonds…"; S.label.cash -= cst; r.tracks.push(mkTrack(id, Math.max(trackQuality(r), W(sid).hit))); w.pop = clamp(w.pop + 2.5, 0, 100); w.hype = P(w.hype + 20); return "Un son très fort ajouté au stock ! Popularité +2,5."; } },
      { l: "Non merci", f: () => "OK." }] }; },
    () => { if (!S.labels) return null; const l = pickR(S.labels); const offer = Math.round(price(id) * 1.5); return { t: "Tentative de débauchage", e: "🕵️", scene: "deal", d: `${l.name} approche ${nm} en secret et lui promet monts et merveilles.`, ch: [
      { l: "Augmenter ses royalties (+5 %)", f: () => { r.contract.royalty = Math.min(60, r.contract.royalty + 5); r.loyalty = P((r.loyalty ?? 50) + 10); r.morale = P(r.morale + 6); return "Il reste, touché par le geste. Royalties +5 %, fidélité +10."; } },
      ...(r.contract.clause && offer < r.contract.clause ? [{ l: `Invoquer sa clause de départ (${fmtE(r.contract.clause)})`, f: () => { r.loyalty = P((r.loyalty ?? 50) - 3); return `Leur offre ne couvre pas sa clause : ${l.name} repart bredouille.`; } }] : []),
      { l: "Lui rappeler d'où il vient", f: () => { if ((r.loyalty ?? 50) >= 60 || chance(0.45)) { r.loyalty = P((r.loyalty ?? 50) + 5); return "« C'est ici que tout a commencé. » Il reste."; } const fee = Math.round(price(id) * 0.8); S.label.cash += fee; releaseArtist(id, true); W(id).owner = l.id; W(id).cEnd = S.week + 156; return `Il part chez ${l.name}. Tu touches ${fmtE(fee)} d'indemnité.`; } },
      { l: `Accepter le transfert (+${fmtE(offer)})`, f: () => { S.label.cash += offer; releaseArtist(id, true); W(id).owner = l.id; W(id).cEnd = S.week + 156; return `${nm} part chez ${l.name}. +${fmtE(offer)}.`; } }] }; },
    () => ({ t: "Inspiration", e: "✨", scene: "studio", d: `${nm} est dans une phase d'inspiration folle.`, ch: [
      { l: "Le laisser créer", f: () => { r.morale = P(r.morale + 15); r.tracks.push(mkTrack(id, trackQuality(r) + 10)); return "Moral +15 et un nouveau son de qualité."; } }] }),
  ];
  let ev = null;
  for (let i = 0; i < 6 && !ev; i++) ev = pickR(evs)();
  if (!ev) return null;
  ev.a = ev.a || id;
  return ev;
}

function evHtml(ev, res) {
  return `<div class="scene evscene"><canvas class="px" data-scene="${ev.a}" data-kind="${ev.scene || "libre"}" ${ev.b ? `data-scene2="${ev.b}"` : ""}></canvas><span class="lbl"><i style="background:var(--gold)"></i>${res ? "Dénouement" : "Événement"}</span></div>
    <div class="flex mt12" style="gap:10px"><span style="font-size:30px">${ev.e}</span><h2 style="margin:0">${esc(ev.t)}</h2></div>
    <p class="muted">${esc(ev.d)}</p>
    ${res ? `<div class="card evres"><p style="margin:0">${esc(res)}</p></div><button class="btn pri block mt12" data-act="closesheet">Continuer</button>`
      : `<div style="display:grid;gap:8px;margin-top:14px">${ev.ch.map((c, i) => `<button class="btn ${i === 0 ? "pri" : ""} block" data-act="evchoice" data-i="${i}">${esc(c.l)}</button>`).join("")}</div>`}`;
}

function releaseArtist(id, silent) {
  S.roster = S.roster.filter(r => r.id !== id);
  W(id).owner = null;
  if (!silent) news("👋", `${A(id).name} quitte le label.`);
}

// ---------------------------------------------------------------- UI : rendu
let TAB = "home";
let VIEW = { marketSeg: "real", marketGen: "all", marketStyle: "all", marketOpen: false, marketUnlocked: false, marketBudget: false, marketQ: "", marketSort: "pop", marketLimit: 40, chartSeg: "live", chartMine: false, chartLimit: 50 };

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  artists: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></svg>',
  releases: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>',
  market: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>',
  charts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 20V12M12 20V4M18 20v-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

function render() {
  try { renderInner(); }
  catch (e) {
    console.error(e);
    toast("Petit bug d'affichage : " + (e && e.message ? e.message : e), "⚠️");
    try { if (TAB !== "home") { TAB = "home"; renderInner(); } } catch (e2) {}
  }
}
function renderInner() {
  const app = $("#app");
  if (!S) { renderStart(); return; }
  const prevScroll = $("main") ? $("main").scrollTop : 0;
  const prevTab = app.dataset.tab;
  const L = S.label;
  const net = S.lastIncome - S.lastCost;
  app.innerHTML = `
  <div class="shell">
    <div class="topbar">
      <div class="logo">${esc(initials(L.name))}</div>
      <div class="who"><b>${esc(L.name)}</b><span>${dateLbl()} · ${STUDIO[L.studio].n}</span></div>
      <button class="iconbtn" data-act="settings" aria-label="Réglages">${ICONS.gear}</button>
    </div>
    <div class="stats-strip">
      <div class="pill cash ${L.cash < 0 ? "neg" : ""}"><small>Trésorerie</small><b class="num">${fmtE(L.cash)}</b></div>
      <div class="pill"><small>Réputation</small><b class="num">${Math.round(L.rep)}<span class="muted" style="font-size:11px">/100</span></b></div>
      <div class="pill"><small>Semaine</small><b class="num ${net >= 0 ? "up" : "down"}">${net >= 0 ? "+" : ""}${fmtE(net)}</b></div>
    </div>
    <main>${screen()}</main>
    <div class="nextbar"><button class="btn-next" data-act="next" data-tut="next">${ICONS.play} Semaine suivante <span class="wk">→ ${dateLbl(S.week + 1)}</span></button></div>
    <nav class="tabs">
      ${tabBtn("home", "Label")}${tabBtn("artists", "Artistes", S.roster.length)}${tabBtn("releases", "Sorties")}${tabBtn("market", "Mercato")}${tabBtn("charts", "Top")}
    </nav>
  </div>`;
  app.dataset.tab = TAB;
  if (prevTab === TAB) $("main").scrollTop = prevScroll;
  hydrate(app);
  renderTut();
}
const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join("").toUpperCase() || "RM";
function tabBtn(id, label, badge) {
  return `<button class="${TAB === id ? "on" : ""}" data-act="tab" data-v="${id}" data-tut="tab-${id}">${ICONS[id]}<span>${label}</span>${badge ? `<i class="badge">${badge}</i>` : ""}</button>`;
}

// ---------- sections dépliantes
let FOLDS = {};
try { FOLDS = JSON.parse(localStorage.getItem("rapmanager:folds") || "{}"); } catch (e) {}
const saveFolds = () => { try { localStorage.setItem("rapmanager:folds", JSON.stringify(FOLDS)); } catch (e) {} };
function applyFolds(root) {
  const heads = Array.from(root.querySelectorAll("main h3.sec, .foldable h3.sec"));
  heads.forEach(h => {
    if (h.dataset.folded) return;
    h.dataset.folded = "1";
    const scope = h.closest(".foldable") ? "sheet" : TAB;
    const key = scope + ":" + (h.firstChild ? h.firstChild.textContent.trim() : h.textContent.trim());
    const body = document.createElement("div"); body.className = "fold-b";
    const inner = document.createElement("div"); inner.className = "in";
    body.appendChild(inner);
    let n = h.nextSibling;
    while (n && !(n.nodeType === 1 && n.matches("h3.sec"))) { const next = n.nextSibling; inner.appendChild(n); n = next; }
    h.parentNode.insertBefore(body, h.nextSibling);
    h.classList.add("fold-h");
    h.insertAdjacentHTML("beforeend", '<svg class="fchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>');
    if (FOLDS[key]) { h.classList.add("closed"); body.classList.add("closed"); }
    h.addEventListener("click", ev => {
      if (ev.target.closest("a, button")) return;
      const c = !h.classList.contains("closed");
      h.classList.toggle("closed", c); body.classList.toggle("closed", c);
      if (c) FOLDS[key] = 1; else delete FOLDS[key];
      saveFolds(); SFX.play(c ? "toggle-switch-off" : "toggle-switch-on");
    });
  });
}

function hydrate(root) {
  applyFolds(root);
  $$("canvas[data-portrait]", root).forEach(cv => {
    const a = A(cv.dataset.portrait); if (!a) return;
    cv.width = 16; cv.height = 16;
    Pixel.drawPortrait(cv, Pixel.lookFor(a.name, a.look), STYLE_COL[a.style] || "#222");
  });
  $$("canvas[data-scene]", root).forEach(cv => {
    const a = A(cv.dataset.scene); if (!a) return;
    const b2 = cv.dataset.scene2 && A(cv.dataset.scene2);
    Pixel.mountScene(cv, cv.dataset.kind || "libre", Pixel.lookFor(a.name, a.look), b2 ? Pixel.lookFor(b2.name, b2.look) : null);
  });
  $$("canvas[data-cover]", root).forEach(cv => {
    const a = A(cv.dataset.cover); if (!a) return;
    cv.width = 16; cv.height = 16;
    Pixel.drawPortrait(cv, Pixel.lookFor(a.name, a.look), null);
  });
}

const portrait = (id, cls = "") => `<div class="ava ${cls}"><canvas class="px" data-portrait="${id}"></canvas></div>`;
function bar(label, v, col) { return `<div class="bar"><span>${label}</span><div class="t"><i style="width:${clamp(v, 0, 100)}%;background:${col}"></i></div><b class="num">${Math.round(v)}</b></div>`; }
const eCol = v => v < 25 ? "var(--red)" : v < 50 ? "var(--orange)" : "var(--green)";

function screen() {
  switch (TAB) {
    case "home": return scrHome();
    case "artists": return scrArtists();
    case "releases": return scrReleases();
    case "market": return scrMarket();
    case "charts": return scrCharts();
  }
  return "";
}

// ---------- Accueil
function sparkline(data) {
  if (data.length < 2) return "";
  const min = Math.min(...data), max = Math.max(...data), rng = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1) * 300).toFixed(1)},${(50 - (v - min) / rng * 44 - 3).toFixed(1)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 300 54" preserveAspectRatio="none"><defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="#8b6cff"/><stop offset="1" stop-color="#ff4d8d"/></linearGradient><linearGradient id="sf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b6cff" stop-opacity=".25"/><stop offset="1" stop-color="#8b6cff" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#sf)" points="0,54 ${pts} 300,54"/><polyline fill="none" stroke="url(#sg)" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${pts}"/></svg>`;
}
function scrHome() {
  const L = S.label;
  const best = S.roster.length ? Math.min(...S.roster.map(r => S.ranks[r.id])) : null;
  const stock = S.roster.reduce((s, r) => s + r.tracks.length, 0);
  const live = S.releases.filter(r => r.alive).length;
  const objs = OBJECTIVES.filter(o => !S.objectives[o.id]).slice(0, 3);
  const nextStudio = STUDIO[L.studio + 1];
  const net = S.lastIncome - S.lastCost;
  return `<div class="hcols"><div class="hcol">
  <div class="hero">
    <div class="flex between"><small class="muted">Trésorerie · ${dateLbl(S.week)}</small><span class="tag ${net >= 0 ? "green" : "red"} num">${net >= 0 ? "+" : "−"}${fmtE(Math.abs(net))} / sem.</span></div>
    <div class="big num ${L.cash < 0 ? "down" : ""}">${fmtE(L.cash)}</div>
    ${sparkline(S.cashHist)}
    <div class="row">
      <div><small>Revenus</small><b class="num up">+${fmtE(S.lastIncome)}</b></div>
      <div><small>Dépenses</small><b class="num down">−${fmtE(S.lastCost)}</b>${S.staffCost > 500 ? `<small style="font-size:10.5px">dont équipe ${fmtE(S.staffCost * DIFF().exp)}</small>` : ""}</div>
      <div><small>Réputation</small><b class="num">${Math.round(L.rep)}<span class="muted" style="font-size:11px">/100</span></b></div>
    </div>
  </div>
  ${S.roster.length ? `<div class="liveroster mt12">${S.roster.map(r => `<button class="lr" data-act="artist" data-id="${r.id}"><div class="scene"><canvas class="px" data-scene="${r.id}" data-kind="${r.act}"></canvas><span class="lbl ${r.act}"><i></i>${ACTS[r.act].n}</span></div><b>${esc(A(r.id).name)}</b><small>#${S.ranks[r.id]} · ⚡${Math.round(r.energy)}</small></button>`).join("")}</div>` : ""}
  ${todoHtml()}
  <div class="kgrid mt12">
    <div class="kpi"><small>Meilleur rang</small><b class="num">${best ? "#" + best : "—"}</b><div class="delta muted">sur ${S.rankList.length}</div></div>
    <div class="kpi"><small>En charts</small><b class="num">${live}</b><div class="delta muted">${S.stats.releases} sorties</div></div>
    <div class="kpi"><small>Certifs</small><b class="num">${S.stats.certs}</b><div class="delta muted">${fmtN(S.stats.totalSales)} ventes</div></div>
    <div class="kpi"><small>Sons en stock</small><b class="num">${stock}</b><div class="delta muted">${S.roster.length} artiste(s)</div></div>
    <div class="kpi"><small>Victoires</small><b class="num">${S.stats.victories || 0}</b><div class="delta muted">trophées</div></div>
    <div class="kpi"><small>Héritage</small><b class="num">${fmtN(legacyScore().total)}</b><div class="delta muted">${S.week < 520 ? "bilan dans " + Math.ceil((520 - S.week) / 52) + " an" + (Math.ceil((520 - S.week) / 52) > 1 ? "s" : "") : "décennie finie"}</div></div>
  </div>
  ${(() => { const l = ACH(), n = l.filter(a => S.ach && S.ach[a.id] !== undefined).length; return `<button class="card tap achcard mt12" data-act="achlist"><div class="flex between"><span><b>🏆 Succès</b><small class="muted" style="display:block;font-size:12px">${n} / ${l.length} débloqués</small></span><span class="muted" style="font-size:13px">Voir →</span></div><div class="meter sm"><i style="width:${l.length ? n / l.length * 100 : 0}%"></i></div></button>`; })()}
  ${homeWishes()}
  </div><div class="hcol">
  <h3 class="sec hfirst">Objectifs</h3>
  <div class="card">
    ${objs.map(o => `<div class="feed-item"><div class="ic">🎯</div><div style="flex:1"><p>${o.t}</p><small>Récompense : ${fmtE(o.rw)}</small></div></div>`).join("") || `<div class="empty"><div class="e">🏆</div>Tous les objectifs sont remplis. Légende.</div>`}
  </div>
  ${empireHtml()}
  <h3 class="sec">Studio</h3>
  <div class="card">
    <div class="flex between"><div><b>${STUDIO[L.studio].n}</b><div class="muted" style="font-size:12.5px">Séance : ${fmtE(STUDIO[L.studio].fee)}/sem · Qualité +${STUDIO[L.studio].q} · ${STUDIO[L.studio].ups} amélio./sem par artiste</div>${nextStudio ? `<div class="muted" style="font-size:11.5px">Prochain : qualité +${nextStudio.q}, ${nextStudio.ups} amélio./sem</div>` : ""}</div>
    ${nextStudio ? `<button class="btn sm pri" data-act="upgrade" ${L.cash < nextStudio.cost ? "disabled" : ""}>${nextStudio.n} · ${fmtE(nextStudio.cost)}</button>` : `<span class="tag gold">MAX</span>`}</div>
  </div>
  <h3 class="sec">Actu du label</h3>
  <div class="card">${S.news.slice(0, 12).map(n => `<div class="feed-item"><div class="ic">${n.i}</div><div><p>${esc(n.t)}</p><small>${dateLbl(n.w)}</small></div></div>`).join("")}</div></div></div>`;
}

// ---------- À faire (accueil)
function todoHtml() {
  const items = [];
  const add = (ic, t, sub, act, id, lvl = "") => items.push({ ic, t, sub, act, id, lvl });
  if (!S.roster.length) add("🎤", "Signe ton premier artiste", "Le Mercato t'attend", "tab", "market", "hot");
  S.roster.forEach(r => {
    const a = A(r.id), w = W(r.id);
    if (r.energy < 25 && (r.act === "studio" || r.act === "scene" || r.act === "promo")) add("🥵", `${a.name} est épuisé`, `Énergie ${Math.round(r.energy)} : passe-le au repos`, "artist", r.id, "hot");
    else if (r.morale < 30) add("😞", `${a.name} a le moral à zéro`, "Repos, quartier libre ou un cadeau", "artist", r.id, "hot");
    if (r.wish) add("💭", `${a.name} te demande quelque chose`, r.wish.txt, "artist", r.id);
    const planned = (S.planned || []).find(x => x.aid === r.id && x.week > S.week);
    const proj = r.tracks.filter(t => !t.single).length;
    if (planned) add("📅", `« ${planned.title} » sort ${dateLbl(planned.week)}`, `Dans ${planned.week - S.week} sem. · la hype monte`, "tab", "releases");
    else if (proj >= 4 && projThisYear(r) < r.lim.maxYear && S.week - w.lastRel >= 6) add("💿", `${a.name} a ${proj} sons prêts`, proj >= 10 ? "De quoi sortir un album" : "De quoi sortir un EP", "newrel", r.id, "go");
    else if (r.tracks.length && S.week - (w.lastSingle ?? -99) >= 6 && w.hype < 40) add("🎵", `Relance ${a.name} avec un single`, `Hype ${Math.round(w.hype)} : un clip la ferait monter`, "newsingle", r.id, "go");
    if (r.contract.end - S.week <= 8 && r.contract.end - S.week > 0) add("📜", `Contrat de ${a.name} bientôt fini`, `Encore ${r.contract.end - S.week} sem.`, "artist", r.id);
  });
  if (S.roster.length && S.roster.length < 3 && S.label.cash > 200000) add("➕", "Agrandis ton roster", "Tu as de quoi signer un autre artiste", "tab", "market");
  const ns = STUDIO[S.label.studio + 1];
  if (ns && S.label.cash > ns.cost * 2.5) add("🎛️", `Passe au ${ns.n}`, `${fmtE(ns.cost)} · meilleurs sons, ${ns.ups} amélio./sem`, "upgrade", "");
  if (!items.length) return `<div class="todo mt12"><div class="todo-h"><b>Cette semaine</b></div><div class="todo-ok">✅ Tout roule. Choisis les activités et passe à la semaine suivante.</div></div>`;
  const ord = { hot: 0, go: 1, "": 2 };
  items.sort((a, b) => ord[a.lvl] - ord[b.lvl]);
  const shown = items.slice(0, 5);
  return `<div class="todo mt12"><div class="todo-h"><b>À faire cette semaine</b><span class="muted">${items.length}</span></div>${shown.map(x => `<button class="todo-i ${x.lvl}" data-act="${x.act}" ${x.act === "tab" ? `data-v="${x.id}"` : `data-id="${x.id}"`}><span class="ic">${x.ic}</span><span class="tx"><b>${esc(x.t)}</b><small>${esc(x.sub)}</small></span><svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button>`).join("")}</div>`;
}

// ---------- Artistes
function scrArtists() {
  if (!S.roster.length) return `<h1 class="page">Artistes</h1><div class="empty"><div class="e">🎤</div>Aucun artiste signé.<br><button class="btn pri mt12" data-act="tab" data-v="market">Aller au Mercato</button></div>`;
  return `<h1 class="page">Artistes</h1><p class="sub">Choisis l'activité de la semaine pour chacun.</p><div class="cgrid wide">` +
    S.roster.map((r, i) => {
      const a = A(r.id), w = W(r.id);
      const left = r.contract.end - S.week;
      const small = !!FOLDS["card:" + r.id];
      return `<div class="card rosterc ${small ? "compact" : ""}" ${i === 0 ? 'data-tut="roster-card"' : ""}>
        <button class="cardfold" data-act="cardfold" data-id="${r.id}" aria-label="Replier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>
        ${small ? `<div class="mini" data-act="cardfold" data-id="${r.id}">${portrait(r.id)}<div class="info"><b>${esc(a.name)}</b><span>${ACTS[r.act].e} ${ACTS[r.act].n} · ⚡${Math.round(r.energy)} · 🙂${Math.round(r.morale)} · ${r.tracks.length}🎵</span></div><span class="tag gold num">${ovr(r.id)}</span><span class="tag acc num">#${S.ranks[r.id]}</span></div>` : ""}
        <div class="rcard">
          <div class="scene" data-act="artist" data-id="${r.id}"><canvas class="px" data-scene="${r.id}" data-kind="${r.act}"></canvas><span class="lbl ${r.act}"><i></i>${ACTS[r.act].n}</span></div>
          <div style="min-width:0" data-act="artist" data-id="${r.id}">
            <div class="flex between"><b style="font-size:16px;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.name)}</b><span class="flex" style="gap:5px"><span class="tag gold num" title="Note globale">${ovr(r.id)}</span><span class="tag acc num">#${S.ranks[r.id]}</span></span></div>
            <div class="muted" style="font-size:12px">${a.prom ? "🌟 " : ""}${a.style} · Pop ${Math.round(w.pop)} · ${r.tracks.length} sons</div>${r.wish || r.show ? `<div class="tags">${r.wish ? `<span class="tag pink">💭 Demande</span>` : ""}${r.show ? `<span class="tag gold">🎟️ ${venuesFor().find(v => v.k === r.show.venue).n} · ${dateLbl(r.show.week)}</span>` : ""}</div>` : ""}
            <div class="bars">${bar("Énergie", r.energy, eCol(r.energy))}${bar("Moral", r.morale, eCol(r.morale))}${bar("Hype", w.hype, "var(--accent)")}</div>
          </div>
        </div>
        <div class="seg" ${i === 0 ? 'data-tut="acts"' : ""}>${Object.keys(ACTS).map(k => `<button class="${r.act === k ? "on" : ""}" data-act="setact" data-id="${r.id}" data-v="${k}" ${i === 0 ? `data-tut="act-${k}"` : ""}><span class="e">${ACTS[k].e}</span>${ACTS[k].n}</button>`).join("")}</div>
        <div class="flex between mt8" style="font-size:11.5px"><span class="muted">${r.auto ? '<span class="tag green">AUTO</span> ' : ""}${r.forced ? '<span class="tag red">ARRÊT</span> ' : ""}Contrat : ${left > 0 ? Math.ceil(left / 4.33) + " mois" : "expiré"}</span><span class="muted">Projets : ${projThisYear(r)}/${r.lim.maxYear} cette année</span></div>
        <div class="rq"><button data-act="artist" data-id="${r.id}">👤 Fiche</button><button data-act="newsingle" data-id="${r.id}" ${r.tracks.length ? "" : "disabled"}>🎵 Single</button><button data-act="newrel" data-id="${r.id}" ${r.tracks.filter(t => !t.single).length >= 4 ? "" : "disabled"}>💿 Projet</button></div>
      </div>`;
    }).join("") + `</div>`;
}
const projThisYear = r => r.rel.filter(w => S.week - w < 52).length;

// ---------- Sorties
function scrReleases() {
  const seg = VIEW.relSeg || "all";
  let mine = S.releases.slice().sort((a, b) => b.week - a.week);
  if (seg === "proj") mine = mine.filter(r => r.type !== "single");
  if (seg === "single") mine = mine.filter(r => r.type === "single" || r.type === "etb");
  const live = mine.filter(r => r.alive), past = mine.filter(r => !r.alive);
  const relRow = r => {
    const a = A(r.aid), c = certOf(r), sg = r.type === "single" || r.type === "etb", etb = r.type === "etb";
    return `<div class="card ${sg ? "single-card" : ""}"><div class="rel">
      <div class="cover ${sg ? "vinyl" : ""}" style="background:${STYLE_COL[a.style]}"><canvas class="px" data-cover="${r.aid}"></canvas>${sg ? `<i class="hole"></i>` : ""}</div>
      <div style="flex:1;min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.title)}</b>
      <span class="muted" style="font-size:12px">${esc(a.name)}${r.feat ? " feat. " + esc(A(r.feat).name) : ""} · Q${r.q}</span>
      <div class="tags">${etb ? `<span class="tag pink">🗑️ Empty the bin · ${r.nTracks} sons</span>` : sg ? `<span class="tag pink">🎵 Single</span>` : `<span class="tag acc">💿 ${TYPES[r.type].n}</span>`}${r.viral ? `<span class="tag gold">🔥 Viral</span>` : ""}${r.clip ? `<span class="tag">🎬 ${CLIPS[r.clip].n}</span>` : ""}${r.singlesIn ? `<span class="tag">${r.singlesIn} single${r.singlesIn > 1 ? "s" : ""} inclus</span>` : ""}${c ? `<span class="cert ${c.cls}">${c.name}</span>` : ""}<span class="tag">Peak #${r.peak < 99 ? r.peak : "—"}</span></div></div>
      <div class="right" style="text-align:right"><b class="num">${fmtN(r.total)}</b><small class="muted" style="font-size:11px">${r.unit === "streams" ? "streams" : "ventes"}</small>${r.alive ? `<div style="font-size:11px" class="up num">+${fmtN(r.cur)}/sem</div>` : ""}</div>
    </div></div>`;
  };
  return `<h1 class="page">Sorties</h1><p class="sub">Les singles font monter la hype, les projets font les ventes.</p>
    <div class="grid2">
      <button class="relbtn single" data-act="newsingle" data-tut="new-release"><span class="e">🎵</span><b>Single</b><small>1 son · clip · viral</small></button>
      <button class="relbtn proj" data-act="newrel"><span class="e">💿</span><b>EP / Album</b><small>4 à 18 sons · ventes</small></button>
    </div>
    <div class="seg" style="margin-top:16px">${[["all", "Tout"], ["single", "Singles"], ["proj", "Projets"]].map(([k, l]) => `<button class="${seg === k ? "on" : ""}" data-act="relseg" data-v="${k}">${l}</button>`).join("")}</div>
    ${calHtml()}
    <h3 class="sec">En cours <span class="muted">${live.length}</span></h3>
    ${live.length ? `<div class="cgrid">${live.map(relRow).join("")}</div>` : `<div class="empty"><div class="e">💿</div>Rien en ce moment.</div>`}
    ${past.length ? `<h3 class="sec">Discographie du label</h3><div class="cgrid">${past.slice(0, 30).map(relRow).join("")}</div>` : ""}`;
}

function empireHtml() {
  const E = S.empire || {};
  const L = S.label;
  const beats = (E.beats || []).map(k => BEATS.find(b => b.k === k)).filter(Boolean);
  return `<h3 class="sec">🏗️ Empire du label</h3>
    <div class="card">
      <div class="uprow" style="border-top:0"><div class="ic">🏠</div><div class="ut"><b>Ta salle de concert</b><small>${E.venue ? "3 000 places : tes artistes y jouent sans location, +6 k€/sem de location aux autres" : `Réputation ${EMPIRE.venueRep} requise · tes artistes y jouent sans frais`}</small></div>${E.venue ? `<span class="tag green">Ouverte</span>` : `<button class="btn sm ${L.cash >= EMPIRE.venue && L.rep >= EMPIRE.venueRep ? "pri" : ""}" data-act="build" data-v="venue" ${L.cash < EMPIRE.venue || L.rep < EMPIRE.venueRep ? "disabled" : ""}>${fmtE(EMPIRE.venue)}</button>`}</div>
      <div class="uprow"><div class="ic">🎪</div><div class="ut"><b>Ton festival</b><small>${E.festival ? `Chaque été (S27), ${fmtE(EMPIRE.festivalYear)} d'organisation : billetterie, hype pour tout le roster, réputation` : `Réputation ${EMPIRE.festivalRep} requise · une édition chaque été`}</small></div>${E.festival ? `<span class="tag green">Créé</span>` : `<button class="btn sm ${L.cash >= EMPIRE.festival && L.rep >= EMPIRE.festivalRep ? "pri" : ""}" data-act="build" data-v="festival" ${L.cash < EMPIRE.festival || L.rep < EMPIRE.festivalRep ? "disabled" : ""}>${fmtE(EMPIRE.festival)}</button>`}</div>
      <div class="uprow"><div class="ic">🗓️</div><div class="ut"><b>Organisateur</b><small>${E.orga ? (() => { const n = S.roster.filter(r => orgaCfg(r.id).on).length; return n ? `Gère les concerts de ${n} artiste${n > 1 ? "s" : ""} · ${fmtE(ORGA.sal)}/sem` : "Embauché · active-le pour tes artistes"; })() : `Réserve les concerts automatiquement${L.rep < ORGA.rep ? ` · réputation ${ORGA.rep} requise` : ""}`}</small></div><button class="btn sm ${!E.orga && L.cash >= ORGA.cost && L.rep >= ORGA.rep ? "pri" : ""}" data-act="orga">${E.orga ? "Régler" : fmtE(ORGA.cost)}</button></div>
      <div class="uprow"><div class="ic">🎛️</div><div class="ut"><b>Beatmakers maison</b><small>${beats.length ? beats.map(b => b.e + " " + b.n).join(" · ") : "Ils améliorent tous les sons du label"}</small></div><button class="btn sm" data-act="beats">${beats.length}/${BEAT_MAX}</button></div>
    </div>`;
}
function beatsHtml() {
  const mine = (S.empire && S.empire.beats) || [];
  return `<h2>🎛️ Beatmakers maison</h2><p class="muted" style="margin:0">Chaque beatmaker améliore la qualité de tous les sons du label (bonus en plus s'il colle au style de l'artiste) et accélère le studio. ${BEAT_MAX} maximum.</p>
    <div class="card mt12">${BEATS.map(b => { const on = mine.includes(b.k); return `<div class="uprow"><div class="ic">${b.e}</div><div class="ut"><b>${b.n}</b><small>+${b.q} qualité (+3 en ${b.styles.join(", ")}) · +${Math.round(b.sp * 100)} % de sons · ${fmtE(b.sal)}/sem</small></div>${on ? `<button class="btn sm danger" data-act="beat" data-v="${b.k}">Libérer</button>` : `<button class="btn sm pri" data-act="beat" data-v="${b.k}" ${mine.length >= BEAT_MAX || S.label.cash < b.sal * 8 ? "disabled" : ""}>Signer · ${fmtE(b.sal * 8)}</button>`}</div>`; }).join("")}</div>`;
}

// ---------- Victoires (fin d'année) & score d'héritage
function computeVictoires(year) {
  const pickW = list => { const ws = [5, 3, 2, 1.5, 1].slice(0, list.length); let t = Math.random() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) { t -= ws[i]; if (t <= 0) return i; } return 0; };
  const cats = [];
  const art = Object.entries(S.yearStats || {}).filter(([id]) => DB[id]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => ({ aid: id, t: A(id).name }));
  if (art.length) cats.push({ n: "Artiste de l'année", e: "👑", nom: art });
  const alb = (S.yearRel || []).filter(x => x.type === "album" && DB[x.aid]).map(x => Object.assign({}, x, { sc: x.w1 * (x.press ? 0.6 + x.press / 15 : 1) })).sort((a, b) => b.sc - a.sc).slice(0, 5);
  if (alb.length) cats.push({ n: "Album de l'année", e: "💿", nom: alb.map(x => ({ aid: x.aid, t: `« ${x.t} »` })) });
  const sgl = (S.yearRel || []).filter(x => x.type === "single" && DB[x.aid]).sort((a, b) => b.w1 - a.w1).slice(0, 5);
  if (sgl.length) cats.push({ n: "Single de l'année", e: "🎵", nom: sgl.map(x => ({ aid: x.aid, t: `« ${x.t} »` })) });
  const start = S.popYear || {};
  const rev = Object.keys(S.w).filter(id => DB[id] && start[id] !== undefined && start[id] < 65).map(id => [id, S.w[id].pop - start[id]]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (rev.length) cats.push({ n: "Révélation de l'année", e: "🚀", nom: rev.map(([id]) => ({ aid: id, t: A(id).name })) });
  let pts = 0, wins = 0, noms = 0;
  cats.forEach(c => {
    c.win = pickW(c.nom);
    c.nom.forEach((x, i) => {
      if (W(x.aid) && W(x.aid).owner === "me") {
        noms++; pts += 2;
        if (i === c.win) { wins++; pts += 10; const r = rosterOf(x.aid); if (r) r.morale = clamp(r.morale + 20, 0, 100); W(x.aid).hype = clamp(W(x.aid).hype + 15, 0, 100); }
      }
    });
  });
  S.prestige = (S.prestige || 0) + pts;
  S.stats.victories = (S.stats.victories || 0) + wins;
  S.label.rep = clamp(S.label.rep + wins * 1 + noms * 0.2, 0, 100);
  S.yearRel = [];
  if (wins) news("🏆", `${S.label.name} remporte ${wins} Victoire(s) en ${year} !`);
  return { year, cats, pts, wins, noms };
}
function victoiresHtml(res) {
  const star = (() => { for (const c of res.cats) { const x = c.nom[c.win]; if (x && W(x.aid) && W(x.aid).owner === "me") return x.aid; } const f = res.cats[0] && res.cats[0].nom[res.cats[0].win]; return f ? f.aid : null; })();
  const sub = `${res.wins ? `${res.wins} trophée(s) pour ${esc(S.label.name)} !` : res.noms ? `${res.noms} nomination(s) pour ${esc(S.label.name)}.` : "Aucune nomination pour ton label cette année."} Prestige +${res.pts}`;
  return `${star ? momentHtml({ id: star, kind: "trophy", tone: res.wins ? "gold" : "red", badge: `🏆 Cérémonie ${res.year}`, title: "Les Victoires du rap", sub }) : `<div class="center"><h2>🏆 Les Victoires du rap</h2><p class="muted">${sub}</p></div>`}
    ${res.cats.map(c => `<div class="card mt12"><b>${c.e} ${c.n}</b><div class="noms">${c.nom.map((x, i) => `<div class="nom ${i === c.win ? "win" : ""} ${W(x.aid) && W(x.aid).owner === "me" ? "mine" : ""}">${portrait(x.aid)}<div><b>${esc(x.t)}</b><small>${esc(A(x.aid).name)}${W(x.aid) && W(x.aid).owner === "me" ? " · " + esc(S.label.name) : ""}</small></div>${i === c.win ? "<span>🏆</span>" : ""}</div>`).join("")}</div></div>`).join("")}
    <button class="btn pri block mt12" data-act="closesheet">Continuer</button>`;
}
function legacyScore() {
  const st = S.stats;
  const parts = [
    ["Prestige (Victoires)", (S.prestige || 0) * 100],
    ["Certifications", st.certs * 15],
    ["Meilleur classement", Math.max(0, 101 - Math.min(st.bestRank, 101)) * 25],
    ["N°1 du classement", (st.n1 || 0) * 300],
    ["Réputation", Math.round(S.label.rep) * 40],
    ["Trésorerie", Math.round(Math.log10(Math.max(1, S.label.cash)) * 400)],
    ["Empire (salle, festival)", ((S.empire && S.empire.venue) ? 1500 : 0) + ((S.empire && S.empire.festival) ? 2500 : 0)]
  ];
  return { total: parts.reduce((t, x) => t + x[1], 0), parts };
}
function finalHtml() {
  const sc = legacyScore();
  let best = 0; try { best = +localStorage.getItem("rapmanager:best") || 0; if (sc.total > best) localStorage.setItem("rapmanager:best", sc.total); } catch (e) {}
  S.finalScore = sc.total;
  const fstar = S.roster.length ? S.roster.slice().sort((a, b) => S.ranks[a.id] - S.ranks[b.id])[0].id : null;
  return `${fstar ? momentHtml({ id: fstar, kind: "crown", tone: "gold", badge: `👑 10 ans de ${esc(S.label.name)}`, title: "Ton héritage" }) : ""}<div class="center">${fstar ? "" : `<h2>👑 Ton héritage</h2>`}
    <div class="big num grad-text" style="font-size:44px;font-weight:900">${fmtN(sc.total)}</div><p class="muted">points${sc.total > best ? " · nouveau record !" : best ? " · record : " + fmtN(best) : ""}</p></div>
    <div class="card">${sc.parts.map(([n, v]) => `<div class="flex between mt8"><span class="muted">${n}</span><b class="num">${fmtN(v)}</b></div>`).join("")}</div>
    <p class="muted center" style="font-size:12.5px">La partie continue : tu peux encore améliorer ton héritage.</p>
    <button class="btn pri block mt12" data-act="closesheet">Continuer en mode libre</button>`;
}

function calHtml() {
  const items = (S.planned || []).map(x => ({ week: x.week, mine: 1, t: x.title, aid: x.aid, type: x.type }))
    .concat((S.cal || []).filter(c => !c.done && c.week >= S.week).map(c => ({ week: c.week, mine: 0, t: c.title, aid: c.aid, lab: c.lab })))
    .filter(x => x.week <= S.week + 16).sort((x, y) => x.week - y.week);
  return `<h3 class="sec">📅 Calendrier <span class="muted">${items.length}</span></h3>
    <div class="card cal">${items.map(x => `<div class="calrow ${x.mine ? "mine" : ""}"><span class="cw">${dateLbl(x.week)}</span><span class="ct"><b>« ${esc(x.t)} »</b><small>${esc(A(x.aid).name)} · ${x.mine ? esc(S.label.name) : esc(labelOf(x.lab) ? labelOf(x.lab).name : "")}</small></span><span>${x.mine ? "📅" : "⚔️"}</span></div>`).join("") || `<p class="muted" style="margin:0;font-size:13px">Rien d'annoncé pour l'instant. Les labels rivaux annoncent leurs gros albums quelques semaines à l'avance.</p>`}</div>`;
}

// ---------- Mercato
function scrMarket() {
  const V = VIEW;
  const pool = Object.values(DB).filter(a => (V.marketSeg === "real" ? a.real : !a.real) && W(a.id) && W(a.id).owner !== "me");
  let list = pool.filter(a => {
    if (V.marketQ && !a.name.toLowerCase().includes(V.marketQ.toLowerCase())) return false;
    if (V.marketGen !== "all" && genLabel(a.debut) !== V.marketGen) return false;
    if (V.marketStyle !== "all" && a.style !== V.marketStyle) return false;
    if (V.marketUnlocked && S.label.rep < repNeeded(a.id)) return false;
    if (V.marketBudget && price(a.id) > S.label.cash) return false;
    if (V.marketProm && !a.prom) return false;
    if (V.marketFree && W(a.id).owner) return false;
    return true;
  });
  const key = { pop: a => -W(a.id).pop, cheap: a => price(a.id), rank: a => S.ranks[a.id], hot: a => -(W(a.id).pot - W(a.id).pop), rate: a => -a.rate };
  list.sort((x, y) => key[V.marketSort](x) - key[V.marketSort](y));
  const total = list.length;
  list = list.slice(0, V.marketLimit);
  const gens = ["all", "Nouvelle école", "Années 2010", "Années 2000", "Légende"];
  const sorts = [["pop", "Plus populaires"], ["cheap", "Moins chers"], ["rank", "Classement"], ["hot", "Potentiel"], ["rate", "Plus productifs"]];
  // filtres actifs (affichés en pastilles quand le menu est fermé)
  const active = [];
  if (V.marketGen !== "all") active.push(["gen", V.marketGen]);
  if (V.marketStyle !== "all") active.push(["style", V.marketStyle]);
  if (V.marketUnlocked) active.push(["unlocked", "Signables"]);
  if (V.marketBudget) active.push(["budget", "Dans mon budget"]);
  if (V.marketProm) active.push(["prom", "Prometteurs"]);
  if (V.marketFree) active.push(["free", "Libres"]);
  if (V.marketSort !== "pop") active.push(["sort", sorts.find(x => x[0] === V.marketSort)[1]]);
  const chip = (act, v, on, label) => `<button class="chip ${on ? "on" : ""}" data-act="${act}" data-v="${v}">${label}</button>`;
  return `<h1 class="page">Mercato</h1><p class="sub">Les stars se débloquent avec ta réputation (${Math.round(S.label.rep)}).</p>
    <div class="seg" style="margin:0 0 12px"><button class="${V.marketSeg === "real" ? "on" : ""}" data-act="mseg" data-v="real">Rappeurs FR</button><button class="${V.marketSeg === "gen" ? "on" : ""}" data-act="mseg" data-v="gen">Jeunes talents</button></div>
    <div class="fbar">
      <input class="search" placeholder="Rechercher un artiste…" value="${esc(V.marketQ)}" data-input="mq">
      <button class="fbtn ${V.marketOpen ? "open" : ""} ${active.length ? "has" : ""}" data-act="mfilt" aria-expanded="${V.marketOpen}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
        Filtres${active.length ? `<i class="cnt">${active.length}</i>` : ""}
        <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
      </button>
    </div>
    <div class="fpanel ${V.marketOpen ? "open" : ""}" id="fpanel"><div class="in"><div class="fbox">
      <div class="fsec"><h4>Génération</h4><div class="wrapchips">${gens.map(g => chip("mgen", g, V.marketGen === g, g === "all" ? "Toutes" : g)).join("")}</div></div>
      <div class="fsec"><h4>Style</h4><div class="wrapchips">${["all", ...Object.keys(STYLE_COL)].map(st => chip("mstyle", st, V.marketStyle === st, st === "all" ? "Tous" : st)).join("")}</div></div>
      <div class="fsec"><h4>Trier par</h4><div class="wrapchips">${sorts.map(([k, l]) => chip("msort", k, V.marketSort === k, l)).join("")}</div></div>
      <div class="fsec">
        <div class="switch"><span>Signables maintenant<small>Réputation suffisante pour négocier</small></span><button class="tg ${V.marketUnlocked ? "on" : ""}" data-act="mtog" data-v="marketUnlocked"></button></div>
        <div class="switch"><span>Dans mon budget<small>Avance ≤ ta trésorerie (${fmtE(S.label.cash)})</small></span><button class="tg ${V.marketBudget ? "on" : ""}" data-act="mtog" data-v="marketBudget"></button></div>
        <div class="switch"><span>🌟 Prometteurs seulement<small>Les artistes à fort potentiel repérés par le label</small></span><button class="tg ${V.marketProm ? "on" : ""}" data-act="mtog" data-v="marketProm"></button></div>
        <div class="switch"><span>🔓 Libres seulement<small>Sans contrat chez un label rival</small></span><button class="tg ${V.marketFree ? "on" : ""}" data-act="mtog" data-v="marketFree"></button></div>
      </div>
      <div class="row-btns" style="margin-top:12px"><button class="btn" data-act="mreset">Réinitialiser</button><button class="btn white" data-act="mfilt">Voir ${total} artiste${total > 1 ? "s" : ""}</button></div>
    </div></div></div>
    ${!V.marketOpen && active.length ? `<div class="apills">${active.map(([k, l]) => `<button class="apill" data-act="mclear" data-v="${k}">${esc(l)}<span aria-hidden="true">✕</span></button>`).join("")}<button class="apill ghost" data-act="mreset">Tout effacer</button></div>` : ""}
    <p class="muted" style="font-size:12.5px;margin:12px 2px 8px">${total} artiste${total > 1 ? "s" : ""}</p>
    <div class="cgrid">${list.map(a => {
      const w = W(a.id), need = repNeeded(a.id), locked = S.label.rep < need;
      return `<div class="card tap ${locked ? "locked" : ""}" data-act="profile" data-id="${a.id}"><div class="artist">
        ${portrait(a.id)}
        <div class="info"><b>${esc(a.name)}</b><span>${a.style} · ${esc(a.city)} · ${a.real ? genLabel(a.debut) : "Talent fictif"}</span>
          ${locked ? `${a.prom ? `<div class="tags">${PROM_TAG}</div>` : ""}<div class="lockline">🔒 Réputation ${need} requise</div>` : `<div class="tags">${w.owner && w.owner !== "me" && labelOf(w.owner) ? `<span class="tag lab" style="--lc:${labelOf(w.owner).col}">🏷️ ${esc(labelOf(w.owner).name)}</span>` : ""}${a.prom ? PROM_TAG : ""}<span class="tag">Pop ${Math.round(w.pop)}</span><span class="tag">#${S.ranks[a.id]}</span><span class="tag">${String(a.rate).replace(".", ",")}/an</span>${!a.real ? `<span class="tag green">${(w.scout || 0) >= 1 ? "Potentiel " + (w.pot >= 85 ? "★★★" : w.pot >= 72 ? "★★" : "★") : "Potentiel ?"}</span>` : ""}</div>`}</div>
        <div class="right"><b class="num">${fmtE(priceFor(a.id))}</b><small>${w.owner && w.owner !== "me" ? "rachat" : "avance"}</small></div>
      </div></div>`;
    }).join("") || `<div class="empty"><div class="e">🔍</div>Aucun artiste ne correspond.<br><button class="btn mt12" data-act="mreset">Réinitialiser les filtres</button></div>`}</div>
    ${total > V.marketLimit ? `<button class="btn block mt12" data-act="mmore">Voir plus (${total - V.marketLimit})</button>` : ""}`;
}

// ---------- Classements
function scrCharts() {
  const V = VIEW;
  const segs = [["live", "Live"], ["labels", "Labels"], ["proj", "Projets"], ["singles", "Singles"], ["palm", "Palmarès"]];
  let body = "";
  if (V.chartSeg === "live") {
    let ids = S.rankList;
    if (V.chartMine) ids = ids.filter(id => S.w[id].owner === "me");
    const shown = ids.slice(0, V.chartLimit);
    body = `<div class="chips" style="margin-bottom:8px"><button class="chip ${!V.chartMine ? "on" : ""}" data-act="cmine" data-v="0">Tous</button><button class="chip ${V.chartMine ? "on" : ""}" data-act="cmine" data-v="1">Mes artistes</button></div>
    <div class="card" style="padding:4px 10px">${shown.map(id => {
      const rk = S.ranks[id], pv = S.prevRanks[id] || rk, d = pv - rk, a = A(id), w = W(id);
      return `<div class="rank ${w.owner === "me" ? "mine" : ""} ${rk === 1 ? "top3-1" : ""}" data-act="${w.owner === "me" ? "artist" : "profile"}" data-id="${id}">
        <div class="pos num">${rk}</div>
        <div class="mv ${d > 0 ? "up" : d < 0 ? "down" : "muted"}">${d > 0 ? "▲" + d : d < 0 ? "▼" + (-d) : "•"}</div>
        ${portrait(id)}
        <div style="min-width:0"><b style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.name)}</b><span class="muted" style="font-size:11.5px">${a.prom ? "🌟 " : ""}${a.style}${w.owner && w.owner !== "me" && labelOf(w.owner) ? ` · <span style="color:${labelOf(w.owner).col}">${esc(labelOf(w.owner).name)}</span>` : ""}${w.owner === "me" ? ` · <span class="grad-text" style="font-weight:700">${esc(S.label.name)}</span>` : ""}</span></div>
        <div class="sc"><b class="num">${w.score.toFixed(1)}</b>pts</div>
      </div>`;
    }).join("") || `<div class="empty">Aucun artiste.</div>`}</div>
    ${ids.length > V.chartLimit ? `<button class="btn block mt12" data-act="cmore">Voir plus</button>` : ""}`;
  } else if (V.chartSeg === "labels") {
    const labs = [{ id: "me", name: S.label.name, col: "#ff4d8d" }].concat(S.labels || []);
    const rows = labs.map(l => {
      const ids = Object.keys(S.w).filter(id => S.w[id].owner === l.id && DB[id]).sort((x, y) => S.w[y].score - S.w[x].score);
      const score = ids.slice(0, 8).reduce((t, id) => t + (S.w[id].score || 0), 0);
      return { l, ids, score };
    }).sort((x, y) => y.score - x.score);
    body = `<div class="card" style="padding:4px 10px">${rows.map((x, i) => `<div class="rank ${x.l.id === "me" ? "mine" : ""} ${i === 0 ? "top3-1" : ""}">
      <div class="pos num">${i + 1}</div><div></div><div class="labdot" style="background:${x.l.col}"></div>
      <div style="min-width:0"><b style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.l.name)}</b><span class="muted" style="font-size:11.5px">${x.ids.length} artiste(s)${x.ids[0] ? " · " + esc(A(x.ids[0]).name) + " #" + S.ranks[x.ids[0]] : ""}</span></div>
      <div class="sc"><b class="num">${Math.round(x.score)}</b>pts</div></div>`).join("")}</div>
      <p class="muted" style="font-size:12px;margin:10px 2px">Score = total des 8 meilleurs artistes du label au classement live.</p>`;
  } else if (V.chartSeg === "proj" || V.chartSeg === "singles") {
    const unit = V.chartSeg === "proj" ? "eq" : "streams";
    const list = S.releases.concat(S.npc).filter(r => r.alive && r.unit === unit).sort((a, b) => b.cur - a.cur).slice(0, 30);
    body = `<div class="card" style="padding:4px 10px">${list.map((r, i) => {
      const a = A(r.aid);
      return `<div class="rank ${r.owner === "me" ? "mine" : ""} ${i === 0 ? "top3-1" : ""}"><div class="pos num">${i + 1}</div><div class="mv muted">${r.age <= 1 ? '<span class="tag pink" style="padding:1px 4px">NEW</span>' : ""}</div>${portrait(r.aid)}
      <div style="min-width:0"><b style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.title)}</b><span class="muted" style="font-size:11.5px">${esc(a.name)} · ${TYPES[r.type].n}</span></div>
      <div class="sc"><b class="num">${fmtN(r.cur)}</b>${unit === "eq" ? "ventes" : "streams"}</div></div>`;
    }).join("") || `<div class="empty"><div class="e">📀</div>Pas encore de sorties cette saison.<br>Avance de quelques semaines.</div>`}</div>`;
  } else {
    body = S.palmares.length ? S.palmares.slice().reverse().map(p => `<div class="card"><div class="flex between"><b style="font-size:18px">${p.year}</b><span class="tag gold">Artiste de l'année</span></div>
      <div class="artist mt8">${portrait(p.top[0])}<div class="info"><b>${esc(A(p.top[0]).name)}</b><span>${p.top.slice(1, 5).map((id, i) => `${i + 2}. ${esc(A(id).name)}`).join(" · ")}</span></div></div>
      ${p.mine ? `<div class="divider"></div><div class="muted" style="font-size:12.5px">Ton meilleur artiste : <b style="color:var(--text)">${esc(A(p.mine).name)}</b> (#${p.mineRank})</div>` : ""}</div>`).join("")
      : `<div class="empty"><div class="e">🏆</div>Le palmarès se remplit à la fin de chaque année.</div>`;
  }
  return `<h1 class="page">Classement</h1><p class="sub">${dateLbl()} · Mis à jour chaque semaine</p>
    <div class="seg" style="margin:0 0 12px">${segs.map(([k, l]) => `<button class="${V.chartSeg === k ? "on" : ""}" data-act="cseg" data-v="${k}">${l}</button>`).join("")}</div>${body}`;
}

// ---------------------------------------------------------------- sheets
let sheetStack = 0;
const sheetOpen = () => !!$(".sheet");
function openSheet(html, opts = {}) {
  closeSheet(true);
  const root = $("#sheet-root");
  root.innerHTML = `<div class="sheet-bg" data-act="${opts.locked ? "" : "closesheet"}"></div><div class="sheet" role="dialog"><div class="grab"></div>${opts.locked ? "" : `<button class="iconbtn close" data-act="closesheet" aria-label="Fermer">${ICONS.x}</button>`}<div class="sheet-body">${html}</div></div>`;
  hydrate(root);
  document.body.classList.add("sheet-open");
  SFX.play("modal-open-rise");
  renderTut();
}
function updateSheet(html) {
  const b = $(".sheet-body"); if (!b) return;
  b.innerHTML = html; hydrate(b);
}
function closeSheet(silent) {
  const root = $("#sheet-root");
  document.body.classList.remove("sheet-open");
  if (!root.innerHTML) return;
  root.innerHTML = "";
  if (!silent) { SFX.play("modal-close-fall"); setTimeout(() => { renderTut(); flushModals(); }, 120); }
}

// ---------- grands moments : scène + titre
function momentHtml(o) {
  return `<div class="moment tone-${o.tone || "acc"}"><div class="mscene"><canvas class="px" data-scene="${o.id}" data-kind="${o.kind}" ${o.id2 ? `data-scene2="${o.id2}"` : ""}></canvas><i class="mshine"></i>${o.badge ? `<span class="mbadge">${o.badge}</span>` : ""}</div>
    <h2 class="mtitle">${o.title}</h2>${o.sub ? `<p class="msub">${o.sub}</p>` : ""}</div>`;
}
function flushModals() {
  if (sheetOpen() || !modalQueue.length) return;
  const m = modalQueue.shift();
  if (m.type === "cert") {
    const a = A(m.rel.aid);
    SFX.play(m.c.cls === "dia" ? "achievement" : "success-celebrate");
    confetti();
    const tier = m.c.cls === "dia" ? "diamant" : m.c.cls === "pla" ? "platine" : "gold";
    openSheet(`${momentHtml({ id: m.rel.aid, kind: tier, tone: tier, badge: tier === "diamant" ? "💎 Certification" : tier === "platine" ? "💿 Certification" : "📀 Certification",
      title: m.c.name === "Or" ? "Disque d'or !" : m.c.name === "Diamant" ? "Disque de diamant !" : esc(m.c.name) + " !",
      sub: `« ${esc(m.rel.title)} » de <b>${esc(a.name)}</b> atteint <b>${fmtN(m.rel.total)}</b> ${m.rel.unit === "streams" ? "streams" : "ventes"}.` })}
      <button class="btn pri block mt16" data-act="closesheet">Incroyable</button>`);
  } else if (m.type === "event") {
    if (!S.roster.length) return flushModals();
    const ev = randomEvent();
    if (!ev) return flushModals();
    SFX.play("notification-gentle-bell");
    window.__ev = ev;
    openSheet(evHtml(ev), { locked: true });
  } else if (m.type === "renew") {
    const r = rosterOf(m.id); if (!r) return flushModals();
    openSheet(renewHtml(m.id), { locked: true });
  } else if (m.type === "quit") {
    const r = rosterOf(m.id); if (!r) return flushModals();
    const a = A(m.id), pay = Math.round(price(m.id) * 0.3);
    SFX.play("warning-buzz");
    openSheet(`${momentHtml({ id: m.id, kind: "rain", tone: "red", badge: "😤 Crise", title: `${esc(a.name)} veut partir`, sub: "Son moral est au plus bas depuis des semaines. Il menace de rompre son contrat." })}
      <div style="display:grid;gap:8px;margin-top:16px"><button class="btn pri block" data-act="quitpay" data-id="${m.id}" data-v="${pay}" ${S.label.cash < pay ? "disabled" : ""}>Le convaincre (prime ${fmtE(pay)})</button><button class="btn danger block" data-act="quitlet" data-id="${m.id}">Le laisser partir</button></div>`, { locked: true });
  } else if (m.type === "year") {
    const top = Object.entries(S.yearStats).sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(id => DB[id]).slice(0, 10);
    const mineIds = S.roster.map(r => r.id);
    const mine = top.find(id => mineIds.includes(id)) || (mineIds.length ? mineIds.slice().sort((a, b) => S.ranks[a] - S.ranks[b])[0] : null);
    const start = S.popYear || {};
    const deltas = Object.keys(S.w).filter(x => DB[x] && start[x] !== undefined).map(x => [x, S.w[x].pop - start[x]]).sort((p1, p2) => p2[1] - p1[1]);
    const riser = deltas[0], faller = deltas[deltas.length - 1];
    const pal = { year: m.year, top: top.length ? top : S.rankList.slice(0, 10), mine, mineRank: mine ? S.ranks[mine] : null, best: S.yearBest,
      riser: riser && riser[1] > 2 ? [riser[0], Math.round(riser[1])] : null, faller: faller && faller[1] < -2 ? [faller[0], Math.round(faller[1])] : null };
    S.popYear = {}; Object.keys(S.w).forEach(x => S.popYear[x] = S.w[x].pop);
    S.palmares.push(pal); S.yearStats = {}; S.yearBest = null; save();
    SFX.play("level-up"); confetti();
    const yHead = mine || pal.top[0];
    openSheet(`${yHead ? momentHtml({ id: yHead, kind: "nye", tone: "acc", badge: `🎆 Bilan ${m.year}`, title: `L'année ${m.year} en rap FR`, sub: mine ? `${esc(A(mine).name)} termine l'année #${S.ranks[mine]}.` : "" }) : `<div class="center"><h2>L'année ${m.year} en rap FR</h2></div>`}
      <div class="card mt12">${pal.top.slice(0, 5).map((id, i) => `<div class="rank ${W(id).owner === "me" ? "mine" : ""}"><div class="pos num">${i + 1}</div><div></div>${portrait(id)}<div><b>${esc(A(id).name)}</b><div class="muted" style="font-size:11.5px">${A(id).style}</div></div><div class="sc">${i === 0 ? "👑" : ""}</div></div>`).join("")}</div>
      ${pal.riser || pal.faller ? `<div class="grid2">${pal.riser ? `<div class="kpi"><small>🚀 Révélation</small><b style="font-size:15px">${esc(A(pal.riser[0]).name)}</b><div class="delta up">+${pal.riser[1]} pop</div></div>` : "<div></div>"}${pal.faller ? `<div class="kpi"><small>📉 Chute de l'année</small><b style="font-size:15px">${esc(A(pal.faller[0]).name)}</b><div class="delta down">${pal.faller[1]} pop</div></div>` : ""}</div>` : ""}
      ${pal.best ? `<div class="card"><small class="muted">Meilleur projet du label</small><div><b>${esc(pal.best.title)}</b> — ${esc(A(pal.best.aid).name)} · ${fmtN(pal.best.total)} ventes</div></div>` : ""}
      <button class="btn pri block mt16" data-act="closesheet">Attaquer ${m.year + 1}</button>`);
  } else if (m.type === "n1") {
    SFX.play("achievement"); confetti();
    openSheet(`${momentHtml({ id: m.id, kind: "crown", tone: "gold", badge: "👑 Classement live", title: `${esc(A(m.id).name)} est N°1`, sub: `Ton artiste est le plus gros rappeur du pays. ${esc(S.label.name)} entre dans l'histoire.` })}<button class="btn pri block mt16" data-act="closesheet">Le roi de la ville</button>`);
  } else if (m.type === "ach") {
    const a = ACH().find(x => x.id === m.id); if (!a) return flushModals();
    SFX.play("achievement"); confetti();
    openSheet(`<div class="center"><div class="tag gold" style="margin-bottom:10px">SUCCÈS DÉBLOQUÉ</div><div class="medal">${a.icon || "🏆"}</div>
      <h2>${esc(a.title)}</h2><p class="muted">${esc(a.desc || "")}</p>${a.reward ? `<p class="up" style="font-weight:800;font-size:18px">+${fmtE(a.reward)}</p>` : ""}
      <div class="row-btns"><button class="btn" data-act="achlist">Voir tous les succès</button><button class="btn pri" data-act="closesheet">Stylé</button></div></div>`);
  } else if (m.type === "victoires") {
    if (!m.res || !m.res.cats.length) return flushModals();
    SFX.play(m.res.wins ? "achievement" : "notification-gentle-bell"); if (m.res.wins) confetti();
    openSheet(victoiresHtml(m.res));
  } else if (m.type === "final") {
    SFX.play("achievement"); confetti();
    openSheet(finalHtml());
  } else if (m.type === "festival") {
    SFX.play("achievement"); confetti();
    const head = S.roster.slice().sort((x, y) => W(y.id).pop - W(x.id).pop)[0];
    openSheet(`${head ? momentHtml({ id: head.id, kind: "festival", tone: "pink", badge: `🎪 Édition ${curYear()}`, title: `Festival ${esc(S.label.name)}`, sub: `${esc(A(head.id).name)} en tête d'affiche.` }) : `<h2>🎪 Festival ${esc(S.label.name)} ${curYear()}</h2>`}
      <div class="card"><div class="flex between"><span class="muted">Festivaliers</span><b class="num">${fmtN(m.att)}</b></div>
      <div class="flex between mt8"><span class="muted">Billetterie (part du label)</span><b class="num up">+${fmtE(m.rev)}</b></div>
      <div class="flex between mt8"><span class="muted">Organisation</span><b class="num down">−${fmtE(m.cost)}</b></div></div>
      <div class="card evres"><p style="margin:0">Tout le roster gagne +15 de hype et +8 de moral. Réputation +1,5.</p></div>
      <button class="btn pri block mt12" data-act="closesheet">Continuer</button>`);
  } else if (m.type === "bilan") {
    const rel = S.releases.find(x => x.id === m.id); if (!rel) return flushModals();
    const ratio = (rel.w1 || rel.cur) / Math.max(1, rel.forecast || 1);
    SFX.play(ratio >= 1 ? "success-warm-chime" : "notification-gentle-bell");
    openSheet(bilanHtml(rel));
  } else if (m.type === "show") {
    const x = m.res, v = venuesFor().find(y => y.k === x.venue), a = A(x.id);
    const full = x.fill >= 0.97;
    SFX.play(full ? "achievement" : x.fill < 0.5 ? "error-soft-thud" : "success-subtle-ping"); if (full) confetti();
    openSheet(`${momentHtml({ id: x.id, kind: full && v.cap >= 5000 ? "stadium" : x.fill < 0.5 ? "empty" : "concert", tone: full ? "gold" : x.fill < 0.5 ? "red" : "acc", badge: `🎟️ ${esc(v.n)}`,
      title: full ? "COMPLET !" : x.fill < 0.5 ? "Salle à moitié vide" : "Concert terminé", sub: `${esc(a.name)} · ${fmtN(v.cap)} places` })}
      <div class="card"><div class="flex between"><span class="muted">Remplissage</span><b class="num">${Math.round(x.fill * 100)} %</b></div><div class="meter"><i style="width:${x.fill * 100}%"></i></div>
      <div class="flex between mt8"><span class="muted">Billets vendus</span><b class="num">${fmtN(x.tickets)} / ${fmtN(v.cap)}</b></div>
      <div class="flex between mt8"><span class="muted">Recette du label</span><b class="num up">+${fmtE(x.rev)}</b></div>
      <div class="flex between mt8"><span class="muted">Bénéfice (location déduite)</span><b class="num ${x.rev - x.cost >= 0 ? "up" : "down"}">${x.rev - x.cost >= 0 ? "+" : "−"}${fmtE(Math.abs(x.rev - x.cost))}</b></div></div>
      <div class="card evres"><p style="margin:0">${esc(x.fx)}</p></div>
      <button class="btn pri block mt12" data-act="closesheet">Continuer</button>`);
  } else if (m.type === "achreveal") {
    const a = ACH().find(x => x.id === m.id); if (!a) return flushModals();
    SFX.play("level-up"); confetti();
    openSheet(`<div class="center dreamreveal"><div class="tag pink" style="margin-bottom:10px">${a.dream ? "✨ SUCCÈS RÊVE RÉVÉLÉ" : "NOUVEAU SUCCÈS"}</div><div class="medal">${a.icon || "🌙"}</div>
      <h2>${esc(a.title)}</h2><p class="muted">${esc(a.desc || "")}</p>${a.reward ? `<p class="up" style="font-weight:800;font-size:18px">Récompense : ${fmtE(a.reward)}</p>` : ""}
      <div class="row-btns"><button class="btn" data-act="achlist">Voir les succès</button><button class="btn pri" data-act="closesheet">Let's go</button></div></div>`);
  } else if (m.type === "bankrupt") {
    if (S.label.cash >= -50000) return flushModals();
    SFX.play("error-soft-thud");
    openSheet(`<div style="font-size:42px">💀</div><h2>Faillite</h2><p class="muted">Ton label est dans le rouge. La banque te laisse une dernière chance : un prêt de 100 k€ (une seule fois), ou recommence à zéro.</p>
      <div style="display:grid;gap:8px;margin-top:16px">${!S.loan ? `<button class="btn pri block" data-act="loan">Prendre le prêt</button>` : ""}<button class="btn danger block" data-act="reset">Recommencer</button></div>`, { locked: true });
  }
}

// ---------- fiche artiste (roster)
const ATABS = [["profil", "Profil"], ["carriere", "Carrière"], ["business", "Live & biz"], ["relation", "Relation"]];
function artistHtml(id) {
  const r = rosterOf(id), a = A(id), w = W(id);
  const tab = VIEW.atab || "profil";
  const left = r.contract.end - S.week;
  const disco = S.releases.filter(x => x.aid === id).sort((x, y) => y.week - x.week);
  const C = r.contract;
  let body = "";
  if (tab === "profil") body = `
    <div class="statgrid">
      <div><small>Popularité</small><b class="num">${w.pop.toFixed(1)}</b></div>
      <div><small>Plume</small><b class="num">${Math.round(w.plume)}</b></div>
      <div><small>Hit</small><b class="num">${Math.round(w.hit)}</b></div>
      <div><small>Rythme</small><b class="num">${String(a.rate).replace(".", ",")}<span class="muted" style="font-size:11px">/an</span></b>${a.projects ? `<div class="muted" style="font-size:10.5px">${a.projects} projets</div>` : ""}</div>
      <div><small>Envie</small><b class="num">${a.envie}</b></div>
      <div><small>Ego</small><b class="num">${a.ego}</b></div>
    </div>
    <div class="bars mt12">${bar("Énergie", r.energy, eCol(r.energy))}${bar("Moral", r.morale, eCol(r.morale))}${bar("Hype", w.hype, "var(--accent)")}${bar("Potentiel", w.pot, "var(--gold)")}</div>
    <h3 class="sec">Activité</h3>
    <div class="seg" style="margin-top:0">${Object.keys(ACTS).map(k => `<button class="${r.act === k ? "on" : ""}" data-act="setact" data-id="${id}" data-v="${k}" data-sheet="1"><span class="e">${ACTS[k].e}</span>${ACTS[k].n}</button>`).join("")}</div>
    ${devHtml(id)}`;
  else if (tab === "carriere") body = `
    <div class="row-btns" style="margin-top:4px"><button class="btn pri" data-act="newsingle" data-id="${id}">🎵 Single</button><button class="btn" data-act="newrel" data-id="${id}">💿 EP / Album</button></div>
    <h3 class="sec">Contrat</h3>
    <div class="card"><div class="flex between"><span class="muted">Fin</span><b>${dateLbl(C.end)} (${Math.max(0, Math.ceil(left / 4.33))} mois)</b></div>
    <div class="flex between mt8"><span class="muted">Royalties artiste</span><b>${C.royalty}%</b></div>
    ${C.albums ? `<div class="flex between mt8"><span class="muted">Albums dus</span><b>${Math.min(C.delivered || 0, C.albums)} / ${C.albums} livrés</b></div>` : ""}
    <div class="flex between mt8"><span class="muted">Contrat 360</span><b>${C.d360 ? "Oui (concerts et merch partagés)" : "Non"}</b></div>
    <div class="flex between mt8"><span class="muted">Clause de départ</span><b>${C.clause ? fmtE(C.clause) : "Aucune"}</b></div>
    <div class="flex between mt8"><span class="muted">Sons en stock</span><b>${r.tracks.length} · qualité moy. ${r.tracks.length ? Math.round(r.tracks.reduce((t, x) => t + x.q, 0) / r.tracks.length) : "—"}</b></div></div>
    <h3 class="sec">Limites & planning</h3>
    <div class="card">
      <div class="switch"><span>Pilote automatique<small>Studio → promo → scène, repos sous la limite d'énergie</small></span><button class="tg ${r.auto ? "on" : ""}" data-act="auto" data-id="${id}"></button></div>
      <div class="field"><label>Énergie minimale avant repos <b class="num" id="lv-minEnergy">${r.lim.minEnergy}%</b></label><input type="range" min="0" max="70" step="5" value="${r.lim.minEnergy}" data-input="lim" data-id="${id}" data-k="minEnergy"></div>
      <div class="field"><label>Projets max par an <b class="num" id="lv-maxYear">${r.lim.maxYear}</b></label><input type="range" min="1" max="8" step="1" value="${r.lim.maxYear}" data-input="lim" data-id="${id}" data-k="maxYear"></div>
      <div class="field"><label>Stock de sons visé (auto) <b class="num" id="lv-stock">${r.lim.stock}</b></label><input type="range" min="2" max="30" step="1" value="${r.lim.stock}" data-input="lim" data-id="${id}" data-k="stock"></div>
      <p class="muted" style="font-size:12px;margin:10px 0 0">Rythme naturel de ${esc(a.name)} : ~${maxProj(id)} projet(s)/an. ${S.settings.realistic ? "Au-delà, son moral et la qualité baissent." : ""}</p>
    </div>
    ${disco.length ? `<h3 class="sec">Discographie</h3><div class="card">${disco.map(x => { const c = certOf(x); return `<div class="feed-item"><div class="ic">${x.type === "album" ? "💿" : x.type === "ep" ? "📀" : "🎵"}</div><div style="flex:1"><p><b>${esc(x.title)}</b> ${c ? `<span class="cert ${c.cls}">${c.name}</span>` : ""}</p><small>${TYPES[x.type].n} · ${dateLbl(x.week)} · ${fmtN(x.total)} ${x.unit === "streams" ? "streams" : "ventes"}${x.press ? " · presse " + String(x.press).replace(".", ",") + "/10" : ""}</small></div></div>`; }).join("")}</div>` : ""}
    <button class="btn danger block mt12" data-act="fire" data-id="${id}">Rompre le contrat (${fmtE(Math.round(price(id) * 0.25))})</button>`;
  else if (tab === "business") body = `${showsHtml(id)}${merchHtml(id)}${mediaHtml(id)}`;
  else body = `${wishCard(id)}
    <div class="bars mt12">${bar("Fidélité", r.loyalty ?? 50, "var(--accent2)")}${bar("Moral", r.morale, eCol(r.morale))}</div>
    <p class="muted" style="font-size:12.5px">La fidélité compte aux renouvellements, face aux labels rivaux et quand il traverse une mauvaise passe.</p>
    ${giftsHtml(id)}`;
  return `<div class="foldable"><div class="scene"><canvas class="px" data-scene="${id}" data-kind="${r.act}"></canvas><span class="lbl ${r.act}"><i></i>${ACTS[r.act].lbl}</span></div>
    <div class="flex between mt12"><h2>${esc(a.name)}</h2><span class="flex" style="gap:5px"><span class="tag gold num">${ovr(id)}</span><span class="tag acc num" style="font-size:13px">#${S.ranks[id]} live</span></span></div>
    <div class="tags">${a.prom ? PROM_TAG : ""}<span class="tag">${a.style}</span><span class="tag">${esc(a.city)}</span><span class="tag">${a.real ? genLabel(a.debut) + " · depuis " + a.debut : "Talent fictif"}</span>${r.wish ? `<span class="tag pink">💭 Demande</span>` : ""}</div>
    <div class="seg atabs">${ATABS.map(([k, l]) => `<button class="${tab === k ? "on" : ""}" data-act="atab" data-id="${id}" data-v="${k}">${l}${k === "relation" && r.wish ? " 💭" : ""}</button>`).join("")}</div>
    ${body}</div>`;
}

// ---------- Merch
const MERCH_BATCH = [[1000, 12000], [5000, 55000], [20000, 200000]];
const merchDemand = id => 15 * Math.exp(W(id).pop / 16) * (0.5 + W(id).hype / 100);
function merchHtml(id) {
  const r = rosterOf(id), m = r.merch || { stock: 0, sold: 0 };
  return `<h3 class="sec">👕 Merch</h3><div class="card">
    <div class="flex between"><span class="muted">Stock</span><b class="num">${fmtN(m.stock)} articles</b></div>
    <div class="flex between mt8"><span class="muted">Ventes estimées</span><b class="num">~${fmtN(merchDemand(id))} / sem.</b></div>
    <div class="flex between mt8"><span class="muted">Vendus au total</span><b class="num">${fmtN(m.sold)}</b></div>
    <div class="row-btns">${MERCH_BATCH.map(([n, c]) => `<button class="btn sm" data-act="merch" data-id="${id}" data-v="${n}" ${S.label.cash < c ? "disabled" : ""}>+${fmtN(n)} · ${fmtE(c)}</button>`).join("")}</div>
    <p class="muted" style="font-size:12px;margin:10px 0 0">Vendu 35 € pièce (${r.contract.d360 ? "100 % pour le label, contrat 360" : "70 % pour le label"}). Le stock invendu perd 1 % de valeur par semaine : ne commande pas trop.</p></div>`;
}

// ---------- développement (améliorations)
function devHtml(id) {
  const r = rosterOf(id), w = W(id);
  const per = upPerWeek(), used = upUsed(r), busy = used >= per;
  const nxt = STUDIO[S.label.studio + 1];
  return `<h3 class="sec">Développement <span class="tag gold num" style="font-size:12px">Note ${ovr(id)}</span></h3>
    <div class="card">
      <div class="upquota"><span>Améliorations cette semaine</span><span class="pips">${Array.from({ length: per }, (_, i) => `<i class="${i < used ? "on" : ""}"></i>`).join("")}</span><b class="num">${per - used}/${per}</b></div>
      <p class="muted" style="font-size:12px;margin:6px 0 4px">${busy ? "⏳ Plus d'amélioration possible cette semaine pour cet artiste." : `${STUDIO[S.label.studio].n} : ${per} amélioration${per > 1 ? "s" : ""} par semaine et par artiste.`}${nxt ? ` Le ${nxt.n} passe à ${nxt.ups}.` : ""}</p>
      ${UPGRADES.map(u => {
        const lv = upLvl(r, u.k), max = lv >= UP_MAX, cost = max ? 0 : upCost(id, u.k, lv);
        const capped = (u.k === "plume" && w.plume >= 99) || (u.k === "hit" && w.hit >= 99) || (u.k === "mentor" && w.pot >= 99);
        return `<div class="uprow">
          <div class="ic">${u.e}</div>
          <div class="ut"><b>${u.n}</b><small>${u.d}</small><div class="dots">${Array.from({ length: UP_MAX }, (_, i) => `<i class="${i < lv ? "on" : ""}"></i>`).join("")}</div></div>
          ${max || capped ? `<span class="tag gold">MAX</span>` : `<button class="btn sm ${S.label.cash >= cost && !busy ? "pri" : ""}" data-act="upgrade-artist" data-id="${id}" data-k="${u.k}" ${S.label.cash < cost || busy ? "disabled" : ""}>${fmtE(cost)}</button>`}
        </div>`;
      }).join("")}
    </div>`;
}

// ---------- profil mercato + négociation
function profileHtml(id) {
  const a = A(id), w = W(id);
  const need = repNeeded(id), locked = S.label.rep < need;
  const cool = w.cool > S.week;
  const N = window.__neg && window.__neg.id === id ? window.__neg : (window.__neg = { id, advance: priceFor(id), royalty: royaltyDemand(id), years: 2, albums: 2, d360: false, clause: 2,
    rival: w.owner == null && w.pop >= 22 && S.labels && Math.random() < 0.4 ? { lab: pickR(S.labels).id, bid: Math.round(priceFor(id) * rnd(1.08, 1.45) / 500) * 500 } : null });
  const ownerLab = w.owner && w.owner !== "me" ? labelOf(w.owner) : null;
  const p = acceptChance(id, N);
  const kind = a.envie > 60 ? "studio" : "libre";
  return `<div class="scene"><canvas class="px" data-scene="${id}" data-kind="${kind}"></canvas><span class="lbl"><i style="background:var(--accent)"></i>${a.real ? genLabel(a.debut) : "Talent repéré"}</span></div>
    <div class="flex between mt12"><h2>${esc(a.name)}</h2><span class="tag acc num" style="font-size:13px">#${S.ranks[id]}</span></div>
    <div class="tags">${a.prom ? PROM_TAG : ""}<span class="tag">${a.style}</span><span class="tag">${esc(a.city)}</span>${a.real ? `<span class="tag">Depuis ${a.debut}</span>` : `<span class="tag green">Fictif</span>`}</div>
    <div class="statgrid">
      <div><small>Popularité</small><b class="num">${w.pop.toFixed(1)}</b></div>
      <div><small>Plume</small><b class="num">${hidden(id) ? "?" : Math.round(w.plume)}</b></div>
      <div><small>Hit</small><b class="num">${hidden(id) ? "?" : Math.round(w.hit)}</b></div>
      <div><small>Rythme</small><b class="num">${String(a.rate).replace(".", ",")}<span class="muted" style="font-size:11px">/an</span></b>${a.projects ? `<div class="muted" style="font-size:10.5px">${a.projects} projets</div>` : ""}</div>
      <div><small>Envie</small><b class="num">${hidden(id) ? "?" : a.envie}</b></div>
      <div><small>Ego</small><b class="num">${a.ego}</b></div>
    </div>
    ${!a.real ? scoutHtml(id) : ""}
    ${ownerLab ? `<div class="card mt12 rivalcard" style="--lc:${ownerLab.col}"><b>🏷️ Sous contrat chez ${esc(ownerLab.name)}</b><p class="muted" style="font-size:12.5px;margin:4px 0 0">Jusqu'à ${dateLbl(w.cEnd || S.week)}. Pour le signer, il faut racheter son contrat : avance ×1,7.</p></div>` : ""}
    ${N.rival && !ownerLab ? `<div class="card mt12 rivalcard" style="--lc:${labelOf(N.rival.lab).col}"><b>⚔️ ${esc(labelOf(N.rival.lab).name)} est sur le coup</b><p class="muted" style="font-size:12.5px;margin:4px 0 0">Ils lui proposent ${fmtE(N.rival.bid)} d'avance. Fais mieux, sinon il risque de signer chez eux.</p></div>` : ""}
    <h3 class="sec">Négociation</h3>
    ${locked ? `<div class="card center"><div style="font-size:28px">🔒</div><b>Il ne te prend pas encore au sérieux</b><p class="muted" style="font-size:13px;margin:6px 0 0">Réputation requise : ${need} (tu as ${Math.round(S.label.rep)}). Fais grandir tes artistes pour débloquer les stars.</p></div>`
      : cool ? `<div class="card center"><b>${esc(a.name)} a refusé récemment</b><p class="muted" style="font-size:13px;margin:6px 0 0">Reviens dans ${w.cool - S.week} semaine(s).</p></div>`
      : S.roster.length >= 10 ? `<div class="card center"><b>Roster complet (10 max)</b></div>`
      : `<div class="card">
        <div class="field" style="margin-top:0"><label>Avance à la signature <b class="num" id="nv-advance">${fmtE(N.advance)}</b></label><input type="range" min="${Math.round(priceFor(id) * 0.3)}" max="${Math.round(Math.max(priceFor(id) * 2, N.rival ? N.rival.bid * 1.4 : 0))}" step="${Math.max(500, Math.round(priceFor(id) / 100))}" value="${N.advance}" data-input="neg" data-k="advance"></div>
        <div class="field"><label>Royalties artiste <b class="num" id="nv-royalty">${N.royalty}%</b></label><input type="range" min="5" max="60" step="1" value="${N.royalty}" data-input="neg" data-k="royalty"></div>
        <div class="field"><label>Durée <b class="num" id="nv-years">${N.years} an(s)</b></label><input type="range" min="1" max="5" step="1" value="${N.years}" data-input="neg" data-k="years"></div>
        <div class="field"><label>Albums dus <b class="num" id="nv-albums">${N.albums}</b></label><input type="range" min="0" max="4" step="1" value="${N.albums}" data-input="neg" data-k="albums"></div>
        <div class="field"><label>Clause de départ <b class="num" id="nv-clause">${N.clause ? "×" + N.clause + " (" + fmtE(price(id) * N.clause) + ")" : "Aucune"}</b></label><input type="range" min="0" max="4" step="1" value="${N.clause}" data-input="neg" data-k="clause"></div>
        <div class="switch"><span>Contrat 360<small>Le label touche aussi sur les concerts et le merch</small></span><button class="tg ${N.d360 ? "on" : ""}" data-act="neg360"></button></div>
        <div class="field"><label>Chances d'accepter <b class="num" id="nv-p">${Math.round(p * 100)}%</b></label><div class="meter"><i id="nv-m" style="width:${p * 100}%"></i></div></div>
        <p class="muted" style="font-size:12px;margin:10px 0 0">Demande : ${fmtE(priceFor(id))} d'avance${ownerLab ? " (rachat inclus)" : ""} · ${royaltyDemand(id)}% de royalties.</p>
      </div>
      <button class="btn pri block mt12" data-act="sign" data-id="${id}" ${S.label.cash < N.advance ? "disabled" : ""}>${S.label.cash < N.advance ? "Fonds insuffisants" : "Proposer le contrat"}</button>`}`;
}

// stats cachées tant qu'un talent fictif n'a pas été observé
const hidden = id => !A(id).real && (W(id).scout || 0) < 2 && W(id).owner !== "me";
function scoutHtml(id) {
  const w = W(id), lv = w.scout || 0;
  const lo = Math.max(30, Math.round((w.pot - 9 - (w.pot % 3)) / 5) * 5), hi = Math.min(99, lo + 15);
  return `<h3 class="sec">🔎 Scouting</h3><div class="card">
    <div class="flex between"><span class="muted">Potentiel</span><b class="num">${lv >= 2 ? w.pot : lv === 1 ? lo + "–" + hi : "?"}</b></div>
    ${lv >= 2 ? `<div class="bars mt8">${bar("Potentiel", w.pot, "var(--gold)")}</div>` : ""}
    <p class="muted" style="font-size:12px;margin:8px 0 0">${lv === 0 ? "Un talent prometteur… ou un feu de paille ? Envoie quelqu'un l'observer avant de signer." : lv === 1 ? "Le recruteur donne une fourchette. Une observation complète révèle tout." : "Observation complète : tu connais son vrai niveau."}</p>
    ${lv < 2 ? `<div class="row-btns">${lv < 1 ? `<button class="btn sm" data-act="scout" data-id="${id}" data-v="1" ${S.label.cash < 2000 ? "disabled" : ""}>Recruteur · 2 k€</button>` : ""}<button class="btn sm pri" data-act="scout" data-id="${id}" data-v="2" ${S.label.cash < 8000 ? "disabled" : ""}>Observation complète · 8 k€</button></div>` : ""}
  </div>`;
}

function renewHtml(id) {
  const a = A(id), r = rosterOf(id);
  if (!r.rivalOffer && S.labels && W(id).pop >= 15) r.rivalOffer = { lab: pickR(S.labels).id, adv: Math.round(price(id) * rnd(0.7, 1.3) / 500) * 500 };
  const ro = r.rivalOffer, loyal = (r.loyalty ?? 50);
  const base = Math.max(price(id) * 0.5, ro ? ro.adv * 0.85 : 0) * (1.15 - loyal / 200);
  const adv = Math.round(base / 500) * 500, roy = royaltyDemand(id);
  return `${momentHtml({ id, kind: "deal", tone: ro ? "red" : "blue", badge: "📝 Fin de contrat", title: `${esc(a.name)} attend ton offre`, sub: `Son contrat arrive à échéance. Il demande <b>${fmtE(adv)}</b> et <b>${roy} %</b> de royalties pour prolonger de 2 ans.` })}
    ${ro ? `<div class="card rivalcard" style="--lc:${labelOf(ro.lab).col}"><b>⚔️ ${esc(labelOf(ro.lab).name)} lui propose ${fmtE(ro.adv)}</b><p class="muted" style="font-size:12.5px;margin:4px 0 0">Si tu ne prolonges pas, il part chez eux.</p></div>` : ""}
    <p class="muted" style="font-size:12.5px">Fidélité : ${Math.round(loyal)}/100${loyal >= 70 ? " — il te fait un prix d'ami." : loyal <= 30 ? " — il n'est pas attaché au label." : ""}</p>
    <div style="display:grid;gap:8px;margin-top:16px"><button class="btn pri block" data-act="renew" data-id="${id}" data-adv="${adv}" data-roy="${roy}" ${S.label.cash < adv ? "disabled" : ""}>Prolonger (${fmtE(adv)})</button><button class="btn block" data-act="renewroy" data-id="${id}" data-roy="${Math.min(60, roy + 8)}">Sans avance : ${Math.min(60, roy + 8)} % de royalties (${Math.round(clamp((loyal - 20) / 60 + (r.morale - 40) / 120, 0.05, 0.95) * 100)} % de chances)</button><button class="btn danger block" data-act="letgo" data-id="${id}">Le laisser partir</button></div>`;
}

// ---------- nouvelle sortie
let REL = null;
// ---------- Tracklist & direction artistique
function projectCalc(R) {
  const r = rosterOf(R.aid), a = A(R.aid);
  const used = r.tracks.filter(t => R.sel.includes(t.id));
  const n = used.length;
  if (!n) return { used, n, q: 0, coh: 0, lines: [], mult: 1, press: 0, nSingles: 0 };
  let q = used.reduce((t, x) => t + x.q, 0) / n;
  const sd = Math.sqrt(used.reduce((t, x) => t + (x.q - q) ** 2, 0) / n);
  const th = THEMES.find(t => t.k === R.theme) || { n: "—", styles: [] };
  const lead = used.find(t => t.id === R.lead) || used.slice().sort((x, y) => y.q - x.q)[0];
  const intro = used.find(t => t.id === R.intro);
  const lines = []; let coh = 0;
  if (!R.theme) lines.push([0, "Aucune direction artistique choisie"]);
  else if (th.styles.includes(a.style)) { coh += 25; lines.push([1, `Thème ${th.n} : colle à son style (${a.style})`]); } else { coh += 6; lines.push([0, `Thème ${th.n} : pas son registre (${a.style})`]); }
  const reg = Math.max(0, 20 - sd * 1.6); coh += reg; lines.push([reg >= 15 ? 1 : 0, reg >= 15 ? "Niveau régulier d'un son à l'autre" : "Sons inégaux (des titres faibles)"]);
  const ideal = R.type === "album" ? n >= 12 && n <= 16 : n >= 5 && n <= 7;
  coh += ideal ? 15 : 5; lines.push([ideal ? 1 : 0, ideal ? "Bonne longueur" : R.type === "album" ? "Longueur idéale : 12 à 16 titres" : "Longueur idéale : 5 à 7 titres"]);
  if (lead) { const lb = lead.q >= 78 ? 15 : lead.q >= 62 ? 8 : 2; coh += lb + (lead.single ? 5 : 0) + (lead.sclip ? 5 : 0); lines.push([lb >= 8 ? 1 : 0, `Single phare « ${tTitle(lead)} » (Q${lead.q})${lead.single ? ", déjà sorti" : ""}${lead.sclip ? ", clip spécial" : ""}`]); }
  if (intro) { const ib = intro.q >= 65 ? 10 : 3; coh += ib; lines.push([ib >= 10 ? 1 : 0, ib >= 10 ? `Intro marquante (« ${tTitle(intro)} »)` : "Intro un peu faible"]); }
  else lines.push([0, "Pas d'intro choisie"]);
  coh = Math.round(clamp(coh, 0, 100));
  const mult = 0.9 + coh / 100 * 0.22;
  const press = clamp(q / 10 * 0.5 + coh / 100 * 3 + (W(R.aid).plume - 60) / 40 + 0.3, 1, 10);
  const nSingles = Math.min(4, used.filter(t => t.single).length);
  return { used, n, q, coh, lines, mult, press, nSingles, lead, intro, th };
}
function relDefaults(R) {
  const r = rosterOf(R.aid), a = A(R.aid);
  const sorted = r.tracks.slice().sort((x, y) => y.q - x.q);
  const want = R.type === "album" ? Math.min(14, Math.max(10, sorted.length)) : Math.min(6, Math.max(4, sorted.length));
  R.sel = sorted.slice(0, want).map(t => t.id);
  R.lead = R.sel[0] || "";
  R.intro = "";
  R.theme = R.theme || "";
}
function relHtml() {
  const R = REL;
  if (!S.roster.length) return `<h2>Nouveau projet</h2><div class="empty">Signe d'abord un artiste.</div>`;
  if (R.type === "single") R.type = "ep";
  const r = rosterOf(R.aid), a = A(R.aid), w = W(R.aid);
  const T = TYPES[R.type];
  if (!R.sel) relDefaults(R);
  R.sel = R.sel.filter(id => r.tracks.find(t => t.id === id));
  if (!R.sel.includes(R.lead)) R.lead = R.sel[0] || "";
  if (R.intro && !R.sel.includes(R.intro)) R.intro = "";
  const P = projectCalc(R);
  let q = P.q;
  const over = projThisYear(r) >= r.lim.maxYear;
  const overNat = S.settings.realistic && projThisYear(r) >= maxProj(R.aid);
  if (overNat) q -= 8;
  const enough = P.n >= T.min && P.n <= T.max;
  const promo = PROMOS[R.promo], pcost = promoCost(R.promo, R.aid);
  let forecast = 0;
  if (enough) {
    let pop = w.pop; if (R.feat) pop = Math.min(100, pop + W(R.feat).pop * 0.18);
    const m = qMult(q) * (0.75 + w.hype / 100 * 0.6) * promo.m * ((S.week - w.lastRel) < 6 ? 0.75 : 1);
    forecast = projBase(pop) * m * (R.type === "ep" ? 0.38 : 1) * (1 + P.nSingles * 0.05) * etbBoost(R.aid) * P.mult;
  }
  R.fc = forecast;
  const feats = S.roster.filter(x => x.id !== R.aid);
  const sorted = r.tracks.slice().sort((x, y) => y.q - x.q);
  const selT = sorted.filter(t => R.sel.includes(t.id));
  return `<h2>💿 EP / Album</h2><p class="muted" style="margin:0">Compose ta tracklist et donne une direction : un projet cohérent vend plus et plaît à la presse.</p>
    <h3 class="sec">Artiste</h3>
    <div class="chips">${S.roster.map(x => `<button class="chip ${x.id === R.aid ? "on" : ""}" data-act="rel-aid" data-v="${x.id}">${esc(A(x.id).name)} · ${x.tracks.length}🎵</button>`).join("")}</div>
    <h3 class="sec">Format</h3>
    <div class="opt-grid" style="grid-template-columns:1fr 1fr">${Object.entries(TYPES).filter(([k]) => k === "ep" || k === "album").map(([k, t]) => `<button class="opt ${R.type === k ? "on" : ""}" data-act="rel-type" data-v="${k}" ${r.tracks.length < t.min ? "disabled" : ""}><b>${t.n}</b><small>${t.min}–${t.max} sons</small></button>`).join("")}</div>
    <h3 class="sec">Tracklist <span class="muted">${P.n} / ${T.min}–${T.max}</span></h3>
    <div class="flex" style="gap:6px;margin-bottom:8px"><button class="chip" data-act="rel-best">Les meilleurs</button><button class="chip" data-act="rel-none">Aucun</button></div>
    <div class="tracklist">${sorted.map(t => { const on = R.sel.includes(t.id); return `<button class="trk chk ${on ? "on" : ""}" data-act="rel-tog" data-v="${t.id}"><span class="box">${on ? "✓" : ""}</span><span class="tn">${t.sclip ? "🎬 " : ""}${t.single ? "🎵 " : ""}${esc(tTitle(t))}</span><span class="tq ${t.q >= 75 ? "hi" : t.q >= 55 ? "mid" : ""}">Q${t.q}</span></button>`; }).join("") || `<div class="empty">Aucun son en stock.</div>`}</div>
    ${selT.length ? `<h3 class="sec">Single phare</h3><div class="chips wrapchips">${selT.map(t => `<button class="chip ${R.lead === t.id ? "on" : ""}" data-act="rel-lead" data-v="${t.id}">${esc(tTitle(t))} · Q${t.q}</button>`).join("")}</div>
    <h3 class="sec">Intro</h3><div class="chips wrapchips"><button class="chip ${!R.intro ? "on" : ""}" data-act="rel-intro" data-v="">Pas d'intro</button>${selT.map(t => `<button class="chip ${R.intro === t.id ? "on" : ""}" data-act="rel-intro" data-v="${t.id}">${esc(tTitle(t))}</button>`).join("")}</div>` : ""}
    <h3 class="sec">Direction artistique</h3>
    <div class="wrapchips"><button class="chip ${!R.theme ? "on" : ""}" data-act="rel-theme" data-v="">Aucune</button>${THEMES.map(t => `<button class="chip ${R.theme === t.k ? "on" : ""}" data-act="rel-theme" data-v="${t.k}">${t.e} ${t.n}${t.styles.includes(a.style) ? " ✓" : ""}</button>`).join("")}</div>
    <h3 class="sec">Promo</h3>
    <div class="opt-grid" style="grid-template-columns:repeat(5,1fr)">${PROMOS.map((p, i) => `<button class="opt ${R.promo === i ? "on" : ""}" data-act="rel-promo" data-v="${i}" style="padding:10px 2px" ${S.label.cash < promoCost(i, R.aid) ? "disabled" : ""}><b style="font-size:12px">${p.n}</b><small>${p.c ? fmtE(promoCost(i, R.aid)) : "0 €"}</small></button>`).join("")}</div>
    ${feats.length ? `<h3 class="sec">Featuring du label</h3><div class="chips"><button class="chip ${!R.feat ? "on" : ""}" data-act="rel-feat" data-v="">Aucun</button>${feats.map(x => `<button class="chip ${R.feat === x.id ? "on" : ""}" data-act="rel-feat" data-v="${x.id}">${esc(A(x.id).name)}</button>`).join("")}</div>` : ""}
    <h3 class="sec">📅 Date de sortie</h3>
    <div class="wrapchips">${[0, 1, 2, 3, 4, 6, 8].map(k => { const wk = S.week + k; const atk = (S.cal || []).filter(c => c.week === wk && !c.done); return `<button class="chip ${(R.when || 0) === k ? "on" : ""}" data-act="rel-when" data-v="${k}">${k ? dateLbl(wk) : "Maintenant"}${atk.length ? " ⚔️" : ""}</button>`; }).join("")}</div>
    ${(S.cal || []).filter(c => !c.done && c.week >= S.week && c.week <= S.week + 8).length ? `<div class="card mt8 cal">${(S.cal || []).filter(c => !c.done && c.week >= S.week && c.week <= S.week + 8).sort((x, y) => x.week - y.week).map(c => `<div class="flex between"><span>⚔️ ${dateLbl(c.week)}</span><span><b>${esc(A(c.aid).name)}</b> <small class="muted">${esc(labelOf(c.lab) ? labelOf(c.lab).name : "")} · pop ${Math.round(W(c.aid).pop)}</small></span></div>`).join("")}<p class="muted" style="font-size:12px;margin:8px 0 0">Sortir la même semaine qu'une grosse sortie = face-à-face (−20 % de ventes). Annoncer à l'avance fait monter la hype.</p></div>` : `<p class="muted" style="font-size:12px;margin:6px 2px 0">Annoncer ta sortie à l'avance fait monter la hype chaque semaine.</p>`}
    <h3 class="sec">Titre</h3>
    <div class="flex"><input class="text" value="${esc(R.title)}" maxlength="40" data-input="reltitle"><button class="iconbtn" style="height:48px;width:48px" data-act="rel-rnd">🎲</button></div>
    <div class="card mt16">
      <div class="flex between"><span class="muted">Cohérence</span><b class="num">${P.coh}/100</b></div>
      <div class="meter sm"><i style="width:${P.coh}%"></i></div>
      <div class="cohlines">${P.lines.map(([ok, t]) => `<div class="${ok ? "up" : "down"}">${ok ? "✓" : "✗"} ${esc(t)}</div>`).join("")}</div>
      <div class="divider"></div>
      <div class="flex between"><span class="muted">Qualité moyenne</span><b class="num">${P.n ? Math.round(q) + "/100" : "—"}</b></div>
      <div class="flex between mt8"><span class="muted">Note presse estimée</span><b class="num">${P.n ? "~" + P.press.toFixed(1).replace(".", ",") + "/10" : "—"}</b></div>
      ${etbBoost(R.aid) > 1 ? `<div class="flex between mt8"><span class="muted">Boost Empty the bin</span><b class="num up">+${Math.round((etbBoost(R.aid) - 1) * 100)} % ventes</b></div>` : ""}
      <div class="flex between mt8"><span class="muted">Singles déjà sortis inclus</span><b class="num">${P.nSingles ? P.nSingles + " (+" + P.nSingles * 5 + " % ventes)" : "aucun"}</b></div>
      <div class="flex between mt8"><span class="muted">Prévision 1ʳᵉ semaine</span><b class="num">${enough ? "~" + fmtN(forecast) + " ventes" : "—"}</b></div>
      <div class="flex between mt8"><span class="muted">Coût promo</span><b class="num">${fmtE(pcost)}</b></div>
      ${overNat ? `<p style="color:var(--orange);font-size:12.5px;margin:10px 0 0">⚠️ ${esc(a.name)} dépasse son rythme naturel (${maxProj(R.aid)}/an) : qualité −8 et moral en baisse.</p>` : ""}
      ${over ? `<p style="color:var(--red);font-size:12.5px;margin:10px 0 0">⛔ Limite de ${r.lim.maxYear} projet(s)/an atteinte (modifiable dans la fiche).</p>` : ""}
      ${!enough ? `<p style="color:var(--orange);font-size:12.5px;margin:10px 0 0">Choisis entre ${T.min} et ${T.max} sons${r.tracks.length < T.min ? ` : envoie ${esc(a.name)} au studio` : ""}.</p>` : ""}
    </div>
    <button class="btn pri block mt12" data-act="rel-go" ${!enough || over || S.label.cash < pcost ? "disabled" : ""}>${R.when ? "📅 Programmer pour " + dateLbl(S.week + R.when) : "🚀 Sortir « " + esc(R.title) + " »"}</button>`;
}

function doRelease() {
  const R = REL, r = rosterOf(R.aid), w = W(R.aid), a = A(R.aid);
  const P = projectCalc(R);
  const T = TYPES[R.type];
  if (P.n < T.min || P.n > T.max) return;
  let q = P.q;
  const overNat = S.settings.realistic && projThisYear(r) >= maxProj(R.aid);
  if (overNat) { q -= 8; r.morale = clamp(r.morale - 15, 0, 100); }
  if (a.ego > 70 && R.promo === 0) r.morale = clamp(r.morale - 8, 0, 100);
  r.tracks = r.tracks.filter(t => !R.sel.includes(t.id));
  S.label.cash -= promoCost(R.promo, R.aid);
  const plan = { aid: R.aid, type: R.type, q, promo: R.promo, feat: R.feat || null, title: R.title, mult: P.mult, nSingles: P.nSingles, coh: P.coh, theme: P.th.n,
    press: P.press, lead: P.lead ? tTitle(P.lead) : "", top: tTitle(P.used.slice().sort((x, y) => y.q - x.q)[0]), lines: P.lines, fc: R.fc, week: S.week + (R.when || 0), wait: R.when || 0 };
  closeSheet(true);
  if (!plan.wait) performRelease(plan);
  else {
    S.planned = (S.planned || []).concat(plan);
    news("📅", `${a.name} annonce ${R.type === "album" ? "l'album" : "l'EP"} « ${plan.title} » pour ${dateLbl(plan.week)}.`);
    save(); SFX.play("confirm-unlock"); TAB = "releases"; render();
    toast(`« ${plan.title} » programmé pour ${dateLbl(plan.week)}. La hype monte d'ici là.`, "📅");
  }
  tutEvent("release");
}
function performRelease(plan) {
  const r = rosterOf(plan.aid), w = W(plan.aid), a = A(plan.aid);
  if (!r) return;
  const boost = etbBoost(plan.aid);
  const rel = createRelease({ owner: "me", aid: plan.aid, type: plan.type, q: plan.q, promo: plan.promo, feat: plan.feat && rosterOf(plan.feat) ? plan.feat : null, title: plan.title, extra: (1 + plan.nSingles * 0.05) * boost * plan.mult });
  rel.singlesIn = plan.nSingles; rel.coh = plan.coh; rel.theme = plan.theme; rel.forecast = plan.fc;
  rel.press = +clamp(plan.press + rnd(-0.8, 0.8), 1, 10).toFixed(1);
  rel.lead = plan.lead; rel.topTrack = plan.top; rel.cohLines = plan.lines; rel.planned = plan.wait || 0;
  w.hype = clamp(w.hype + (rel.press - 5) * 3, 0, 100);
  if (boost > 1) { rel.etbBoost = Math.round((boost - 1) * 100); w.etb = null; }
  if (plan.feat) { const fr = rosterOf(plan.feat); if (fr) fr.energy = clamp(fr.energy - 5, 0, 100); }
  S.releases.push(rel); r.rel.push(S.week); S.stats.releases++;
  if (plan.type === "album") r.contract.delivered = (r.contract.delivered || 0) + 1;
  r.morale = clamp(r.morale + 6, 0, 100);
  news("💿", `${a.name} sort ${plan.type === "album" ? "l'album" : "l'EP"} « ${rel.title} » (${plan.theme}, presse ${String(rel.press).replace(".", ",")}/10).`);
  checkObjectives();
  if (!plan.wait) {
    save(); SFX.play("whoosh-short"); TAB = "releases"; render();
    toast(`« ${rel.title} » est sorti ! Le bilan arrive la semaine prochaine.`, "🚀");
  }
}

// ---------- Bilan de sortie (après la 1re semaine)
function bilanHtml(rel) {
  const a = A(rel.aid), w1 = rel.w1 || rel.cur, fc = rel.forecast || w1;
  const ratio = w1 / Math.max(1, fc);
  const unit = rel.unit === "streams" ? "streams" : "ventes";
  const react = ratio > 1.25 ? ["🔥", "Le public adore"] : ratio >= 0.9 ? ["👍", "Bon accueil"] : ratio >= 0.6 ? ["😐", "Accueil tiède"] : ["🥶", "Flop"];
  const why = [];
  if (rel.q >= 70) why.push([1, `Sons de qualité (Q${rel.q})`]); else if (rel.q < 50) why.push([0, `Qualité des sons moyenne (Q${rel.q})`]);
  if (rel.hypeAt >= 50) why.push([1, "Grosse hype avant la sortie"]); else if (rel.hypeAt < 25) why.push([0, "Peu de hype avant la sortie (promo, médias, singles)"]);
  if (rel.type === "album" || rel.type === "ep") {
    if (rel.promo === 0) why.push([0, "Aucune promo"]); else if (rel.promo >= 3) why.push([1, "Grosse campagne promo"]);
    if (rel.coh >= 70) why.push([1, `Projet cohérent (cohérence ${rel.coh})`]); else if (rel.coh < 45) why.push([0, `Projet décousu (cohérence ${rel.coh})`]);
    if (rel.singlesIn) why.push([1, `${rel.singlesIn} single(s) déjà connus du public`]);
    if (rel.etbBoost) why.push([1, `Empty the bin récent (+${rel.etbBoost} %)`]);
  } else {
    if (rel.viral) why.push([1, "Buzz viral sur TikTok"]);
    if (rel.type === "single" && !rel.clip) why.push([0, "Pas de clip"]);
  }
  if (rel.fatigued) why.push([0, "Sortie trop proche de la précédente"]);
  if (rel.clash) why.push([0, `Face-à-face avec « ${rel.clash.title} » de ${A(rel.clash.aid).name} (−20 %)`]);
  else if (rel.comp) why.push([0, `Sortie la même semaine que « ${rel.comp.title} » de ${A(rel.comp.aid).name}`]);
  if (rel.planned) why.push([1, `Sortie annoncée ${rel.planned} semaine(s) à l'avance (pré-hype)`]);
  const outlet = OUTLETS[Math.abs(rel.id.charCodeAt(0) + rel.id.charCodeAt(1)) % OUTLETS.length];
  return `${momentHtml({ id: rel.aid, kind: ratio >= 0.6 ? "release" : "rain", tone: ratio > 1.25 ? "gold" : ratio >= 0.9 ? "acc" : ratio >= 0.6 ? "blue" : "red", badge: `${react[0]} Bilan · 1ʳᵉ semaine`, title: react[1] })}
    <div class="rel" style="margin-bottom:6px"><div class="cover ${rel.type === "single" || rel.type === "etb" ? "vinyl" : ""}" style="background:${STYLE_COL[a.style]};width:64px;height:64px"><canvas class="px" data-cover="${rel.aid}"></canvas></div>
      <div style="flex:1;min-width:0"><h2 style="margin:0;font-size:21px">${esc(rel.title)}</h2><span class="muted" style="font-size:13px">${esc(a.name)} · ${TYPES[rel.type].n}${rel.theme ? " · " + esc(rel.theme) : ""}</span></div></div>
    <div class="card">
      <div class="flex between"><span class="muted">1ʳᵉ semaine</span><b class="num">${fmtN(w1)} ${unit}</b></div>
      <div class="flex between mt8"><span class="muted">Prévision</span><b class="num">~${fmtN(fc)}</b></div>
      <div class="meter" style="margin-top:10px"><i style="width:${clamp(ratio * 50, 3, 100)}%;${ratio < 0.9 ? "background:var(--orange)" : ""}"></i></div>
      <div class="flex between mt8"><b class="${ratio >= 1 ? "up" : "down"} num">${ratio >= 1 ? "+" : "−"}${Math.abs(Math.round((ratio - 1) * 100))} % vs prévision</b><span>${react[0]} ${react[1]}</span></div>
    </div>
    ${rel.press ? `<div class="card"><div class="flex between"><span class="muted">Presse</span><b class="num" style="font-size:18px">${String(rel.press).replace(".", ",")}/10</b></div><p style="margin:6px 0 0;font-style:italic">« ${pressQuote(rel.press)} »</p><small class="muted">— ${outlet}</small></div>` : ""}
    ${rel.topTrack ? `<div class="card"><div class="flex between"><span class="muted">Le titre qui tourne le plus</span><b>🔁 ${esc(rel.topTrack)}</b></div></div>` : ""}
    <div class="card"><b style="font-size:13px">Pourquoi ?</b><div class="cohlines">${why.map(([ok, t]) => `<div class="${ok ? "up" : "down"}">${ok ? "✓" : "✗"} ${esc(t)}</div>`).join("") || `<div class="muted">Une sortie dans la moyenne.</div>`}</div></div>
    <button class="btn pri block mt12" data-act="closesheet">Compris</button>`;
}

// ---------- Tournées
const showDemand = id => { const w = W(id), r = rosterOf(id); const recent = r && (r.rel.concat(r.singles || [])).some(wk => S.week - wk < 26); const tired = Math.pow(0.6, ((r && r.showLog) || []).filter(wk => S.week - wk < 26).length); return 260 * (DIFF().dem || 1) * Math.exp(w.pop / 15) * (0.6 + w.hype / 100 * 0.8) * (recent ? 1.15 : 0.8) * tired; };
function bookShow(id, k) {
  const r = rosterOf(id), v = venuesFor().find(x => x.k === k);
  if (!r || !v || r.show || S.label.cash < v.cost || S.week - ((r.showLog || []).slice(-1)[0] ?? -99) < 4) return;
  S.label.cash -= v.cost * DIFF().exp;
  r.show = { venue: k, week: S.week + 4 };
  news("🎟️", `${A(id).name} annonce un concert : ${v.n}, ${dateLbl(S.week + 4)}.`);
}
function resolveShow(r) {
  const v = venuesFor().find(x => x.k === r.show.venue); r.show = null; if (!v) return null;
  const w = W(r.id), a = A(r.id);
  const fill = clamp(showDemand(r.id) * rnd(0.85, 1.15) / v.cap, 0.05, 1);
  const tickets = Math.round(v.cap * fill), rev = tickets * v.ticket * (r.contract.d360 ? 0.55 : 0.4) + (v.k === "own" ? tickets * v.ticket * 0.2 : 0);
  r.showLog = (r.showLog || []).concat(S.week).slice(-8);
  r.energy = clamp(r.energy - 25, 0, 100);
  S.stats.venues = S.stats.venues || {};
  const st = S.stats.venues[v.k] = S.stats.venues[v.k] || { played: 0, full: 0 };
  st.played++;
  let fx;
  if (fill >= 0.97) { st.full++; w.hype = clamp(w.hype + 12, 0, 100); w.pop = clamp(w.pop + 0.15 + v.tier * 0.1, 0, 100); S.label.rep = clamp(S.label.rep + v.tier * 0.1, 0, 100); r.morale = clamp(r.morale + 15, 0, 100); fx = `COMPLET ! Hype +12, popularité +${(0.15 + v.tier * 0.1).toFixed(1).replace(".", ",")}.`; news("🏟️", `${a.name} remplit ${v.n} !`); }
  else if (fill < 0.5) { const x = rnd(2, 5); w.pop = clamp(w.pop - x, 1, 100); r.morale = clamp(r.morale - 12, 0, 100); fx = `Salle à moitié vide… popularité −${Math.round(x)}, moral −12.`; news("😬", `${a.name} joue devant une salle à moitié vide (${v.n}).`); }
  else { w.hype = clamp(w.hype + 6, 0, 100); r.morale = clamp(r.morale + 5, 0, 100); fx = "Belle soirée. Hype +6."; }
  return { id: r.id, venue: v.k, fill, tickets, rev, cost: v.cost, fx };
}
function showsHtml(id) {
  const r = rosterOf(id), w = W(id);
  const dem = showDemand(id);
  const oc = S.empire && S.empire.orga ? orgaCfg(id) : null;
  return `<h3 class="sec">🎟️ Concerts</h3>${oc ? `<button class="card tap orgamini" data-act="orga"><span class="ic">🗓️</span><span style="flex:1;text-align:left"><b>Organisateur ${oc.on ? "actif" : "en pause"}</b><small>${oc.on ? `Toutes les ${ORGA_EVERY.find(x => x[0] === oc.every)[1]} · jusqu'à ${VSHORT[oc.max]} · ${orgaStatus(r, oc)}` : "Touche pour l'activer pour cet artiste"}</small></span><span class="muted">›</span></button>` : ""}<div class="card">
    ${r.show ? `<div class="flex between"><div><b>${venuesFor().find(v => v.k === r.show.venue).n}</b><div class="muted" style="font-size:12px">Prévu ${dateLbl(r.show.week)}</div></div><button class="btn sm danger" data-act="cancelshow" data-id="${id}">Annuler</button></div>`
      : S.week - ((r.showLog || []).slice(-1)[0] ?? -99) < 4 ? `<p class="muted" style="margin:0">⏳ ${esc(A(id).name)} se remet de son dernier concert : réservation possible dans ${4 - (S.week - r.showLog.slice(-1)[0])} sem.</p>`
      : venuesFor().map(v => { const est = Math.min(100, Math.round(dem / v.cap * 100)); return `<div class="uprow"><div class="ic">${v.k === "own" ? "🏠" : ["🍻", "🎭", "🎪", "🏛️", "🏟️", "🏆"][v.tier]}</div><div class="ut"><b>${v.n}</b><small>${fmtN(v.cap)} places · billet ${v.ticket} € · remplissage estimé <span class="${est >= 95 ? "up" : est < 55 ? "down" : ""}">~${est} %</span></small></div><button class="btn sm ${S.label.cash >= v.cost ? "pri" : ""}" data-act="book" data-id="${id}" data-v="${v.k}" ${S.label.cash < v.cost ? "disabled" : ""}>${fmtE(v.cost)}</button></div>`; }).join("")}
    <p class="muted" style="font-size:12px;margin:10px 0 0">Le concert a lieu 4 semaines après la réservation. Remplissage selon la popularité, la hype et les sorties récentes. Trop de concerts en 6 mois lassent le public.</p></div>`;
}

// ---------- Médias
function mediaHtml(id) {
  const r = rosterOf(id), w = W(id);
  const busy = r.mediaWeek === S.week;
  return `<h3 class="sec">🎙️ Médias</h3><div class="card">
    ${busy ? `<p class="muted" style="font-size:12.5px;margin:0 0 6px">Déjà un passage média cette semaine.</p>` : `<p class="muted" style="font-size:12.5px;margin:0 0 6px">Un passage média par semaine et par artiste.</p>`}
    ${MEDIAS.map(m => { const lock = w.pop < m.min; const cd = 8 - (S.week - ((r.mediaUsed || {})[m.k] ?? -99)); const off = lock || busy || cd > 0 || S.label.cash < m.c; return `<div class="uprow"><div class="ic">${m.e}</div><div class="ut"><b>${m.n}</b><small>${lock ? `🔒 Popularité ${m.min} requise` : cd > 0 ? `⏳ De nouveau dans ${cd} sem.` : m.d}</small></div><button class="btn sm ${!off ? "pri" : ""}" data-act="media" data-id="${id}" data-v="${m.k}" ${off ? "disabled" : ""}>${m.c ? fmtE(m.c) : "Gratuit"}</button></div>`; }).join("")}
  </div>`;
}
function doMedia(id, k, free) {
  const r = rosterOf(id), w = W(id), a = A(id), m = MEDIAS.find(x => x.k === k);
  if (!r || !m) return "";
  r.mediaUsed = r.mediaUsed || {};
  if (!free) { if (r.mediaWeek === S.week || S.label.cash < m.c || w.pop < m.min || S.week - (r.mediaUsed[k] ?? -99) < 8) return ""; S.label.cash -= m.c; r.mediaWeek = S.week; }
  r.mediaUsed[k] = S.week;
  r.energy = clamp(r.energy - m.en, 0, 100);
  const stat = m.stat === "plume" ? w.plume : m.stat === "hit" ? w.hit : m.stat === "envie" ? a.envie : m.stat === "calme" ? 100 - a.ego : (w.plume + w.hit) / 2;
  const ok = Math.random() < clamp(0.35 + (stat - 50) / 80, 0.15, 0.92);
  const H = v => { w.hype = clamp(w.hype + v, 0, 100); }, Pp = v => { w.pop = clamp(w.pop + v, 1, 100); };
  let t;
  switch (k) {
    case "twitch": if (ok) { H(6); t = "Le live cartonne, le chat est en feu. Hype +6."; } else { H(2); t = "Live tranquille. Hype +2."; } break;
    case "booska": if (ok) { H(9); Pp(0.8); w.plume = Math.min(99, w.plume + 0.5); t = "Freestyle validé partout. Hype +9, popularité +0,8."; } else { Pp(-1.5); t = "Freestyle raté, les commentaires sont durs. Popularité −1,5."; } break;
    case "interview": if (ok) { H(6); S.label.rep = clamp(S.label.rep + 0.4, 0, 100); r.morale = clamp(r.morale + 5, 0, 100); t = "Interview touchante, l'image du label progresse. Hype +6."; } else { Pp(-3); t = "Une phrase choque, polémique. Popularité −3."; } break;
    case "planete": if (ok) { H(11); Pp(0.6); t = "Semaine Planète Rap réussie. Hype +11, popularité +0,6."; } else { H(4); t = "Passage correct sans plus. Hype +4."; } if (Math.random() < 0.03) { Pp(-3); t += " Mais un dérapage en direct : popularité −3."; } break;
    case "session": if (ok) { H(12); Pp(1.2); t = "La session live tourne partout. Hype +12, popularité +1,2."; } else { H(5); t = "Bonne session, sans plus. Hype +5."; } break;
    case "tv": if (ok) { H(16); Pp(1); t = "Moment télé marquant. Hype +16, popularité +1."; } else { Pp(-5); w.hype = 0; t = "Bad buzz à la télé. Popularité −5."; } break;
  }
  news(m.e, `${a.name} — ${m.n} : ${t}`);
  return t;
}

// ---------- Cadeaux & fidélité
function giftsHtml(id) {
  const r = rosterOf(id);
  return `<h3 class="sec">🎁 Offrir</h3><div class="card">
    <p class="muted" style="font-size:12.5px;margin:0 0 6px">Remonte le moral et la fidélité (fidélité ${Math.round(r.loyalty ?? 50)}/100). Offrir souvent la même chose fait moins d'effet.</p>
    <div class="giftgrid">${GIFTS.map(g => `<button class="gift" data-act="gift" data-id="${id}" data-v="${g.k}" ${S.label.cash < g.c ? "disabled" : ""}><span class="ge">${g.e}</span><b>${g.n}</b><small>${fmtE(g.c)}</small></button>`).join("")}</div></div>`;
}
function giveGift(id, k, wished) {
  const r = rosterOf(id), a = A(id), g = GIFTS.find(x => x.k === k);
  if (!r || !g || S.label.cash < g.c) return "";
  S.label.cash -= g.c;
  r.gifts = r.gifts || {};
  const recent = (r.gifts[k] || []).filter(wk => S.week - wk < 26).length;
  r.gifts[k] = (r.gifts[k] || []).concat(S.week);
  let m = g.m * Math.pow(0.6, recent);
  if (g.lux) m *= a.ego > 65 ? 1.4 : a.ego < 40 ? 0.7 : 1;
  if (!g.lux && a.ego < 40) m *= 1.2;
  if (wished) m *= 1.6;
  r.morale = clamp(r.morale + m, 0, 100);
  r.loyalty = clamp((r.loyalty ?? 50) + m * 0.5 + (g.loyal || 0), 0, 100);
  if (g.energy) r.energy = clamp(r.energy + g.energy, 0, 100);
  if (g.home) r.home = true;
  const txt = `${g.e} ${a.name} reçoit : ${g.n}. Moral +${Math.round(m)}.`;
  news("🎁", txt);
  return txt;
}

// ---------- Demandes des artistes
function wishTick(r) {
  const a = A(r.id), w = W(r.id);
  if (r.wish) {
    if (S.week - r.wish.week >= 6) { r.morale = clamp(r.morale - 8, 0, 100); r.loyalty = clamp((r.loyalty ?? 50) - 6, 0, 100); news("💭", `${a.name} est déçu : sa demande est restée sans réponse.`); r.wish = null; }
    return;
  }
  if (Math.random() > 0.03) return;
  const types = [];
  const good = r.tracks.filter(t => !t.sclip && t.q >= 55);
  if (good.length) types.push("clip", "clip");
  types.push("gift", "trip", "media");
  if (w.pop >= 20) types.push("feat");
  const t = pickR(types);
  if (t === "clip") { const tr = pickR(good); r.wish = { type: "clip", week: S.week, track: tr.id, cost: Math.round((15000 + w.pop * 700) / 500) * 500, txt: `adore son son « ${tTitle(tr)} » et veut un clip spécial dessus.` }; }
  else if (t === "gift") { const g = pickR(GIFTS.filter(x => x.lux)); r.wish = { type: "gift", week: S.week, gift: g.k, txt: `rêve d'une ${g.n.toLowerCase()} ${g.e}.` }; }
  else if (t === "trip") r.wish = { type: "trip", week: S.week, txt: "a besoin de souffler et veut partir 2 semaines en vacances." };
  else if (t === "media") { const m = pickR(MEDIAS.filter(x => x.min <= w.pop && x.k !== "twitch")) || MEDIAS[0]; r.wish = { type: "media", week: S.week, media: m.k, txt: `veut absolument passer en ${m.n}.` }; }
  else { const sid = pickR(S.rankList.slice(0, 40).filter(x => S.w[x].owner !== "me")); r.wish = { type: "feat", week: S.week, star: sid, cost: Math.round((20000 + W(sid).pop * 600) / 500) * 500, txt: `rêve d'un featuring avec ${A(sid).name}.` }; }
  news("💭", `${a.name} ${r.wish.txt}`);
  toast(`${a.name} a une demande 💭`, "💭");
}
function wishCost(r) {
  const x = r.wish; if (!x) return 0;
  if (x.type === "clip" || x.type === "feat") return x.cost;
  if (x.type === "gift") return GIFTS.find(g => g.k === x.gift).c;
  if (x.type === "media") return MEDIAS.find(m => m.k === x.media).c;
  return 0;
}
function wishCard(id) {
  const r = rosterOf(id); if (!r || !r.wish) return "";
  const c = wishCost(r);
  return `<div class="card wishcard mt12"><div class="flex" style="gap:10px;align-items:flex-start"><span style="font-size:24px">💭</span><div style="flex:1"><b>Demande de ${esc(A(id).name)}</b><p style="margin:3px 0 0;font-size:13.5px">Il ${esc(r.wish.txt)}</p><small class="muted">Expire ${dateLbl(r.wish.week + 6)}</small></div></div>
    <div class="row-btns"><button class="btn sm danger" data-act="wishno" data-id="${id}">Refuser</button><button class="btn sm pri" data-act="wishok" data-id="${id}" ${S.label.cash < c ? "disabled" : ""}>Accepter${c ? " · " + fmtE(c) : ""}</button></div></div>`;
}
function homeWishes() {
  const ws = S.roster.filter(r => r.wish);
  if (!ws.length) return "";
  return `<h3 class="sec">💭 Demandes <span class="muted">${ws.length}</span></h3><div class="card">${ws.map(r => `<div class="feed-item" data-act="artist" data-id="${r.id}"><div class="ic">💭</div><div style="flex:1"><p><b>${esc(A(r.id).name)}</b> ${esc(r.wish.txt)}</p><small>Touche pour répondre · expire ${dateLbl(r.wish.week + 6)}</small></div></div>`).join("")}</div>`;
}
function fulfillWish(id) {
  const r = rosterOf(id), a = A(id), x = r && r.wish; if (!x) return "";
  const c = wishCost(r); if (S.label.cash < c) return "";
  let t = "";
  if (x.type === "clip") { S.label.cash -= c; const tr = r.tracks.find(y => y.id === x.track); if (tr) tr.sclip = true; t = `Clip spécial tourné pour « ${tr ? tTitle(tr) : "?"} » 🎬 : il sortira avec un gros boost.`; }
  else if (x.type === "gift") { t = giveGift(id, x.gift, true); }
  else if (x.type === "trip") { r.forced = 2; t = `${a.name} part 2 semaines en vacances.`; }
  else if (x.type === "media") { S.label.cash -= c; r.mediaWeek = S.week; t = doMedia(id, x.media, true); }
  else if (x.type === "feat") { S.label.cash -= c; r.tracks.push(mkTrack(id, Math.max(trackQuality(r) + 8, W(x.star).hit))); W(id).hype = clamp(W(id).hype + 15, 0, 100); t = `Feat avec ${A(x.star).name} enregistré : un son très fort en stock.`; }
  r.morale = clamp(r.morale + 15, 0, 100); r.loyalty = clamp((r.loyalty ?? 50) + 12, 0, 100);
  r.wish = null;
  news("💭", `Demande acceptée — ${t}`);
  return t;
}

// ---------- nouveau single
let SG = null;
function singleHtml() {
  const G = SG;
  if (G.mode === "etb") return etbHtml();
  const r = rosterOf(G.aid), a = A(G.aid), w = W(G.aid);
  const fresh = r.tracks.filter(t => !t.single).sort((x, y) => y.q - x.q);
  if (!fresh.find(t => t.id === G.track)) { G.track = fresh[0] ? fresh[0].id : null; G.title = fresh[0] ? tTitle(fresh[0]) : G.title; }
  const tr = fresh.find(t => t.id === G.track);
  const clip = CLIPS[G.clip], push = PUSHES[G.push];
  const cost = clip.c + push.c;
  const spam = (S.week - (w.lastSingle ?? -99)) < 3;
  let forecast = 0;
  if (tr) {
    let pop = w.pop; if (G.feat) pop = Math.min(100, pop + W(G.feat).pop * 0.18);
    forecast = singleBase(pop) * qMult(tr.q) * (0.75 + w.hype / 100 * 0.6) * clip.m * push.m * (spam ? 0.7 : 1) * (tr.sclip ? 1.3 : 1);
  }
  G.fc = forecast;
  const feats = S.roster.filter(x => x.id !== G.aid);
  return `<h2>🎵 Nouveau single</h2>${modeSeg()}<p class="muted" style="margin:0">Un seul son, pour faire parler. Les singles ne comptent pas dans le rythme de projets et restent dans le stock pour le prochain album.</p>
    <h3 class="sec">Artiste</h3>
    <div class="chips">${S.roster.map(x => `<button class="chip ${x.id === G.aid ? "on" : ""}" data-act="sg-aid" data-v="${x.id}">${esc(A(x.id).name)} · ${x.tracks.filter(t => !t.single).length}🎵</button>`).join("")}</div>
    <h3 class="sec">Choisis le son <span class="muted">${fresh.length} inédit${fresh.length > 1 ? "s" : ""}</span></h3>
    ${fresh.length ? `<div class="tracklist">${fresh.slice(0, 8).map(t => `<button class="trk ${t.id === G.track ? "on" : ""}" data-act="sg-track" data-v="${t.id}"><span class="dot"></span><span class="tn">${t.sclip ? "🎬 " : ""}${esc(tTitle(t))}</span><span class="tq ${t.q >= 75 ? "hi" : t.q >= 55 ? "mid" : ""}">Q${t.q}</span></button>`).join("")}</div>`
      : `<div class="empty"><div class="e">🎙️</div>Aucun son inédit : envoie ${esc(a.name)} au studio.</div>`}
    <h3 class="sec">Clip</h3>
    <div class="opt-grid">${CLIPS.map((c, i) => `<button class="opt ${G.clip === i ? "on" : ""}" data-act="sg-clip" data-v="${i}" ${S.label.cash < c.c ? "disabled" : ""}><b style="font-size:12.5px">${c.n}</b><small>${c.c ? fmtE(c.c) : "0 €"}</small></button>`).join("")}</div>
    <h3 class="sec">Push réseaux</h3>
    <div class="opt-grid">${PUSHES.map((p, i) => `<button class="opt ${G.push === i ? "on" : ""}" data-act="sg-push" data-v="${i}" ${S.label.cash < p.c ? "disabled" : ""}><b style="font-size:12.5px">${p.n}</b><small>${p.c ? fmtE(p.c) : "0 €"}</small></button>`).join("")}</div>
    ${push.d ? `<p class="muted" style="font-size:12px;margin:8px 2px 0">${push.d}${G.push === 1 ? ` · chance : ${Math.round(viralChance(G.aid) * 100)} %` : ""}</p>` : ""}
    ${feats.length ? `<h3 class="sec">Featuring du label</h3><div class="chips"><button class="chip ${!G.feat ? "on" : ""}" data-act="sg-feat" data-v="">Aucun</button>${feats.map(x => `<button class="chip ${G.feat === x.id ? "on" : ""}" data-act="sg-feat" data-v="${x.id}">${esc(A(x.id).name)}</button>`).join("")}</div>` : ""}
    <h3 class="sec">Titre</h3>
    <div class="flex"><input class="text" value="${esc(G.title)}" maxlength="40" data-input="sgtitle"><button class="iconbtn" style="height:48px;width:48px" data-act="sg-rnd">🎲</button></div>
    <div class="card mt16">
      <div class="flex between"><span class="muted">Qualité du son</span><b class="num">${tr ? tr.q + "/100" : "—"}</b></div>
      ${tr && tr.sclip ? `<div class="flex between mt8"><span class="muted">Clip spécial déjà tourné</span><b class="num up">+30 % streams</b></div>` : ""}
      <div class="flex between mt8"><span class="muted">Prévision 1ʳᵉ semaine</span><b class="num">${tr ? "~" + fmtN(forecast) + " streams" : "—"}</b></div>
      <div class="flex between mt8"><span class="muted">Coût</span><b class="num">${fmtE(cost)}</b></div>
      ${spam ? `<p style="color:var(--orange);font-size:12.5px;margin:10px 0 0">⚠️ Un single est sorti il y a moins de 3 semaines : le public sature (−30 %).</p>` : ""}
    </div>
    <button class="btn pri block mt12" data-act="sg-go" ${!tr || S.label.cash < cost ? "disabled" : ""}>🎵 Sortir « ${esc(G.title)} »</button>`;
}

const modeSeg = () => `<div class="seg" style="margin:6px 0 12px"><button class="${SG.mode !== "etb" ? "on" : ""}" data-act="sg-mode" data-v="single">🎵 Single</button><button class="${SG.mode === "etb" ? "on" : ""}" data-act="sg-mode" data-v="etb">🗑️ Empty the bin</button></div>`;

function etbHtml() {
  const G = SG;
  const r = rosterOf(G.aid), a = A(G.aid), w = W(G.aid);
  const pool = r.tracks.filter(t => !t.single).sort((x, y) => x.q - y.q);
  G.sel = (G.sel || []).filter(id => pool.find(t => t.id === id));
  const sel = pool.filter(t => G.sel.includes(t.id));
  const n = sel.length, T = TYPES.etb;
  const avgQ = n ? sel.reduce((s2, t) => s2 + t.q, 0) / n : 0;
  const recent = w.etb && S.week - w.etb.week < 8;
  const boost = 1 + Math.min(0.3, 0.035 * n);
  let forecast = 0;
  if (n >= T.min) forecast = singleBase(w.pop) * 0.32 * qMult(avgQ) * (0.75 + w.hype / 100 * 0.6) * (1 + 0.15 * (n - 1)) * (recent ? 0.6 : 1);
  G.fcE = forecast;
  return `<h2>🗑️ Empty the bin</h2>${modeSeg()}<p class="muted" style="margin:0">Vide les fonds de tiroir : plein de sons d'un coup, sans clip ni promo, gratuit. Ça nourrit les fans, fait monter la hype et sert de promo au prochain EP / album.</p>
    <h3 class="sec">Artiste</h3>
    <div class="chips">${S.roster.map(x => `<button class="chip ${x.id === G.aid ? "on" : ""}" data-act="sg-aid" data-v="${x.id}">${esc(A(x.id).name)} · ${x.tracks.filter(t => !t.single).length}🎵</button>`).join("")}</div>
    <h3 class="sec">Sons à vider <span class="muted">${n} / ${Math.min(T.max, pool.length)} sélectionnés</span></h3>
    ${pool.length >= T.min ? `<div class="flex" style="gap:6px;margin-bottom:8px"><button class="chip" data-act="etb-all" data-v="low">Les plus faibles</button><button class="chip" data-act="etb-all" data-v="all">Tout</button><button class="chip" data-act="etb-all" data-v="none">Aucun</button></div>
      <div class="tracklist">${pool.map(t => { const on = G.sel.includes(t.id); return `<button class="trk chk ${on ? "on" : ""}" data-act="etb-tog" data-v="${t.id}"><span class="box">${on ? "✓" : ""}</span><span class="tn">${t.sclip ? "🎬 " : ""}${esc(tTitle(t))}</span><span class="tq ${t.q >= 75 ? "hi" : t.q >= 55 ? "mid" : ""}">Q${t.q}</span></button>`; }).join("")}</div>`
      : `<div class="empty"><div class="e">🎙️</div>Il faut au moins ${T.min} sons inédits : envoie ${esc(a.name)} au studio.</div>`}
    <h3 class="sec">Titre</h3>
    <div class="flex"><input class="text" value="${esc(G.etbTitle)}" maxlength="40" data-input="etbtitle"><button class="iconbtn" style="height:48px;width:48px" data-act="etb-rnd">🎲</button></div>
    <div class="card mt16">
      <div class="flex between"><span class="muted">Sons</span><b class="num">${n}</b></div>
      <div class="flex between mt8"><span class="muted">Qualité moyenne</span><b class="num">${n ? Math.round(avgQ) + "/100" : "—"}</b></div>
      <div class="flex between mt8"><span class="muted">Prévision 1ʳᵉ semaine</span><b class="num">${n >= T.min ? "~" + fmtN(forecast) + " streams" : "—"}</b></div>
      <div class="flex between mt8"><span class="muted">Hype</span><b class="num up">+${Math.min(35, 6 + n * 3)}</b></div>
      <div class="flex between mt8"><span class="muted">Promo du prochain EP / album (12 sem.)</span><b class="num up">${n >= T.min ? "+" + Math.round((boost - 1) * 100) + " % ventes" : "—"}</b></div>
      <div class="flex between mt8"><span class="muted">Coût</span><b class="num">0 €</b></div>
      ${recent ? `<p style="color:var(--orange);font-size:12.5px;margin:10px 0 0">⚠️ Un Empty the bin est sorti il y a moins de 8 semaines : effet réduit.</p>` : ""}
      <p class="muted" style="font-size:12px;margin:10px 0 0">Les sons vidés quittent le stock. Ne compte pas dans le rythme de projets.</p>
    </div>
    <button class="btn pri block mt12" data-act="etb-go" ${n < T.min || n > T.max ? "disabled" : ""}>🗑️ Vider ${n} son${n > 1 ? "s" : ""}</button>`;
}

function doETB() {
  const G = SG, r = rosterOf(G.aid), w = W(G.aid), a = A(G.aid);
  const sel = r.tracks.filter(t => !t.single && G.sel.includes(t.id));
  const n = sel.length; if (n < TYPES.etb.min || n > TYPES.etb.max) return;
  const avgQ = sel.reduce((s2, t) => s2 + t.q, 0) / n;
  const recent = w.etb && S.week - w.etb.week < 8;
  const rel = createRelease({ owner: "me", aid: G.aid, type: "etb", q: avgQ, promo: 0, title: G.etbTitle,
    extra: (1 + 0.15 * (n - 1)) * (recent ? 0.6 : 1), hypeBonus: Math.min(35, 6 + n * 3) - 22 });
  rel.nTracks = n; rel.forecast = G.fcE; rel.topTrack = tTitle(sel.slice().sort((x, y) => y.q - x.q)[0]);
  r.tracks = r.tracks.filter(t => !G.sel.includes(t.id));
  w.etb = { week: S.week, n: recent ? Math.round(n / 2) : n };
  r.singles = r.singles || []; r.singles.push(S.week);
  r.morale = clamp(r.morale + (a.envie > 70 ? 6 : 2), 0, 100);
  S.releases.push(rel); S.stats.releases++;
  S.stats.etb = (S.stats.etb || 0) + 1;
  news("🗑️", `${a.name} vide ses tiroirs : « ${rel.title} » (${n} sons).`);
  checkObjectives(); save(); closeSheet(true);
  SFX.play("whoosh-short"); TAB = "releases"; render();
  toast(`« ${rel.title} » : ${n} sons lâchés · prochain projet +${Math.round(Math.min(0.3, 0.035 * w.etb.n) * 100)} %`, "🗑️");
  tutEvent("release");
}

function doSingle() {
  const G = SG, r = rosterOf(G.aid), w = W(G.aid), a = A(G.aid);
  const tr = r.tracks.find(t => t.id === G.track && !t.single); if (!tr) return;
  const clip = CLIPS[G.clip], push = PUSHES[G.push];
  S.label.cash -= clip.c + push.c;
  const viral = G.push === 1 && Math.random() < viralChance(G.aid);
  const rel = createRelease({ owner: "me", aid: G.aid, type: "single", q: tr.q, promo: 0, feat: G.feat || null, title: G.title,
    extra: clip.m * push.m * (viral ? 2.3 : 1) * (tr.sclip ? 1.3 : 1), hypeBonus: clip.h + push.h + (viral ? 25 : 0) + (tr.sclip ? 10 : 0) });
  rel.clip = tr.sclip ? Math.max(G.clip, 2) : G.clip; rel.viral = viral; rel.forecast = G.fc; rel.topTrack = tTitle(tr);
  tr.single = rel.id; // le son reste dans le stock : il pourra figurer sur l'album
  if (G.feat) { const fr = rosterOf(G.feat); if (fr) fr.energy = clamp(fr.energy - 3, 0, 100); }
  if (viral) { w.pop = clamp(w.pop + 1, 0, 100); }
  r.singles = r.singles || []; r.singles.push(S.week);
  S.releases.push(rel); S.stats.releases++;
  r.morale = clamp(r.morale + 3, 0, 100);
  news(viral ? "🔥" : "🎵", viral ? `« ${rel.title} » de ${a.name} devient viral sur TikTok !` : `${a.name} sort le single « ${rel.title} ».`);
  checkObjectives(); save(); closeSheet(true);
  SFX.play(viral ? "achievement" : "whoosh-short");
  if (viral) confetti();
  TAB = "releases"; render();
  toast(viral ? `🔥 VIRAL ! « ${rel.title} » explose · Popularité +${(rel.gain + 2).toFixed(1)}` : `« ${rel.title} » est sorti ! Popularité +${rel.gain}`, viral ? "🔥" : "🎵");
  tutEvent("release");
}

// ---------- réglages
function settingsHtml() {
  return `<h2>Réglages</h2>
    <div class="card mt12">
      <div class="switch"><span>Sons<small>Effets sonores d'interface</small></span><button class="tg ${SFX.enabled ? "on" : ""}" data-act="snd"></button></div>
      <div class="switch"><span>Rythme réaliste<small>Pénalités si un artiste sort plus que son rythme naturel</small></span><button class="tg ${S.settings.realistic ? "on" : ""}" data-act="realistic"></button></div>
    </div>
    <div class="card"><div class="flex between"><span class="muted">Label</span><b>${esc(S.label.name)}</b></div>
      <div class="flex between mt8"><span class="muted">Difficulté</span><b>${DIFF().n}</b></div>
      <div class="flex between mt8"><span class="muted">Emplacement</span><b>Sauvegarde ${SLOT}</b></div>
      <div class="flex between mt8"><span class="muted">Artistes dans la base</span><b>${Object.keys(DB).length}</b></div></div>
    <div style="display:grid;gap:8px;margin-top:14px">
      <button class="btn block" data-act="menu">🏠 Menu principal</button>
      <button class="btn block" data-act="export">📤 Exporter la partie</button>
      <button class="btn block" data-act="retut">Revoir le tutoriel</button>
      <button class="btn danger block" data-act="resetask">Supprimer cette sauvegarde</button>
    </div>
    <p class="muted center" style="font-size:11.5px;margin-top:16px">Version ${VERSION} · Rap Manager · jeu de fan, non officiel. Stats des artistes = estimations de jeu.</p>`;
}
function exportHtml(code) {
  return `<h2>📤 Exporter la partie</h2><p class="muted">Un fichier a été téléchargé. Tu peux aussi copier ce code et le coller dans « Importer » sur un autre appareil.</p>
    <textarea class="text code" id="expcode" readonly>${esc(code)}</textarea>
    <button class="btn pri block mt12" data-act="copyexp">Copier le code</button>`;
}

// ---------------------------------------------------------------- toast / confetti
function toast(msg, icon = "✨") {
  const root = $("#toast-root");
  const el = document.createElement("div");
  el.className = "toast"; el.innerHTML = `<span>${icon}</span><span>${esc(msg)}</span>`;
  root.appendChild(el);
  while (root.children.length > 2) root.firstChild.remove();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, 2600);
}
function confetti() {
  const c = document.createElement("canvas"); c.className = "confetti";
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const x = c.getContext("2d");
  const cols = ["#8b6cff", "#ff4d8d", "#ffc94d", "#2ee6a6", "#fff"];
  const P = Array.from({ length: 90 }, () => ({ x: c.width / 2 + rnd(-60, 60), y: c.height * 0.35, vx: rnd(-6, 6), vy: rnd(-12, -4), s: ri(4, 8), c: pickR(cols), r: rnd(0, 6) }));
  let t = 0;
  (function f() {
    x.clearRect(0, 0, c.width, c.height);
    P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.r += 0.2; x.fillStyle = p.c; x.fillRect(p.x, p.y, p.s, p.s * 0.6); });
    if (++t < 110) requestAnimationFrame(f); else c.remove();
  })();
}

// ---------------------------------------------------------------- écran de départ
let START = { diff: "normal", name: "", view: "home", slot: 0 };
const NEWS_MENU = [
  ["🖥️", "Affichage PC et horizontal", "Barre latérale, accueil sur deux colonnes, grilles, fenêtres centrées, rotation du téléphone. Sur PC : Espace = semaine suivante"],
  ["⚖️", "Mode normal plus accessible", "250 k€ au départ, revenus +20 %, dépenses −10 %, popularité et réputation qui montent plus vite"],
  ["🗓️", "Organisateur de concerts", "Il réserve les concerts à ta place, au rythme et pour les artistes que tu choisis"],
  ["🎛️", "Studio et améliorations", "Studio Pro : 2 améliorations par semaine et par artiste. Studio Légende : 3"],
  ["🎬", "Scènes des grands moments", "Disques d'or, platine et diamant, N°1, Victoires, festival, stade complet, salle vide, soir de sortie, signature, fin d'année"],
  ["✅", "Interface plus claire", "Accueil avec la liste des choses à faire, raccourcis sur les cartes artistes, textes plus lisibles"],
  ["🗂️", "Fiche artiste en onglets", "Profil, Carrière, Live & biz, Relation"],
  ["📅", "Calendrier & face-à-face", "Les rivaux annoncent leurs gros albums : esquive ou affronte. Programme tes sorties pour faire monter la hype"],
  ["🏗️", "Empire du label", "Ta salle de concert, ton festival, des beatmakers maison et du merch"],
  ["🏆", "Victoires du rap", "Cérémonie chaque fin d'année, prestige et score d'héritage après 10 ans"],
  ["🔎", "Scouting", "Le potentiel des jeunes talents est caché tant que tu ne les observes pas"],
  ["📜", "Contrats", "Albums dus, contrat 360 et clause de départ"],
  ["⚔️", "Labels rivaux, DA, tournées, médias", "Toujours là depuis la v1.7"]
];
let startTimer = null;
function slotCard(n, act) {
  const m = slotMeta(n);
  if (!m) return `<button class="slot empty" data-act="${act}" data-v="${n}"><span class="sn">${n}</span><div><b>Emplacement libre</b><small>${act === "pickslot" ? "Nouvelle partie ici" : "Vide"}</small></div></button>`;
  return `<div class="slot ${act === "pickslot" && START.slot === n ? "on" : ""}"><button class="slotmain" data-act="${act}" data-v="${n}"><span class="sn">${n}</span><div><b>${esc(m.label)}</b><small>${dateLbl(m.week)} · ${fmtE(m.cash)} · rép. ${m.rep}${m.best < 999 ? " · meilleur #" + m.best : ""} · ${(DIFFS[m.diff] || DIFFS.normal).n}</small></div></button>${act === "loadslot" ? `<button class="iconbtn sm" data-act="delslot" data-v="${n}" aria-label="Supprimer">🗑️</button>` : ""}</div>`;
}
function renderStart() {
  const V = START.view;
  const last = slotMeta(SLOT) ? SLOT : SLOTS.find(n => slotMeta(n));
  const lm = last ? slotMeta(last) : null;
  let body = "";
  if (V === "home") {
    body = `
      ${lm ? `<button class="continue" data-act="continue" data-v="${last}"><div><small>Continuer</small><b>${esc(lm.label)}</b><span>${dateLbl(lm.week)} · ${fmtE(lm.cash)} · réputation ${lm.rep}</span></div><span class="play">▶</span></button>` : ""}
      <div class="menugrid">
        <button class="mbtn pri" data-act="sview" data-v="new"><span>✨</span><b>Nouvelle partie</b></button>
        <button class="mbtn" data-act="sview" data-v="load"><span>💾</span><b>Charger</b></button>
        <button class="mbtn" data-act="sview" data-v="import"><span>📥</span><b>Importer</b></button>
        <button class="mbtn" data-act="sview" data-v="news"><span>🆕</span><b>Nouveautés</b></button>
      </div>`;
  } else if (V === "new") {
    if (!START.slot) START.slot = SLOTS.find(n => !slotMeta(n)) || 1;
    body = `<button class="back" data-act="sview" data-v="home">← Retour</button><h2 class="mh">Nouvelle partie</h2>
      <input class="text" placeholder="Nom de ton label" maxlength="24" value="${esc(START.name)}" data-input="startname">
      <h3 class="mlbl">Difficulté</h3>
      <div class="diffs">${Object.entries(DIFFS).map(([k, d]) => `<button class="diff ${START.diff === k ? "on" : ""}" data-act="sdiff" data-v="${k}"><span><b>${d.n}</b><small>${d.d}</small></span><span>${START.diff === k ? "●" : "○"}</span></button>`).join("")}</div>
      <h3 class="mlbl">Emplacement</h3>
      <div class="slots">${SLOTS.map(n => slotCard(n, "pickslot")).join("")}</div>
      ${slotMeta(START.slot) ? `<p class="warn">⚠️ La partie de l'emplacement ${START.slot} sera remplacée.</p>` : ""}
      <button class="btn pri block mt12" data-act="start">Créer mon label</button>`;
  } else if (V === "load") {
    body = `<button class="back" data-act="sview" data-v="home">← Retour</button><h2 class="mh">Charger une partie</h2>
      <div class="slots">${SLOTS.map(n => slotCard(n, "loadslot")).join("")}</div>`;
  } else if (V === "import") {
    body = `<button class="back" data-act="sview" data-v="home">← Retour</button><h2 class="mh">Importer une partie</h2>
      <p class="mp">Choisis un fichier exporté, ou colle le code de la partie.</p>
      <input type="file" id="impfile" accept=".json,application/json,text/plain" class="file">
      <textarea class="text code" id="imptext" placeholder="Colle le code ici…"></textarea>
      <h3 class="mlbl">Dans quel emplacement ?</h3>
      <div class="slots">${SLOTS.map(n => `<button class="btn block" data-act="doimport" data-v="${n}">Emplacement ${n}${slotMeta(n) ? " (remplace " + esc(slotMeta(n).label) + ")" : " (libre)"}</button>`).join("")}</div>`;
  } else if (V === "news") {
    body = `<button class="back" data-act="sview" data-v="home">← Retour</button><h2 class="mh">Nouveautés · v${VERSION}</h2>
      <div class="newslist">${NEWS_MENU.map(([e, t, d]) => `<div class="nitem"><span>${e}</span><div><b>${t}</b><small>${d}</small></div></div>`).join("")}</div>`;
  }
  $("#app").innerHTML = `<div class="start2">
    <div class="hero2"><canvas class="px" id="startscene"></canvas><div class="fade"></div>
      <div class="brand"><div class="tag pink">RAP FR · SAISON ${START_YEAR}</div><h1>Rap<br><span class="grad-text">Manager</span></h1><p>Signe, produis, fais tourner tes artistes… et prends le trône du rap français.</p></div></div>
    <div class="menu2">${body}<p class="ver">v${VERSION}</p></div>
  </div>`;
  $("#tut-root").innerHTML = "";
  const kinds = ["studio", "concert", "club", "clash", "tv", "promo"];
  const pick = () => { const pool = Object.values(DB).filter(x => x.real); return pickR(pool); };
  const mount = () => { const cv = $("#startscene"); if (!cv) { clearInterval(startTimer); startTimer = null; return; } const a1 = pick(), a2 = pick(); const k = pickR(kinds); Pixel.mountScene(cv, k, Pixel.lookFor(a1.name, a1.look), k === "clash" ? Pixel.lookFor(a2.name, a2.look) : null); };
  mount();
  if (startTimer) clearInterval(startTimer);
  startTimer = setInterval(mount, 4000);
}

// ---------------------------------------------------------------- tutoriel
const TUT = [
  { title: "Bienvenue dans le game", text: () => `Tu viens de créer <b>${esc(S.label.name)}</b>. Ton premier artiste, <b>${esc(firstName())}</b>, est un petit talent plein de potentiel. Ton but : le faire grimper jusqu'au N°1 du classement.`, btn: "C'est parti" },
  { target: "tab-artists", title: "Ton roster", text: () => "Ouvre l'onglet <b>Artistes</b> pour voir ton rappeur.", wait: "tab:artists" },
  { target: "act-studio", title: "Direction le studio", text: () => `Chaque semaine, tu choisis l'activité. Envoie <b>${esc(firstName())}</b> au <b>Studio</b> pour enregistrer des sons.`, wait: "act:studio" },
  { target: "next", title: "Le temps passe", text: () => "Appuie sur <b>Semaine suivante</b>. Le studio coûte de l'argent et de l'énergie, mais remplit ton stock de sons.", wait: "week" },
  { target: "roster-card", title: "Surveille ton artiste", text: () => "<b>Énergie</b> : quand elle baisse, mets-le au <b>Repos</b> 😴. <b>Moral</b> : un artiste malheureux peut partir. <b>Hype</b> : boostée par la promo et la scène. Touche sa carte pour régler ses <b>limites</b>.", btn: "Compris" },
  { target: "tab-releases", title: "Sors ton premier son", text: () => "Tu as déjà des maquettes en stock. Va dans <b>Sorties</b>.", wait: "tab:releases" },
  { target: "new-release", title: "Ton premier single", text: () => "Les <b>singles</b> (1 son, clip, chance de buzz viral) font monter la hype sans compter dans le rythme de l'artiste. Les <b>EP / albums</b> font les ventes, et les singles déjà sortis les boostent. Lance un single maintenant.", wait: "release" },
  { target: "tab-charts", title: "Le classement live", text: () => "Chaque sortie fait monter la popularité. Regarde où se situe ton artiste dans le <b>classement live</b> du rap FR.", wait: "tab:charts" },
  { target: "tab-market", title: "Le Mercato", text: () => "Signe d'autres artistes. Commence par des <b>jeunes talents</b> et des petits rappeurs : les stars se débloquent quand ta <b>réputation</b> monte.", wait: "tab:market" },
  { title: "La fiche artiste", text: () => "Touche un artiste pour ouvrir sa fiche. Elle est rangée en onglets : <b>Profil</b>, <b>Carrière</b> (contrat, sorties, limites), <b>Live & biz</b> (concerts, merch, médias) et <b>Relation</b> (cadeaux, demandes).", btn: "Suivant" },
  { title: "Les labels rivaux", text: () => "5 labels te disputent les talents et surenchérissent au Mercato. Dans <b>Sorties</b>, le <b>📅 calendrier</b> montre leurs gros albums annoncés : évite la même semaine, ou affronte-les.", btn: "Suivant" },
  { title: "Construis ton empire", text: () => "Plus tard, investis dans le label : studio, ta propre salle, un festival, des beatmakers maison, du merch. Et observe les jeunes talents avant de les signer : leur potentiel est caché.", btn: "Suivant" },
  { title: "Les Victoires", text: () => "Chaque fin d'année, cérémonie des <b>Victoires du rap</b> : nominations, trophées et prestige. Au bout de 10 ans, ton <b>héritage</b> est noté.", btn: "Suivant" },
  { title: "À toi de jouer", text: () => "Enchaîne studio, repos, promo et scène. Respecte le rythme de chaque artiste, remplis les objectifs et vise les disques d'or, de platine… et le trône. 👑", btn: "Terminer" }
];
const firstName = () => S.roster[0] ? A(S.roster[0].id).name : "ton artiste";
function renderTut() {
  const root = $("#tut-root");
  if (!S || S.tut.done || sheetOpen()) { root.innerHTML = ""; return; }
  const st = TUT[S.tut.step];
  if (!st) { S.tut.done = true; save(); root.innerHTML = ""; return; }
  let hole = "", pos = "bottom:calc(140px + var(--safe-b))", goHint = "";
  if (st.target) {
    const el = $(`[data-tut="${st.target}"]`);
    if (!el) {
      // l'élément n'est pas à l'écran : on n'impose rien, on indique juste où aller
      const where = { "act-studio": "Artistes", "roster-card": "Artistes", "new-release": "Sorties" }[st.target];
      goHint = where ? `<p class="hint" style="margin-top:8px">➡️ Ouvre l'onglet <b>${where}</b> pour continuer.</p>` : "";
      pos = "top:calc(var(--safe-t) + 16px)";
    } else {
      if ((st.target === "roster-card" || st.target === "new-release") && !renderTut.scrolled) { renderTut.scrolled = S.tut.step; el.scrollIntoView({ block: "center" }); }
      const rc = el.getBoundingClientRect();
      hole = `<div class="tut-hole" style="left:${rc.left - 4}px;top:${rc.top - 4}px;width:${rc.width + 8}px;height:${rc.height + 8}px"></div>`;
      if (rc.top > innerHeight * 0.45) pos = `top:calc(var(--safe-t) + 16px)`;
      else pos = `top:${Math.min(innerHeight - 220, rc.bottom + 18)}px`;
    }
  } else {
    hole = `<div class="tut-hole" style="left:50%;top:50%;width:0;height:0;outline:0"></div>`;
    pos = "";
  }
  root.innerHTML = `${hole}<div class="tut-box ${pos ? "" : "mid"}" style="${pos}">
    <div class="tut-mascot"><canvas class="px" id="tutface" width="16" height="16"></canvas><div>
    <div class="step">Tutoriel · ${S.tut.step + 1}/${TUT.length}</div><h4>${st.title}</h4><p>${st.text()}</p>${goHint}</div></div>
    <div class="acts"><button class="skip" data-act="tutskip">Passer le tutoriel</button>${st.btn ? `<button class="go" data-act="tutnext">${st.btn}</button>` : `<span class="flex" style="gap:10px"><span class="hint">👆 À toi</span><button class="skip" data-act="tutnext">Étape suivante ›</button></span>`}</div></div>`;
  const cv = $("#tutface");
  if (cv && S.roster[0]) { const a = A(S.roster[0].id); Pixel.drawPortrait(cv, Pixel.lookFor(a.name, a.look), "#ece8ff"); }
}
function tutEvent(ev) {
  if (!S || S.tut.done) return;
  const st = TUT[S.tut.step];
  if (st && st.wait === ev) { S.tut.step++; save(); setTimeout(renderTut, 60); }
}
window.addEventListener("resize", () => renderTut());

// ---------------------------------------------------------------- actions
const ACT = {
  next() { nextWeek(); },
  tab(d) { if (TAB !== d.v) { TAB = d.v; SFX.play("tab-switch"); render(); $("main").scrollTop = 0; } tutEvent("tab:" + d.v); },
  settings() { openSheet(settingsHtml()); },
  build(d) {
    S.empire = S.empire || {}; const L = S.label;
    if (d.v === "venue" && !S.empire.venue && L.cash >= EMPIRE.venue && L.rep >= EMPIRE.venueRep) { L.cash -= EMPIRE.venue; S.empire.venue = S.week || 1; L.rep = clamp(L.rep + 3, 0, 100); news("🏠", `${L.name} ouvre sa propre salle de concert !`); }
    else if (d.v === "festival" && !S.empire.festival && L.cash >= EMPIRE.festival && L.rep >= EMPIRE.festivalRep) { L.cash -= EMPIRE.festival; S.empire.festival = S.week || 1; L.rep = clamp(L.rep + 3, 0, 100); news("🎪", `${L.name} lance son festival : première édition cet été.`); }
    else return;
    SFX.play("level-up"); confetti(); checkObjectives(); save(); render();
  },
  beats() { openSheet(beatsHtml()); },
  orga() { if (sheetOpen()) updateSheet(orgaHtml()); else openSheet(orgaHtml()); },
  orgahire() {
    S.empire = S.empire || {}; if (S.empire.orga || S.label.cash < ORGA.cost || S.label.rep < ORGA.rep) return;
    S.label.cash -= ORGA.cost; S.empire.orga = true;
    S.roster.forEach(r => { orgaCfg(r.id).on = true; });
    news("🗓️", `${S.label.name} embauche un organisateur de concerts.`); SFX.play("confirm-unlock"); confetti(); save(); updateSheet(orgaHtml()); render();
  },
  orgafire() { if (!S.empire || !S.empire.orga) return; S.empire.orga = 0; SFX.play("toggle-switch-off"); news("🗓️", "L'organisateur de concerts quitte le label."); save(); closeSheet(); render(); },
  orgaon(d) { const c = orgaCfg(d.id); c.on = !c.on; SFX.play(c.on ? "toggle-switch-on" : "toggle-switch-off"); save(); updateSheet(orgaHtml()); render(); },
  orgaevery(d) { orgaCfg(d.id).every = +d.v; SFX.play("tap-ui-tick"); save(); updateSheet(orgaHtml()); },
  orgamax(d) { orgaCfg(d.id).max = +d.v; SFX.play("tap-ui-tick"); save(); updateSheet(orgaHtml()); },
  beat(d) {
    S.empire = S.empire || {}; const mine = S.empire.beats = S.empire.beats || []; const b = BEATS.find(x => x.k === d.v); if (!b) return;
    if (mine.includes(b.k)) { S.empire.beats = mine.filter(k => k !== b.k); news("🎛️", `${b.n} quitte le label.`); SFX.play("toggle-switch-off"); }
    else { if (mine.length >= BEAT_MAX || S.label.cash < b.sal * 8) return; S.label.cash -= b.sal * 8; mine.push(b.k); news("🎛️", `${b.n} rejoint ${S.label.name} comme beatmaker maison.`); SFX.play("confirm-unlock"); }
    save(); updateSheet(beatsHtml()); render();
  },
  atab(d) { VIEW.atab = d.v; SFX.play("tab-switch"); updateSheet(artistHtml(d.id)); const sh = $(".sheet"); if (sh) sh.scrollTop = 0; },
  merch(d) { const r = rosterOf(d.id), n = +d.v, c = (MERCH_BATCH.find(x => x[0] === n) || [0, 0])[1]; if (!r || S.label.cash < c) return; S.label.cash -= c; r.merch = r.merch || { stock: 0, sold: 0 }; r.merch.stock += n; SFX.play("coin-collect"); save(); updateSheet(artistHtml(d.id)); render(); toast(`${fmtN(n)} articles commandés.`, "👕"); },
  neg360(d, el) { const N = window.__neg; if (!N) return; N.d360 = !N.d360; el.classList.toggle("on", N.d360); SFX.play(N.d360 ? "toggle-switch-on" : "toggle-switch-off"); const p = acceptChance(N.id, N); $("#nv-p").textContent = Math.round(p * 100) + "%"; $("#nv-m").style.width = p * 100 + "%"; },
  scout(d) { const w = W(d.id), lv = +d.v, c = lv === 1 ? 2000 : 8000; if (S.label.cash < c || (w.scout || 0) >= lv) return; S.label.cash -= c; w.scout = lv; SFX.play("success-subtle-ping"); save(); updateSheet(profileHtml(d.id)); render(); },
  book(d) { bookShow(d.id, d.v); SFX.play("confirm-unlock"); save(); updateSheet(artistHtml(d.id)); render(); toast("Concert réservé dans 4 semaines 🎟️", "🎟️"); },
  cancelshow(d) { const r = rosterOf(d.id); if (!r || !r.show) return; const v = venuesFor().find(x => x.k === r.show.venue); S.label.cash += v.cost * 0.7; r.show = null; SFX.play("toggle-switch-off"); save(); updateSheet(artistHtml(d.id)); render(); toast("Concert annulé (70 % remboursés).", "🎟️"); },
  media(d) { const t = doMedia(d.id, d.v); if (!t) return; SFX.play(/−|raté|Bad buzz|polémique|dérapage/i.test(t) ? "error-soft-thud" : "success-subtle-ping"); save(); updateSheet(artistHtml(d.id)); render(); toast(t, MEDIAS.find(m => m.k === d.v).e); },
  gift(d) { const t = giveGift(d.id, d.v); if (!t) return; SFX.play("coin-collect"); save(); updateSheet(artistHtml(d.id)); render(); toast(t, "🎁"); },
  wishok(d) { const t = fulfillWish(d.id); if (!t) return; SFX.play("success-warm-chime"); save(); updateSheet(artistHtml(d.id)); render(); toast(t, "💭"); },
  wishno(d) { const r = rosterOf(d.id); if (!r || !r.wish) return; r.wish = null; r.morale = clamp(r.morale - 10, 0, 100); r.loyalty = clamp((r.loyalty ?? 50) - 8, 0, 100); news("💭", `${A(d.id).name} encaisse mal le refus.`); SFX.play("error-soft-thud"); save(); updateSheet(artistHtml(d.id)); render(); },
  "rel-tog"(d) { REL.sel = REL.sel || []; const i = REL.sel.indexOf(d.v); if (i >= 0) REL.sel.splice(i, 1); else if (REL.sel.length < TYPES[REL.type].max) REL.sel.push(d.v); SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-best"() { const t = REL.theme; relDefaults(REL); REL.theme = t; SFX.play("tap-ui-tick"); updateSheet(relHtml()); },
  "rel-none"() { REL.sel = []; SFX.play("tap-ui-tick"); updateSheet(relHtml()); },
  "rel-lead"(d) { REL.lead = d.v; SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-intro"(d) { REL.intro = d.v; SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-when"(d) { REL.when = +d.v; SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-theme"(d) { REL.theme = d.v; SFX.play("select-item"); updateSheet(relHtml()); },
  cardfold(d) { const k = "card:" + d.id; if (FOLDS[k]) delete FOLDS[k]; else FOLDS[k] = 1; saveFolds(); SFX.play(FOLDS[k] ? "toggle-switch-off" : "toggle-switch-on"); render(); },
  achlist() { closeSheet(true); openSheet(achHtml()); },
  closesheet() { closeSheet(); },
  upgrade() {
    const nx = STUDIO[S.label.studio + 1]; if (!nx || S.label.cash < nx.cost) return;
    S.label.cash -= nx.cost; S.label.studio++; S.label.rep = clamp(S.label.rep + 3, 0, 100);
    news("🎛️", `Le label passe au ${nx.n} !`); toast(`${nx.n} : ${nx.ups} améliorations par semaine et par artiste`, "🎛️"); SFX.play("level-up"); checkObjectives(); save(); render();
  },
  setact(d) {
    const r = rosterOf(d.id); if (!r) return;
    if (r.forced && d.v !== "repos") { toast("Il est en arrêt, repos obligatoire.", "🚑"); SFX.play("error-soft-thud"); return; }
    if (d.v === "concert" && !hasOut(r)) { toast("Il faut au moins une sortie pour faire de la scène.", "🎤"); SFX.play("error-soft-thud"); return; }
    r.act = d.v; r.auto = false; SFX.play("select-item"); save();
    if (d.sheet) { updateSheet(artistHtml(d.id)); render(); } else render();
    tutEvent("act:" + d.v);
  },
  artist(d) { if (!rosterOf(d.id)) return; if (VIEW.atabFor !== d.id) { VIEW.atab = "profil"; VIEW.atabFor = d.id; } openSheet(artistHtml(d.id)); },
  auto(d) { const r = rosterOf(d.id); r.auto = !r.auto; SFX.play(r.auto ? "toggle-switch-on" : "toggle-switch-off"); save(); updateSheet(artistHtml(d.id)); render(); },
  fire(d) {
    const cost = Math.round(price(d.id) * 0.25);
    if (!confirm(`Rompre le contrat de ${A(d.id).name} pour ${fmtE(cost)} ?`)) return;
    S.label.cash -= cost; releaseArtist(d.id); SFX.play("error-soft-thud"); save(); closeSheet(); render();
  },
  profile(d) { window.__neg = null; openSheet(profileHtml(d.id)); },
  sign(d) {
    const N = window.__neg; if (!N || S.label.cash < N.advance) return;
    const p = acceptChance(d.id, N);
    if (Math.random() < p) {
      if (N.rival && labelOf(N.rival.lab)) news("⚔️", `Tu coiffes ${labelOf(N.rival.lab).name} au poteau pour ${A(d.id).name} !`);
      signArtist(d.id, N);
      news("✍️", `${A(d.id).name} signe chez ${S.label.name} (${N.years} an(s), ${N.royalty}%).`);
      SFX.play("confirm-unlock"); confetti(); checkObjectives(); save(); closeSheet(true); TAB = "artists"; render();
      setTimeout(() => { if (sheetOpen()) return; openSheet(`${momentHtml({ id: d.id, kind: "deal", tone: "green", badge: "✍️ Contrat signé", title: `${esc(A(d.id).name)} rejoint ${esc(S.label.name)}`, sub: `${N.years} an(s) · ${N.royalty} % de royalties${N.advance ? " · avance " + fmtE(N.advance) : ""}` })}<button class="btn pri block mt16" data-act="closesheet">Au travail</button>`); }, 350);
    } else {
      W(d.id).cool = S.week + 4; SFX.play("error-soft-thud");
      if (N.rival && N.advance < N.rival.bid) {
        const l = labelOf(N.rival.lab); W(d.id).owner = l.id; W(d.id).cEnd = S.week + ri(78, 208);
        news("🏷️", `${A(d.id).name} préfère l'offre de ${l.name}.`); toast(`${A(d.id).name} signe chez ${l.name}…`, "⚔️");
        save(); closeSheet(true); render(); return;
      }
      save(); toast(`${A(d.id).name} refuse ton offre.`, "🙅"); updateSheet(profileHtml(d.id));
    }
  },
  mseg(d) { VIEW.marketSeg = d.v; VIEW.marketLimit = 40; SFX.play("tap-ui-tick"); render(); },
  mgen(d) { VIEW.marketGen = d.v; VIEW.marketLimit = 40; SFX.play("tap-ui-tick"); render(); },
  "upgrade-artist"(d) {
    const r = rosterOf(d.id), w = W(d.id), a = A(d.id); if (!r) return;
    r.up = r.up || {};
    const lv = upLvl(r, d.k); if (lv >= UP_MAX || upUsed(r) >= upPerWeek()) return;
    const cost = upCost(d.id, d.k, lv); if (S.label.cash < cost) return;
    S.label.cash -= cost; r.up[d.k] = lv + 1; r.upN = upUsed(r) + 1; r.upWeek = S.week;
    setTimeout(checkAchievements, 50);
    const u = UPGRADES.find(x => x.k === d.k);
    if (d.k === "plume") { w.plume = Math.min(99, w.plume + 4); w.pot = Math.max(w.pot, w.plume); }
    if (d.k === "hit") { w.hit = Math.min(99, w.hit + 4); w.pot = Math.max(w.pot, w.hit); }
    if (d.k === "mentor") w.pot = Math.min(99, w.pot + 5);
    if (d.k === "media") { w.hype = clamp(w.hype + 6, 0, 100); w.pop = clamp(w.pop + 1, 0, 100); }
    r.morale = clamp(r.morale + 4, 0, 100);
    news(u.e, `${a.name} : ${u.n} niveau ${lv + 1}.`);
    SFX.play("level-up"); toast(`${a.name} · ${u.n} niv. ${lv + 1} · Note ${ovr(d.id)}`, u.e);
    save(); updateSheet(artistHtml(d.id)); render();
  },
  mfilt() {
    VIEW.marketOpen = !VIEW.marketOpen;
    SFX.play(VIEW.marketOpen ? "modal-open-rise" : "modal-close-fall");
    const p = $("#fpanel");
    if (!VIEW.marketOpen) { if (p) p.classList.remove("open"); setTimeout(render, 280); return; }
    render();
    requestAnimationFrame(() => { const q = $("#fpanel"); if (q) { q.classList.remove("open"); void q.offsetHeight; q.classList.add("open"); } });
  },
  mtog(d) { VIEW[d.v] = !VIEW[d.v]; VIEW.marketLimit = 40; SFX.play(VIEW[d.v] ? "toggle-switch-on" : "toggle-switch-off"); render(); },
  mclear(d) {
    if (d.v === "gen") VIEW.marketGen = "all"; else if (d.v === "style") VIEW.marketStyle = "all";
    else if (d.v === "unlocked") VIEW.marketUnlocked = false; else if (d.v === "budget") VIEW.marketBudget = false; else if (d.v === "prom") VIEW.marketProm = false; else if (d.v === "free") VIEW.marketFree = false; else if (d.v === "sort") VIEW.marketSort = "pop";
    SFX.play("tap-ui-tick"); render();
  },
  mreset() { Object.assign(VIEW, { marketGen: "all", marketStyle: "all", marketSort: "pop", marketUnlocked: false, marketBudget: false, marketProm: false, marketQ: "", marketLimit: 40 }); SFX.play("toggle-switch-off"); render(); },
  mstyle(d) { VIEW.marketStyle = d.v; VIEW.marketLimit = 40; SFX.play("tap-ui-tick"); render(); },
  msort(d) { VIEW.marketSort = d.v; SFX.play("tap-ui-tick"); render(); },
  mmore() { VIEW.marketLimit += 40; render(); },
  cseg(d) { VIEW.chartSeg = d.v; SFX.play("tap-ui-tick"); render(); },
  cmine(d) { VIEW.chartMine = d.v === "1"; VIEW.chartLimit = 50; SFX.play("tap-ui-tick"); render(); },
  cmore() { VIEW.chartLimit += 50; render(); },
  newrel(d) {
    if (!S.roster.length) { toast("Signe d'abord un artiste.", "🎤"); return; }
    const aid = d.id || S.roster.slice().sort((a, b) => b.tracks.length - a.tracks.length)[0].id;
    const r = rosterOf(aid);
    REL = { aid, type: r.tracks.length >= 10 ? "album" : "ep", n: 99, promo: S.label.cash > 30000 ? 1 : 0, feat: "", title: newTitle() };
    openSheet(relHtml());
  },
  newsingle(d) {
    if (!S.roster.length) { toast("Signe d'abord un artiste.", "🎤"); return; }
    const aid = d.id || S.roster.slice().sort((a, b) => b.tracks.filter(t => !t.single).length - a.tracks.filter(t => !t.single).length)[0].id;
    SG = { aid, track: null, clip: S.label.cash > 50000 && S.tut.done ? 1 : 0, push: 0, feat: "", title: "" };
    openSheet(singleHtml());
  },
  relseg(d) { VIEW.relSeg = d.v; SFX.play("tap-ui-tick"); render(); },
  "sg-aid"(d) { SG.aid = d.v; SG.track = null; if (SG.mode === "etb") { SG.etbTitle = ""; SG.mode = "single"; ACT["sg-mode"]({ v: "etb" }); return; } if (SG.feat === d.v) SG.feat = ""; SFX.play("select-item"); updateSheet(singleHtml()); },
  "sg-track"(d) { SG.track = d.v; const t = rosterOf(SG.aid).tracks.find(x => x.id === d.v); if (t) SG.title = tTitle(t); SFX.play("select-item"); updateSheet(singleHtml()); },
  "sg-clip"(d) { SG.clip = +d.v; SFX.play("select-item"); updateSheet(singleHtml()); },
  "sg-push"(d) { SG.push = +d.v; SFX.play("select-item"); updateSheet(singleHtml()); },
  "sg-feat"(d) { SG.feat = d.v; SFX.play("select-item"); updateSheet(singleHtml()); },
  "sg-rnd"() { SG.title = trackTitle(); SFX.play("tap-ui-tick"); updateSheet(singleHtml()); },
  "sg-go"() { doSingle(); },
  "sg-mode"(d) { SG.mode = d.v; if (d.v === "etb" && !SG.etbTitle) { const r = rosterOf(SG.aid); SG.etbTitle = "Empty the Bin Vol. " + (S.releases.filter(x => x.type === "etb" && x.aid === SG.aid).length + 1); SG.sel = r.tracks.filter(t => !t.single).sort((x, y) => x.q - y.q).slice(0, 5).map(t => t.id); } SFX.play("tab-switch"); updateSheet(singleHtml()); },
  "etb-tog"(d) { SG.sel = SG.sel || []; const i = SG.sel.indexOf(d.v); if (i >= 0) SG.sel.splice(i, 1); else if (SG.sel.length < TYPES.etb.max) SG.sel.push(d.v); SFX.play("select-item"); updateSheet(singleHtml()); },
  "etb-all"(d) { const pool = rosterOf(SG.aid).tracks.filter(t => !t.single).sort((x, y) => x.q - y.q); SG.sel = d.v === "none" ? [] : d.v === "all" ? pool.slice(0, TYPES.etb.max).map(t => t.id) : pool.slice(0, Math.max(2, Math.ceil(pool.length / 2))).slice(0, TYPES.etb.max).map(t => t.id); SFX.play("tap-ui-tick"); updateSheet(singleHtml()); },
  "etb-rnd"() { SG.etbTitle = pickR(["Empty the Bin", "Fonds de tiroir", "Chutes", "Loosies", "Archives", "Inédits", "Dossier caché", "B-Sides"]) + " Vol. " + ri(1, 4); SFX.play("tap-ui-tick"); updateSheet(singleHtml()); },
  "etb-go"() { doETB(); },
  "rel-aid"(d) { REL.aid = d.v; REL.feat = REL.feat === d.v ? "" : REL.feat; const r = rosterOf(d.v); if (r.tracks.length < TYPES[REL.type].min) REL.type = "ep"; REL.n = 99; REL.sel = null; SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-type"(d) { REL.type = d.v; REL.n = 99; REL.sel = null; SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-promo"(d) { REL.promo = +d.v; SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-feat"(d) { REL.feat = d.v; SFX.play("select-item"); updateSheet(relHtml()); },
  "rel-rnd"() { REL.title = newTitle(); SFX.play("tap-ui-tick"); updateSheet(relHtml()); },
  "rel-go"() { doRelease(); },
  evchoice(d) {
    const ev = window.__ev; if (!ev) return;
    if (ev.done) return;
    const res = ev.ch[+d.i].f();
    ev.done = true;
    S.roster.forEach(r => { r.energy = clamp(r.energy, 0, 100); r.morale = clamp(r.morale, 0, 100); });
    news(ev.e, `${ev.t} — ${A(ev.a) ? A(ev.a).name + " : " : ""}${res}`);
    save(); render(); updateSheet(evHtml(ev, res));
    SFX.play(/−|bad buzz|chute/i.test(res) ? "error-soft-thud" : "success-subtle-ping");
  },
  renew(d) {
    const r = rosterOf(d.id); S.label.cash -= +d.adv;
    r.contract = { start: S.week, end: S.week + 104, royalty: +d.roy, advance: +d.adv }; r.renewAsked = false; r.rivalOffer = null; r.morale = clamp(r.morale + 10, 0, 100); r.loyalty = clamp((r.loyalty ?? 50) + 8, 0, 100);
    news("📝", `${A(d.id).name} prolonge de 2 ans.`); SFX.play("confirm-unlock"); save(); closeSheet(); render();
  },
  renewroy(d) {
    const r = rosterOf(d.id); if (!r) return;
    const p = clamp(((r.loyalty ?? 50) - 20) / 60 + (r.morale - 40) / 120, 0.05, 0.95);
    if (Math.random() < p) {
      r.contract = { start: S.week, end: S.week + 104, royalty: +d.roy, advance: 0 }; r.renewAsked = false; r.rivalOffer = null; r.morale = clamp(r.morale + 4, 0, 100);
      news("📝", `${A(d.id).name} prolonge de 2 ans sans avance (${d.roy} % de royalties).`); SFX.play("confirm-unlock"); save(); closeSheet(); render();
    } else { SFX.play("error-soft-thud"); toast(`${A(d.id).name} refuse : il veut une avance.`, "🙅"); const b = document.querySelector('[data-act="renewroy"]'); if (b) b.disabled = true; }
  },
  letgo(d) {
    const r = rosterOf(d.id), ro = r && r.rivalOffer;
    releaseArtist(d.id);
    if (ro && labelOf(ro.lab)) { W(d.id).owner = ro.lab; W(d.id).cEnd = S.week + ri(104, 208); news("🔁", `${A(d.id).name} rejoint ${labelOf(ro.lab).name}.`); }
    SFX.play("modal-close-fall"); save(); closeSheet(); render();
  },
  quitpay(d) { const r = rosterOf(d.id); S.label.cash -= +d.v; r.morale = 55; news("🤝", `${A(d.id).name} accepte de rester.`); save(); closeSheet(); render(); },
  quitlet(d) { releaseArtist(d.id); save(); closeSheet(); render(); },
  loan() { S.loan = true; S.label.cash += 100000; news("🏦", "Prêt bancaire de 100 k€ accordé."); save(); closeSheet(); render(); },
  snd(d, el) { SFX.enabled = !SFX.enabled; el.classList.toggle("on", SFX.enabled); SFX.play("toggle-switch-on"); },
  realistic(d, el) { S.settings.realistic = !S.settings.realistic; el.classList.toggle("on", S.settings.realistic); SFX.play(S.settings.realistic ? "toggle-switch-on" : "toggle-switch-off"); save(); },
  retut() { S.tut = { step: 0, done: false }; save(); closeSheet(true); TAB = "home"; render(); },
  resetask() { if (confirm(`Supprimer la sauvegarde « ${S.label.name} » (emplacement ${SLOT}) ?`)) ACT.reset(); },
  reset() { try { localStorage.removeItem(slotKey(SLOT)); localStorage.removeItem(metaKey(SLOT)); } catch (e) {} S = null; closeSheet(true); $("#tut-root").innerHTML = ""; START.view = "home"; renderStart(); },
  menu() { save(); closeSheet(true); S = null; $("#tut-root").innerHTML = ""; START.view = "home"; renderStart(); },
  continue(d) { if (startTimer) { clearInterval(startTimer); startTimer = null; } if (!load(+d.v || SLOT)) { toast("Sauvegarde illisible.", "⚠️"); return; } SFX.preload(); TAB = "home"; render(); },
  loadslot(d) { ACT.continue(d); },
  delslot(d) { const n = +d.v, m = slotMeta(n); if (!m || !confirm(`Supprimer « ${m.label} » (emplacement ${n}) ?`)) return; try { localStorage.removeItem(slotKey(n)); localStorage.removeItem(metaKey(n)); } catch (e) {} SFX.play("error-soft-thud"); renderStart(); },
  sview(d) { START.view = d.v; SFX.play("tab-switch"); renderStart(); },
  pickslot(d) { START.slot = +d.v; SFX.play("select-item"); renderStart(); },
  sdiff(d) { START.diff = d.v; SFX.play("select-item"); renderStart(); },
  start() {
    if (startTimer) { clearInterval(startTimer); startTimer = null; }
    SFX.preload();
    SLOT = START.slot || 1;
    newGame((START.name || "").trim() || "Bendo Records", START.diff);
    SFX.play("confirm-unlock");
    START.view = "home";
    TAB = "home"; render();
  },
  export() {
    save();
    const code = JSON.stringify(S);
    try {
      const blob = new Blob([code], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `rapmanager-${slug(S.label.name)}-${dateLbl().replace(/\W+/g, "-")}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    } catch (e) {}
    openSheet(exportHtml(code));
  },
  copyexp() { const t = $("#expcode"); if (!t) return; t.select(); try { navigator.clipboard.writeText(t.value).then(() => toast("Code copié !", "📋"), () => { document.execCommand("copy"); toast("Code copié !", "📋"); }); } catch (e) { document.execCommand("copy"); toast("Code copié !", "📋"); } },
  doimport(d) {
    const n = +d.v, txt = ($("#imptext") || {}).value || "";
    let st; try { st = JSON.parse(txt.trim()); } catch (e) { toast("Code invalide.", "⚠️"); SFX.play("error-soft-thud"); return; }
    if (!st || !st.label || !st.w || !st.roster) { toast("Ce n'est pas une partie de Rap Manager.", "⚠️"); SFX.play("error-soft-thud"); return; }
    if (slotMeta(n) && !confirm(`Remplacer la partie de l'emplacement ${n} ?`)) return;
    try { localStorage.setItem(slotKey(n), JSON.stringify(st)); localStorage.setItem(metaKey(n), JSON.stringify(metaOf(st))); } catch (e) { toast("Impossible d'enregistrer.", "⚠️"); return; }
    toast(`Partie « ${st.label.name} » importée !`, "📥"); SFX.play("confirm-unlock");
    ACT.continue({ v: n });
  },
  tutnext() { S.tut.step++; if (S.tut.step >= TUT.length) S.tut.done = true; SFX.play("tap-ui-tick"); save(); renderTut(); },
  tutskip() { S.tut.done = true; save(); SFX.play("modal-close-fall"); renderTut(); }
};

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (!act || !ACT[act]) return;
  e.preventDefault();
  if (["tab", "setact", "next", "settings", "start", "continue"].indexOf(act) < 0 && !act.startsWith("rel-")) SFX.play("tap-ui-tick");
  try { ACT[act](el.dataset, el); }
  catch (err) { console.error(err); toast("Oups : " + (err && err.message ? err.message : err), "⚠️"); try { render(); } catch (e) {} }
});

document.addEventListener("input", e => {
  const el = e.target, k = el.dataset.input;
  if (!k) return;
  if (k === "startname") START.name = el.value;
  else if (k === "mq") {
    VIEW.marketQ = el.value; VIEW.marketLimit = 40;
    const pos = el.selectionStart; render();
    const n = $(".search"); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  } else if (k === "lim") {
    const r = rosterOf(el.dataset.id); r.lim[el.dataset.k] = +el.value;
    const lv = $("#lv-" + el.dataset.k); if (lv) lv.textContent = el.dataset.k === "minEnergy" ? el.value + "%" : el.value;
    save();
  } else if (k === "neg") {
    const N = window.__neg; N[el.dataset.k] = +el.value;
    const p = acceptChance(N.id, N);
    $("#nv-advance").textContent = fmtE(N.advance); $("#nv-royalty").textContent = N.royalty + "%"; $("#nv-years").textContent = N.years + " an(s)";
    if ($("#nv-albums")) $("#nv-albums").textContent = N.albums;
    if ($("#nv-clause")) $("#nv-clause").textContent = N.clause ? "×" + N.clause + " (" + fmtE(price(N.id) * N.clause) + ")" : "Aucune";
    $("#nv-p").textContent = Math.round(p * 100) + "%"; $("#nv-m").style.width = p * 100 + "%";
    const b = $('[data-act="sign"]'); if (b) { const ok = S.label.cash >= N.advance; b.disabled = !ok; b.textContent = ok ? "Proposer le contrat" : "Fonds insuffisants"; }
  } else if (k === "reln") {
    REL.n = +el.value; updateSheet(relHtml());
  } else if (k === "etbtitle") {
    SG.etbTitle = el.value || "Empty the Bin";
  } else if (k === "sgtitle") {
    SG.title = el.value || "Sans titre";
    const b = $('[data-act="sg-go"]'); if (b) b.textContent = `🎵 Sortir « ${SG.title} »`;
  } else if (k === "reltitle") {
    REL.title = el.value || "Sans titre";
    const b = $('[data-act="rel-go"]'); if (b) b.textContent = `🚀 Sortir « ${REL.title} »`;
  }
});
document.addEventListener("change", e => {
  if (e.target.id === "impfile" && e.target.files && e.target.files[0]) {
    const fr = new FileReader(); fr.onload = () => { const t = $("#imptext"); if (t) t.value = fr.result; toast("Fichier chargé : choisis un emplacement.", "📥"); }; fr.readAsText(e.target.files[0]);
  } if (e.target.dataset.input === "lim" && TAB === "artists") render(); });

// ---------- swipe gauche / droite pour changer d'onglet
const TAB_ORDER = ["home", "artists", "releases", "market", "charts"];
let swipe = null;
document.addEventListener("touchstart", e => {
  if (!S || sheetOpen() || e.touches.length !== 1) { swipe = null; return; }
  const t = e.target;
  if (t.closest(".chips, input, .seg, .tracklist, .opt-grid, nav.tabs")) { swipe = null; return; }
  swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
}, { passive: true });
document.addEventListener("touchend", e => {
  if (!swipe) return;
  const dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y, dt = Date.now() - swipe.t;
  swipe = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6 || dt > 700) return;
  const i = TAB_ORDER.indexOf(TAB), ni = i + (dx < 0 ? 1 : -1);
  if (ni < 0 || ni >= TAB_ORDER.length) return;
  TAB = TAB_ORDER[ni]; SFX.play("tab-switch"); render();
  const m = $("main"); if (m) { m.scrollTop = 0; m.classList.add(dx < 0 ? "slide-l" : "slide-r"); }
  tutEvent("tab:" + TAB);
}, { passive: true });

// bouton retour Android (Capacitor) / Échap
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && sheetOpen()) { if ($(".sheet .close")) closeSheet(); return; }
  // PC : Espace = semaine suivante (hors champ de saisie, fenêtre ou tutoriel)
  if ((e.key === " " || e.code === "Space") && !e.repeat && !sheetOpen() && $(".btn-next") && !e.target.closest("input, textarea, select, button") && !$("#tut-root").innerHTML.trim()) { e.preventDefault(); ACT.next(); }
});
document.addEventListener("backbutton", () => { if (sheetOpen()) closeSheet(); }, false);

// ---------------------------------------------------------------- boot
renderStart();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
window.__RM = { get S() { return S; }, nextWeek, ACT, forceEvent() { modalQueue.push({ type: "event" }); flushModals(); }, flush: () => flushModals(), qlen: () => modalQueue.length, clearQ: () => { modalQueue.length = 0; }, push: m => { modalQueue.push(m); flushModals(); }, price: id => priceFor(id), demand: id => showDemand(id), relDefaults: R => relDefaults(R), get REL() { return REL; }, get SG() { return SG; } };
})();
