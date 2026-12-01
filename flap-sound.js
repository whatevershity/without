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
  const flaps = new Audio(new URL("sound/flaps.mp3", root).href);
  flaps.preload = "auto";
  flaps.volume = 0.68;
  /* trochę wolniej niż animacja „na styk” — mniej pośpiechu */
  flaps.playbackRate = 0.88;
  try {
    flaps.preservesPitch = true;
  } catch (_) {}

  /* odblokuj audio przy pierwszym geście — mniej opóźnienia na hover */
  const unlock = () => {
    const p = flaps.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        flaps.pause();
        flaps.currentTime = 0;
      }).catch(() => {});
    }
    document.removeEventListener("pointerdown", unlock);
  };
  document.addEventListener("pointerdown", unlock, { once: true });

  const playFlaps = () => {
    try {
      flaps.pause();
      flaps.currentTime = 0;
    } catch (_) {}
    const p = flaps.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  const targets = new Set([link]);
  const wrap = link.closest(".word-with");
  if (wrap) targets.add(wrap);

  targets.forEach((el) => {
    el.addEventListener("mouseenter", playFlaps);
    el.addEventListener("focusin", playFlaps);
  });
})();
