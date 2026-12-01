(() => {
  const link = document.querySelector(".without-link");
  if (!link) return;

  /* ścieżka od miejsca skryptu (działa na / i /without/) */
  const scriptEl = document.currentScript;
  const root = scriptEl
    ? new URL(".", scriptEl.src)
    : new URL(location.pathname.includes("/without") ? "../" : "./", location.href);
  const flaps = new Audio(new URL("sound/flaps.mp3", root).href);
  flaps.preload = "auto";
  flaps.volume = 0.7;

  const playFlaps = () => {
    try {
      flaps.pause();
      flaps.currentTime = 0;
    } catch (_) {}
    const p = flaps.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  /* hover na samym linku + szerszy obszar tytułu (word-with) */
  const targets = new Set([link]);
  const wrap = link.closest(".word-with");
  if (wrap) targets.add(wrap);

  targets.forEach((el) => {
    el.addEventListener("mouseenter", playFlaps);
    el.addEventListener("focusin", playFlaps);
  });
})();
