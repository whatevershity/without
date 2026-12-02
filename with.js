/* with page only — adelka/Ok so layout + ghost section entrances.
   NO sensory / lamp / photo hover glitch. */
(() => {
  if (!document.body.classList.contains("page-with")) return;

  const STAGGER_MS = 90;
  const SETTLE_MS = 680;
  const PHOTO_SLICES = 14;
  const PHOTO_SLICE_MS = 38;
  const PHOTO_SLICE_TRANS_MS = 480;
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

  /* adelka strip + its me┐ — same layout as without, no lamp sequence */
  const apologyPhoto = document.querySelector(".apology-photo");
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

  const openApologyPhoto = (instant = false) => {
    if (!apologyPhoto) return;
    buildApologyPhotoSlices();
    apologyPhoto.setAttribute("aria-hidden", "false");
    if (instant) {
      apologyPhoto.classList.add("is-open", "is-cap-on");
      apologyPhoto.querySelectorAll(".apology-photo-slice").forEach((slice) => {
        slice.style.transition = "none";
        slice.style.clipPath = `inset(0 ${slice.style.getPropertyValue("--jx") || "0%"} 0 ${slice.style.getPropertyValue("--jy") || "0%"})`;
      });
      return;
    }
    apologyPhoto.classList.remove("is-open", "is-cap-on");
    apologyPhoto.querySelectorAll(".apology-photo-slice").forEach((slice) => {
      slice.style.transition = "";
      slice.style.clipPath = "";
    });
    void apologyPhoto.offsetWidth;
    apologyPhoto.classList.add("is-open");
    const maxDelay =
      (PHOTO_SLICES - 1) * PHOTO_SLICE_MS + 11 * 12 + 4 * 16 + PHOTO_SLICE_TRANS_MS;
    window.setTimeout(() => {
      apologyPhoto.classList.add("is-cap-on");
    }, maxDelay + 40);
  };

  /* „Ok, so.” — same placement as without */
  const okSoRoot = document.querySelector(".ok-so");
  const revealOkSo = () => {
    if (!okSoRoot) return;
    okSoRoot.classList.add("is-on");
    okSoRoot.setAttribute("aria-hidden", "false");
  };

  /* hero: show adelka + Ok so on load (no lamp gate) */
  openApologyPhoto(reduce);
  window.setTimeout(revealOkSo, reduce ? 0 : 900);

  /* settle mail — no scramble / hover glitch polish */
  const mailLink = document.querySelector(".foot-mail");
  const scrambleEl = document.querySelector(".foot-mail-scramble");
  if (mailLink && scrambleEl) {
    const FINAL =
      mailLink.getAttribute("data-mail") || "adelajda@zohomail.eu";
    scrambleEl.textContent = FINAL;
    scrambleEl.classList.add("is-settled");
    mailLink.classList.add("is-mail-ready");
    mailLink.setAttribute("href", `mailto:${FINAL}`);
  }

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

  /* 04 DJ — ghost only */
  const djRoot = document.querySelector(".dj-prose");
  if (djRoot) {
    const bits = [
      djRoot.querySelector(".dj-meta"),
      djRoot.querySelector(".dj-prose-inner"),
      djRoot.querySelector(".dj-photo"),
    ].filter(Boolean);
    bindWhenVisible(djRoot, () => revealSection(djRoot, bits));
  }

  /* section one — ghost */
  const jokeRoot = document.querySelector(".joke-strip");
  if (jokeRoot) {
    const bits = [...jokeRoot.querySelectorAll(".joke-strip-copy > *")];
    const shots = [...jokeRoot.querySelectorAll(".joke-shot")];
    bindWhenVisible(jokeRoot, () => revealSection(jokeRoot, bits, shots));
  }
})();
