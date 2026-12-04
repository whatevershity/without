/*
  Sekcja „seven” — strona bierze czytelnika dosłownie.
  Czytelnik mówi „We should totally meet up!” → strona wierzy, pyta „kiedy?”,
  zapamiętuje (localStorage) i później wraca z „Hey, so what about that meetup?”.
  Nigdy się nie rozwiązuje: wymówka odsuwa pytanie tylko na chwilę.
  Additive only — nie dotyka lamp.js / sec2 / sec3 / linku.
  Reset do testów: /without/?meetup=reset
*/
(() => {
  const root = document.querySelector(".literal-prose");
  if (!root) return;

  const KEY = "wwf-meetup";
  const ASK_AGAIN_MS = 45000; // „later I'd ask again”
  const FIRST_ASK_MS = 22000; // powrót na stronę → pytanie po chwili
  const MAX_ASKS_PER_VISIT = 3;
  const EXCUSES = [
    "“I’d love to, but I don’t have time right now.”",
    "“That’d be great, but not now.”",
  ];
  const SLOTS = { tomorrow: "tomorrow, 5 pm", saturday: "saturday, noon" };

  if (/[?&]meetup=reset\b/.test(location.search)) {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  const load = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  };
  const save = (st) => {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  };
  let st = load();

  /* każda wymówka zostawia datę — pieczątki w pasie światła (glow.js) */
  const stampExcuse = () => {
    st.excuses = (st.excuses || []).concat(Date.now()).slice(-12);
    save(st);
    dispatchEvent(new CustomEvent("meetup-excuse"));
  };

  const promise = root.querySelector(".literal-promise");
  const reply = root.querySelector(".literal-reply");
  const after = root.querySelector(".literal-after");
  const count = root.querySelector(".literal-meta-count");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- reveal razem z sekcją „one” (lamp.js ją odsłania) ---- */
  const joke = document.querySelector(".joke-strip");
  const reveal = () => {
    if (root.classList.contains("is-on")) return;
    root.classList.add("is-on");
    root.setAttribute("aria-hidden", "false");
    const r = root.getBoundingClientRect();
    if (r.top < innerHeight * 0.85 && r.bottom > 0) root.classList.add("is-in");
  };
  if (!joke || joke.classList.contains("is-on")) reveal();
  else {
    const mo = new MutationObserver(() => {
      if (joke.classList.contains("is-on")) { reveal(); mo.disconnect(); }
    });
    mo.observe(joke, { attributes: true, attributeFilter: ["class"] });
  }

  /* wejście — te same „ghost” kroki co reszta, po kolei */
  let inView = false;
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      inView = e.isIntersecting;
      if (e.isIntersecting && root.classList.contains("is-on")) root.classList.add("is-in");
    });
  }, { threshold: 0.25 });
  io.observe(root);

  /* słowo po słowie, jak reszta strony */
  const typeLine = (el, text) => {
    el.textContent = "";
    el.hidden = false;
    const words = text.split(" ");
    words.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "lw";
      s.textContent = w + (i < words.length - 1 ? " " : "");
      s.style.setProperty("--wi", i);
      el.appendChild(s);
    });
    if (reduced) el.classList.add("is-typed");
    else requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-typed")));
  };

  const slotTime = (slot) => {
    const d = new Date();
    if (slot === "tomorrow") { d.setDate(d.getDate() + 1); d.setHours(17, 0, 0, 0); }
    else { d.setDate(d.getDate() + (((6 - d.getDay()) + 7) % 7 || 7)); d.setHours(12, 0, 0, 0); }
    return d.getTime();
  };

  const renderCount = () => {
    if (!st.asks) return;
    count.hidden = false;
    count.textContent = `asked ×${st.asks}`;
  };

  const markPromised = (instant) => {
    promise.classList.add("is-said");
    promise.disabled = true;
    promise.setAttribute("aria-disabled", "true");
    reply.hidden = false;
    if (instant) reply.classList.add("is-open", "is-settled");
    else requestAnimationFrame(() => reply.classList.add("is-open"));
  };

  const markChoice = (btn) => {
    reply.querySelectorAll(".literal-say").forEach((b) => {
      b.disabled = true;
      b.classList.toggle("is-chosen", b === btn);
      b.classList.toggle("is-dropped", b !== btn);
    });
  };

  /* ---- stan z poprzedniej wizyty ---- */
  if (st.promised) {
    markPromised(true);
    const chosen = st.slot
      ? reply.querySelector(`[data-slot="${st.slot}"]`)
      : st.excused ? reply.querySelector("[data-excuse]") : null;
    if (chosen) {
      markChoice(chosen);
      after.hidden = false;
      after.textContent = st.slot ? `See you ${SLOTS[st.slot]}.` : "Okay. Later then.";
      after.classList.add("is-typed");
    }
  }
  renderCount();

  /* ---- przypomnienie (fixed) ---- */
  let note = null;
  let asksThisVisit = 0;
  let askTimer = 0;

  const buildNote = () => {
    note = document.createElement("aside");
    note.className = "literal-note";
    note.setAttribute("role", "status");
    note.setAttribute("aria-live", "polite");
    note.innerHTML =
      '<p class="literal-note-line"></p>' +
      '<p class="literal-note-meta"></p>' +
      '<div class="literal-note-options"></div>';
    document.body.appendChild(note);
  };

  const hideNote = () => {
    if (!note) return;
    note.classList.remove("is-shown");
    note.setAttribute("aria-hidden", "true");
  };

  const scheduleAsk = (ms) => {
    clearTimeout(askTimer);
    if (asksThisVisit >= MAX_ASKS_PER_VISIT) return;
    askTimer = setTimeout(tryAsk, ms);
  };

  const tryAsk = () => {
    /* nie w trakcie zalania światłem i nie gdy czytelnik i tak patrzy na sekcję */
    if (document.body.classList.contains("is-lit") || inView || document.hidden) {
      scheduleAsk(6000);
      return;
    }
    if (st.slot && st.slotAt && Date.now() < st.slotAt) return; // jeszcze nie pora
    showNote();
  };

  const showNote = () => {
    if (!note) buildNote();
    asksThisVisit += 1;
    st.asks = (st.asks || 0) + 1;
    save(st);
    renderCount();

    note.querySelector(".literal-note-line").textContent = "Hey, so what about that meetup?";
    note.querySelector(".literal-note-meta").textContent =
      st.slot ? `we said ${SLOTS[st.slot]}.` : st.asks > 1 ? `asked ×${st.asks}` : "";
    const opts = note.querySelector(".literal-note-options");
    opts.innerHTML = "";
    /* jedyne wyjścia to te same wymówki z 05 — nie da się powiedzieć „nie” */
    EXCUSES.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "literal-say";
      b.textContent = t;
      b.addEventListener("click", () => {
        st.slot = null; st.slotAt = null; st.excused = true;
        stampExcuse();
        save(st);
        hideNote();
        scheduleAsk(ASK_AGAIN_MS);
      });
      opts.appendChild(b);
    });
    note.removeAttribute("aria-hidden");
    requestAnimationFrame(() => requestAnimationFrame(() => note.classList.add("is-shown")));
  };

  /* ---- interakcja w sekcji ---- */
  promise.addEventListener("click", () => {
    if (st.promised) return;
    st.promised = true;
    st.at = Date.now();
    save(st);
    markPromised(false);
  });

  reply.addEventListener("click", (e) => {
    const btn = e.target.closest(".literal-say");
    if (!btn || btn.disabled) return;
    markChoice(btn);
    if (btn.dataset.slot) {
      st.slot = btn.dataset.slot;
      st.slotAt = slotTime(st.slot);
      st.excused = false;
      save(st);
      typeLine(after, `Great. See you ${SLOTS[st.slot]}.`);
    } else {
      st.excused = true;
      st.slot = null; st.slotAt = null;
      stampExcuse();
      save(st);
      typeLine(after, "Okay. Later then.");
      scheduleAsk(ASK_AGAIN_MS);
    }
  });

  /* bike: echa rozjeżdżają się z prędkością przewijania, potem wracają */
  const shot = root.querySelector(".literal-shot");
  if (shot && !reduced) {
    let lastY = scrollY, lastT = performance.now(), echo = 0, raf = 0;
    const step = () => {
      const now = performance.now();
      const dt = Math.max(16, now - lastT);
      const v = Math.abs(scrollY - lastY) / dt; // px/ms
      lastY = scrollY; lastT = now;
      echo = Math.max(echo * 0.9, Math.min(1, v / 2.2));
      shot.style.setProperty("--echo", echo.toFixed(3));
      raf = echo > 0.01 ? requestAnimationFrame(step) : 0;
      if (!raf) shot.style.setProperty("--echo", "0");
    };
    addEventListener("scroll", () => { if (!raf) { lastT = performance.now() - 16; raf = requestAnimationFrame(step); } }, { passive: true });
  }

  /* powrót na stronę po obietnicy → strona pamięta i pyta */
  if (st.promised && (!st.slotAt || Date.now() >= st.slotAt)) scheduleAsk(FIRST_ASK_MS);
})();
