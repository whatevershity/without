(() => {
  const link = document.querySelector(".without-link");
  if (!link) return;

  /* ścieżka od miejsca skryptu (działa na / i /without/) */
  const scriptEl = document.currentScript;
  const root = scriptEl
    ? new URL(".", scriptEl.src)
    : new URL(
        location.pathname.includes("/without") ? "../" : "./",
        location.href
      );
  const flapsUrl = new URL("sound/flaps.mp3", root).href;

  /*
    Web Audio buffer = snappy (bez lag HTMLAudio seek).
    Nie ruszamy locked splitflap.js — tylko dźwięk.
    Short klap-klap (~0.23s) — not the long flap loop.
    CC0: ngruber “Split Flap Display” Freesound #261244 (onset trim).
  */
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let buffer = null;
  let loading = null;
  let activeSrc = null;
  let activeGain = null;
  let playTimer = 0;
  const FALLBACK_VOL = 0.82;
  const RATE = 1.0;
  /* slightly longer short klap-klap (still not the long loop) */
  const MAX_PLAY_S = 0.38;
  const START_DELAY_MS = 12;

  const ensureCtx = () => {
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    return ctx;
  };

  const loadBuffer = () => {
    if (buffer) return Promise.resolve(buffer);
    if (loading) return loading;
    loading = fetch(flapsUrl, { cache: "force-cache" })
      .then((r) => r.arrayBuffer())
      .then((ab) => {
        const c = ensureCtx();
        if (!c) return null;
        return c.decodeAudioData(ab.slice(0));
      })
      .then((decoded) => {
        buffer = decoded;
        return buffer;
      })
      .catch(() => null);
    return loading;
  };

  loadBuffer();

  const unlock = () => {
    const c = ensureCtx();
    if (!c) return Promise.resolve();
    const resume =
      c.state === "suspended" ? c.resume().catch(() => {}) : Promise.resolve();
    return resume.then(() => loadBuffer());
  };

  ["pointerdown", "keydown", "touchstart"].forEach((type) => {
    document.addEventListener(type, () => unlock(), {
      once: true,
      passive: true,
    });
  });

  const htmlFlaps = new Audio(flapsUrl);
  htmlFlaps.preload = "auto";
  htmlFlaps.volume = FALLBACK_VOL;
  htmlFlaps.playbackRate = RATE;
  try {
    htmlFlaps.preservesPitch = true;
  } catch (_) {}

  const stopFlaps = () => {
    if (playTimer) {
      window.clearTimeout(playTimer);
      playTimer = 0;
    }
    if (activeSrc) {
      try {
        if (activeGain) {
          const t = ctx ? ctx.currentTime : 0;
          activeGain.gain.cancelScheduledValues(t);
          activeGain.gain.setValueAtTime(activeGain.gain.value, t);
          activeGain.gain.linearRampToValueAtTime(0.0001, t + 0.03);
        }
        activeSrc.stop(ctx ? ctx.currentTime + 0.04 : 0);
      } catch (_) {}
      activeSrc = null;
      activeGain = null;
    }
    try {
      htmlFlaps.pause();
      htmlFlaps.currentTime = 0;
    } catch (_) {}
  };

  const playHtml = () => {
    try {
      htmlFlaps.pause();
      htmlFlaps.currentTime = 0;
    } catch (_) {}
    htmlFlaps.volume = FALLBACK_VOL;
    const p = htmlFlaps.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
    /* stop after short klap-klap — never let long tail play */
    window.setTimeout(() => {
      try {
        htmlFlaps.pause();
        htmlFlaps.currentTime = 0;
      } catch (_) {}
    }, Math.round(MAX_PLAY_S * 1000));
  };

  const playFlaps = () => {
    stopFlaps();
    unlock().then(() => {
      playTimer = window.setTimeout(() => {
        playTimer = 0;
        const c = ensureCtx();
        if (c && buffer) {
          try {
            const src = c.createBufferSource();
            src.buffer = buffer;
            src.playbackRate.value = RATE;
            const gain = c.createGain();
            gain.gain.value = FALLBACK_VOL;
            src.connect(gain);
            gain.connect(c.destination);
            activeSrc = src;
            activeGain = gain;
            src.onended = () => {
              if (activeSrc === src) {
                activeSrc = null;
                activeGain = null;
              }
            };
            const dur = Math.min(MAX_PLAY_S, buffer.duration || MAX_PLAY_S);
            src.start(0, 0, dur);
            return;
          } catch (_) {}
        }
        playHtml();
      }, START_DELAY_MS);
    });
  };

  const targets = new Set([link]);
  const wrap = link.closest(".word-with");
  if (wrap) targets.add(wrap);

  targets.forEach((el) => {
    el.addEventListener("mouseenter", playFlaps);
    el.addEventListener("focusin", playFlaps);
    el.addEventListener("mouseleave", stopFlaps);
    el.addEventListener("focusout", stopFlaps);
  });
})();
