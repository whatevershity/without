/*
  Przełącznik with/without na dotyk: tap → klapki obracają się jak przy
  hoverze (klasa .is-tapped, tap-flip.css) → po animacji przejście.
  Mysz: bez zmian (hover + klik). Drugi tap w trakcie = przejdź od razu.
*/
(() => {
  const link = document.querySelector(".without-link");
  if (!link) return;

  const FLIP_MS = 1100; /* klapki + chwila na przeczytanie nowego słowa */
  const reduce =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let lastPointer = "mouse";
  let navTimer = 0;

  link.addEventListener(
    "pointerdown",
    (e) => {
      lastPointer = e.pointerType || "mouse";
    },
    { passive: true }
  );

  link.addEventListener("click", (e) => {
    if (lastPointer === "mouse" || reduce) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = link.getAttribute("href");
    if (!href) return;
    if (link.classList.contains("is-tapped")) return; /* drugi tap — idź */
    e.preventDefault();
    link.classList.add("is-tapped");
    /* dźwięk klapek (flap-sound.js słucha mouseenter) */
    link.dispatchEvent(new Event("mouseenter"));
    navTimer = window.setTimeout(() => {
      window.location.href = href;
    }, FLIP_MS);
  });

  /* powrót przyciskiem Wstecz (bfcache) — klapki w spoczynku */
  window.addEventListener("pageshow", () => {
    if (navTimer) window.clearTimeout(navTimer);
    navTimer = 0;
    link.classList.remove("is-tapped");
  });
})();
