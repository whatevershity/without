(() => {
  /* Ref polish 1–7 — ADD alongside only. Never touch lamp/splitflap/sec2 sensory/sec3 typewriter. */
  const FLASH = [
    { key: "yellow", css: "#f0e26a" },
    { key: "lime", css: "#9adf8a" },
    { key: "violet", css: "#b48cff" },
    { key: "sky", css: "#9ec9ff" },
  ];
  const MAIL = "adelajda@zohomail.eu";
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

  /*
    Photo hover = chromatic RGB split (ERROR ref).
    Inline filters (no CSS-var-in-filter — Safari breaks those).
    CSS :hover + JS class. Soft ease. Different pairs per photo.
  */
  const RGB_PAIRS = [
    { key: "mg-cy", ah: 295, bh: 165, ax: "18px", ay: "6px", bx: "-18px", by: "-5px" },
    { key: "rd-cy", ah: 348, bh: 172, ax: "20px", ay: "-5px", bx: "-16px", by: "7px" },
    { key: "yl-bl", ah: 42, bh: 205, ax: "-17px", ay: "8px", bx: "17px", by: "-7px" },
    { key: "lm-mg", ah: 95, bh: 312, ax: "15px", ay: "-11px", bx: "-19px", by: "6px" },
    { key: "or-aq", ah: 18, bh: 180, ax: "-19px", ay: "-6px", bx: "16px", by: "8px" },
    { key: "pk-gn", ah: 320, bh: 110, ax: "17px", ay: "9px", bx: "-15px", by: "-8px" },
  ];

  const channelFilter = (hue) =>
    `grayscale(1) contrast(1.45) brightness(1.05) sepia(1) saturate(18) brightness(1.65) hue-rotate(${hue}deg)`;

  const frames = [
    ...document.querySelectorAll(".story-shot-frame"),
    ...document.querySelectorAll(".joke-shot-frame"),
    ...document.querySelectorAll(".dj-photo-frame"),
  ];

  frames.forEach((frame, i) => {
    if (frame.dataset.rgbReady === "1") return;
    frame.dataset.rgbReady = "1";
    const srcImg = frame.querySelector("img");
    if (!srcImg) return;

    const pair = RGB_PAIRS[i % RGB_PAIRS.length];
    const url = srcImg.currentSrc || srcImg.getAttribute("src") || "";
    frame.dataset.rgb = pair.key;
    frame.style.setProperty("--rgb-ax", pair.ax);
    frame.style.setProperty("--rgb-ay", pair.ay);
    frame.style.setProperty("--rgb-bx", pair.bx);
    frame.style.setProperty("--rgb-by", pair.by);
    const tone = FLASH[i % FLASH.length];
    frame.dataset.flash = tone.key;
    frame.style.setProperty("--flash", tone.css);
    frame.classList.add("has-photo-rgb");

    const stack = document.createElement("span");
    stack.className = "photo-rgb";
    stack.setAttribute("aria-hidden", "true");

    [
      ["a", pair.ah],
      ["b", pair.bh],
    ].forEach(([ch, hue]) => {
      const layer = document.createElement("span");
      layer.className = `photo-rgb-ch photo-rgb-${ch}`;
      /* background layers — no <img> filter/CSS-var bugs */
      layer.style.backgroundImage = `url("${url}")`;
      layer.style.backgroundSize = "cover";
      layer.style.backgroundRepeat = "no-repeat";
      layer.style.backgroundPosition =
        frame.classList.contains("dj-photo-frame") ? "32% 58%" : "center";
      layer.style.filter = channelFilter(hue);
      stack.appendChild(layer);
    });
    frame.appendChild(stack);

    const host =
      frame.closest(".story-shot, .joke-shot, .dj-photo") || frame.parentElement;

    const fireEntrance = () => {
      if (frame.dataset.flashed === "1" || reduce) return;
      frame.dataset.flashed = "1";
      frame.classList.remove("is-rgb-pulse");
      void frame.offsetWidth;
      frame.classList.add("is-rgb-pulse");
      window.setTimeout(() => {
        frame.classList.remove("is-rgb-pulse");
      }, 1400);
    };

    const section =
      host &&
      host.closest(".story-prose, .dj-prose, .joke-strip, .film-prose");

    const sectionInView = () => {
      if (!section) return true;
      const r = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      return r.top < vh * 0.78 && r.bottom > vh * 0.18 && r.height > 0;
    };

    const tryFlash = () => {
      if (!host) return;
      const open =
        host.classList.contains("is-open") ||
        host.classList.contains("is-on") ||
        (host.classList.contains("dj-photo") &&
          section &&
          section.classList.contains("is-on"));
      if (open && sectionInView()) fireEntrance();
    };

    if (host) {
      const mo = new MutationObserver(() => {
        tryFlash();
        if (frame.dataset.flashed === "1") mo.disconnect();
      });
      mo.observe(host, { attributes: true, attributeFilter: ["class"] });
      if (section) {
        mo.observe(section, { attributes: true, attributeFilter: ["class"] });
        const dio = new IntersectionObserver(
          (ents) => {
            if (
              !ents.some(
                (e) => e.isIntersecting && e.intersectionRatio >= 0.2
              )
            )
              return;
            tryFlash();
            if (frame.dataset.flashed === "1") dio.disconnect();
          },
          { threshold: [0, 0.2, 0.35], rootMargin: "0px 0px -10% 0px" }
        );
        dio.observe(section);
      }
      tryFlash();
    }

    const isLarge =
      frame.classList.contains("dj-photo-frame") ||
      !!(host && host.matches(".story-sun, .story-elephant, .joke-sun, .joke-elephant, .dj-photo"));
    if (isLarge) frame.classList.add("is-rgb-large");

    const arrow = document.createElement("span");
    arrow.className = "photo-hover-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    frame.appendChild(arrow);

    const layers = [...stack.querySelectorAll(".photo-rgb-ch")];
    let leaveTimer = 0;
    const showRgb = () => {
      if (leaveTimer) {
        window.clearTimeout(leaveTimer);
        leaveTimer = 0;
      }
      frame.classList.remove("is-rgb-pulse", "is-rgb-leaving");
      /* visibility first (no snap on opacity — CSS eases 0→1) */
      layers.forEach((ch, idx) => {
        ch.style.animation = "none";
        ch.style.removeProperty("opacity");
        ch.style.setProperty("visibility", "visible", "important");
        ch.style.setProperty(
          "transform",
          idx === 0
            ? `translate3d(${pair.ax}, ${pair.ay}, 0)`
            : `translate3d(${pair.bx}, ${pair.by}, 0)`,
          "important"
        );
      });
      frame.classList.add("is-rgb-hover");
    };
    const hideRgb = () => {
      /* soft fade-out — CSS opacity + transform; large photos linger longer */
      frame.classList.add("is-rgb-leaving");
      frame.classList.remove("is-rgb-hover");
      layers.forEach((ch) => {
        ch.style.animation = "none";
        ch.style.removeProperty("opacity");
        ch.style.setProperty("transform", "translate3d(0, 0, 0)", "important");
      });
      const ms = isLarge ? 1100 : 560;
      leaveTimer = window.setTimeout(() => {
        leaveTimer = 0;
        frame.classList.remove("is-rgb-leaving");
        layers.forEach((ch) => {
          ch.style.setProperty("visibility", "hidden", "important");
        });
      }, ms);
    };
    frame.addEventListener("pointerenter", showRgb);
    frame.addEventListener("pointerleave", hideRgb);
    if (host && host !== frame) {
      host.addEventListener("pointerenter", showRgb);
      host.addEventListener("pointerleave", hideRgb);
    }
  });

  /*
    Entire footer: number-scramble → settle (studio, contact, skills, marks, mail).
    Mail resolves to adelajda@zohomail.eu — clearly spinning / visible.
  */
  const footRoot = document.querySelector(".site-foot");
  const mailLink = document.querySelector(".foot-mail");
  const scrambleEl = document.querySelector(".foot-mail-scramble");
  if (footRoot && mailLink && scrambleEl) {
    const chars = "0123456789";
    let done = false;
    let started = false;

    const targets = [];
    const pushTarget = (el, finalText, opts = {}) => {
      if (!el) return;
      const final = finalText != null ? String(finalText) : el.textContent.trim();
      if (!final) return;
      targets.push({
        el,
        final,
        keep: opts.keep || /[@./\s]/,
        mail: !!opts.mail,
      });
    };

    pushTarget(document.querySelector(".foot-studio"), "WHATEVE.STUDIO");
    pushTarget(document.querySelector(".foot-contact-label"), "contact");
    pushTarget(document.querySelector(".kei-block > .kei-label"), "skills");
    document.querySelectorAll(".site-foot .kei-hair-mark").forEach((el) => {
      pushTarget(el, el.textContent.trim() || "/////");
    });
    document.querySelectorAll(".kei-skills li").forEach((el) => {
      pushTarget(el, el.textContent.trim());
    });
    pushTarget(scrambleEl, MAIL, { mail: true, keep: /[@.]/ });

    const digitize = (text, keepRe) => {
      let s = "";
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        s += keepRe.test(c) ? c : chars[(Math.random() * 10) | 0];
      }
      return s;
    };

    targets.forEach((t) => {
      t.el.textContent = digitize(t.final, t.keep);
      t.el.classList.add("foot-scramble-target");
    });
    footRoot.classList.add("is-foot-idle");

    const settle = () => {
      if (done) return;
      done = true;
      targets.forEach((t) => {
        t.el.textContent = t.final;
        t.el.classList.add("is-settled");
      });
      scrambleEl.classList.add("is-settled");
      mailLink.classList.add("is-mail-ready");
      mailLink.setAttribute("href", `mailto:${MAIL}`);
      footRoot.classList.remove("is-foot-scrambling");
      footRoot.classList.add("is-foot-settled");
    };

    const run = () => {
      if (done || started) return;
      started = true;
      footRoot.classList.add("is-foot-scrambling");
      footRoot.classList.remove("is-foot-idle");
      mailLink.classList.add("is-scrambling");
      if (reduce) {
        settle();
        return;
      }
      let step = 0;
      /* ~5.5s clear spin → settle (visible digit race) */
      const total = 330;
      const tick = () => {
        if (done) return;
        step += 1;
        targets.forEach((t) => {
          const len = t.final.length;
          let out = "";
          for (let i = 0; i < len; i++) {
            const revealAt = 50 + i * 12;
            if (step >= revealAt) out += t.final[i];
            else if (t.keep.test(t.final[i])) out += t.final[i];
            else out += chars[(Math.random() * 10) | 0];
          }
          t.el.textContent = out;
        });
        if (step >= total) settle();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const fio = new IntersectionObserver(
      (ents) => {
        const hit = ents.find(
          (e) => e.isIntersecting && e.intersectionRatio >= 0.1
        );
        if (!hit) return;
        run();
        fio.disconnect();
      },
      {
        threshold: [0, 0.1, 0.2, 0.35],
        rootMargin: "0px 0px -5% 0px",
      }
    );
    fio.observe(footRoot);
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
