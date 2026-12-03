(() => {
  const btn = document.querySelector(".lamp-switch");
  if (!btn) return;

  const isLitHash = () => location.hash === "#lit";

  const SWAY_VOL_MAX = 0.34; /* quieter lamp sway — timing untouched */
  /* hero apology nadal czytelne; dalej strona ~1s ze scrollem */
  const WORD_MS = 155;
  const APOLOGY_WORD_MS = 52;
  /* DJ / sec2 — szybkie wejście ze scrollem (punchy hit, nie slide) */
  const PAGE_ENTER_MS = 900;
  /* sec2 uderzenie — szybkie punchy hits */
  const STORY_ENTER_MS = 640;

  /* —— dźwięki z sound/ —— */
  const sway = new Audio("../sound/lamp-swaying.mp3");
  sway.loop = true;
  sway.preload = "auto";
  sway.volume = SWAY_VOL_MAX;

  const clickFx = new Audio("../sound/lamp-switch.mp3");
  clickFx.preload = "auto";
  clickFx.volume = 0.52; /* quieter lamp click */

  const heyFx = new Audio("../sound/hey.mp3");
  heyFx.preload = "auto";
  heyFx.volume = 0.72; /* quieter hey */
  heyFx.playbackRate = 0.72;
  try {
    heyFx.preservesPitch = false;
  } catch (_) {}

  let lit = false;
  let unlocked = false;
  let shoutSettled = false;
  let apologySettled = false;
  /* po apology — lampa nie wraca do światła; tylko dźwięk kliknięcia */
  let lampLocked = false;

  const shoutRoot = document.querySelector(".lit-shout");
  const shoutHey = document.querySelector(".lit-shout-hey");
  const shoutRest = document.querySelector(".lit-shout-rest");
  const apologyRoot = document.querySelector(".apology");
  const apologyLines = document.querySelector(".apology-lines");
  const apologyPhoto = document.querySelector(".apology-photo");
  const okSoRoot = document.querySelector(".ok-so");
  const okSoLine = document.querySelector(".ok-so-line");
  const storyRoot = document.querySelector(".story-prose");
  const storyShots = [...document.querySelectorAll(".story-shot")];
  const storyGlitch = document.querySelector(".story-glitch-line");
  const djRoot = document.querySelector(".dj-prose");
  let djRevealed = false;
  let djWordsArmed = false;
  const jokeRoot = document.querySelector(".joke-strip");
  const jokeShots = [...document.querySelectorAll(".joke-shot")];
  let jokeRevealed = false;
  let jokeBound = false;
  const filmRoot = document.querySelector(".film-prose");
  const filmStage = document.querySelector(".film-stage");
  const filmVid = document.querySelector(".film-clip");
  const filmToggle = document.querySelector(".film-toggle");
  let filmRevealed = false;
  let filmInView = false;
  let filmBound = false;
  let filmUserPaused = false;
  const FILM_VOL = 0.4;
  const FILM_DUCK = 0;

  /* głuche chodzenie: loop w trakcie burstu; między burstami cisza ~30s */
  /* punchy heavy footsteps — nie kitten-soft; cisza jest w ~30s gap */
  const WALK_VOL = 1; /* near-max; asset also boosted — timing/loop unchanged */
  /*
    05: pre-loop chromatic look (8s keyframes ×2 ≈ 16s). Soft walk + soft visual fade.
    Desktop arm delay stays STORY_READ_MS (later). Phone: sooner + faster silent smear.
  */
  const SMEAR_MS = 16400; /* ~2× — CSS 8s × 2 iterations */
  const SMEAR_MS_LITE = 6200; /* phone — punchy chromatic+blur, silent, faster */
  const WALK_FADE_MS = 4500; /* powolne wyciszanie — dźwięk i obraz razem */

  const isCompactViewport = () =>
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 640px)").matches;

  const SENSORY_GAP_MS = 30000;
  const SENSORY_GAP_MS_PHONE = 11000;
  const dullWalkFx = new Audio("../sound/dull-walking.mp3");
  dullWalkFx.preload = "auto";
  dullWalkFx.loop = true;
  dullWalkFx.volume = WALK_VOL;
  dullWalkFx.playbackRate = 1.38;
  try {
    dullWalkFx.preservesPitch = false;
  } catch (_) {}

  /* mobile without: NO sound — visual FX only (must run AFTER all Audio consts) */
  const muteAllMobileAudio = () => {
    if (!isCompactViewport()) return;
    [sway, clickFx, heyFx, dullWalkFx].forEach((a) => {
      try {
        a.muted = true;
        a.volume = 0;
        a.pause();
      } catch (_) {}
    });
    if (filmVid) {
      try {
        filmVid.muted = true;
        filmVid.volume = 0;
      } catch (_) {}
    }
  };
  muteAllMobileAudio();
  window.addEventListener("resize", muteAllMobileAudio, { passive: true });

  let walkActive = false;
  let walkFadeTimer = 0;
  let sensoryGapTimer = 0;
  let smearEndTimer = 0;
  let smearTailTimer = 0;
  let walkCutTimer = 0;
  let inStorySection = false;

  const clearWalkFade = () => {
    if (walkFadeTimer) window.clearInterval(walkFadeTimer);
    walkFadeTimer = 0;
  };

  const clearSensoryCycleTimers = () => {
    if (sensoryGapTimer) window.clearTimeout(sensoryGapTimer);
    if (smearEndTimer) window.clearTimeout(smearEndTimer);
    if (smearTailTimer) window.clearTimeout(smearTailTimer);
    if (walkCutTimer) window.clearTimeout(walkCutTimer);
    sensoryGapTimer = 0;
    smearEndTimer = 0;
    smearTailTimer = 0;
    walkCutTimer = 0;
  };

  const fadeWalkTo = (target, ms = 800) => {
    clearWalkFade();
    const from = dullWalkFx.volume;
    const steps = Math.max(1, Math.floor(ms / 40));
    let i = 0;
    walkFadeTimer = window.setInterval(() => {
      i += 1;
      /* smoothstep — miękki początek i miękki koniec (bez urwania) */
      const lin = i / steps;
      const t = lin * lin * (3 - 2 * lin);
      dullWalkFx.volume = from + (target - from) * t;
      if (i >= steps) {
        clearWalkFade();
        dullWalkFx.volume = target;
        if (target < 0.02) {
          dullWalkFx.pause();
          dullWalkFx.volume = WALK_VOL;
          walkActive = false;
          syncFilmDuck();
        }
      }
    }, 40);
  };

  const syncFilmDuck = () => {
    if (!filmVid) return;
    /* tupanie ma pierwszeństwo — film milknie / mocno się chowa */
    filmVid.volume = walkActive ? FILM_DUCK : FILM_VOL;
    filmVid.muted = walkActive;
  };

  /* hard-restart with visual burst so footsteps hit with smear */
  const startWalkLoop = () => {
    clearWalkFade();
    walkActive = true;
    syncFilmDuck();
    dullWalkFx.loop = true;
    dullWalkFx.volume = WALK_VOL;
    try {
      dullWalkFx.pause();
      dullWalkFx.currentTime = 0;
    } catch (_) {}
    const p = dullWalkFx.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  /* soft fade out (leave-section uses short fade); never hard-cut mid-burst */
  const stopWalkFade = (ms = WALK_FADE_MS) => {
    if (!walkActive && dullWalkFx.paused) {
      clearWalkFade();
      return;
    }
    fadeWalkTo(0, Math.max(120, ms));
  };

  const stopWalkHard = () => {
    clearWalkFade();
    try {
      dullWalkFx.pause();
      dullWalkFx.currentTime = 0;
    } catch (_) {}
    dullWalkFx.volume = WALK_VOL;
    walkActive = false;
    syncFilmDuck();
  };

  const FINAL_REST = ["TURN OFF", "THE LIGHT!", "IT'S TOO LOUD!"];
  /* bloki jak w ref (krótkie wersy + większa przerwa między grupami) */
  const APOLOGY = [
    ["I apologize,"],
    ["but when I’m working,", "a sudden change"],
    ["in my surroundings", "throws me off rhythm."],
  ];
  const OK_SO = "Ok, so.";

  let restTimer = 0;
  let settleTimer = 0;
  let wordTimers = [];

  const clearWordTimers = () => {
    wordTimers.forEach((id) => window.clearTimeout(id));
    wordTimers = [];
  };

  const wordsHtml = (text) =>
    text
      .split(/(\s+)/)
      .map((tok) => {
        if (/^\s+$/.test(tok)) return tok;
        if (!tok) return "";
        return `<span class="w">${tok}</span>`;
      })
      .join("");

  const linesToHtml = (lines, startI = 0) =>
    lines
      .map(
        (line, i) =>
          `<span class="lit-line" style="--i:${startI + i}">${line}</span>`
      )
      .join("");

  const playHey = () => {
    if (isCompactViewport()) return; /* mobile: HEY visual only */
    heyFx.currentTime = 0;
    heyFx.playbackRate = 0.72;
    const p = heyFx.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  const markSettled = () => {
    shoutSettled = true;
    if (shoutRoot) {
      shoutRoot.classList.add("is-settled");
      shoutRoot.classList.remove("is-exiting");
      shoutRoot.setAttribute("aria-hidden", "false");
    }
    if (shoutHey) shoutHey.classList.remove("is-popping");
    if (shoutRest) shoutRest.classList.remove("is-popping");
  };

  /* zamień linie krzyku na słowa — do wyjścia słowo-po-słowie */
  const explodeShoutToWords = () => {
    if (!shoutHey || !shoutRest) return [];
    const heyText = shoutHey.textContent.trim() || "HEY!";
    shoutHey.innerHTML = wordsHtml(heyText);
    shoutHey.classList.remove("is-popping");

    const restText = FINAL_REST.join(" ");
    shoutRest.classList.remove("is-popping");
    shoutRest.innerHTML = `<span class="lit-line">${wordsHtml(restText)}</span>`;

    const words = [...shoutRoot.querySelectorAll(".w")];
    words.forEach((w) => {
      w.classList.add("is-on");
      w.style.opacity = "1";
    });
    return words;
  };

  const staggerWords = (words, turnOn, startAt = 0, stepMs = WORD_MS) => {
    words.forEach((el, i) => {
      const id = window.setTimeout(() => {
        el.classList.toggle("is-on", turnOn);
        if (!turnOn) el.style.opacity = "0";
        else el.style.opacity = "";
      }, startAt + i * stepMs);
      wordTimers.push(id);
    });
    return startAt + Math.max(0, words.length - 1) * stepMs;
  };

  /* rozłóż słowa równomiernie w oknie ~1s (nowoczesne wejście przy scrollu) */
  const revealWordsWindow = (words, totalMs = PAGE_ENTER_MS, startAt = 0) => {
    if (!words.length) return startAt;
    const last = Math.max(1, words.length - 1);
    words.forEach((el, i) => {
      const delay = startAt + Math.round((i / last) * totalMs);
      const id = window.setTimeout(() => {
        el.classList.add("is-on");
        el.style.opacity = "";
      }, delay);
      wordTimers.push(id);
    });
    return startAt + totalMs;
  };

  const lockLamp = () => {
    lampLocked = true;
    btn.classList.add("is-locked");
    btn.setAttribute("aria-disabled", "true");
  };

  const playClickOnly = () => {
    if (isCompactViewport()) return; /* mobile: mute all mp3 */
    clickFx.currentTime = 0;
    const p = clickFx.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  const PHOTO_SLICES = 36;
  const PHOTO_SLICE_MS = 88;
  const PHOTO_SLICE_TRANS_MS = 480;
  /* preload story + apology images ASAP (also <link rel=preload> in HTML) */
  const PHOTO_PRELOAD_URLS = [
    "../adelka.png",
    "../some.png",
    "../sun.png",
    "../elephant.png",
  ];
  const preloadOne = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      const done = () => resolve(src);
      img.onload = done;
      img.onerror = done;
      img.src = src;
    });
  const photosReady = Promise.all(PHOTO_PRELOAD_URLS.map(preloadOne));
  /* zbuduj paski wcześniej, gdy adelka już w cache */
  photosReady.then(() => {
    try {
      buildApologyPhotoSlices();
    } catch (_) {}
  });

  const buildApologyPhotoSlices = () => {
    if (!apologyPhoto || apologyPhoto.dataset.sliced === "1") return;
    const srcImg = apologyPhoto.querySelector(".apology-photo-src");
    const host = apologyPhoto.querySelector(".apology-photo-slices");
    if (!srcImg || !host) return;
    const src = srcImg.getAttribute("src");
    host.innerHTML = "";
    for (let i = 0; i < PHOTO_SLICES; i += 1) {
      const slice = document.createElement("div");
      slice.className = "apology-photo-slice";
      slice.style.setProperty("--i", String(i));
      slice.style.setProperty("--n", String(PHOTO_SLICES));
      /* nierówne tempo + lekkie poszarpanie boków */
      const jitter = ((i * 37) % 11) * 12 + (i % 5) * 16;
      slice.style.setProperty("--delay", `${i * PHOTO_SLICE_MS + jitter}ms`);
      slice.style.setProperty("--jx", `${(i * 5) % 4}%`);
      slice.style.setProperty("--jy", `${(i * 3) % 3}%`);
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.draggable = false;
      slice.appendChild(img);
      host.appendChild(slice);
    }
    apologyPhoto.dataset.sliced = "1";
  };

  const apologyPhotoEnterMs = () => {
    if (!apologyPhoto) return 0;
    let maxDelay = 0;
    apologyPhoto.querySelectorAll(".apology-photo-slice").forEach((slice) => {
      const raw = slice.style.getPropertyValue("--delay") || "0";
      const ms = parseFloat(raw) || 0;
      if (ms > maxDelay) maxDelay = ms;
    });
    return maxDelay + PHOTO_SLICE_TRANS_MS;
  };

  const openApologyPhoto = (instant = false) => {
    if (!apologyPhoto) return;
    buildApologyPhotoSlices();
    apologyPhoto.classList.remove("is-cap-on");
    if (instant) {
      apologyPhoto.classList.add("is-open", "is-cap-on");
      apologyPhoto.querySelectorAll(".apology-photo-slice").forEach((slice) => {
        slice.style.transition = "none";
        slice.style.clipPath = `inset(0 ${slice.style.getPropertyValue("--jx") || "0%"} 0 ${slice.style.getPropertyValue("--jy") || "0%"})`;
      });
      return;
    }
    apologyPhoto.classList.remove("is-open");
    apologyPhoto.querySelectorAll(".apology-photo-slice").forEach((slice) => {
      slice.style.transition = "";
      slice.style.clipPath = "";
    });
    void apologyPhoto.offsetWidth;
    apologyPhoto.classList.add("is-open");
    /* its me┐ only after photo strips finish — sequential, not early */
    const capAt = apologyPhotoEnterMs() + 40;
    wordTimers.push(
      window.setTimeout(() => {
        if (apologyPhoto) apologyPhoto.classList.add("is-cap-on");
      }, capAt)
    );
  };

  /* shared section entrance — same ghost strip/stagger as section “one” */
  const STORY_SHOT_STAGGER_MS = 90;
  const STORY_SHOT_STAGGER_MS_PHONE = 36;
  const GHOST_SETTLE_MS = 680;
  const GHOST_SETTLE_MS_PHONE = 280;

  const openGhostStagger = (bits, instant = false) => {
    const stagger = isCompactViewport()
      ? STORY_SHOT_STAGGER_MS_PHONE
      : STORY_SHOT_STAGGER_MS;
    const settle = isCompactViewport()
      ? GHOST_SETTLE_MS_PHONE
      : GHOST_SETTLE_MS;
    bits.forEach((el, index) => {
      if (!el) return;
      if (instant) {
        el.classList.add("is-open", "is-settled");
        return;
      }
      el.classList.remove("is-open", "is-settled");
      void el.offsetWidth;
      window.setTimeout(() => {
        el.classList.add("is-open");
        window.setTimeout(() => {
          el.classList.add("is-settled");
        }, settle);
      }, index * stagger);
    });
  };

  const openStoryShots = (instant = false) => {
    openGhostStagger(storyShots, instant);
  };

  const storyEnterBits = () => {
    if (!storyRoot) return [];
    const meta = storyRoot.querySelector(".story-meta");
    const paras = [...storyRoot.querySelectorAll(".story-prose-inner > p")];
    return [meta, ...paras].filter(Boolean);
  };

  const djEnterBits = () => {
    if (!djRoot) return [];
    return [
      djRoot.querySelector(".dj-meta"),
      djRoot.querySelector(".dj-prose-inner"),
      djRoot.querySelector(".dj-photo"),
    ].filter(Boolean);
  };

  /* sec “one” mirrored shots + copy — same shared stagger */
  const jokeCopyBits = () =>
    jokeRoot ? [...jokeRoot.querySelectorAll(".joke-strip-copy > *")] : [];

  const openJokeShots = (instant = false) => {
    openGhostStagger(jokeShots, instant);
    openGhostStagger(jokeCopyBits(), instant);
  };

  const hideApology = () => {
    if (apologyRoot) {
      apologyRoot.classList.remove("is-on");
      apologyRoot.setAttribute("aria-hidden", "true");
    }
    if (apologyPhoto) {
      apologyPhoto.classList.remove("is-open");
      apologyPhoto.querySelectorAll(".apology-photo-slice").forEach((slice) => {
        slice.style.transition = "";
        slice.style.clipPath = "";
      });
    }
    if (okSoRoot) {
      okSoRoot.classList.remove("is-on");
      okSoRoot.setAttribute("aria-hidden", "true");
    }
    if (okSoLine) okSoLine.innerHTML = "";
  };

  const revealOkSo = (startAt = 0, instant = false) => {
    if (!okSoRoot || !okSoLine) return startAt;
    okSoLine.innerHTML = wordsHtml(OK_SO);
    const words = [...okSoLine.querySelectorAll(".w")];
    okSoRoot.classList.add("is-on");
    okSoRoot.setAttribute("aria-hidden", "false");
    if (instant) {
      words.forEach((w) => {
        w.classList.add("is-on");
        w.style.opacity = "";
      });
      return startAt;
    }
    words.forEach((w) => {
      w.classList.remove("is-on");
      w.style.opacity = "0";
    });
    /* Ok so — dwa słowa, od razu w krótkim oknie */
    return revealWordsWindow(words, 280, startAt);
  };

  /* ciągły tekst pod hero — ten sam efekt .w co apology / Ok so (meta też) */
  const wrapStoryWords = () => {
    if (!storyRoot || storyRoot.dataset.worded === "1") return;
    const inner = storyRoot.querySelector(".story-prose-inner");
    if (!inner) return;

    const wrapTextEl = (el) => {
      if (!el) return;
      const text = el.textContent.trim();
      if (!text) return;
      el.innerHTML = wordsHtml(text);
    };

    wrapTextEl(storyRoot.querySelector(".story-meta-num"));
    wrapTextEl(storyRoot.querySelector(".story-meta-time"));
    wrapTextEl(storyRoot.querySelector(".story-meta-label"));
    wrapTextEl(storyRoot.querySelector(".story-meta-mark"));
    storyRoot.querySelectorAll(".story-shot-plus, .story-shot-note").forEach(wrapTextEl);

    [...inner.querySelectorAll("p")].forEach((p) => {
      const glitch = p.querySelector(".story-glitch-line");
      if (glitch) {
        const glitchText = glitch.textContent.trim();
        glitch.remove();
        const before = p.textContent.replace(/\s+$/, " ").trimEnd() + " ";
        p.innerHTML =
          wordsHtml(before) +
          `<span class="story-glitch-line">${wordsHtml(glitchText)}</span>`;
      } else {
        p.innerHTML = wordsHtml(p.textContent.trim());
      }
    });
    storyRoot.dataset.worded = "1";
  };

  let storyScrollBound = false;
  let storySmearStarted = false;
  let storyGlitchDone = false;
  let storyReadArmed = false;
  let storySenseArmTimer = 0;
  let storyLeaveTimer = 0;
  /* 5s na czytanie (desktop). Phone: fire much sooner so smear is actually seen. */
  const STORY_READ_MS = 5000;
  const STORY_READ_MS_PHONE = 1100;

  const clearStorySenseArm = () => {
    if (storySenseArmTimer) window.clearTimeout(storySenseArmTimer);
    storySenseArmTimer = 0;
  };

  const clearStoryLeave = () => {
    if (storyLeaveTimer) window.clearTimeout(storyLeaveTimer);
    storyLeaveTimer = 0;
  };

  const scheduleNextSensoryBurst = () => {
    if (sensoryGapTimer) window.clearTimeout(sensoryGapTimer);
    sensoryGapTimer = 0;
    if (!inStorySection) return;
    const gap = isCompactViewport() ? SENSORY_GAP_MS_PHONE : SENSORY_GAP_MS;
    sensoryGapTimer = window.setTimeout(() => {
      sensoryGapTimer = 0;
      if (inStorySection) playSensoryBurst();
    }, gap);
  };

  const armSensoryOnEnter = (delayMs = STORY_READ_MS) => {
    if (storySmearStarted) return;
    /* already armed with a pending timer — keep it (don't reset / flicker) */
    if (storyReadArmed && storySenseArmTimer) return;
    storyReadArmed = true;
    clearStorySenseArm();
    storySenseArmTimer = window.setTimeout(() => {
      storySenseArmTimer = 0;
      if (inStorySection && !storySmearStarted) playSensoryBurst();
      /* if left before fire, allow re-arm on next enter */
      if (!storySmearStarted) storyReadArmed = false;
    }, delayMs);
  };

  /*
    05 sensory — desktop: obraz = dźwięk, 1:1.
    Rozmazanie trwa dokładnie tyle co tupanie (start gdy audio naprawdę gra,
    wygaszanie razem z głośnością, koniec gdy dźwięk staje) — bez „dochodzenia
    do siebie” po tupaniu. Drżenie na każde tupnięcie: momenty uderzeń
    z pliku dull-walking.mp3 (czas pliku, działa z loopem i playbackRate).
    Phone (lite): bez dźwięku — stary cichy efekt bez zmian.
  */
  const WALK_STOMPS = [0.16, 1.57, 1.81, 3.06, 3.35, 4.43, 4.56, 4.74, 5.84, 5.99];
  const WALK_FILE_S = 7.296;
  const STOMP_DECAY_MS = 190;
  let senseRaf = 0;
  let senseT0 = 0;
  let senseLastT = -1;
  let senseKick = 0;
  let senseKickAt = 0;
  let senseKx = 0;
  let senseKy = 0;
  /*
    Telefon (bez dźwięku): ten sam silnik, zegar zamiast audio.
    Tupnięcia → wibracja (Android), podskok sekcji, rozmazany akapit
    na środku ekranu (ten, który czytasz), ciężkie przewijanie.
  */
  let senseVirtual = false;
  let senseFadeAt = 0;
  let senseFadeMs = WALK_FADE_MS;
  let senseLevel = 0;
  const smooth01 = (x) => {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  };

  /* ciężkie przewijanie podczas tupania (telefon) */
  let heavyOn = false;
  let heavyY = null;
  const onHeavyStart = (e) => {
    heavyY = e.touches && e.touches[0] ? e.touches[0].clientY : null;
  };
  const onHeavyMove = (e) => {
    if (heavyY == null || !e.cancelable || !e.touches || !e.touches[0]) return;
    const y = e.touches[0].clientY;
    const dy = heavyY - y;
    heavyY = y;
    e.preventDefault();
    /* przy pełnym tupaniu tekst rusza się ~25% normalnej drogi */
    window.scrollBy(0, dy * (1 - 0.75 * senseLevel));
  };
  const onHeavyEnd = () => {
    heavyY = null;
  };
  const setHeavyScroll = (on) => {
    if (on === heavyOn) return;
    heavyOn = on;
    const fn = on ? "addEventListener" : "removeEventListener";
    document[fn]("touchstart", onHeavyStart, { passive: true });
    document[fn]("touchmove", onHeavyMove, { passive: false });
    document[fn]("touchend", onHeavyEnd, { passive: true });
    document[fn]("touchcancel", onHeavyEnd, { passive: true });
    if (!on) heavyY = null;
  };

  const storyParas = () =>
    storyRoot ? [...storyRoot.querySelectorAll(".story-prose-inner > p")] : [];

  /* akapit(y) na środku ekranu — tam, gdzie czytelnik patrzy */
  const markFocusParas = () => {
    const vh = window.innerHeight || 1;
    const top = vh * 0.28;
    const bottom = vh * 0.72;
    storyParas().forEach((p) => {
      const r = p.getBoundingClientRect();
      p.classList.toggle("is-sense-focus", r.bottom > top && r.top < bottom);
    });
  };

  const buzz = () => {
    try {
      if (navigator.vibrate) navigator.vibrate(45);
    } catch (_) {}
  };

  const clearSenseVars = () => {
    if (!storyRoot) return;
    ["--sense", "--sense-sx", "--sense-sy", "--sense-shx", "--sense-shy", "--sense-blur"].forEach(
      (k) => storyRoot.style.removeProperty(k)
    );
  };

  const endSenseVisual = () => {
    if (senseRaf) window.cancelAnimationFrame(senseRaf);
    senseRaf = 0;
    if (storyRoot) {
      storyRoot.classList.remove("is-smearing", "is-smear-sync", "is-smear-out", "is-smear-gone", "is-smear-lite", "is-smear-phone");
    }
    clearSenseVars();
    storyParas().forEach((p) => p.classList.remove("is-sense-focus"));
    setHeavyScroll(false);
    senseVirtual = false;
    senseLevel = 0;
  };

  /* czas w pliku audio — z odtwarzacza, a gdy autoplay zablokowany: zegar wirtualny */
  let senseAudioSeen = false;
  const walkFileTime = (now) => {
    if (senseAudioSeen && !dullWalkFx.paused) return dullWalkFx.currentTime;
    return (((now - senseT0) / 1000) * dullWalkFx.playbackRate) % WALK_FILE_S;
  };

  const senseFrame = (now) => {
    senseRaf = 0;
    if (!storyRoot) return;
    let started;
    let level;
    if (senseVirtual) {
      /* telefon: tupanie trwa SMEAR_MS_LITE, potem to samo miękkie wyciszanie */
      if (senseFadeAt && now >= senseFadeAt + senseFadeMs) {
        endSenseVisual();
        scheduleNextSensoryBurst();
        return;
      }
      started = true;
      level = senseFadeAt && now > senseFadeAt
        ? 1 - smooth01((now - senseFadeAt) / senseFadeMs)
        : 1;
    } else {
      /* koniec obrazu = koniec dźwięku */
      if (!walkActive) {
        endSenseVisual();
        scheduleNextSensoryBurst();
        return;
      }
      if (!dullWalkFx.paused && dullWalkFx.currentTime > 0) senseAudioSeen = true;
      /* start obrazu dopiero gdy dźwięk naprawdę ruszył (fallback 400ms) */
      started = senseAudioSeen || now - senseT0 > 400;
      level = started ? Math.max(0, Math.min(1, dullWalkFx.volume / WALK_VOL)) : 0;
    }
    senseLevel = level;
    if (senseVirtual) {
      markFocusParas();
      setHeavyScroll(inStorySection && level > 0.05);
    }

    if (started) {
      const t = walkFileTime(now);
      if (senseLastT >= 0) {
        const wrapped = t < senseLastT;
        const hit = WALK_STOMPS.some((s) =>
          wrapped ? s > senseLastT || s <= t : s > senseLastT && s <= t
        );
        if (hit) {
          senseKick = 1;
          senseKickAt = now;
          senseKx = (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 2.2);
          senseKy = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 1.4);
          if (senseVirtual && level > 0.2) buzz();
        }
      }
      senseLastT = t;
    }

    const k = senseKick * Math.exp(-(now - senseKickAt) / (STOMP_DECAY_MS / 3));
    /* drżenie: szybkie wygaszone oscylacje po tupnięciu */
    const osc = Math.cos(((now - senseKickAt) / 1000) * 2 * Math.PI * 22);
    const wob = Math.sin(now / 260) * 0.6 + Math.sin(now / 97) * 0.4;
    const sx = (4.5 + wob * 2.5 + k * 6) * level;
    storyRoot.style.setProperty("--sense", level.toFixed(3));
    storyRoot.style.setProperty("--sense-sx", `${sx.toFixed(2)}px`);
    storyRoot.style.setProperty("--sense-sy", `${((wob * 1.2 + k * 2) * level).toFixed(2)}px`);
    storyRoot.style.setProperty("--sense-shx", `${(senseKx * k * osc * level).toFixed(2)}px`);
    storyRoot.style.setProperty("--sense-shy", `${(senseKy * k * osc * level).toFixed(2)}px`);
    storyRoot.style.setProperty("--sense-blur", `${((0.35 + k * 0.9) * level).toFixed(2)}px`);

    senseRaf = window.requestAnimationFrame(senseFrame);
  };

  const playSensoryBurst = () => {
    if (!storyRoot) return;
    storySmearStarted = true;
    if (smearEndTimer) window.clearTimeout(smearEndTimer);
    if (smearTailTimer) window.clearTimeout(smearTailTimer);
    if (walkCutTimer) window.clearTimeout(walkCutTimer);
    if (sensoryGapTimer) window.clearTimeout(sensoryGapTimer);
    sensoryGapTimer = 0;
    smearTailTimer = 0;
    walkCutTimer = 0;
    const lite = isCompactViewport();
    endSenseVisual();
    void storyRoot.offsetWidth;

    if (!lite) {
      /* desktop: obraz sterowany dźwiękiem */
      storyRoot.classList.add("is-smearing", "is-smear-sync");
      startWalkLoop();
      senseT0 = performance.now();
      senseLastT = -1;
      senseKick = 0;
      senseAudioSeen = false;
      senseRaf = window.requestAnimationFrame(senseFrame);
      /* po SMEAR_MS dźwięk się wycisza — obraz razem z nim (senseFrame) */
      smearEndTimer = window.setTimeout(() => {
        smearEndTimer = 0;
        stopWalkFade(WALK_FADE_MS);
      }, SMEAR_MS);
      return;
    }

    /* phone: bez dźwięku — ten sam silnik na zegarze (wibracja, podskok,
       rozmazany akapit na środku, ciężkie przewijanie) */
    storyRoot.classList.add("is-smearing", "is-smear-sync", "is-smear-phone");
    senseVirtual = true;
    senseFadeAt = 0;
    senseFadeMs = WALK_FADE_MS;
    senseT0 = performance.now();
    senseLastT = -1;
    senseKick = 0;
    senseAudioSeen = false;
    senseRaf = window.requestAnimationFrame(senseFrame);
    smearEndTimer = window.setTimeout(() => {
      smearEndTimer = 0;
      senseFadeAt = performance.now();
    }, SMEAR_MS_LITE);
  };

  const leaveStorySection = () => {
    clearSensoryCycleTimers();
    clearStorySenseArm();
    clearStoryLeave();
    /* if chromatic never fired, allow re-arm next enter */
    if (!storySmearStarted) storyReadArmed = false;
    /* desktop: dźwięk gaśnie krótko — obraz gaśnie dokładnie z nim (senseFrame) */
    stopWalkFade(Math.min(900, WALK_FADE_MS));
    if (senseVirtual && senseRaf) {
      /* telefon: krótkie wyciszenie po wyjściu z sekcji */
      senseFadeAt = performance.now();
      senseFadeMs = 900;
      setHeavyScroll(false);
      return;
    }
    if (senseRaf) return;
    if (storyRoot && storyRoot.classList.contains("is-smearing")) {
      storyRoot.classList.add("is-smear-out", "is-smear-gone");
      smearTailTimer = window.setTimeout(() => {
        smearTailTimer = 0;
        if (storyRoot) {
          storyRoot.classList.remove(
            "is-smearing",
            "is-smear-out",
            "is-smear-gone",
            "is-smear-lite"
          );
        }
      }, 900);
    }
  };

  /*
    sensory/chromatic 05: fire when walking text is on screen.
    Desktop also arms near big photos (side-by-side). Phone stacks
    photos UNDER text — never arm from photos alone or smear is invisible.
  */
  const bindStorySectionSense = () => {
    if (!storyRoot || storyScrollBound) return;
    storyScrollBound = true;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const shotsRoot = storyRoot.querySelector(".story-shots");
    const proseInner = storyRoot.querySelector(".story-prose-inner");

    /* visible coverage — ratio fails on tall 05 near photos */
    const visiblePx = (rect) => {
      const vh = window.innerHeight || 1;
      return Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
    };

    /* phone: chromatic only while sec05 walking copy is actually readable */
    const textInView = () => {
      if (!proseInner) return false;
      const r = proseInner.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const vis = visiblePx(r);
      return (
        vis >= Math.min(100, vh * 0.16) &&
        r.top < vh * 0.82 &&
        r.bottom > vh * 0.14
      );
    };

    const sectionOwnsView = (rect) => {
      if (isCompactViewport()) return textInView();
      const vh = window.innerHeight || 1;
      const vis = visiblePx(rect);
      /* enough of viewport filled by 05; top not still a bottom-edge peek */
      return vis >= vh * 0.38 && rect.top < vh * 0.62;
    };

    /* near big photos — desktop only (side-by-side keeps text visible) */
    const photoAreaInView = () => {
      if (isCompactViewport() || !shotsRoot) return false;
      const r = shotsRoot.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const vis = visiblePx(r);
      return vis >= Math.min(160, vh * 0.22) && r.top < vh * 0.85;
    };

    const applyIn = (nowIn) => {
      if (nowIn) {
        clearStoryLeave();
        if (!inStorySection) {
          inStorySection = true;
          if (storySmearStarted && !sensoryGapTimer && !smearEndTimer) {
            scheduleNextSensoryBurst();
          }
        }
        if (!storySmearStarted) {
          const readMs = isCompactViewport()
            ? STORY_READ_MS_PHONE
            : STORY_READ_MS;
          armSensoryOnEnter(readMs);
        }
        return;
      }

      /* hysteresis — don't cancel arm on brief IO flicker */
      if (!inStorySection) return;
      clearStoryLeave();
      storyLeaveTimer = window.setTimeout(() => {
        storyLeaveTimer = 0;
        /* re-check — still out? */
        const r = storyRoot.getBoundingClientRect();
        if (sectionOwnsView(r) || photoAreaInView()) return;
        inStorySection = false;
        leaveStorySection();
      }, isCompactViewport() ? 220 : 420);
    };

    const syncSense = () => {
      const r = storyRoot.getBoundingClientRect();
      const photos = photoAreaInView();
      const nowIn = sectionOwnsView(r) || photos;
      applyIn(nowIn);
    };

    const io = new IntersectionObserver(
      () => syncSense(),
      {
        /* dense thresholds — tall section needs many steps */
        threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.35, 0.5, 0.65, 0.8, 1],
        /* phone: little inset so walking text arms early; desktop keeps anti-bleed */
        rootMargin: isCompactViewport()
          ? "-4% 0px -6% 0px"
          : "-10% 0px -12% 0px",
      }
    );
    io.observe(storyRoot);
    if (proseInner) io.observe(proseInner);
    if (shotsRoot && !isCompactViewport()) io.observe(shotsRoot);

    window.addEventListener("scroll", syncSense, { passive: true });
    window.addEventListener("resize", syncSense);
    syncSense();
  };

  /* sekcja 3 — DJ; wejście przy scrollu w ~1s (nie walczy z sensory) */
  let storyWordsArmed = false;

  const wrapDjWords = () => {
    if (!djRoot || djRoot.dataset.worded === "1") return;
    const wrapTextEl = (el) => {
      if (!el) return;
      const text = el.textContent.trim();
      if (!text) return;
      el.innerHTML = wordsHtml(text);
    };

    wrapTextEl(djRoot.querySelector(".dj-meta-num"));
    wrapTextEl(djRoot.querySelector(".dj-meta-label"));
    /* sec title stays plain text — always visible, not opacity-0 .w */

    let softTilt = 0;
    djRoot.querySelectorAll(".dj-prose-inner > p").forEach((p) => {
      if (p.classList.contains("dj-ghost-title")) return; /* already wrapTextEl */
      const softs = [...p.querySelectorAll(".dj-soft")];
      if (!softs.length) {
        p.innerHTML = wordsHtml(p.textContent.trim());
        return;
      }
      const out = [];
      p.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const t = node.textContent;
          if (!t) return;
          const leading = /^\s+/.test(t) ? " " : "";
          const trailing = /\s+$/.test(t) ? " " : "";
          const core = t.trim();
          out.push(leading + (core ? wordsHtml(core) : "") + trailing);
          return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        if (node.classList && node.classList.contains("dj-soft")) {
          const text = node.textContent.trim();
          softTilt += 1;
          out.push(
            `<span class="dj-soft" data-tilt="${softTilt % 3}">${wordsHtml(text)}</span>`
          );
          return;
        }
        out.push(wordsHtml(node.textContent.trim()));
      });
      p.innerHTML = out.join("").replace(/\s+/g, " ").trim();
    });
    djRoot.dataset.worded = "1";
  };

  /*
    Sec3 typewriter overprint (locked sec2 untouched):
    dense stacked body copies → slow settle to one clean column.
    No click-dismiss / no overlap click sound.
  */
  const DJ_TYPE_SETTLE_MS = 14000;
  /* small offsets = illegible overtyped bands (ref typewriter-overlap) */
  const DJ_TYPE_LAYERS = [
    { x: "0px", y: "0px", r: "0deg", o: "0.55" },
    { x: "1px", y: "-1px", r: "0deg", o: "0.72" },
    { x: "-1px", y: "1px", r: "0.12deg", o: "0.68" },
    { x: "2px", y: "0px", r: "-0.18deg", o: "0.78" },
    { x: "-2px", y: "1px", r: "0.2deg", o: "0.74" },
    { x: "1px", y: "2px", r: "0deg", o: "0.82" },
    { x: "-1px", y: "-2px", r: "0.1deg", o: "0.7" },
    { x: "3px", y: "-1px", r: "-0.22deg", o: "0.76" },
    { x: "-3px", y: "0px", r: "0.16deg", o: "0.8" },
    { x: "2px", y: "2px", r: "0deg", o: "0.66" },
    { x: "-2px", y: "-1px", r: "0.18deg", o: "0.73" },
    { x: "0px", y: "3px", r: "-0.12deg", o: "0.7" },
    { x: "4px", y: "1px", r: "0.08deg", o: "0.62" },
    { x: "-4px", y: "-2px", r: "-0.14deg", o: "0.64" },
    { x: "3px", y: "-3px", r: "0.2deg", o: "0.58" },
    { x: "-3px", y: "2px", r: "-0.1deg", o: "0.6" },
  ];

  const clearDjOverlap = (stack) => {
    if (!djRoot) return;
    const node = stack || djRoot.querySelector(".dj-overlap-stack");
    if (node) node.remove();
    djRoot.classList.remove(
      "is-overlapping",
      "is-type-settling",
      "is-type-settled",
      "is-overlap-fading",
      "is-overlap-armed"
    );
  };

  const startDjOverlap = (instant = false) => {
    if (!djRoot) return;
    const inner = djRoot.querySelector(".dj-prose-inner");
    if (!inner || inner.querySelector(".dj-overlap-stack")) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || instant) {
      djRoot.classList.add("is-type-settled");
      return;
    }

    const stack = document.createElement("div");
    stack.className = "dj-overlap-stack";
    stack.setAttribute("aria-hidden", "true");
    const src = inner.cloneNode(true);
    src.querySelectorAll(".dj-overlap-stack").forEach((n) => n.remove());
    DJ_TYPE_LAYERS.forEach((spec, i) => {
      const layer = document.createElement("div");
      layer.className = "dj-overlap-layer";
      layer.style.setProperty("--i", String(i));
      layer.style.setProperty("--ox", spec.x);
      layer.style.setProperty("--oy", spec.y);
      layer.style.setProperty("--or", spec.r);
      layer.style.setProperty("--oo", spec.o);
      layer.innerHTML = src.innerHTML;
      layer.querySelectorAll(".w").forEach((w) => {
        w.classList.add("is-on");
        w.style.opacity = "";
      });
      stack.appendChild(layer);
    });
    inner.appendChild(stack);
    djRoot.classList.add("is-overlapping", "is-type-settling");
    /* after settle animation: drop stack, leave clean readable body */
    wordTimers.push(
      window.setTimeout(() => {
        if (!djRoot) return;
        clearDjOverlap(stack);
        djRoot.classList.add("is-type-settled");
      }, DJ_TYPE_SETTLE_MS + 200)
    );
  };

  const startDjWords = (instant = false) => {
    if (!djRoot || djWordsArmed) return;
    djWordsArmed = true;
    wrapDjWords();
    const words = [...djRoot.querySelectorAll(".w")];
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* section-one ghost stagger for meta / body / photo — typewriter untouched */
    openGhostStagger(djEnterBits(), instant || reduce);
    startDjOverlap(instant || reduce);
    if (instant || reduce) {
      words.forEach((w) => {
        w.classList.add("is-on");
        w.style.opacity = "";
      });
      return;
    }
    words.forEach((w) => {
      w.classList.remove("is-on");
      w.style.opacity = "0";
    });
    revealWordsWindow(words, PAGE_ENTER_MS, 0);
  };

  /*
    Gate WHEN 04 enters — typewriter look/timing/layers LOCKED.
    Early with-page IO (restored) — do not delay entrance.
  */
  const bindDjEntrance = () => {
    if (!djRoot || djRoot.dataset.bound === "1") return;
    djRoot.dataset.bound = "1";
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      djRoot.classList.add("is-on");
      djRoot.setAttribute("aria-hidden", "false");
      startDjWords(true);
      return;
    }

    const io = new IntersectionObserver(
      (ents) => {
        if (djWordsArmed || !djRevealed) return;
        const hit = ents.find(
          (e) =>
            e.isIntersecting &&
            e.intersectionRatio >= 0.08 &&
            e.boundingClientRect.top < (window.innerHeight || 1) * 0.92
        );
        if (!hit) return;
        djRoot.classList.add("is-on");
        djRoot.setAttribute("aria-hidden", "false");
        /* tiny delay so opacity transition begins before typewriter layers */
        window.setTimeout(() => startDjWords(false), 80);
        io.disconnect();
      },
      { threshold: [0, 0.05, 0.08, 0.15, 0.25], rootMargin: "0px 0px -4% 0px" }
    );
    io.observe(djRoot);
  };

  const revealDj = (instant = false) => {
    if (!djRoot || djRevealed) return;
    djRevealed = true; /* armed — wait for section enter */
    if (instant) {
      djRoot.classList.add("is-on");
      djRoot.setAttribute("aria-hidden", "false");
      startDjWords(true);
      return;
    }
    bindDjEntrance();
  };

  /* sekcja 4 — plain film; play w viewport + ręczny play/pause; duck przy tupaniu */
  const syncFilmToggleUi = () => {
    if (!filmToggle || !filmVid) return;
    const playing = !filmVid.paused;
    filmToggle.setAttribute("aria-pressed", playing ? "true" : "false");
    filmToggle.setAttribute("aria-label", playing ? "Pause film" : "Play film");
    if (filmStage) filmStage.classList.toggle("is-playing", playing);
  };

  const playFilmIfNeeded = () => {
    if (!filmVid || !filmInView || !filmRevealed || filmUserPaused) return;
    syncFilmDuck();
    const p = filmVid.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        /* autoplay z dźwiękiem może paść — spróbuj muted, potem duck sync */
        filmVid.muted = true;
        filmVid.play().catch(() => {}).finally(syncFilmToggleUi);
      });
    }
    syncFilmToggleUi();
  };

  const pauseFilm = () => {
    if (!filmVid) return;
    filmVid.pause();
    syncFilmToggleUi();
  };

  const bindFilmSection = () => {
    if (!filmRoot || !filmVid || filmBound) return;
    filmBound = true;
    filmVid.loop = true;
    filmVid.playsInline = true;
    filmVid.volume = FILM_VOL;
    syncFilmDuck();
    syncFilmToggleUi();

    if (filmToggle) {
      filmToggle.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!filmVid) return;
        if (filmVid.paused) {
          filmUserPaused = false;
          syncFilmDuck();
          const p = filmVid.play();
          if (p && typeof p.catch === "function") {
            p.catch(() => {
              filmVid.muted = true;
              filmVid.play().catch(() => {});
            }).finally(syncFilmToggleUi);
          } else {
            syncFilmToggleUi();
          }
        } else {
          filmUserPaused = true;
          pauseFilm();
        }
      });
    }

    filmVid.addEventListener("play", syncFilmToggleUi);
    filmVid.addEventListener("pause", syncFilmToggleUi);

    const sync = () => {
      const rect = filmRoot.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const nowIn = rect.top < vh * 0.88 && rect.bottom > vh * 0.14;
      if (nowIn === filmInView) return;
      filmInView = nowIn;
      if (filmInView) playFilmIfNeeded();
      else pauseFilm();
    };

    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  };

  /* sec “one” — start only when section enters viewport; no sec2 sensory touch */
  const bindJokeEntrance = () => {
    if (!jokeRoot || jokeBound) return;
    jokeBound = true;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      jokeRevealed = true;
      jokeRoot.classList.add("is-on");
      jokeRoot.setAttribute("aria-hidden", "false");
      openJokeShots(true);
      return;
    }
    const io = new IntersectionObserver(
      (ents) => {
        if (jokeRevealed) return;
        const hit = ents.find(
          (e) =>
            e.isIntersecting &&
            e.intersectionRatio >= 0.3 &&
            e.boundingClientRect.top < (window.innerHeight || 1) * 0.7
        );
        if (!hit) return;
        jokeRevealed = true;
        jokeRoot.classList.add("is-on");
        jokeRoot.setAttribute("aria-hidden", "false");
        openJokeShots(false);
        io.disconnect();
      },
      {
        threshold: [0, 0.2, 0.3, 0.45],
        rootMargin: "-12% 0px -16% 0px",
      }
    );
    io.observe(jokeRoot);
  };

  const revealJoke = (instant = false) => {
    if (!jokeRoot || jokeRevealed) return;
    if (instant) {
      jokeRevealed = true;
      jokeRoot.classList.add("is-on");
      jokeRoot.setAttribute("aria-hidden", "false");
      openJokeShots(true);
      return;
    }
    bindJokeEntrance();
  };

  const revealFilm = (instant = false) => {
    if (!filmRoot || filmRevealed) return;
    /* sec4 parked — Adelka hates fours */
    if (filmRoot.classList.contains("is-parked") || filmRoot.hasAttribute("hidden")) {
      filmRevealed = true;
      return;
    }
    filmRevealed = true;
    filmRoot.classList.add("is-on");
    filmRoot.setAttribute("aria-hidden", "false");
    bindFilmSection();
    if (instant) {
      const rect = filmRoot.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      filmInView = rect.top < vh * 0.88 && rect.bottom > vh * 0.14;
      if (filmInView) playFilmIfNeeded();
    }
  };

  const startStoryEntrance = (instant = false) => {
    if (!storyRoot || storyWordsArmed) return;
    storyWordsArmed = true;
    const words = [...storyRoot.querySelectorAll(".w")];
    const bits = storyEnterBits();
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* words stay readable inside ghosting blocks — same as section one */
    words.forEach((w) => {
      w.classList.add("is-on");
      w.style.opacity = "";
    });
    openGhostStagger(bits, instant || reduce);
    openStoryShots(instant || reduce);

    if (instant || reduce) {
      if (storyRoot.querySelector(".story-glitch-line")) {
        storyGlitchDone = true;
        storyRoot.querySelector(".story-glitch-line").classList.add("is-glitch");
      }
      return;
    }

    const stagger = isCompactViewport()
      ? STORY_SHOT_STAGGER_MS_PHONE
      : STORY_SHOT_STAGGER_MS;
    const settle = isCompactViewport()
      ? GHOST_SETTLE_MS_PHONE
      : GHOST_SETTLE_MS;
    const ghostEnd = Math.max(0, bits.length - 1) * stagger + settle;
    wordTimers.push(
      window.setTimeout(() => {
        if (
          !storyGlitchDone &&
          storyRoot.querySelector(".story-glitch-line")
        ) {
          storyGlitchDone = true;
          storyRoot
            .querySelector(".story-glitch-line")
            .classList.add("is-glitch");
        }
      }, ghostEnd + (isCompactViewport() ? 40 : 120))
    );
  };

  /* Gate WHEN 05 words/shots start — early with-page (restored); look unchanged */
  const bindStoryEntrance = () => {
    if (!storyRoot || storyRoot.dataset.enterBound === "1") return;
    storyRoot.dataset.enterBound = "1";
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      startStoryEntrance(true);
      return;
    }

    const io = new IntersectionObserver(
      (ents) => {
        if (storyWordsArmed) return;
        const hit = ents.find(
          (e) =>
            e.isIntersecting &&
            e.intersectionRatio >= 0.12 &&
            e.boundingClientRect.top < (window.innerHeight || 1) * 0.9
        );
        if (!hit) return;
        startStoryEntrance(false);
        io.disconnect();
      },
      { threshold: [0, 0.08, 0.12, 0.2, 0.3], rootMargin: "0px 0px -6% 0px" }
    );
    io.observe(storyRoot);
  };

  /* sec2: odblokuj z Ok so, litery/zdjęcia przy scrollu ~1s; sensory osobno */
  const revealStory = (instant = false) => {
    if (!storyRoot || storyRoot.classList.contains("is-on")) return;
    wrapStoryWords();
    const words = [...storyRoot.querySelectorAll(".w")];
    storyRoot.classList.add("is-on");
    storyRoot.setAttribute("aria-hidden", "false");

    words.forEach((w) => {
      w.classList.remove("is-on");
      w.style.opacity = "0";
    });

    if (instant) {
      startStoryEntrance(true);
      bindStorySectionSense();
      revealDj(true);
      revealJoke(true);
      revealFilm(true);
      return;
    }

    bindStoryEntrance();
    bindStorySectionSense();
    revealDj(false);
    revealJoke(false);
    revealFilm(false);
  };

  const apologyHtml = () =>
    APOLOGY.map(
      (block) =>
        `<span class="apology-block">${block
          .map((line) => `<span class="apology-line">${wordsHtml(line)}</span>`)
          .join("")}</span>`
    ).join("");

  const showApologyInstant = () => {
    if (!apologyRoot || !apologyLines) return;
    apologyLines.innerHTML = apologyHtml();
    apologyLines.querySelectorAll(".w").forEach((w) => {
      w.classList.add("is-on");
      w.style.opacity = "";
    });
    apologyRoot.classList.add("is-on");
    apologyRoot.setAttribute("aria-hidden", "false");
    openApologyPhoto(true);
    apologySettled = true;
    lockLamp();
    revealOkSo(0, true);
    revealStory(true);
  };

  const crossfadeToApology = () => {
    window.clearTimeout(restTimer);
    window.clearTimeout(settleTimer);
    clearWordTimers();
    heyFx.pause();
    heyFx.currentTime = 0;

    if (!shoutRoot) {
      showApologyInstant();
      return;
    }

    /* już było — tylko pokaż apology, schowaj shout */
    if (apologySettled) {
      shoutRoot.classList.remove("is-settled", "is-exiting");
      shoutRoot.setAttribute("aria-hidden", "true");
      if (shoutHey) shoutHey.innerHTML = "";
      if (shoutRest) shoutRest.innerHTML = "";
      showApologyInstant();
      return;
    }

    if (!shoutHey?.textContent && !shoutRest?.textContent) {
      showApologyInstant();
      return;
    }

    const shoutWords = explodeShoutToWords();
    shoutRoot.classList.add("is-exiting", "is-settled");
    shoutRoot.setAttribute("aria-hidden", "false");

    if (apologyLines) {
      apologyLines.innerHTML = apologyHtml();
    }
    const apologyWords = apologyRoot
      ? [...apologyRoot.querySelectorAll(".w")]
      : [];
    apologyWords.forEach((w) => {
      w.classList.remove("is-on");
      w.style.opacity = "0";
    });
    if (apologyRoot) {
      apologyRoot.classList.add("is-on");
      apologyRoot.setAttribute("aria-hidden", "false");
    }
    /* zdjęcie razem z akapitem; Ok so jak wcześniej — zaraz po apology */
    openApologyPhoto(false);
    staggerWords(shoutWords, false, 0, APOLOGY_WORD_MS);
    const apologyEnd = staggerWords(apologyWords, true, 0, APOLOGY_WORD_MS);
    const okSoStart = apologyEnd + 60;
    const okSoEnd = revealOkSo(okSoStart, false);
    wordTimers.push(
      window.setTimeout(() => {
        revealStory(false);
      }, okSoStart)
    );
    wordTimers.push(
      window.setTimeout(() => {
        shoutRoot.classList.remove("is-settled", "is-exiting");
        shoutRoot.setAttribute("aria-hidden", "true");
        if (shoutHey) shoutHey.innerHTML = "";
        if (shoutRest) shoutRest.innerHTML = "";
        apologySettled = true;
        shoutSettled = true;
        lockLamp();
      }, okSoEnd + 140)
    );
  };

  const startShout = () => {
    if (!shoutRoot || !shoutHey || !shoutRest) return;

    clearWordTimers();
    hideApology();

    /* już po pierwszym krzyku — wróć bez popu */
    if (shoutSettled) {
      shoutHey.textContent = "HEY!";
      shoutRest.innerHTML = linesToHtml(FINAL_REST, 1);
      shoutRoot.classList.add("is-settled");
      shoutRoot.classList.remove("is-exiting");
      shoutRoot.setAttribute("aria-hidden", "false");
      return;
    }

    shoutRoot.setAttribute("aria-hidden", "false");
    shoutRoot.classList.remove("is-settled", "is-exiting");

    shoutHey.classList.remove("is-popping");
    shoutHey.textContent = "HEY!";
    void shoutHey.offsetWidth;
    shoutHey.classList.add("is-popping");
    playHey();

    shoutRest.innerHTML = "";
    shoutRest.classList.remove("is-popping");
    window.clearTimeout(restTimer);
    window.clearTimeout(settleTimer);
    restTimer = window.setTimeout(() => {
      shoutRest.innerHTML = linesToHtml(FINAL_REST, 1);
      void shoutRest.offsetWidth;
      shoutRest.classList.add("is-popping");
      const restMs = 520 + FINAL_REST.length * 70 + 80;
      settleTimer = window.setTimeout(markSettled, restMs);
    }, 520);
  };

  const fadeRange = () => Math.max(window.innerHeight * 0.9, 420);

  const updateSwayDistance = () => {
    /* mobile: mute sway audio; CSS lamp-call sway stays */
    if (isCompactViewport() || lit) {
      sway.volume = 0;
      return;
    }
    const t = Math.min(1, Math.max(0, window.scrollY / fadeRange()));
    const gain = (1 - t) * (1 - t);
    sway.volume = SWAY_VOL_MAX * gain;
  };

  let scrollTick = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        scrollTick = false;
        updateSwayDistance();
      });
    },
    { passive: true }
  );
  window.addEventListener("resize", updateSwayDistance, { passive: true });
  updateSwayDistance();

  const setLit = (on) => {
    if (on === lit) return;
    /* zablokowana — nie wracaj do światła (nawet z historii) */
    if (lampLocked && on) return;
    lit = on;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.classList.toggle("is-on", on);
    document.body.classList.toggle("is-lit", on);
    playClickOnly();
    updateSwayDistance();
    if (on) startShout();
    else crossfadeToApology();
  };

  const tryPlaySway = () => {
    if (isCompactViewport()) {
      unlocked = true;
      return; /* mobile: no sway mp3 */
    }
    updateSwayDistance();
    const p = sway.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        unlocked = true;
      }).catch(() => {});
    }
  };

  const unlock = () => {
    if (isCompactViewport()) {
      unlocked = true;
      muteAllMobileAudio();
      return;
    }
    if (unlocked && !sway.paused) return;
    tryPlaySway();
  };

  document.addEventListener("pointerdown", unlock, { once: true, passive: true });
  document.addEventListener("keydown", unlock, { once: true, passive: true });
  tryPlaySway();

  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    unlock();
    /* po apology: tylko klik dźwiękowy, zero przejścia */
    if (lampLocked) {
      playClickOnly();
      return;
    }
    if (isLitHash()) {
      history.back();
    } else {
      history.pushState({ lit: true }, "", "#lit");
      setLit(true);
    }
  });

  window.addEventListener("popstate", () => {
    setLit(isLitHash());
  });

  /* mobile without: no lamp gate — open like with (adelka + Ok so + scrollable story) */
  if (isCompactViewport()) {
    try {
      if (location.hash === "#lit") {
        history.replaceState(null, "", location.pathname + location.search);
      }
    } catch (_) {}
    lit = false;
    document.body.classList.remove("is-lit");
    btn.setAttribute("aria-pressed", "false");
    btn.classList.remove("is-on");
    muteAllMobileAudio();
    lockLamp();
    /* skip apology paragraph / shout — same hero as with */
    if (apologyRoot) {
      apologyRoot.classList.remove("is-on");
      apologyRoot.setAttribute("aria-hidden", "true");
    }
    if (apologyLines) apologyLines.innerHTML = "";
    if (shoutRoot) {
      shoutRoot.classList.remove("is-settled", "is-exiting");
      shoutRoot.setAttribute("aria-hidden", "true");
    }
    openApologyPhoto(true);
    revealOkSo(0, true);
    apologySettled = true;
    /* 04 (najdłuższy tekst): typewriter overprint także na telefonie —
       startuje przy wejściu w sekcję, jak na desktopie (nie „od razu gotowy”) */
    revealDj(false);
    /* open fully like with — story + later sections ready to scroll */
    revealStory(true);
  } else {
    lit = isLitHash();
    btn.setAttribute("aria-pressed", lit ? "true" : "false");
    btn.classList.toggle("is-on", lit);
    document.body.classList.toggle("is-lit", lit);
    updateSwayDistance();
    if (lit) startShout();
  }
})();
