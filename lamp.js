(() => {
  const btn = document.querySelector(".lamp-switch");
  if (!btn) return;

  const isLitHash = () => location.hash === "#lit";

  const SWAY_VOL_MAX = 0.45;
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
  clickFx.volume = 0.7;

  const heyFx = new Audio("../sound/hey.mp3");
  heyFx.preload = "auto";
  heyFx.volume = 0.85;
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
  const WALK_VOL = 1; /* louder tupanie — timing/loop unchanged */
  const SMEAR_MS = 8200;
  const SENSORY_GAP_MS = 30000;
  const dullWalkFx = new Audio("../sound/dull-walking.mp3");
  dullWalkFx.preload = "auto";
  dullWalkFx.loop = true;
  dullWalkFx.volume = WALK_VOL;
  dullWalkFx.playbackRate = 1.38;
  try {
    dullWalkFx.preservesPitch = false;
  } catch (_) {}
  let walkActive = false;
  let walkFadeTimer = 0;
  let sensoryGapTimer = 0;
  let smearEndTimer = 0;
  let inStorySection = false;

  const clearWalkFade = () => {
    if (walkFadeTimer) window.clearInterval(walkFadeTimer);
    walkFadeTimer = 0;
  };

  const clearSensoryCycleTimers = () => {
    if (sensoryGapTimer) window.clearTimeout(sensoryGapTimer);
    if (smearEndTimer) window.clearTimeout(smearEndTimer);
    sensoryGapTimer = 0;
    smearEndTimer = 0;
  };

  const fadeWalkTo = (target, ms = 800) => {
    clearWalkFade();
    const from = dullWalkFx.volume;
    const steps = Math.max(1, Math.floor(ms / 40));
    let i = 0;
    walkFadeTimer = window.setInterval(() => {
      i += 1;
      const t = i / steps;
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

  /* zapętla póki w story; fade tylko przy wyjściu z sekcji */
  const startWalkLoop = () => {
    clearWalkFade();
    walkActive = true;
    syncFilmDuck();
    dullWalkFx.loop = true;
    dullWalkFx.volume = WALK_VOL;
    if (dullWalkFx.paused) {
      try {
        dullWalkFx.currentTime = 0;
      } catch (_) {}
      const p = dullWalkFx.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }
  };

  const stopWalkFade = () => {
    if (!walkActive && dullWalkFx.paused) return;
    walkActive = true;
    fadeWalkTo(0, 900);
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
    if (instant) {
      apologyPhoto.classList.add("is-open");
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
  };

  /* story shots — lekkie duchowe wejście (sensory smear/dźwięk nietknięte) */
  const STORY_SHOT_STAGGER_MS = 90;

  const openStoryShots = (instant = false) => {
    storyShots.forEach((shot, index) => {
      if (instant) {
        shot.classList.add("is-open", "is-settled");
        return;
      }
      shot.classList.remove("is-open", "is-settled");
      void shot.offsetWidth;
      window.setTimeout(() => {
        shot.classList.add("is-open");
        window.setTimeout(() => {
          shot.classList.add("is-settled");
        }, 680);
      }, index * STORY_SHOT_STAGGER_MS);
    });
  };

  /* sec “one” mirrored shots — separate from locked sec2 story shots */
  const openJokeShots = (instant = false) => {
    jokeShots.forEach((shot, index) => {
      if (instant) {
        shot.classList.add("is-open", "is-settled");
        return;
      }
      shot.classList.remove("is-open", "is-settled");
      void shot.offsetWidth;
      window.setTimeout(() => {
        shot.classList.add("is-open");
        window.setTimeout(() => {
          shot.classList.add("is-settled");
        }, 680);
      }, index * STORY_SHOT_STAGGER_MS);
    });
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
  /* 5s na czytanie od pierwszego scrolla w sekcję story (nie od loada) */
  const STORY_READ_MS = 5000;

  const scheduleNextSensoryBurst = () => {
    if (sensoryGapTimer) window.clearTimeout(sensoryGapTimer);
    sensoryGapTimer = 0;
    if (!inStorySection) return;
    sensoryGapTimer = window.setTimeout(() => {
      sensoryGapTimer = 0;
      if (inStorySection) playSensoryBurst();
    }, SENSORY_GAP_MS);
  };

  /*
    Burst cadence (AGENTS): smear+walk razem → SMEAR_MS → cisza ~30s → znowu,
    póki w sekcji. Walk loop TYLKO w trakcie burstu (nie continuous).
  */
  const playSensoryBurst = () => {
    if (!storyRoot) return;
    storySmearStarted = true;
    if (smearEndTimer) window.clearTimeout(smearEndTimer);
    if (sensoryGapTimer) window.clearTimeout(sensoryGapTimer);
    sensoryGapTimer = 0;
    storyRoot.classList.remove("is-smearing");
    void storyRoot.offsetWidth;
    storyRoot.classList.add("is-smearing");
    startWalkLoop();
    smearEndTimer = window.setTimeout(() => {
      smearEndTimer = 0;
      storyRoot.classList.remove("is-smearing");
      stopWalkFade();
      scheduleNextSensoryBurst();
    }, SMEAR_MS);
  };

  const leaveStorySection = () => {
    clearSensoryCycleTimers();
    if (storyRoot) storyRoot.classList.remove("is-smearing");
    stopWalkFade();
  };

  /* sensory: 5s od wejścia w sekcję (osobno od wejścia liter) */
  const bindStorySectionSense = () => {
    if (!storyRoot || storyScrollBound) return;
    storyScrollBound = true;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const syncFromScroll = (fromUserScroll) => {
      const sectionRect = storyRoot.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const nowIn =
        !reduce &&
        sectionRect.top < vh * 0.92 &&
        sectionRect.bottom > vh * 0.12;

      if (
        fromUserScroll &&
        !reduce &&
        !storyReadArmed &&
        !storySmearStarted &&
        nowIn
      ) {
        storyReadArmed = true;
        wordTimers.push(
          window.setTimeout(() => {
            if (inStorySection) playSensoryBurst();
          }, STORY_READ_MS)
        );
      }

      if (nowIn !== inStorySection) {
        inStorySection = nowIn;
        if (!inStorySection) {
          leaveStorySection();
        } else if (storySmearStarted && !sensoryGapTimer && !smearEndTimer) {
          /* wrócił w ciszę między burstami — zaplanuj następny */
          scheduleNextSensoryBurst();
        }
      }
    };

    window.addEventListener(
      "scroll",
      () => syncFromScroll(true),
      { passive: true }
    );
    window.addEventListener("resize", () => syncFromScroll(false));
    syncFromScroll(false);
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
    Sec3 text-on-text only (locked sec2 untouched):
    sparse 2 layers; click-dismiss armed after delay; short click sound.
  */
  const DJ_OVERLAP_CLICKS = 2;
  const DJ_OVERLAP_FADE_MS = 1400;
  const DJ_OVERLAP_ARM_MS = 1600;
  let djOverlapClicks = 0;
  let djOverlapClickBound = false;
  let djOverlapArmed = false;
  /* short click — flaps, not lamp-switch */
  const djClickFx = new Audio("../sound/flaps.mp3");
  djClickFx.preload = "auto";
  djClickFx.volume = 0.34;
  try {
    djClickFx.playbackRate = 1.15;
    djClickFx.preservesPitch = true;
  } catch (_) {}

  const playDjOverlapClick = () => {
    try {
      djClickFx.pause();
      djClickFx.currentTime = 0;
    } catch (_) {}
    const p = djClickFx.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  const clearDjOverlap = (stack) => {
    if (!djRoot) return;
    const node =
      stack || djRoot.querySelector(".dj-overlap-stack");
    if (node) node.remove();
    djRoot.classList.remove(
      "is-overlapping",
      "is-overlap-fading",
      "is-overlap-armed"
    );
    djOverlapClicks = 0;
    djOverlapArmed = false;
  };

  const fadeDjOverlap = () => {
    if (!djRoot || !djRoot.classList.contains("is-overlapping")) return;
    if (djRoot.classList.contains("is-overlap-fading")) return;
    const stack = djRoot.querySelector(".dj-overlap-stack");
    playDjOverlapClick();
    djRoot.classList.add("is-overlap-fading");
    wordTimers.push(
      window.setTimeout(() => clearDjOverlap(stack), DJ_OVERLAP_FADE_MS)
    );
  };

  const bindDjOverlapClicks = () => {
    if (!djRoot || djOverlapClickBound) return;
    djOverlapClickBound = true;
    const onClick = () => {
      if (!djRoot.classList.contains("is-overlapping")) return;
      if (djRoot.classList.contains("is-overlap-fading")) return;
      if (!djOverlapArmed) return; /* short delay before dismiss works */
      playDjOverlapClick();
      djOverlapClicks += 1;
      if (djOverlapClicks >= DJ_OVERLAP_CLICKS) fadeDjOverlap();
    };
    djRoot.addEventListener("click", onClick);
  };

  const startDjOverlap = () => {
    if (!djRoot) return;
    const inner = djRoot.querySelector(".dj-prose-inner");
    if (!inner || inner.querySelector(".dj-overlap-stack")) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const stack = document.createElement("div");
    stack.className = "dj-overlap-stack";
    stack.setAttribute("aria-hidden", "true");
    const src = inner.cloneNode(true);
    src.querySelectorAll(".dj-overlap-stack").forEach((n) => n.remove());
    /* soft: one light rotated ghost (not a thick pile) */
    [1].forEach((i) => {
      const layer = document.createElement("div");
      layer.className = "dj-overlap-layer";
      layer.style.setProperty("--g", String(i));
      layer.innerHTML = src.innerHTML;
      layer.querySelectorAll(".w").forEach((w) => {
        w.classList.add("is-on");
        w.style.opacity = "";
      });
      stack.appendChild(layer);
    });
    inner.appendChild(stack);
    djRoot.classList.add("is-overlapping");
    djRoot.classList.remove("is-overlap-armed");
    djOverlapClicks = 0;
    djOverlapArmed = false;
    bindDjOverlapClicks();
    wordTimers.push(
      window.setTimeout(() => {
        if (!djRoot.classList.contains("is-overlapping")) return;
        djOverlapArmed = true;
        djRoot.classList.add("is-overlap-armed");
      }, DJ_OVERLAP_ARM_MS)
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
    startDjOverlap();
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

  const bindDjEntrance = () => {
    if (!djRoot || djRoot.dataset.bound === "1") return;
    djRoot.dataset.bound = "1";
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tryStart = () => {
      if (djWordsArmed || !djRevealed) return;
      const rect = djRoot.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const inView = rect.top < vh * 0.9 && rect.bottom > vh * 0.08;
      if (inView || reduce) startDjWords(reduce);
    };

    window.addEventListener("scroll", tryStart, { passive: true });
    window.addEventListener("mousemove", tryStart, { passive: true });
    window.addEventListener("resize", tryStart);
    tryStart();
  };

  const revealDj = (instant = false) => {
    if (!djRoot || djRevealed) return;
    djRevealed = true;
    djRoot.classList.add("is-on");
    djRoot.setAttribute("aria-hidden", "false");
    if (instant) {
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

  /* sec “one” joke strip — fade when near viewport; no sec2 sensory touch */
  const bindJokeEntrance = () => {
    if (!jokeRoot || jokeBound) return;
    jokeBound = true;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tryShow = () => {
      if (jokeRevealed) return;
      const rect = jokeRoot.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.top < vh * 0.92 && rect.bottom > 0) {
        jokeRevealed = true;
        jokeRoot.classList.add("is-on");
        jokeRoot.setAttribute("aria-hidden", "false");
        openJokeShots(reduce);
      }
    };
    window.addEventListener("scroll", tryShow, { passive: true });
    window.addEventListener("resize", tryShow);
    tryShow();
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
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (instant || reduce) {
      words.forEach((w) => {
        w.classList.add("is-on");
        w.style.opacity = "";
      });
      openStoryShots(true);
      if (storyRoot.querySelector(".story-glitch-line")) {
        storyGlitchDone = true;
        storyRoot.querySelector(".story-glitch-line").classList.add("is-glitch");
      }
      return;
    }

    words.forEach((w) => {
      w.classList.remove("is-on");
      w.style.opacity = "0";
    });
    openStoryShots(false);
    const storyEnd = revealWordsWindow(words, STORY_ENTER_MS, 0);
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
      }, storyEnd + 120)
    );
  };

  const bindStoryEntrance = () => {
    if (!storyRoot || storyRoot.dataset.enterBound === "1") return;
    storyRoot.dataset.enterBound = "1";
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tryStart = () => {
      if (storyWordsArmed) return;
      const rect = storyRoot.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const inView = rect.top < vh * 0.92 && rect.bottom > vh * 0.06;
      if (inView || reduce) startStoryEntrance(reduce);
    };

    window.addEventListener("scroll", tryStart, { passive: true });
    window.addEventListener("mousemove", tryStart, { passive: true });
    window.addEventListener("resize", tryStart);
    tryStart();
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
    if (lit) {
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
    updateSwayDistance();
    const p = sway.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        unlocked = true;
      }).catch(() => {});
    }
  };

  const unlock = () => {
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

  lit = isLitHash();
  btn.setAttribute("aria-pressed", lit ? "true" : "false");
  btn.classList.toggle("is-on", lit);
  document.body.classList.toggle("is-lit", lit);
  updateSwayDistance();
  if (lit) startShout();
})();
