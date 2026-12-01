/* Sons d'interface — fichiers WAV pré-rendus (SoundWeaver, MIT). Aucune synthèse. */
(function () {
  const VOL = {
    "tap-ui-tick": 0.25, "tab-switch": 0.3, "click-crisp-primary": 0.4, "modal-open-rise": 0.3,
    "modal-close-fall": 0.25, "coin-collect": 0.4, "success-celebrate": 0.5, "achievement": 0.55,
    "level-up": 0.5, "error-soft-thud": 0.4, "notification-gentle-bell": 0.4, "confirm-unlock": 0.5,
    "whoosh-short": 0.4, "select-item": 0.3, "toggle-switch-on": 0.3, "toggle-switch-off": 0.3, "warning-buzz": 0.35
  };
  const pool = {};
  let enabled = true, master = 0.6;
  try {
    const p = JSON.parse(localStorage.getItem("rapmanager:sfx") || "{}");
    if (p.enabled === false) enabled = false;
    if (typeof p.master === "number") master = p.master;
  } catch (e) {}
  function get(id) {
    if (!pool[id]) { pool[id] = []; }
    let a = pool[id].find(x => x.paused || x.ended);
    if (!a && pool[id].length < 4) { a = new Audio("sfx/" + id + ".wav"); a.preload = "auto"; pool[id].push(a); }
    return a;
  }
  function save() { try { localStorage.setItem("rapmanager:sfx", JSON.stringify({ enabled, master })); } catch (e) {} }
  window.SFX = {
    play(id) {
      if (!enabled || !(id in VOL)) return;
      const a = get(id); if (!a) return;
      try { a.currentTime = 0; a.volume = Math.min(1, VOL[id] * master); const pr = a.play(); if (pr) pr.catch(() => {}); } catch (e) {}
    },
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; save(); },
    get master() { return master; },
    set master(v) { master = v; save(); },
    preload() { Object.keys(VOL).forEach(id => get(id)); }
  };
})();
