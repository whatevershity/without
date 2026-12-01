(() => {
  const link = document.querySelector(".without-link");
  if (!link) return;

  const base = location.pathname.includes("/without") ? "../" : "./";
  const flaps = new Audio(`${base}sound/flaps.mp3`);
  flaps.preload = "auto";
  flaps.volume = 0.55;

  let playing = false;

  const playFlaps = () => {
    if (playing) return;
    playing = true;
    try {
      flaps.currentTime = 0;
    } catch (_) {}
    const p = flaps.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  const stopFlag = () => {
    playing = false;
  };

  link.addEventListener("mouseenter", playFlaps);
  link.addEventListener("focus", playFlaps);
  link.addEventListener("mouseleave", stopFlag);
  link.addEventListener("blur", stopFlag);
  flaps.addEventListener("ended", stopFlag);
})();
