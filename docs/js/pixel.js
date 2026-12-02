/* ============================================================
   RAP MANAGER — Moteur pixel art procédural
   Chaque rappeur a un look généré depuis son nom (+ indices "look").
   Scènes animées : studio, repos (ZZZ), concert, promo, libre.
   ============================================================ */
(function () {
  const W = 64, H = 48;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

  const SKINS = [["#f2c9a0", "#d9a57a"], ["#e0aa7e", "#c48b5e"], ["#c68a5a", "#a66d42"], ["#9a6440", "#7c4d2f"], ["#6e4428", "#55331d"], ["#4a2c19", "#381f11"]];
  const HAIRS = ["#16110e", "#2a1d15", "#3b2a1e", "#0d0d0d"];
  const CLOTH = ["#1d1d24", "#e9e9ef", "#7c5cff", "#ff4d8d", "#20c997", "#ff8a3d", "#3d7bff", "#c0c0c8", "#a8323e", "#2b2b38", "#f5d142"];

  const HAIRC = { blond: "#e8c25a", brown: "#5a3a22", red: "#b5502e", grey: "#9a9aa2", pink: "#ff6fb1", green: "#4be38f", blue: "#5aa8ff", white: "#ecebe6", black: "#0d0d0d" };
  const TOPS = { black: "#16161c", white: "#e9e9ef", red: "#c8323f", blue: "#3d7bff", green: "#20a36b", pink: "#ff4d8d", purple: "#7c5cff", orange: "#ff8a3d", yellow: "#f5d142", grey: "#8a8a96", camo: "#4b5a3a", navy: "#1f2a4a", brown: "#6b4a30", cream: "#e8dfcf", denim: "#4f6d8f", tan: "#8a6a4a", gold: "#b8964a", silver: "#c9ccd3" };

  // Indices de look (data.js) :
  //  teint s0..s5 · cheveux short|fade|buzz|bald|cap|durag|locks|braids|afro|curly|slick|long|bun
  //  couleur blond|brown|red|grey|pink|green|blue|white · barbe beard|stubble|goatee
  //  glasses (lunettes noires) · specs (lunettes de vue) · mask (cagoule) · bandana · hood
  //  chain · earring · zip · studs · top-<c> · cap-<c> · pants-<c> · shoes-<c> · f (artiste féminine)
  function lookFor(name, hints) {
    const r = rng(hash(name));
    const list = (hints || "").split(",").map(s => s.trim()).filter(Boolean);
    const h = new Set(list);
    const known = list.length > 0;
    const L = {
      skin: pick(r, SKINS), hairColor: pick(r, HAIRS), hair: "short", beard: "none",
      glasses: false, specs: false, mask: false, bandana: false, earring: false, chain: r() < 0.45,
      top: pick(r, CLOTH), pants: pick(r, ["#1b1b22", "#2d3142", "#3b3b46", "#4a5568", "#151518"]),
      shoes: pick(r, ["#f4f4f6", "#111", "#e23b4a", "#f5d142"]),
      capColor: pick(r, CLOTH), female: h.has("f"), hood: false
    };
    if (!known) {
      L.hair = pick(r, ["short", "short", "fade", "buzz", "bald", "cap", "durag", "locks", "braids", "afro", "curly"]);
      if (r() < 0.35) L.beard = pick(r, ["beard", "stubble", "goatee"]);
      if (r() < 0.12) L.glasses = true;
    }
    list.forEach(k => {
      if (/^s[0-5]$/.test(k)) L.skin = SKINS[+k[1]];
      else if (HAIRC[k]) L.hairColor = HAIRC[k];
      else if (["short", "fade", "buzz", "bald", "cap", "durag", "locks", "braids", "afro", "curly", "slick", "long", "bun", "shaggy", "mane"].includes(k)) L.hair = k;
      else if (["beard", "stubble", "goatee", "mustache"].includes(k)) L.beard = k;
      else if (k.startsWith("top-") && TOPS[k.slice(4)]) L.top = TOPS[k.slice(4)];
      else if (k.startsWith("cap-") && TOPS[k.slice(4)]) { L.capColor = TOPS[k.slice(4)]; L.capSet = true; }
      else if (k.startsWith("pants-") && TOPS[k.slice(6)]) L.pants = TOPS[k.slice(6)];
      else if (k.startsWith("shoes-") && TOPS[k.slice(6)]) L.shoes = TOPS[k.slice(6)];
      else if (k === "zip") L.zip = true;
      else if (k === "plaid") L.plaid = true;
      else if (k === "veil") L.veil = true;
      else if (k === "silver") L.chainColor = "#c9ccd3";
      else if (k.startsWith("blindfold-") && TOPS[k.slice(10)]) L.blindfold = TOPS[k.slice(10)];
      else if (k === "mustache") L.beard = "mustache";
      else if (k.startsWith("mask-") && TOPS[k.slice(5)]) { L.mask = true; L.maskColor = TOPS[k.slice(5)]; }
      else if (k.startsWith("streaks-") && HAIRC[k.slice(8)]) L.streaks = HAIRC[k.slice(8)];
      else if (k.startsWith("jacket-") && TOPS[k.slice(7)]) L.jacket = TOPS[k.slice(7)];
      else if (k.startsWith("durag-") && TOPS[k.slice(6)]) L.durag = TOPS[k.slice(6)];
      else if (k === "studs") L.studs = true;
      else if (k === "hood") L.hood = true;
      else if (k === "glasses") L.glasses = true;
      else if (k === "specs") L.specs = true;
      else if (k === "mask") L.mask = true;
      else if (k === "bandana") L.bandana = true;
      else if (k === "chain") L.chain = true;
      else if (k === "earring") L.earring = true;
    });
    if (known && !h.has("chain")) L.chain = r() < 0.3;
    if (L.female) { L.beard = "none"; if (!["braids", "locks", "bun", "afro", "curly", "cap"].includes(L.hair)) L.hair = "long"; }
    if (L.capColor === L.top && !L.capSet) L.capColor = "#111";
    return L;
  }

  // ---------- primitives ----------
  function px(c, x, y, col, w = 1, h = 1) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); }

  // Tête 8x8 à (x,y). eyes: "open" | "closed"
  function drawHead(c, x, y, L, eyes = "open", frame = 0) {
    const [sk, sh] = L.skin;
    const hc = L.hairColor;
    px(c, x + 3, y + 8, sh, 2, 1); // cou
    // visage
    px(c, x + 1, y + 1, sk, 6, 7);
    px(c, x, y + 3, sk, 1, 3); px(c, x + 7, y + 3, sk, 1, 3);
    px(c, x + 1, y + 7, sh, 6, 1);
    if (L.mask) {
      // cagoule : tout le visage couvert sauf la fente des yeux
      const m = L.maskColor || "#2b2b35";
      px(c, x, y - 1, m, 8, 9); px(c, x - 1, y + 2, m, 1, 5); px(c, x + 8, y + 2, m, 1, 5);
      px(c, x, y + 7, L.maskColor ? "#00000022" : "#3a3a46", 8, 1); px(c, x + 2, y, "#ffffff1a", 3, 1);
      if (L.maskColor) { [[1, 0], [5, 1], [2, 6], [6, 5], [3, 7], [0, 4], [7, 2]].forEach(([a, b]) => px(c, x + a, y + b, "#00000030", 1, 1)); }
      const metal = L.maskColor === TOPS.gold || L.maskColor === TOPS.silver;
      if (L.veil) {
        // visage entièrement couvert (tissu)
        px(c, x + 1, y + 3, "#00000026", 6, 1); px(c, x + 3, y + 5, "#00000020", 2, 2);
      } else if (metal) {
        // masque métallique : reflets, trous des yeux sombres, grille de bouche
        px(c, x + 1, y + 1, "#ffffff40", 1, 4); px(c, x + 6, y + 2, "#ffffff26", 1, 3); px(c, x + 3, y + 2, "#00000025", 2, 1);
        px(c, x + 1, y + 3, "#120c0a", 2, 1); px(c, x + 5, y + 3, "#120c0a", 2, 1);
        if (eyes !== "closed") { px(c, x + 2, y + 3, "#3a2f20", 1, 1); px(c, x + 5, y + 3, "#3a2f20", 1, 1); }
        px(c, x + 2, y + 6, "#55503f", 4, 2); px(c, x + 3, y + 6, "#8a8470", 1, 1); px(c, x + 5, y + 7, "#8a8470", 1, 1);
      } else {
        px(c, x + 1, y + 3, sk, 6, 2);
        if (eyes === "closed") { px(c, x + 1, y + 4, sh, 2, 1); px(c, x + 5, y + 4, sh, 2, 1); }
        else if (L.maskColor) { px(c, x + 2, y + 3, "#120c0a", 1, 2); px(c, x + 5, y + 3, "#120c0a", 1, 2); px(c, x + 1, y + 3, "#3a2a20", 2, 1); px(c, x + 5, y + 3, "#3a2a20", 2, 1); }
        else { px(c, x + 1, y + 3, "#ece8e0", 2, 2); px(c, x + 5, y + 3, "#ece8e0", 2, 2); px(c, x + 2, y + 3, "#120c0a", 1, 2); px(c, x + 6, y + 3, "#120c0a", 1, 2); }
      }
      if (L.hair === "cap") { px(c, x, y - 1, L.capColor, 8, 3); px(c, x + 6, y + 1, L.capColor, 4, 1); px(c, x + 2, y - 1, "#ffffff33", 2, 1); }
      if (L.hood) { px(c, x - 1, y - 2, L.top, 10, 2); px(c, x - 2, y, L.top, 2, 9); px(c, x + 8, y, L.top, 2, 9); }
      return;
    }
    // cheveux
    switch (L.hair) {
      case "short": px(c, x + 1, y, hc, 6, 2); px(c, x, y + 1, hc, 1, 2); px(c, x + 7, y + 1, hc, 1, 2); break;
      case "fade": px(c, x + 1, y, hc, 6, 2); px(c, x, y + 2, sh, 1, 1); px(c, x + 7, y + 2, sh, 1, 1); break;
      case "buzz": px(c, x + 1, y, hc, 6, 1); px(c, x + 1, y + 1, sh, 6, 1); break;
      case "slick": px(c, x, y - 1, hc, 8, 3); px(c, x + 2, y - 1, "#ffffff30", 4, 1); px(c, x + 7, y + 2, hc, 1, 1); break;
      case "curly": px(c, x, y - 1, hc, 8, 3); for (let i = 0; i < 8; i += 2) px(c, x + i, y - 2, hc, 1, 1); px(c, x - 1, y + 1, hc, 1, 2); px(c, x + 8, y + 1, hc, 1, 2); break;
      case "bald": px(c, x + 2, y, sk, 4, 1); px(c, x + 2, y + 1, "#ffffff22", 2, 1); break;
      case "afro": px(c, x - 1, y - 2, hc, 10, 4); px(c, x - 1, y + 2, hc, 1, 3); px(c, x + 8, y + 2, hc, 1, 3); break;
      case "cap": px(c, x, y - 1, L.capColor, 8, 3); px(c, x + 6, y + 1, L.capColor, 4, 1); px(c, x + 2, y - 1, "#ffffff33", 2, 1); break;
      case "durag": px(c, x, y - 1, L.capColor, 8, 3); px(c, x - 1, y + 2, L.capColor, 1, 3 + (frame % 2)); break;
      case "locks":
        px(c, x, y - 1, hc, 8, 3);
        for (let i = 0; i < 4; i++) { px(c, x - 1 + (i % 2), y + 2 + i, hc, 1, 1); px(c, x + 8 - (i % 2), y + 2 + i, hc, 1, 1); }
        px(c, x - 1, y + 6, hc, 1, 3); px(c, x + 8, y + 6, hc, 1, 3); break;
      case "braids":
        px(c, x, y, hc, 8, 2); for (let i = 1; i < 7; i += 2) px(c, x + i, y, "#ffffff22", 1, 2);
        px(c, x - 1, y + 2, hc, 1, 6); px(c, x + 8, y + 2, hc, 1, 6); break;
      case "shaggy":
        px(c, x - 1, y - 1, hc, 10, 3); px(c, x + 1, y + 2, hc, 2, 1); px(c, x + 5, y + 2, hc, 2, 1);
        px(c, x - 1, y + 2, hc, 1, 4); px(c, x + 8, y + 2, hc, 1, 4);
        if (L.streaks) { px(c, x + 1, y - 1, L.streaks, 1, 3); px(c, x + 4, y - 1, L.streaks, 1, 2); px(c, x + 6, y, L.streaks, 1, 3); px(c, x - 1, y + 3, L.streaks, 1, 2); }
        break;
      case "mane":
        px(c, x - 1, y - 2, hc, 10, 4); px(c, x + 1, y + 2, hc, 6, 1);
        px(c, x - 2, y, hc, 2, 9); px(c, x + 8, y, hc, 2, 9); px(c, x - 1, y + 9, hc, 2, 1); px(c, x + 7, y + 9, hc, 2, 1);
        for (let i = 0; i < 10; i += 2) px(c, x - 1 + i, y - 2, "#ffffff18", 1, 1);
        break;
      case "bun": px(c, x, y, hc, 8, 2); px(c, x + 2, y - 3, hc, 4, 3); px(c, x - 1, y + 1, hc, 1, 3); px(c, x + 8, y + 1, hc, 1, 3); break;
      case "long": px(c, x, y - 1, hc, 8, 3); px(c, x - 1, y + 1, hc, 2, 9); px(c, x + 7, y + 1, hc, 2, 9); break;
    }
    if (L.streaks && L.hair !== "shaggy" && !["bald", "cap", "durag"].includes(L.hair)) { px(c, x + 2, y, L.streaks, 1, 2); px(c, x + 5, y, L.streaks, 1, 2); }
    // durag par-dessus les cheveux (ex. locks + durag)
    if (L.durag) { px(c, x, y - 1, L.durag, 8, 3); px(c, x + 2, y - 1, "#ffffff22", 3, 1); px(c, x + 8, y, L.durag, 1, 2); px(c, x + 9, y + 1, L.durag, 1, 3); }
    if (L.hood) { px(c, x - 1, y - 1, L.top, 10, 2); px(c, x - 1, y + 1, L.top, 1, 8); px(c, x + 8, y + 1, L.top, 1, 8); }
    const browC = L.hair === "bald" || L.hair === "buzz" ? "#2a1d15" : hc;
    // sourcils (ligne 2, séparés des yeux par une ligne de peau)
    if (!L.glasses && L.hair !== "afro" && L.hair !== "slick" && L.hair !== "curly" && L.hair !== "cap" && L.hair !== "durag" && L.hair !== "locks" && L.hair !== "long" && !L.hood)
      { px(c, x + 2, y + 2, browC, 2, 1); px(c, x + 5, y + 2, browC, 1, 1); }
    // yeux : blanc + pupille, lisibles sur tous les teints
    if (eyes === "closed") { px(c, x + 2, y + 4, "#1a1210", 2, 1); px(c, x + 5, y + 4, "#1a1210", 2, 1); }
    else if (L.glasses) { px(c, x + 1, y + 3, "#0a0a0a", 6, 2); px(c, x + 2, y + 3, "#ffffff66", 1, 1); px(c, x + 5, y + 3, "#ffffff44", 1, 1); }
    else {
      const blink = frame % 23 === 0;
      if (blink) { px(c, x + 2, y + 4, sh, 2, 1); px(c, x + 5, y + 4, sh, 2, 1); }
      else { px(c, x + 2, y + 4, "#ece8e0", 1, 1); px(c, x + 5, y + 4, "#ece8e0", 1, 1); px(c, x + 3, y + 4, "#120c0a", 1, 1); px(c, x + 6, y + 4, "#120c0a", 1, 1); }
      if (L.specs) { px(c, x + 1, y + 3, "#d8d8de", 3, 1); px(c, x + 5, y + 3, "#d8d8de", 2, 1); px(c, x + 4, y + 4, "#d8d8de", 1, 1); }
    }
    if (L.blindfold) { px(c, x, y + 2, L.blindfold, 8, 3); px(c, x + 1, y + 3, "#ffffff30", 1, 1); px(c, x + 4, y + 2, "#ffffff30", 2, 1); px(c, x + 6, y + 4, "#ffffff30", 1, 1); }
    if (L.earring) px(c, x, y + 6, "#f5d142", 1, 1);
    // barbe / bouche
    if (L.bandana) { px(c, x + 1, y + 5, "#b3263a", 6, 3); px(c, x + 2, y + 6, "#ffffff40", 1, 1); px(c, x + 5, y + 7, "#ffffff40", 1, 1); return; }
    const bc = L.hair === "bald" || L.hair === "buzz" || L.hair === "cap" || L.hair === "durag" ? "#1d1410" : hc;
    if (L.beard === "beard") { px(c, x + 1, y + 6, bc, 6, 2); px(c, x, y + 5, bc, 1, 1); px(c, x + 7, y + 5, bc, 1, 1); px(c, x + 3, y + 6, sh, 2, 1); }
    else if (L.beard === "stubble") { px(c, x + 3, y + 6, sh, 2, 1); for (let i = 1; i < 7; i += 2) px(c, x + i, y + 7, bc, 1, 1); px(c, x + 2, y + 6, bc + "99", 1, 1); px(c, x + 5, y + 6, bc + "99", 1, 1); }
    else if (L.beard === "mustache") { px(c, x + 2, y + 5, bc, 4, 1); px(c, x + 3, y + 6, sh, 2, 1); }
    else if (L.beard === "goatee") { px(c, x + 3, y + 6, sh, 2, 1); px(c, x + 3, y + 7, bc, 2, 1); }
    else px(c, x + 3, y + 6, sh, 2, 1);
  }

  // Corps complet. pose: "idle" | "mic" | "hype" | "phone"
  function drawRapper(c, x, y, L, pose = "idle", frame = 0) {
    const bob = (pose === "mic" || pose === "hype") ? (frame % 4 < 2 ? 0 : 1) : (frame % 8 < 4 ? 0 : 1) * (pose === "idle" ? 1 : 0);
    const hy = y + bob;
    drawHead(c, x + 2, hy, L, "open", frame);
    // torse
    px(c, x + 1, hy + 9, L.top, 10, 8);
    px(c, x + 1, hy + 9, "#ffffff18", 10, 1);
    if (L.plaid) { for (let i = 0; i < 10; i += 3) px(c, x + 1 + i, hy + 9, "#00000040", 1, 8); for (let j = 1; j < 8; j += 3) px(c, x + 1, hy + 9 + j, "#00000033", 10, 1); px(c, x + 6, hy + 10, "#e9e3d8", 1, 1); px(c, x + 6, hy + 13, "#e9e3d8", 1, 1); }
    if (L.jacket) { px(c, x + 1, hy + 9, L.jacket, 3, 8); px(c, x + 8, hy + 9, L.jacket, 3, 8); px(c, x + 3, hy + 9, "#ffffff33", 1, 2); px(c, x + 8, hy + 9, "#ffffff33", 1, 2); }
    if (L.zip) px(c, x + 6, hy + 10, "#0c0c10", 1, 7);
    if (L.studs) { px(c, x + 1, y + 16, "#0c0c10", 10, 1); for (let i = 2; i < 11; i += 2) px(c, x + i, y + 16, "#cfd3da", 1, 1); }
    if (L.chain) { const cc = L.chainColor || "#f5d142"; px(c, x + 4, hy + 10, cc, 1, 1); px(c, x + 7, hy + 10, cc, 1, 1); px(c, x + 5, hy + 11, cc, 2, 1); px(c, x + 5, hy + 12, L.chainColor ? "#eef0f4" : "#ffe680", 2, 1); }
    // bras
    const sk = L.skin[0];
    const t = L.jacket || L.top;
    if (pose === "mic") {
      px(c, x - 1, hy + 9, t, 2, 5); px(c, x - 1, hy + 14, sk, 2, 1);
      px(c, x + 11, hy + 9, t, 2, 3); px(c, x + 11, hy + 6, t, 2, 3); px(c, x + 10, hy + 5, sk, 2, 2);
      px(c, x + 9, hy + 3, "#444", 2, 3); px(c, x + 9, hy + 2, "#888", 2, 1); // micro main
    } else if (pose === "hype") {
      const up = frame % 4 < 2;
      px(c, x - 1, hy + (up ? 3 : 9), t, 2, up ? 7 : 5); px(c, x - 1, hy + (up ? 2 : 14), sk, 2, 1);
      px(c, x + 11, hy + 9, t, 2, 3); px(c, x + 11, hy + 6, t, 2, 3); px(c, x + 10, hy + 5, sk, 2, 2);
      px(c, x + 9, hy + 3, "#444", 2, 3); px(c, x + 9, hy + 2, "#aaa", 2, 1);
    } else if (pose === "phone") {
      px(c, x - 1, hy + 9, t, 2, 5); px(c, x - 1, hy + 14, sk, 2, 1);
      px(c, x + 11, hy + 9, t, 2, 3); px(c, x + 10, hy + 6, sk, 2, 3);
      px(c, x + 9, hy + 2, "#111", 3, 5); px(c, x + 10, hy + 3, frame % 6 < 3 ? "#7c5cff" : "#ff4d8d", 1, 3);
    } else if (pose === "cheer" || pose === "victory") {
      const w = pose === "cheer" && frame % 6 < 3 ? 1 : 0;
      px(c, x - 1, hy + 3 + w, t, 2, 7 - w); px(c, x - 1, hy + 2 + w, sk, 2, 1);
      px(c, x + 11, hy + 3 + w, t, 2, 7 - w); px(c, x + 11, hy + 2 + w, sk, 2, 1);
    } else if (pose === "plaque") {
      px(c, x - 1, hy + 9, t, 2, 4); px(c, x + 11, hy + 9, t, 2, 4);
      px(c, x, hy + 12, sk, 2, 1); px(c, x + 10, hy + 12, sk, 2, 1);
    } else {
      px(c, x - 1, hy + 9, t, 2, 6); px(c, x - 1, hy + 15, sk, 2, 1);
      px(c, x + 11, hy + 9, t, 2, 6); px(c, x + 11, hy + 15, sk, 2, 1);
    }
    // jambes
    px(c, x + 2, y + 17, L.pants, 3, 6); px(c, x + 7, y + 17, L.pants, 3, 6);
    px(c, x + 1, y + 23, L.shoes, 4, 2); px(c, x + 7, y + 23, L.shoes, 4, 2);
  }

  // Lettre Z pixel (taille 3 ou 5)
  function drawZ(c, x, y, s, col) {
    px(c, x, y, col, s, 1);
    for (let i = 1; i < s - 1; i++) px(c, x + s - 1 - i, y + i, col, 1, 1);
    px(c, x, y + s - 1, col, s, 1);
  }

  // ---------- aides pour les scènes spéciales ----------
  function bands(c, cols, y0 = 0, y1 = H) {
    const h = (y1 - y0) / cols.length;
    cols.forEach((col, i) => px(c, 0, Math.round(y0 + i * h), col, W, Math.ceil(h) + 1));
  }
  function spark(c, x, y, col, f, k = 0) {
    const t = (f + k) % 8;
    if (t < 2) px(c, x, y, col, 1, 1);
    else if (t < 5) { px(c, x, y - 1, col, 1, 3); px(c, x - 1, y, col, 3, 1); }
    else if (t < 6) px(c, x, y, "#ffffff", 1, 1);
  }
  function burst(c, cx, cy, t, col) {
    if (t < 0) return;
    if (t < 4) { px(c, cx, cy + (4 - t) * 3, "#ffe9a0", 1, 2); return; }
    const r = (t - 4) * 1.6;
    if (r > 9) return;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r + (t - 4) * 0.15;
      px(c, x, y, r > 6 ? col + "88" : col, 1, 1);
    }
    if (r < 3) px(c, cx - 1, cy - 1, "#fff", 3, 3);
  }
  function confettiPx(c, f, n = 18, cols = ["#ffc94d", "#ff4d8d", "#8b6cff", "#2ee6a6", "#4d9bff"]) {
    for (let i = 0; i < n; i++) {
      const x = (i * 23 + Math.sin((f + i * 3) * 0.3) * 3 + 64) % 64;
      const y = (i * 17 + f * (1 + i % 3)) % 52 - 4;
      px(c, x, y, cols[i % cols.length], (i + f) % 4 < 2 ? 2 : 1, 1);
    }
  }
  function rays(c, cx, cy, f, col, n = 10) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + f * 0.04, b = a + Math.PI / n * 0.8;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); c.lineTo(cx + Math.cos(b) * 60, cy + Math.sin(b) * 60); c.fill();
    }
  }
  function skyline(c, f, base = 36, col = "#141028", lit = "#ffd36a") {
    const bl = [[0, 14, 10], [9, 20, 8], [16, 10, 12], [27, 24, 7], [33, 16, 10], [42, 28, 6], [47, 12, 9], [55, 20, 9]];
    bl.forEach(([x, h, w], i) => {
      px(c, x, base - h, col, w, h);
      for (let k = 0; k < h / 4 - 1; k++) for (let j = 0; j < w / 3 - 1; j++) if ((i * 7 + k * 3 + j + Math.floor(f / 16)) % 4 === 0) px(c, x + 1 + j * 3, base - h + 2 + k * 4, lit + "aa", 1, 1);
    });
  }
  const TIER = {
    gold: { a: "#3a2a08", b: "#5a420e", ray: "#ffc94d22", disc: "#ffc94d", hi: "#fff1b8" },
    platine: { a: "#1c2230", b: "#2c3648", ray: "#cfe0ff22", disc: "#dfe6f2", hi: "#ffffff" },
    diamant: { a: "#0a2030", b: "#0e3248", ray: "#7ef0ff26", disc: "#8af3ff", hi: "#ffffff" },
  };
  function certScene(c, L, f, tier) {
    const T = TIER[tier];
    bands(c, [T.a, T.b, T.a]);
    rays(c, 32, 18, f, T.ray, 12);
    px(c, 0, 38, "#0b0a10", W, 10); px(c, 0, 38, T.disc + "55", W, 1);
    const x = 25, y = 12, bob = f % 8 < 4 ? 0 : 1;
    drawRapper(c, x, y, L, "plaque", f);
    // cadre + disque
    const fx = x, fy = y + bob + 10;
    px(c, fx - 1, fy - 1, "#1a1410", 16, 14); px(c, fx, fy, "#0d0d12", 14, 12);
    px(c, fx + 3, fy + 1, T.disc, 8, 10); px(c, fx + 2, fy + 2, T.disc, 10, 8);
    px(c, fx + 4, fy + 2, T.hi, 2, 1);
    px(c, fx + 6, fy + 5, "#0d0d12", 2, 2);
    px(c, fx + 1, fy + 10, T.disc + "88", 3, 1);
    if (tier === "diamant") { px(c, fx - 1, fy - 1, "#5adcf0", 16, 1); px(c, fx - 1, fy + 12, "#5adcf0", 16, 1); }
    for (let i = 0; i < 9; i++) spark(c, (i * 19 + 5) % 62 + 1, (i * 11 + 3) % 30 + 2, i % 2 ? T.hi : T.disc, f, i * 3);
  }

  // ---------- Scènes ----------
  const scenes = {
    studio(c, L, f) {
      // mur insonorisé
      px(c, 0, 0, "#17151f", W, H);
      for (let yy = 0; yy < 30; yy += 6) for (let xx = (yy / 6) % 2 * 3; xx < W; xx += 6) px(c, xx, yy, "#201d2b", 3, 3);
      px(c, 0, 34, "#0f0e15", W, H - 34);
      px(c, 0, 34, "#2a2638", W, 1);
      // vitre cabine + REC
      px(c, 40, 6, "#2c2a3d", 20, 14); px(c, 41, 7, "#0d1a2a", 18, 12);
      px(c, 43, 15, "#334", 14, 3);
      if (f % 8 < 5) { px(c, 42, 8, "#ff3b4f", 2, 2); }
      px(c, 45, 8, "#c33", 1, 2); px(c, 47, 8, "#c33", 1, 2);
      // égaliseur sur la vitre
      for (let i = 0; i < 7; i++) {
        const hgt = 1 + Math.abs(Math.sin((f + i * 3) * 0.6)) * 6 | 0;
        px(c, 46 + i * 2, 15 - hgt, i % 2 ? "#7c5cff" : "#20c997", 1, hgt);
      }
      // pied micro + filtre
      px(c, 30, 14, "#555", 1, 22); px(c, 27, 35, "#555", 7, 1);
      px(c, 28, 10, "#777", 4, 5); px(c, 29, 11, "#999", 2, 3);
      px(c, 24, 9, "#2228", 3, 6); px(c, 23, 10, "#5558", 1, 4);
      // rappeur avec casque
      drawRapper(c, 10, 12, L, "idle", f);
      const bob = f % 4 < 2 ? 0 : 1;
      px(c, 11, 11 + bob, "#222", 10, 1); px(c, 11, 13 + bob, "#e23b4a", 2, 3); px(c, 19, 13 + bob, "#e23b4a", 2, 3);
      // bouche qui rappe
      if (f % 3 === 0) px(c, 15, 18 + bob, "#3a1a1a", 2, 1);
      // notes de musique
      for (let i = 0; i < 2; i++) {
        const t = (f * 1.5 + i * 14) % 28;
        const nx = 24 + i * 6 + Math.sin((f + i * 5) * 0.4) * 2;
        const ny = 12 - t * 0.4;
        if (ny > 0) {
          const col = i ? "#ff4d8d" : "#f5d142";
          px(c, nx, ny, col, 2, 2); px(c, nx + 1, ny - 4, col, 1, 4); px(c, nx + 2, ny - 4, col, 1, 1);
        }
      }
      // table de mixage
      px(c, 38, 26, "#26233a", 24, 8); px(c, 38, 26, "#3b3754", 24, 1);
      for (let i = 0; i < 10; i++) px(c, 40 + i * 2, 28 + ((f + i) % 3), i % 3 ? "#20c997" : "#ff8a3d", 1, 2);
    },
    repos(c, L, f) {
      // chambre nuit
      px(c, 0, 0, "#12142a", W, H);
      // fenêtre + lune + étoiles
      px(c, 6, 5, "#2a2f55", 16, 13); px(c, 7, 6, "#0b0d1f", 14, 11);
      px(c, 15, 8, "#f1e9b8", 3, 3); px(c, 16, 8, "#0b0d1f", 2, 2);
      if (f % 10 < 6) px(c, 9, 9, "#fff", 1, 1);
      if ((f + 4) % 12 < 7) px(c, 12, 14, "#fff", 1, 1);
      px(c, 14, 6, "#2a2f55", 1, 11); px(c, 7, 11, "#2a2f55", 14, 1);
      // lit
      px(c, 6, 30, "#3a2a22", 54, 3);
      px(c, 6, 33, "#2a1d17", 2, 10); px(c, 58, 33, "#2a1d17", 2, 10);
      px(c, 6, 26, "#e9e9ef", 14, 5); // oreiller
      px(c, 7, 26, "#ffffff", 12, 1);
      // tête qui dort (respiration)
      const br = f % 12 < 6 ? 0 : 1;
      drawHead(c, 10, 18 + br, L, "closed", f);
      // couverture
      px(c, 18, 24 + br, L.top, 42, 7);
      px(c, 18, 24 + br, "#ffffff22", 42, 1);
      for (let i = 0; i < 6; i++) px(c, 22 + i * 6, 27 + br, "#00000022", 3, 1);
      // ZZZ
      for (let i = 0; i < 3; i++) {
        const t = (f + i * 8) % 24;
        const zx = 22 + t * 0.9 + i;
        const zy = 16 - t * 0.6;
        const s = t < 8 ? 3 : 5;
        const alpha = t > 18 ? "88" : "ff";
        drawZ(c, zx, zy, s, "#b9a8ff" + (alpha === "ff" ? "" : alpha));
      }
    },
    concert(c, L, f) {
      px(c, 0, 0, "#0a0812", W, H);
      // faisceaux lumineux
      const sweep = Math.sin(f * 0.25) * 10;
      c.fillStyle = "#7c5cff33";
      c.beginPath(); c.moveTo(8, 0); c.lineTo(22 + sweep, 34); c.lineTo(34 + sweep, 34); c.lineTo(12, 0); c.fill();
      c.fillStyle = "#ff4d8d33";
      c.beginPath(); c.moveTo(56, 0); c.lineTo(30 - sweep, 34); c.lineTo(42 - sweep, 34); c.lineTo(52, 0); c.fill();
      px(c, 7, 0, "#ccc", 6, 2); px(c, 51, 0, "#ccc", 6, 2);
      // écran LED
      px(c, 20, 3, "#1a1630", 24, 8);
      for (let i = 0; i < 11; i++) px(c, 21 + i * 2, 4 + ((f + i) % 5), i % 2 ? "#ff4d8d" : "#20c997", 1, 1);
      // scène
      px(c, 0, 34, "#1f1b2e", W, 2);
      drawRapper(c, 26, 9, L, "hype", f);
      // public
      for (let i = 0; i < 13; i++) {
        const jump = (f + i * 3) % 6 < 3 ? 0 : 2;
        const cx = 1 + i * 5;
        const col = ["#2b2540", "#352d4f", "#241f36"][i % 3];
        px(c, cx, 39 - jump, col, 4, 4); px(c, cx, 43 - jump, col, 4, 6);
        if ((i + f) % 7 === 0) { px(c, cx + 1, 34 - jump, col, 1, 5); }
        if (i % 4 === 1 && f % 4 < 2) px(c, cx + 3, 33 - jump, "#fff", 1, 2); // flash téléphone
      }
    },
    promo(c, L, f) {
      px(c, 0, 0, "#141020", W, H);
      // grand téléphone / feed
      px(c, 36, 4, "#0c0c10", 22, 40); px(c, 37, 6, "#1d1830", 20, 34);
      px(c, 39, 9, "#7c5cff55", 16, 12);
      px(c, 39, 23, "#ffffff33", 14, 2); px(c, 39, 27, "#ffffff22", 10, 2);
      // compteur de vues
      const views = ((f * 37) % 999).toString();
      for (let i = 0; i < views.length; i++) px(c, 40 + i * 3, 33, "#20c997", 2, 3);
      // likes qui montent
      for (let i = 0; i < 4; i++) {
        const t = (f + i * 6) % 24;
        const hx = 46 + (i % 2 ? 4 : -3) + Math.sin((f + i) * 0.5);
        const hy = 30 - t;
        if (hy > 4) {
          const col = i % 2 ? "#ff4d8d" : "#ff8a3d";
          px(c, hx, hy, col, 1, 1); px(c, hx + 2, hy, col, 1, 1); px(c, hx, hy + 1, col, 3, 1); px(c, hx + 1, hy + 2, col, 1, 1);
        }
      }
      px(c, 0, 37, "#0b0a12", W, 11);
      drawRapper(c, 10, 12, L, "phone", f);
    },
    libre(c, L, f) {
      // rue / quartier
      px(c, 0, 0, "#1a1a2e", W, H);
      for (let i = 0; i < 4; i++) {
        px(c, i * 17, 6 + (i % 2) * 4, "#232342", 14, 30);
        for (let w = 0; w < 6; w++) px(c, i * 17 + 2 + (w % 2) * 6, 9 + (i % 2) * 4 + Math.floor(w / 2) * 7, (w + i + Math.floor(f / 12)) % 3 ? "#f5d14266" : "#2d2d50", 3, 3);
      }
      px(c, 0, 36, "#2a2a3d", W, 12); px(c, 0, 36, "#3a3a52", W, 1);
      drawRapper(c, 26, 12, L, "idle", f);
    },

    // ---------- scènes d'événements ----------
    clash(c, L, f, L2) {
      px(c, 0, 0, "#2a0d18", 32, H); px(c, 32, 0, "#0d1530", 32, H);
      for (let i = 0; i < 8; i++) px(c, (i * 9 + f * 3) % 64, (i * 13) % 30, "#ffffff10", 1, 1);
      px(c, 0, 37, "#140a10", W, 11);
      drawRapper(c, 6, 12, L, "mic", f);
      if (L2) { c.save(); c.translate(64, 0); c.scale(-1, 1); drawRapper(c, 6, 12, L2, "mic", f + 2); c.restore(); }
      else { px(c, 44, 18, "#00000088", 12, 20); }
      if (f % 6 < 4) {
        const y0 = 6;
        px(c, 31, y0, "#ffe14d", 3, 4); px(c, 29, y0 + 4, "#ffe14d", 4, 3); px(c, 31, y0 + 7, "#ffe14d", 3, 4); px(c, 30, y0 + 11, "#ffe14d", 2, 3);
        px(c, 32, y0 + 1, "#fff", 1, 2);
      }
      for (let i = 0; i < 3; i++) { const t = (f + i * 5) % 15; px(c, 22 + t, 14 + i * 4, "#ff4d5e", 2, 1); px(c, 42 - t, 16 + i * 4, "#4d9bff", 2, 1); }
    },
    club(c, L, f) {
      px(c, 0, 0, "#150a24", W, H);
      const cols = ["#ff4d8d", "#8b6cff", "#2ee6a6", "#ffc94d"];
      for (let i = 0; i < 14; i++) px(c, (i * 11 + f * 2) % 64, (i * 7 + f) % 26, cols[(i + f) % 4] + "99", 2, 2);
      px(c, 30, 0, "#ccc", 4, 3); px(c, 31, 3, "#eee", 2, 2);
      px(c, 0, 36, "#0c0614", W, 12); px(c, 0, 36, "#2a1840", W, 1);
      px(c, 42, 28, "#3a2a1a", 22, 8); px(c, 42, 28, "#5a4028", 22, 1);
      for (let i = 0; i < 4; i++) px(c, 45 + i * 5, 24, i % 2 ? "#2ee6a6" : "#ff8a3d", 2, 4);
      for (let i = 0; i < 5; i++) { const j = (f + i * 2) % 4 < 2 ? 0 : 1; px(c, 2 + i * 6, 30 - j, "#2b1f40", 4, 8); px(c, 2 + i * 6, 26 - j, "#3a2c55", 4, 4); }
      drawRapper(c, 30, 12, L, "hype", f);
      px(c, 41, 17 + (f % 4 < 2 ? 0 : 1), "#ff4d5e", 2, 3);
    },
    tv(c, L, f) {
      px(c, 0, 0, "#0e1424", W, H);
      px(c, 4, 4, "#1d2a48", 34, 20); px(c, 5, 5, "#0b1430", 32, 18);
      for (let i = 0; i < 6; i++) px(c, 8 + i * 5, 9 + ((f + i) % 3) * 3, "#4d9bff88", 3, 2);
      px(c, 44, 4, f % 8 < 5 ? "#ff3b4f" : "#5a1a22", 16, 6); px(c, 46, 6, "#fff", 2, 2); px(c, 49, 6, "#fff", 2, 2); px(c, 52, 6, "#fff", 1, 2); px(c, 54, 6, "#fff", 4, 2);
      px(c, 0, 38, "#141c30", W, 10);
      px(c, 6, 30, "#2a3658", 52, 6); px(c, 6, 30, "#3a4a78", 52, 1);
      const host = { skin: ["#c68a5a", "#a66d42"], hairColor: "#222", hair: "short", beard: "none", top: "#555a6a", pants: "#222", shoes: "#111", capColor: "#111" };
      drawRapper(c, 44, 8, host, "idle", f + 3);
      drawRapper(c, 12, 8, L, "mic", f);
      px(c, 58, 18, "#333", 5, 4); px(c, 56, 19, "#555", 2, 2); px(c, 60, 22, "#444", 1, 16);
    },
    deal(c, L, f) {
      px(c, 0, 0, "#10131c", W, H);
      px(c, 4, 4, "#1e2a3e", 26, 22);
      for (let i = 0; i < 5; i++) px(c, 6 + i * 5, 12 + (i % 3) * 3, "#2c3a56", 4, 14 - (i % 3) * 3);
      for (let i = 0; i < 8; i++) px(c, 7 + i * 3, 14 + (i * 7) % 9, (i + Math.floor(f / 8)) % 3 ? "#ffc94d55" : "#ffc94d22", 1, 1);
      px(c, 0, 36, "#1a1410", W, 12);
      px(c, 18, 30, "#4a3424", 30, 6); px(c, 18, 30, "#6a4a32", 30, 1);
      px(c, 26, 24, "#2a1a10", 14, 7); px(c, 27, 25, "#3a8a4a", 12, 5);
      for (let i = 0; i < 4; i++) px(c, 28 + i * 3, 26 + ((f + i) % 2), "#6ad48a", 2, 3);
      px(c, 31, 22, "#2a1a10", 4, 2);
      const exec = { skin: ["#f2c9a0", "#d9a57a"], hairColor: "#888", hair: "slick", beard: "none", top: "#2a2a36", pants: "#1a1a22", shoes: "#111", capColor: "#111", glasses: true };
      drawRapper(c, 48, 10, exec, "idle", f + 4);
      drawRapper(c, 4, 10, L, "idle", f);
      if (f % 10 < 5) { px(c, 44, 8, "#fff", 6, 4); px(c, 45, 9, "#2ee6a6", 1, 2); px(c, 47, 9, "#2ee6a6", 1, 2); }
    },
    police(c, L, f) {
      px(c, 0, 0, "#0a0c18", W, H);
      const on = f % 4 < 2;
      px(c, 0, 0, on ? "#ff3b4f22" : "#4d9bff22", W, 36);
      px(c, 0, 36, "#16182a", W, 12); px(c, 0, 36, "#2a2e44", W, 1);
      px(c, 36, 24, "#e8e8ee", 26, 9); px(c, 40, 19, "#d0d0d8", 16, 6); px(c, 42, 20, "#4d6a9a", 12, 4);
      px(c, 36, 28, "#2a4cba", 26, 2);
      px(c, 44, 17, on ? "#ff3b4f" : "#5a1a22", 4, 2); px(c, 48, 17, on ? "#1a2a5a" : "#4d9bff", 4, 2);
      px(c, 39, 33, "#111", 5, 4); px(c, 54, 33, "#111", 5, 4);
      drawRapper(c, 10, 12, L, "idle", f);
      px(c, 9, 20, "#00000044", 1, 4); px(c, 22, 20, "#00000044", 1, 4);
    },
    rain(c, L, f) {
      px(c, 0, 0, "#1a2230", W, H);
      px(c, 50, 4, "#3a3a3a", 2, 32); px(c, 46, 3, "#555", 10, 2); px(c, 47, 5, "#ffe9a0", 8, 1);
      c.fillStyle = "#ffe9a018"; c.beginPath(); c.moveTo(47, 6); c.lineTo(36, 36); c.lineTo(62, 36); c.lineTo(55, 6); c.fill();
      px(c, 0, 36, "#121822", W, 12); px(c, 0, 36, "#2a3444", W, 1);
      for (let i = 0; i < 26; i++) { const x = (i * 7 + f) % 64, y = (i * 11 + f * 4) % 48; px(c, x, y, "#9fb4d044", 1, 3); }
      for (let i = 0; i < 4; i++) px(c, 6 + i * 15, 40 + (i % 2), "#9fb4d022", 6, 1);
      const sad = Object.assign({}, L, { hood: true });
      drawRapper(c, 22, 12, sad, "idle", 0);
      px(c, 25, 16, sad.skin[1], 6, 1);
    },
    // ---------- scènes spéciales (grands moments) ----------
    gold(c, L, f) { certScene(c, L, f, "gold"); },
    platine(c, L, f) { certScene(c, L, f, "platine"); },
    diamant(c, L, f) { certScene(c, L, f, "diamant"); },
    crown(c, L, f) {
      bands(c, ["#0a0818", "#120c26", "#1c1238", "#2a1648"], 0, 36);
      for (let i = 0; i < 12; i++) if ((i * 5 + f) % 9 < 6) px(c, (i * 13 + 3) % 64, (i * 7) % 16 + 1, "#ffffffaa", 1, 1);
      skyline(c, f, 38, "#0e0a1c");
      c.fillStyle = "#ffe9a01c"; c.beginPath(); c.moveTo(28, 0); c.lineTo(18, 34); c.lineTo(46, 34); c.lineTo(36, 0); c.fill();
      px(c, 0, 38, "#0a0812", W, 10);
      // podium
      px(c, 20, 34, "#ffc94d", 24, 14); px(c, 20, 34, "#fff1b8", 24, 1); px(c, 20, 35, "#d9a530", 1, 13); px(c, 43, 35, "#b8861e", 1, 13);
      px(c, 30, 37, "#7a5410", 3, 8); px(c, 29, 38, "#7a5410", 1, 1); px(c, 28, 44, "#7a5410", 7, 1);
      px(c, 6, 40, "#c0c0c8", 13, 8); px(c, 45, 42, "#b06a3a", 13, 6);
      drawRapper(c, 26, 9, L, "cheer", f);
      // couronne
      const cy = 2 + (f % 8 < 4 ? 0 : 1);
      px(c, 29, cy + 3, "#ffc94d", 8, 3); px(c, 29, cy, "#ffc94d", 1, 3); px(c, 32, cy - 1, "#ffc94d", 2, 4); px(c, 36, cy, "#ffc94d", 1, 3);
      px(c, 32, cy + 4, "#ff4d5e", 2, 1); px(c, 29, cy + 5, "#d9a530", 8, 1);
      spark(c, 27, cy + 1, "#fff1b8", f, 0); spark(c, 39, cy + 2, "#fff1b8", f, 4);
      confettiPx(c, f, 14);
    },
    trophy(c, L, f) {
      px(c, 0, 0, "#1a0610", W, H);
      rays(c, 32, 10, f, "#ffc94d14", 10);
      // rideaux
      for (let i = 0; i < 4; i++) { px(c, i * 3, 0, i % 2 ? "#8a1626" : "#a81e32", 3, 40); px(c, 52 + i * 3, 0, i % 2 ? "#8a1626" : "#a81e32", 3, 40); }
      px(c, 0, 0, "#c22a40", W, 3); for (let i = 0; i < 16; i++) px(c, i * 4 + 1, 3, "#c22a40", 2, 2);
      // scène
      px(c, 0, 38, "#2a1410", W, 10); px(c, 0, 38, "#ffc94d66", W, 1);
      for (let i = 0; i < 6; i++) px(c, 6 + i * 10, 42, f % 4 === i % 4 ? "#ffe9a0" : "#5a3a20", 3, 2);
      const x = 25, y = 13;
      drawRapper(c, x, y, L, "victory", f);
      // trophée au-dessus de la tête
      const ty = y - 9 + (f % 8 < 4 ? 0 : 1);
      px(c, x + 3, ty, "#ffc94d", 8, 2); px(c, x + 4, ty + 2, "#ffc94d", 6, 3); px(c, x + 5, ty + 5, "#d9a530", 4, 1);
      px(c, x + 6, ty + 6, "#d9a530", 2, 2); px(c, x + 4, ty + 8, "#b8861e", 6, 2);
      px(c, x + 1, ty + 1, "#ffc94d", 2, 2); px(c, x + 11, ty + 1, "#ffc94d", 2, 2);
      px(c, x + 5, ty, "#fff1b8", 2, 1);
      spark(c, x + 1, ty - 2, "#fff", f, 1); spark(c, x + 13, ty + 3, "#fff1b8", f, 5);
      confettiPx(c, f, 16, ["#ffc94d", "#fff1b8", "#ff4d8d"]);
    },
    festival(c, L, f) {
      bands(c, ["#2a1048", "#5a1a5a", "#a8325a", "#e8603a", "#ffb04a"], 0, 30);
      px(c, 26, 22, "#ffe08a", 12, 8); px(c, 28, 20, "#ffe08a", 8, 2);
      burst(c, 10, 9, (f % 22) - 2, "#ff4d8d"); burst(c, 52, 7, ((f + 9) % 22) - 2, "#2ee6a6"); burst(c, 33, 4, ((f + 15) % 26) - 2, "#ffc94d");
      // structure de scène
      px(c, 12, 12, "#1a1424", 40, 2); px(c, 12, 12, "#1a1424", 2, 22); px(c, 50, 12, "#1a1424", 2, 22);
      px(c, 16, 14, "#0c0a14", 32, 6);
      for (let i = 0; i < 15; i++) px(c, 17 + i * 2, 15 + ((f + i) % 4), i % 2 ? "#ff4d8d" : "#8b6cff", 1, 1);
      px(c, 12, 32, "#151020", 40, 3);
      drawRapper(c, 26, 8, L, "hype", f);
      // foule
      px(c, 0, 35, "#0c0814", W, 13);
      for (let i = 0; i < 21; i++) {
        const j = (f + i * 2) % 6 < 3 ? 0 : 1, cx = i * 3 + (i % 2);
        px(c, cx, 37 + (i % 3) - j, "#1e1630", 3, 11);
        if ((i + f) % 5 === 0) px(c, cx + 1, 33 + (i % 3) - j, "#1e1630", 1, 4);
        if (i % 5 === 2 && f % 4 < 2) px(c, cx + 2, 34 - j, "#fff", 1, 1);
      }
    },
    stadium(c, L, f) {
      px(c, 0, 0, "#06060e", W, H);
      // tribunes avec lumières de téléphones
      for (let r = 0; r < 4; r++) {
        px(c, 0, 4 + r * 6, r % 2 ? "#0e0c1c" : "#120f24", W, 6);
        for (let i = 0; i < 20; i++) if ((i * 7 + r * 5 + f) % 6 < 3) px(c, (i * 13 + r * 4) % 64, 6 + r * 6 + (i % 3), "#fff6c8", 1, 1);
      }
      c.fillStyle = "#8b6cff26"; c.beginPath(); c.moveTo(4, 0); c.lineTo(26, 34); c.lineTo(32, 34); c.fill();
      c.fillStyle = "#ff4d8d26"; c.beginPath(); c.moveTo(60, 0); c.lineTo(38, 34); c.lineTo(32, 34); c.fill();
      px(c, 6, 32, "#1d1830", 52, 4); px(c, 6, 32, "#8b6cff", 52, 1);
      // flammes pyro
      for (const fx of [9, 52]) { const h = 3 + (f % 3) * 2; px(c, fx, 32 - h, "#ff8a3d", 3, h); px(c, fx + 1, 32 - h - 2, "#ffe14d", 1, h); }
      drawRapper(c, 26, 8, L, "hype", f);
      px(c, 0, 36, "#0a0814", W, 12);
      for (let i = 0; i < 16; i++) { const j = (f + i) % 4 < 2 ? 0 : 2; px(c, i * 4, 38 - j, "#1a1428", 3, 10); if (i % 3 === 0) px(c, i * 4 + 1, 35 - j, "#1a1428", 1, 3); }
    },
    empty(c, L, f) {
      px(c, 0, 0, "#0c0c12", W, H);
      c.fillStyle = "#ffffff0c"; c.beginPath(); c.moveTo(30, 0); c.lineTo(22, 32); c.lineTo(42, 32); c.lineTo(34, 0); c.fill();
      px(c, 14, 30, "#1a1a24", 36, 3);
      drawRapper(c, 26, 7, L, "idle", 0);
      px(c, 0, 33, "#08080c", W, 15);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 3 + i * 7, y = 36 + r * 4; px(c, x, y, "#2a1e2a", 5, 2); px(c, x, y + 2, "#1e161e", 1, 1); px(c, x + 4, y + 2, "#1e161e", 1, 1); }
      // un seul spectateur
      px(c, 45, 31, "#4a3a5a", 3, 3); px(c, 44, 34, "#3a2e4a", 5, 3);
      // grillon
      if (f % 10 < 2) { px(c, 8, 30, "#4a6a3a", 2, 1); px(c, 7, 28, "#ffffff88", 1, 1); px(c, 10, 27, "#ffffff66", 1, 1); }
    },
    release(c, L, f) {
      px(c, 0, 0, "#0e0b1a", W, H);
      // affiche géante de la sortie
      px(c, 30, 3, "#000", 30, 30); px(c, 31, 4, L.top, 28, 28);
      px(c, 31, 4, "#00000055", 28, 28);
      for (let i = 0; i < 5; i++) px(c, 33 + i * 5, 6 + ((i * 7) % 5), "#ffffff22", 3, 3);
      px(c, 40, 12, "#ffffff", 10, 10); px(c, 41, 13, L.top, 8, 8); px(c, 44, 16, "#000", 2, 2);
      px(c, 34, 26, "#ffffff", 14, 2); px(c, 34, 29, "#ffffff88", 9, 1);
      if (f % 6 < 3) { px(c, 52, 6, "#ff3b4f", 5, 3); px(c, 53, 7, "#fff", 3, 1); }
      // horloge 00:00
      px(c, 4, 4, "#1a1430", 20, 9);
      const on = f % 8 < 5 ? "#ff4d8d" : "#5a1a3a";
      [5, 9, 15, 19].forEach(x => { px(c, x, 6, on, 3, 1); px(c, x, 10, on, 3, 1); px(c, x, 6, on, 1, 5); px(c, x + 2, 6, on, 1, 5); });
      px(c, 13, 7, on, 1, 1); px(c, 13, 9, on, 1, 1);
      px(c, 0, 37, "#08060e", W, 11); px(c, 0, 37, "#2a2040", W, 1);
      drawRapper(c, 10, 12, L, "phone", f);
      // notifications qui pleuvent
      for (let i = 0; i < 3; i++) { const t = (f * 1.2 + i * 9) % 26; const y = 34 - t; if (y > 14) { px(c, 2 + i * 9, y, "#ffffffdd", 7, 3); px(c, 3 + i * 9, y + 1, i % 2 ? "#2ee6a6" : "#ff4d8d", 1, 1); px(c, 5 + i * 9, y + 1, "#00000055", 3, 1); } }
    },
    nye(c, L, f) {
      bands(c, ["#05040e", "#0a0820", "#120c30", "#1a1040"], 0, 34);
      burst(c, 12, 10, (f % 20) - 2, "#ffc94d"); burst(c, 48, 8, ((f + 7) % 20) - 2, "#ff4d8d"); burst(c, 30, 5, ((f + 13) % 24) - 2, "#2ee6a6"); burst(c, 56, 16, ((f + 3) % 26) - 2, "#8b6cff");
      skyline(c, f, 36, "#0c0a1a");
      px(c, 0, 36, "#16122a", W, 12); px(c, 0, 36, "#3a2e5a", W, 1);
      for (let i = 0; i < 8; i++) px(c, i * 8 + 2, 36, "#ffc94d", 1, 1);
      drawRapper(c, 25, 12, L, "cheer", f);
    },
  };
  function drawScene(canvas, kind, L, f, L2) {
    const c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H);
    (scenes[kind] || scenes.libre)(c, L, f, L2);
  }

  // Portrait buste (16x16 -> pour avatars)
  function drawPortrait(canvas, L, bg) {
    const c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 16, 16);
    if (bg) { px(c, 0, 0, bg, 16, 16); }
    drawHead(c, 4, 3, L, "open", 1);
    px(c, 2, 12, L.top, 12, 4); px(c, 2, 12, "#ffffff18", 12, 1);
    if (L.plaid) { for (let i = 0; i < 12; i += 3) px(c, 2 + i, 12, "#00000040", 1, 4); px(c, 2, 14, "#00000033", 12, 1); }
    if (L.jacket) { px(c, 2, 12, L.jacket, 4, 4); px(c, 10, 12, L.jacket, 4, 4); }
    if (L.zip) px(c, 8, 13, "#0c0c10", 1, 3);
    if (L.chain) { const cc = L.chainColor || "#f5d142"; px(c, 6, 13, cc, 1, 1); px(c, 9, 13, cc, 1, 1); px(c, 7, 14, cc, 2, 1); }
  }

  // Boucle d'animation partagée (8 fps)
  const live = new Set();
  let frame = 0, last = 0;
  function loop(t) {
    if (t - last > 125) {
      last = t; frame++;
      for (const item of live) {
        if (!item.canvas.isConnected) { live.delete(item); continue; }
        drawScene(item.canvas, item.kind, item.look, frame + item.offset, item.look2);
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function mountScene(canvas, kind, look, look2) {
    canvas.width = W; canvas.height = H;
    const item = { canvas, kind, look, look2, offset: (hash(kind + look.top) % 50) };
    live.add(item);
    drawScene(canvas, kind, look, frame, look2);
    return item;
  }

  window.Pixel = { lookFor, mountScene, drawPortrait, drawScene, hash, rng, W, H };
})();
