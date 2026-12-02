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
  */
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let buffer = null;
  let loading = null;
  /* quieter CC0 split-flap (ngruber Freesound #261244) — sync slight delay */
  const FALLBACK_VOL = 0.38;
  const RATE = 1.02;
  const START_DELAY_MS = 28;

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

  /* start decode ASAP */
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

  /* HTMLAudio fallback if Web Audio unavailable */
  const htmlFlaps = new Audio(flapsUrl);
  htmlFlaps.preload = "auto";
  htmlFlaps.volume = FALLBACK_VOL;
  htmlFlaps.playbackRate = RATE;
  try {
    htmlFlaps.preservesPitch = true;
  } catch (_) {}

  const playHtml = () => {
    try {
      htmlFlaps.pause();
      htmlFlaps.currentTime = 0;
    } catch (_) {}
    const p = htmlFlaps.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  const playFlaps = () => {
    unlock().then(() => {
      window.setTimeout(() => {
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
            src.start(0);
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
  });
})();
