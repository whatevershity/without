(() => {
  /* Ref polish 1–7 — ADD alongside only. Never touch lamp/splitflap/sec2 sensory/sec3 typewriter. */
  const FLASH = [
    { key: "yellow", css: "#f0e26a" },
    { key: "lime", css: "#9adf8a" },
    { key: "violet", css: "#b48cff" },
    { key: "sky", css: "#9ec9ff" },
  ];
  const MAIL = "adelka.costam@gmail.com";
  const reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const wrapCrox = (el) => {
    if (!el || el.dataset.crox === "1") return;
    const text = el.textContent.trim();
    if (!text) return;
    el.dataset.crox = "1";
    el.classList.add("crox-reveal");
    el.setAttribute("aria-label", text);
    el.innerHTML = "";
    [...text].forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "crox-ch";
      span.style.setProperty("--ci", String(i));
      span.textContent = ch === " " ? "\u00a0" : ch;
      el.appendChild(span);
    });
  };

  document
    .querySelectorAll(
      ".story-meta-num, .dj-meta-num, .joke-strip-num, .film-meta-num"
    )
    .forEach(wrapCrox);

  const croxIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-crox-in");
        croxIO.unobserve(entry.target);
      });
    },
    { threshold: 0.35, rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll(".crox-reveal").forEach((el) => croxIO.observe(el));

  /* Photo flash + hover arrow (glyphslabs / Attanasio) */
  const frames = [
    ...document.querySelectorAll(".story-shot-frame"),
    ...document.querySelectorAll(".joke-shot-frame"),
    ...document.querySelectorAll(".dj-photo-frame"),
  ];

  frames.forEach((frame, i) => {
    if (frame.dataset.flashReady === "1") return;
    frame.dataset.flashReady = "1";
    const tone = FLASH[i % FLASH.length];
    frame.dataset.flash = tone.key;
    frame.style.setProperty("--flash", tone.css);
    frame.classList.add("has-photo-flash");

    const flash = document.createElement("span");
    flash.className = "photo-flash";
    flash.setAttribute("aria-hidden", "true");
    frame.appendChild(flash);

    const arrow = document.createElement("span");
    arrow.className = "photo-hover-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    frame.appendChild(arrow);

    const host =
      frame.closest(".story-shot, .joke-shot, .dj-photo") || frame.parentElement;

    const fireEntrance = () => {
      if (frame.dataset.flashed === "1" || reduce) return;
      frame.dataset.flashed = "1";
      frame.classList.remove("is-flashing");
      void frame.offsetWidth;
      frame.classList.add("is-flashing");
    };

    if (host && host.classList.contains("is-open")) fireEntrance();
    else if (host) {
      const mo = new MutationObserver(() => {
        if (host.classList.contains("is-open") || host.classList.contains("is-on")) {
          fireEntrance();
          mo.disconnect();
        }
      });
      mo.observe(host, { attributes: true, attributeFilter: ["class"] });
      /* dj photo has no is-open — flash when section on / in view */
      if (host.classList.contains("dj-photo")) {
        const sec = host.closest(".dj-prose");
        if (sec) {
          const dio = new IntersectionObserver(
            (ents) => {
              if (!ents.some((e) => e.isIntersecting)) return;
              if (sec.classList.contains("is-on")) fireEntrance();
              dio.disconnect();
            },
            { threshold: 0.2 }
          );
          dio.observe(host);
        }
      }
    }

    frame.addEventListener("pointerenter", () => {
      if (reduce) return;
      frame.classList.add("is-hover-flash");
      frame.classList.remove("is-flashing");
      void frame.offsetWidth;
      frame.classList.add("is-flashing");
    });
    frame.addEventListener("pointerleave", () => {
      frame.classList.remove("is-hover-flash");
    });
  });

  /* Attanasio number scramble → mail */
  const scrambleEl = document.querySelector(".foot-mail-scramble");
  const mailLink = document.querySelector(".foot-mail");
  if (scrambleEl && mailLink) {
    const chars = "0123456789";
    let done = false;
    const settle = () => {
      if (done) return;
      done = true;
      scrambleEl.textContent = MAIL;
      scrambleEl.classList.add("is-settled");
      mailLink.classList.add("is-mail-ready");
      mailLink.setAttribute("href", `mailto:${MAIL}`);
    };

    const run = () => {
      if (done) return;
      if (reduce) {
        settle();
        return;
      }
      const target = MAIL;
      const len = target.length;
      let frame = 0;
      const total = 64;
      const tick = () => {
        if (done) return;
        frame += 1;
        let out = "";
        for (let i = 0; i < len; i++) {
          const revealAt = 14 + i * 1.7;
          if (frame >= revealAt) out += target[i];
          else if (target[i] === "@" || target[i] === ".") out += target[i];
          else out += chars[(Math.random() * 10) | 0];
        }
        scrambleEl.textContent = out;
        if (frame >= total) settle();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const fio = new IntersectionObserver(
      (ents) => {
        if (!ents.some((e) => e.isIntersecting)) return;
        run();
        fio.disconnect();
      },
      { threshold: 0.4 }
    );
    fio.observe(mailLink);
  }

  /* Matt-pupa ticks — decorate meta marks if empty-ish */
  document.querySelectorAll(".story-meta-mark, .dj-meta-mark, .film-meta-mark").forEach((el) => {
    if (el.dataset.pupa === "1") return;
    el.dataset.pupa = "1";
    el.classList.add("pupa-ticks");
    if (!el.querySelector(".pupa-stroke")) {
      el.innerHTML = `<span class="pupa-stroke" aria-hidden="true"></span><span class="pupa-stroke" aria-hidden="true"></span><span class="pupa-stroke" aria-hidden="true"></span>`;
    }
  });

  /* Also add pupa cluster beside joke mark */
  const jokeMark = document.querySelector(".joke-strip-mark");
  if (jokeMark && !jokeMark.querySelector(".pupa-cluster")) {
    const cluster = document.createElement("span");
    cluster.className = "pupa-cluster";
    cluster.setAttribute("aria-hidden", "true");
    cluster.innerHTML =
      '<i class="pupa-stroke"></i><i class="pupa-stroke"></i><i class="pupa-stroke"></i><i class="pupa-stroke"></i>';
    jokeMark.prepend(cluster);
  }
})();
