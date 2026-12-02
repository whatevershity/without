/* with page only — ghost strip/stagger entrances. NO sensory / lamp / walk. */
(() => {
  if (!document.body.classList.contains("page-with")) return;

  const STAGGER_MS = 90;
  const SETTLE_MS = 680;
  const reduce =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const openGhostStagger = (bits, instant = false) => {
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
        }, SETTLE_MS);
      }, index * STAGGER_MS);
    });
  };

  const revealSection = (root, bits, shots = []) => {
    if (!root || root.dataset.ghosted === "1") return;
    root.dataset.ghosted = "1";
    root.classList.add("is-on");
    root.setAttribute("aria-hidden", "false");
    openGhostStagger(bits, reduce);
    openGhostStagger(shots, reduce);
  };

  const bindWhenVisible = (root, onHit) => {
    if (!root) return;
    if (reduce) {
      onHit();
      return;
    }
    const io = new IntersectionObserver(
      (ents) => {
        const hit = ents.find(
          (e) =>
            e.isIntersecting &&
            e.intersectionRatio >= 0.1 &&
            e.boundingClientRect.top < (window.innerHeight || 1) * 0.92
        );
        if (!hit) return;
        onHit();
        io.disconnect();
      },
      { threshold: [0, 0.08, 0.12, 0.2, 0.3], rootMargin: "0px 0px -4% 0px" }
    );
    io.observe(root);
  };

  /* 05 story — ghost only */
  const storyRoot = document.querySelector(".story-prose");
  if (storyRoot) {
    const bits = [
      storyRoot.querySelector(".story-meta"),
      ...storyRoot.querySelectorAll(".story-prose-inner > p"),
    ].filter(Boolean);
    const shots = [...storyRoot.querySelectorAll(".story-shot")];
    bindWhenVisible(storyRoot, () => revealSection(storyRoot, bits, shots));
  }

  /* 04 DJ — ghost only (no typewriter / sensory) */
  const djRoot = document.querySelector(".dj-prose");
  if (djRoot) {
    const bits = [
      djRoot.querySelector(".dj-meta"),
      djRoot.querySelector(".dj-prose-inner"),
      djRoot.querySelector(".dj-photo"),
    ].filter(Boolean);
    bindWhenVisible(djRoot, () => revealSection(djRoot, bits));
  }

  /* section one — same ghost as without */
  const jokeRoot = document.querySelector(".joke-strip");
  if (jokeRoot) {
    const bits = [...jokeRoot.querySelectorAll(".joke-strip-copy > *")];
    const shots = [...jokeRoot.querySelectorAll(".joke-shot")];
    bindWhenVisible(jokeRoot, () => revealSection(jokeRoot, bits, shots));
  }
})();
