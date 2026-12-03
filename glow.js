/*
  Pas światła (without): jasność = pozycja scrolla. Najjaśniej, gdy środek
  sekcji jest na środku ekranu; potem znowu ciemno. Additive only.
*/
(() => {
  const bands = [...document.querySelectorAll(".glow-band, .glow-corner")];
  if (!bands.length) return;
  const band = bands[0];

  const joke = document.querySelector(".joke-strip");
  const reveal = () => bands.forEach((b) => b.classList.add("is-on"));
  if (!joke || joke.classList.contains("is-on")) reveal();
  else {
    const mo = new MutationObserver(() => {
      if (joke.classList.contains("is-on")) { reveal(); mo.disconnect(); update(); }
    });
    mo.observe(joke, { attributes: true, attributeFilter: ["class"] });
  }

  let raf = 0;
  const update = () => {
    raf = 0;
    const vh = innerHeight;
    bands.forEach((b) => {
      const r = b.getBoundingClientRect();
      /* 0 = środek sekcji na środku ekranu; 1 = sekcja poza ekranem */
      const d = Math.abs(r.top + r.height / 2 - vh / 2) / (r.height / 2 + vh / 2);
      const x = Math.min(1, Math.max(0, 1 - d / 0.85));
      const g = x * x * (3 - 2 * x);
      b.style.setProperty("--glow", g.toFixed(3));
      b.classList.toggle("is-bright", g > 0.72);
    });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();

  /* róg: drobne liczby + licznik czasu spędzonego na stronie */
  const corner = document.querySelector(".glow-corner");
  if (corner) {
    const nums = corner.querySelector(".gc-nums");
    const n = () => String(Math.floor(Math.random() * (Math.random() < 0.3 ? 1000 : 100)));
    nums.textContent = Array.from({ length: 18 }, n).join(" ");
    const time = corner.querySelector(".gc-time");
    const t0 = performance.now();
    const pad = (v, l = 2) => String(v).padStart(l, "0");
    let vis = false;
    new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) tick(); }).observe(corner);
    const tick = () => {
      if (!vis) return;
      const ms = Math.floor(performance.now() - t0);
      const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
      time.textContent = `${pad(h)}:${pad(m)}:${pad(s)}:${pad(ms % 1000, 3)}`;
      requestAnimationFrame(tick);
    };
  }
})();
