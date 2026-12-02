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

  const skipPhotoRgb =
    (window.matchMedia &&
      (window.matchMedia("(max-width: 640px)").matches ||
        (window.matchMedia("(hover: none)").matches &&
          window.matchMedia("(pointer: coarse)").matches))) ||
    false;

  frames.forEach((frame, i) => {
    if (skipPhotoRgb) return;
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
      /* section must truly own the viewport — no early bleed from neighbors */
      return (
        r.top < vh * 0.58 &&
        r.bottom > vh * 0.42 &&
        r.height > 0
      );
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
                (e) => e.isIntersecting && e.intersectionRatio >= 0.3
              )
            )
              return;
            tryFlash();
            if (frame.dataset.flashed === "1") dio.disconnect();
          },
          {
            threshold: [0, 0.25, 0.3, 0.45],
            rootMargin: "-12% 0px -14% 0px",
          }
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
      /* soft return-to-self — large cat/photos linger longer */
      frame.classList.add("is-rgb-leaving");
      frame.classList.remove("is-rgb-hover");
      layers.forEach((ch) => {
        ch.style.animation = "none";
        ch.style.removeProperty("opacity");
        ch.style.setProperty("transform", "translate3d(0, 0, 0)", "important");
      });
      const ms = isLarge ? 2700 : 560;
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
    Mail digit scramble RUNS while footer is in view / until page bottom.
    Never finish early off-screen. Then ALWAYS settle → adelajda@zohomail.eu.
  */
  const footRoot = document.querySelector(".site-foot");
  const mailLink = document.querySelector(".foot-mail");
  const scrambleEl = document.querySelector(".foot-mail-scramble");
  if (footRoot && mailLink && scrambleEl) {
    const FINAL =
      mailLink.getAttribute("data-mail") || MAIL || "adelajda@zohomail.eu";
    const chars = "0123456789";
    let done = false;
    let started = false;
    let footInView = false;
    let tickTimer = 0;

    const nearPageBottom = () => {
      const doc = document.documentElement;
      const bottom = window.scrollY + window.innerHeight;
      return bottom >= doc.scrollHeight - 72;
    };

    const stopTicks = () => {
      if (tickTimer) {
        window.clearInterval(tickTimer);
        tickTimer = 0;
      }
    };

    const settle = () => {
      if (done) return;
      done = true;
      stopTicks();
      scrambleEl.textContent = FINAL;
      scrambleEl.classList.add("is-settled");
      mailLink.classList.add("is-mail-ready");
      mailLink.setAttribute("href", `mailto:${FINAL}`);
      mailLink.classList.remove("is-scrambling");
    };

    const paintDigits = () => {
      if (done) return;
      let s = "";
      for (let i = 0; i < FINAL.length; i++) {
        const c = FINAL[i];
        s += c === "@" || c === "." ? c : chars[(Math.random() * 10) | 0];
      }
      scrambleEl.textContent = s;
    };
    paintDigits();

    const startTicks = () => {
      if (done || tickTimer) return;
      paintDigits();
      tickTimer = window.setInterval(() => {
        if (done) return;
        if (!footInView) return;
        paintDigits();
        if (nearPageBottom()) settle();
      }, 50);
    };

    const run = () => {
      if (done || started) return;
      started = true;
      mailLink.classList.add("is-scrambling");
      if (reduce) {
        settle();
        return;
      }
      startTicks();
      if (nearPageBottom()) settle();
    };

    const fio = new IntersectionObserver(
      (ents) => {
        const hit = ents.some(
          (e) => e.isIntersecting && e.intersectionRatio >= 0.12
        );
        footInView = hit;
        if (hit) {
          run();
          startTicks();
          if (nearPageBottom()) settle();
        } else {
          /* pause while off-screen — don't settle early */
          stopTicks();
        }
      },
      {
        threshold: [0, 0.12, 0.25, 0.4, 0.6],
        rootMargin: "0px 0px 0px 0px",
      }
    );
    fio.observe(footRoot);

    window.addEventListener(
      "scroll",
      () => {
        if (!started || done) return;
        if (nearPageBottom()) settle();
      },
      { passive: true }
    );

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && started) settle();
    });
    window.addEventListener(
      "pagehide",
      () => {
        if (started) settle();
      },
      { once: true }
    );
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
