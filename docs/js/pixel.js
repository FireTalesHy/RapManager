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

  function lookFor(name, hints) {
    const r = rng(hash(name));
    const h = new Set((hints || "").split(",").map(s => s.trim()).filter(Boolean));
    const L = {
      skin: pick(r, SKINS),
      hairColor: h.has("blond") ? "#e8c25a" : h.has("red") ? "#b5502e" : pick(r, HAIRS),
      hair: "short", beard: false, glasses: false, mask: false, chain: r() < 0.45,
      top: pick(r, CLOTH), pants: pick(r, ["#1b1b22", "#2d3142", "#3b3b46", "#4a5568", "#151518"]),
      shoes: pick(r, ["#f4f4f6", "#111", "#e23b4a", "#f5d142"]),
      capColor: pick(r, CLOTH), female: h.has("f"), hood: false
    };
    const styles = ["short", "short", "fade", "bald", "cap", "durag", "locks", "braids", "afro"];
    L.hair = pick(r, styles);
    if (r() < 0.35) L.beard = true;
    if (r() < 0.12) L.glasses = true;
    ["cap", "bald", "locks", "braids", "durag"].forEach(k => { if (h.has(k)) L.hair = k; });
    if (h.has("hood")) { L.hood = true; }
    if (h.has("beard")) L.beard = true;
    if (h.has("glasses")) L.glasses = true;
    if (h.has("mask")) L.mask = true;
    if (h.has("chain")) L.chain = true;
    if (L.female) { L.beard = false; if (!["braids", "locks"].includes(L.hair)) L.hair = "long"; }
    if (L.capColor === L.top) L.capColor = "#111";
    return L;
  }

  // ---------- primitives ----------
  function px(c, x, y, col, w = 1, h = 1) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); }

  // Tête 8x8 à (x,y). mode: "open" | "closed" | "side"
  function drawHead(c, x, y, L, eyes = "open", frame = 0) {
    const [sk, sh] = L.skin;
    // cou
    px(c, x + 3, y + 8, sh, 2, 1);
    // visage
    px(c, x + 1, y + 1, sk, 6, 7);
    px(c, x, y + 3, sk, 1, 3); px(c, x + 7, y + 3, sk, 1, 3); // oreilles
    px(c, x + 1, y + 7, sh, 6, 1);
    // cheveux
    const hc = L.hairColor;
    switch (L.hair) {
      case "short": px(c, x + 1, y, hc, 6, 2); px(c, x, y + 1, hc, 1, 2); px(c, x + 7, y + 1, hc, 1, 2); break;
      case "fade": px(c, x + 1, y, hc, 6, 2); px(c, x + 1, y + 2, sh, 1, 1); px(c, x + 6, y + 2, sh, 1, 1); break;
      case "bald": px(c, x + 2, y, sk, 4, 1); px(c, x + 2, y + 1, "#ffffff22", 2, 1); break;
      case "afro": px(c, x - 1, y - 2, hc, 10, 4); px(c, x - 1, y + 2, hc, 1, 3); px(c, x + 8, y + 2, hc, 1, 3); break;
      case "cap":
        px(c, x, y - 1, L.capColor, 8, 3); px(c, x + 6, y + 1, L.capColor, 4, 1); px(c, x + 2, y - 1, "#ffffff33", 2, 1); break;
      case "durag":
        px(c, x, y - 1, L.capColor, 8, 3); px(c, x - 1, y + 2, L.capColor, 1, 3 + (frame % 2)); break;
      case "locks":
        px(c, x, y - 1, hc, 8, 3);
        for (let i = 0; i < 4; i++) { px(c, x - 1 + (i % 2), y + 2 + i, hc, 1, 1); px(c, x + 8 - (i % 2), y + 2 + i, hc, 1, 1); }
        px(c, x - 1, y + 6, hc, 1, 3); px(c, x + 8, y + 6, hc, 1, 3); break;
      case "braids":
        px(c, x, y, hc, 8, 2); for (let i = 1; i < 7; i += 2) px(c, x + i, y, "#ffffff22", 1, 2);
        px(c, x - 1, y + 2, hc, 1, 6); px(c, x + 8, y + 2, hc, 1, 6); break;
      case "long":
        px(c, x, y - 1, hc, 8, 3); px(c, x - 1, y + 1, hc, 2, 9); px(c, x + 7, y + 1, hc, 2, 9); break;
    }
    if (L.hood) { px(c, x - 1, y - 1, L.top, 10, 2); px(c, x - 1, y + 1, L.top, 1, 8); px(c, x + 8, y + 1, L.top, 1, 8); }
    // yeux
    if (eyes === "closed") { px(c, x + 2, y + 4, "#1a1210", 2, 1); px(c, x + 5, y + 4, "#1a1210", 1, 1); }
    else if (L.glasses) { px(c, x + 1, y + 3, "#0a0a0a", 6, 2); px(c, x + 2, y + 3, "#ffffff55", 1, 1); }
    else {
      const blink = frame % 23 === 0;
      px(c, x + 2, y + 4, blink ? sh : "#1a1210", 1, blink ? 1 : 2);
      px(c, x + 5, y + 4, blink ? sh : "#1a1210", 1, blink ? 1 : 2);
    }
    if (L.mask) { px(c, x + 1, y + 5, "#111", 6, 3); }
    else {
      if (L.beard) { px(c, x + 1, y + 6, L.hairColor, 6, 2); px(c, x + 3, y + 6, sh, 2, 1); }
      else px(c, x + 3, y + 6, sh, 2, 1);
    }
  }

  // Corps complet. pose: "idle" | "mic" | "hype" | "phone"
  function drawRapper(c, x, y, L, pose = "idle", frame = 0) {
    const bob = (pose === "mic" || pose === "hype") ? (frame % 4 < 2 ? 0 : 1) : (frame % 8 < 4 ? 0 : 1) * (pose === "idle" ? 1 : 0);
    const hy = y + bob;
    drawHead(c, x + 2, hy, L, "open", frame);
    // torse
    const t = L.top;
    px(c, x + 1, hy + 9, t, 10, 8);
    px(c, x + 1, hy + 9, "#ffffff18", 10, 1);
    if (L.chain) { px(c, x + 4, hy + 10, "#f5d142", 1, 1); px(c, x + 7, hy + 10, "#f5d142", 1, 1); px(c, x + 5, hy + 11, "#f5d142", 2, 1); px(c, x + 5, hy + 12, "#ffe680", 2, 1); }
    // bras
    const sk = L.skin[0];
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
    }
  };

  function drawScene(canvas, kind, L, f) {
    const c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H);
    (scenes[kind] || scenes.libre)(c, L, f);
  }

  // Portrait buste (16x16 -> pour avatars)
  function drawPortrait(canvas, L, bg) {
    const c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 16, 16);
    if (bg) { px(c, 0, 0, bg, 16, 16); }
    drawHead(c, 4, 3, L, "open", 1);
    px(c, 2, 12, L.top, 12, 4); px(c, 2, 12, "#ffffff18", 12, 1);
    if (L.chain) { px(c, 6, 13, "#f5d142", 1, 1); px(c, 9, 13, "#f5d142", 1, 1); px(c, 7, 14, "#f5d142", 2, 1); }
  }

  // Boucle d'animation partagée (8 fps)
  const live = new Set();
  let frame = 0, last = 0;
  function loop(t) {
    if (t - last > 125) {
      last = t; frame++;
      for (const item of live) {
        if (!item.canvas.isConnected) { live.delete(item); continue; }
        drawScene(item.canvas, item.kind, item.look, frame + item.offset);
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function mountScene(canvas, kind, look) {
    canvas.width = W; canvas.height = H;
    const item = { canvas, kind, look, offset: (hash(kind + look.top) % 50) };
    live.add(item);
    drawScene(canvas, kind, look, frame);
    return item;
  }

  window.Pixel = { lookFor, mountScene, drawPortrait, drawScene, hash, rng, W, H };
})();
