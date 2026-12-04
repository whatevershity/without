/*
  Pas światła (without): jasność = pozycja scrolla. Najjaśniej, gdy środek
  sekcji jest na środku ekranu; potem znowu ciemno. Additive only.
*/
(() => {
  const bands = [...document.querySelectorAll(".glow-band, .glow-corner, .drift-pair")];
  if (!bands.length) return;
  const band = bands[0];

  const joke = document.querySelector(".joke-strip");
  /* róg na komputerze żyje tylko w stanie zapalonym (CSS body.is-lit) — tu tylko na telefonie */
  const reveal = () => bands.forEach((b) => b.classList.add("is-on"));
  new MutationObserver(() => onScroll()).observe(document.body, { attributes: true, attributeFilter: ["class"] });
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
  /* pieczątki: kilka starych dat + każda wymówka czytelnika (literal.js → localStorage) */
  const stamps = document.querySelector(".glow-stamps");
  const MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  const fmt = (d) => `${String(d.getDate()).padStart(2, "0")}. ${MON[d.getMonth()]}. ${d.getFullYear()}`;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const renderStamps = () => {
    if (!stamps) return;
    seed = 7;
    let mine = [];
    try { mine = (JSON.parse(localStorage.getItem("wwf-meetup")) || {}).excuses || []; } catch (e) {}
    const base = [new Date(1987, 5, 6), new Date(2005, 5, 6), new Date(2014, 3, 9), new Date(2014, 8, 3), new Date(2005, 5, 6)];
    const all = base.map((d) => [d, false]).concat(mine.map((t) => [new Date(t), true]));
    stamps.innerHTML = "";
    all.forEach(([d, yours], i) => {
      const p = document.createElement("p");
      p.className = "g-stamp" + (yours ? " is-yours" : "");
      const t = fmt(d);
      p.textContent = t;
      p.dataset.t = t;
      const k = all.length > 1 ? i / (all.length - 1) : 0;
      p.style.cssText =
        `--x:${(rnd() * 34 - 6).toFixed(1)}%;--y:${(k * 78 + rnd() * 10 - 5).toFixed(1)}%;` +
        `--r:${(rnd() * 4 - 2).toFixed(2)}deg;--o:${(yours ? 0.92 : 0.35 + rnd() * 0.45).toFixed(2)};` +
        `--b:${(rnd() * 0.9).toFixed(2)}px;--fs:${(0.95 + rnd() * 0.6).toFixed(2)}rem;` +
        `--gx:${(rnd() * 8 - 4).toFixed(1)}px;--gy:${(rnd() * 6 - 3).toFixed(1)}px`;
      stamps.appendChild(p);
    });
  };
  renderStamps();
  addEventListener("meetup-excuse", renderStamps);

  /* para zdjęć: rozsypane litery, które składają się w słowa na środku ekranu */
  const pair = document.querySelector(".drift-pair");
  if (pair) {
    const d = new Date();
    const date = pair.querySelector(".drift-date");
    if (date) date.textContent = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    const host = pair.querySelector(".drift-letters");
    const phone = matchMedia("(max-width: 640px)").matches;
    /* [słowo, x%, y w rem] — kotwice wokół zdjęć */
    const words = phone
      ? [["not now", 6, -9], ["later", 62, -11], ["maybe", 60, 8.5], ["not now", 8, 10.5]]
      : [["not now", 14, -1.2], ["later", 30, -6.4], ["later", 66, -4.6], ["not now", 70, 1.2], ["maybe", 84, -0.4], ["not now", 40, 7.2]];
    seed = 31;
    words.forEach(([w, x, y]) => {
      [...w].forEach((ch, i) => {
        if (ch === " ") return;
        const s = document.createElement("span");
        s.className = "dl";
        s.textContent = ch;
        const far = (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 30);
        s.style.cssText =
          `--x:calc(${x}% + ${i * 1.1}ch);--y:${y}rem;` +
          `--dx:${far.toFixed(1)}vw;--dy:${(rnd() * 3 - 1.5).toFixed(2)}rem;--trail:${(far > 0 ? -1 : 1) * (0.4 + rnd())}`;
        host.appendChild(s);
      });
    });
  }
})();
