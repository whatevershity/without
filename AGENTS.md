# Prototype instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

When the user gives durable prototype-specific design feedback, preferences, or decisions, record them here.

## Ref-inspired polish — add alongside (do not rewrite)

**2026-12-02 — Adelka:** future polish drawn from reference pages must **only add alongside** existing custom effects/sounds. Do **not** break, retune, or rewrite:

- sec2 sensory + walk (`story-sensory-smear`, walk loop / `WALK_VOL` / burst cadence)
- sec3 typewriter overprint auto-settle
- locked flaps / split-flap link mechanism
- lamp audio + sway / click motion

Touch those **only** if Adelka **explicitly** asks.

**2026-12-03 — footer mail scramble (without):** digits spin **only after the mail itself is on screen** (scroll to stopka) → ~1.4s spin → letters lock in left→right (~0.9s) → `adelajda@zohomail.eu`. Pauses off-screen; never settles before being seen (`polish.js`). **with** stays static (no scramble).

**2026-12-02 — green-lit ref polish 1–7** (Crox reveal, photo flash+arrow, kprkr breath, stronger grain, Attanasio footer scramble, kei hairline, matt-pupa ticks) on `/without/` via additive `polish.js` + CSS — still must not rewrite the locked list above.

## Mobile (≤640px)

**2026-12-03 — Adelka: chce porządny mobile, nie pomniejszony desktop** (dobrze się czyta, spełnia wymogi dobrego mobile).

- **with** phone layout: `with.css` block `WITH — telefon` (scoped `.page-with`): one column, 20px side margins + safe-area, hero as flex column (tytuł → opcje → ↓ → adelka → Ok, so.), photos full content width, body ~15px / 1.65, **no meta text under 12px**, tap targets ≥44px (link, mail), tighter section gaps
- **Switcher on touch** (both pages): `tap-flip.js` + `tap-flip.css` — tap plays the same flap flip as hover (`.is-tapped`), then navigates after ~1.1s; second tap = go now; mouse unchanged. `tap-flip.css` is a **generated 1:1 copy** of the link `:hover` rules (`:hover` → `.is-tapped`) — if hover link rules ever change, regenerate it
- `viewport-fit=cover` + `theme-color #1a1a1a` on both pages
- **Paski na tekście (Instagram/Android WebView)**: fixed grain `body::before` with `mix-blend-mode: soft-light` tears at tile edges while scrolling → on phone: `mix-blend-mode: normal`, opacity ~0.26 (both pages). Dotted guides `body::after` already off on phone
- **without on phone — Adelka picked proposals 3, 4, 5 (2026-12-03)** (not the sound gate, not the lamp back):
  - **3** 05 stomping without sound: same `senseFrame` engine on a virtual clock (`senseVirtual`, `SMEAR_MS_LITE` then `WALK_FADE_MS` smoothstep fade) → `navigator.vibrate` on each stomp (Android only; iOS can't), whole `.story-prose` jolts, **only the paragraph(s) in the middle of the screen smear** (`.is-sense-focus`, CSS `.is-smear-phone`)
  - **4** heavy scroll while stomping: non-passive touchmove → `scrollBy(dy × (1 − 0.75·level))` (~25% speed at full stomp), off when quiet / leaving section
  - **5** photos: RGB split **flashes once on entering the screen** (`is-m-flash`, `polish.js`), instead of the old always-on static RGB
  - Phone stays silent (`muteAllMobileAudio`); lamp still hidden on phone
- **04 DJ „tekst na tekście” on phone (2026-12-03):** compact init calls `revealDj(false)` before `revealStory(true)` so the locked typewriter overprint runs on phone too (starts on section entry, settles ~14s) — not pre-settled

## Site variants — with / without

Two versions of the site, like a language switch (`pl` / `en`):

| Path | Variant | Role |
|------|---------|------|
| `/` (`index.html`) | **with** | **Default.** Static. |
| `/without/` (`without/index.html`) | **without** | Mirror layout; later: motion, sound, more unease. |

- On **with** (`/`): linked word reads **with**, points to `/without/`
- On **without** (`/without/`): linked word reads **without**, points to `/`
- Same dark hero, tytuł / opcje / wybór; keep the locked link *mechanism* (reuse via inverted `data-from` / `data-to`, do not rewrite `splitflap.js`)

## Layout — Hero grid

- Hero section: **100vw × 100vh** (full first viewport; not taller — rows are dense inside)
- Content inset: **360px** left/right (`--side`) inside the hero
- **12 columns**, numbered **1 → 12 from the left**
- **8 rows**, numbered **1 → 8 from the top** (`--rows: 8`) — denser bands within 100vh, not a longer page
- Gutter between columns: `--gutter: 16px`
- Guide lines (`.col-guides` / `.row-guides`): **hidden** (`display: none`); keep markup + `data-col` / `data-row`
- Placement API:
  - `data-col="N" data-span="S"` → column N, span S
  - `data-row="R" data-row-span="T"` → row R, span T
  - Example: “zdjęcie na kolumnach 2–5” → `data-col="2" data-span="4"`
  - Example: “na rzędzie 3” → `data-row="3"`

## Hero photo

- Photo removed on the dark with page (for now)

## Surface — dark

- Page background: **`#1a1a1a`** (near-black, not `#000`)
- Page / sound text: **white** (`#f5f5f5`)
- Flap cards: light **`#f2f0ec`** with dark glyphs (`--flap-ink`) so letters stay readable
- Blank out-klapki use the same light flap tone (not dark panels on dark bg)
- Soft grain via `soft-light`

## Naming — tytuł / opcje / wybór

| Name (PL) | What | Markup |
|-----------|------|--------|
| **tytuł** | `wild with frames` (link flap) | `.line` |
| **opcje** | `sound` · `interactive` · `story` | `.status-label` |
| **wybór** | `no`/`yes`/`who knows` under each option | `.status-answer` (`.rest` / `.hover`) |

Use these names in chat and notes when talking about spacing or copy.

## Opcje + wybór (status meta)

Exact same crossfade as the old sound yes/no: two stacked **wybór** answers, opacity + slight vertical drift + light blur ~420ms. Columns one after another (`--i` × `--status-stagger` ~320ms) — not all at once.

### Saved baseline (restore point)

- **Commit / CSS:** `d60676f` · `styles.css?v=status-receipt6`
- Clean receipt panel: no value rotate/translate; dots `1fr`; values right-aligned, column `calc(10ch + 0.8em)`
- Editorial-brutalist experiment reverted — current = this baseline

### Current layout

- Placement: under the **tytuł**, panel stretches hero stack (cols **5–8**) for layout
- Layout: three rows; padding 0; **tło** via `::before` mniejsze niż napisy (inset **7px** ze wszystkich stron)
- **Etykiety** (opcje): PT Mono 10px, uppercase, letter-spacing ~0.12em, `rgb(255 255 255 / 0.65)` (jak wartości)
- **Wartości** (wybór): PT Mono ~10px, `rgb(255 255 255 / 0.65)`; always **right-aligned**; prawa krawędź na luce kol. **6|7**
- Gap **tytuł → tabela**: ~40px; dots = `border-bottom: 1px dotted` ending before the value column
- Opcje always visible; wybór crossfades on link hover (do not touch that animation)
- Non-interactive (`.status-meta`); do not change link flap markup when editing this
- **On with** (`/`): rest **no** / **no** / **yes** → hover/focus (link reads **without**) **yes** / **yes** / **who knows**
- **On without** (`/without/`): rest **yes** / **yes** / **who knows** → hover/focus (link reads **with**) **no** / **no** / **yes**

## Typography

- **Tytuł** (`wild … frames`) + everything else (opcje / wybór / shout): **PT Mono**, fallback Courier New / Courier
- **Tytuł** on **with**: `wild with frames` (linked word = **with**)
  - Centered in hero stack (cols **5–8**)
  - Type size on `.line`: `clamp(14px, 1.05vw + 0.55rem, 16px)` (~14–16px)
  - Link size (smaller on purpose): ~13–15px clamp on `.without-link`
  - Split-flap tiles are near-square (`~1em × 1.05em`), not tall/vertical
  - No „u r here” cue (removed) — orientation is the tytuł link itself
  - Hover/focus on tytuł link plays `sound/flaps.mp3` (falling klapki) via `flap-sound.js` — do not edit locked `splitflap.js` for this; slight hover lag can be browser audio unlock (first gesture unlocks)
  - Flap SFX source: Freesound **CC0** — ngruber “Split Flap Display” [#261244](https://freesound.org/people/ngruber/sounds/261244/) (short klap-klap onset; stop on mouseleave in `flap-sound.js`)

## Story prose — sekcja 2 — FINAL LOCK (do not touch)

**2026-12-01 — Adelka: Section 2 is done/perfect. Lock it.**

Do **not** edit sec2 CSS / JS / timing / photos / sensory when working on later sections (3, 4, …). Isolate future work to `.dj-prose`, `.film-prose`, etc. Touch sec2 **only** if Adelka **explicitly** asks.

Frozen surface (without):
- Markup/CSS: `.story-prose`, `.story-prose-inner`, `.story-shot*` / `some`·`sun`·`elephant`, word-hit (`.story-prose .w` / `story-word-hit`)
- JS in `lamp.js`: story wrap/entrance, `STORY_ENTER_MS`, `openStoryShots`, sensory (`WALK_VOL` / `SMEAR_MS` / `SENSORY_GAP_MS` / `playSensoryBurst` / walk loop-during-burst / CSS `story-sensory-smear`)
- Assets: `some.png` / `sun.png` / `elephant.png` / `sound/dull-walking.mp3` (sensory walk)
- Cadence lock: **~5s read delay (locked — do not shorten near photos) → walk loop + smear (`SMEAR_MS`) → walk fade (`WALK_FADE_MS`) → ~30s quiet → burst** — loop + cadence are intentional
- **2026-12-03 — Adelka (sekcja 05 = this section): visual = sound, 1:1 (desktop).** Context: autism — dull stomping makes focus impossible, so the reader can't read while it lasts.
  - Smear lasts **exactly** as long as the stomping: starts when the audio actually plays, fades **with the audio volume**, ends the frame the sound stops. **No residual / „dochodzenie do siebie”** after the walk.
  - **Shake (drżenie) on every stomp** — stomp times measured from `dull-walking.mp3` (`WALK_STOMPS` in file time, follows loop + `playbackRate`). If the mp3 is replaced, re-measure `WALK_STOMPS` / `WALK_FILE_S`.
  - Driven per frame by `senseFrame` in `lamp.js` → CSS vars on `.story-prose` → `.is-smear-sync` rule on `.story-prose-inner`
  - **End = slow fade-out (not a cut):** `WALK_FADE_MS` ~4.5s, smoothstep curve; sound and smear fade together (Adelka 2026-12-03: „wolę żeby powoli się wyciszało”)
  - Phone (silent, `is-smear-lite`) unchanged — phone `without` is silent by design (`muteAllMobileAudio`)

## Story prose (only **without**, below hero) — reference

- Section `.story-prose` under hero — **do not modify the hero** when editing this
- Appears **after „Ok, so.”** (`lamp.js` → `revealStory`)
- Schema: same 12-col + `--side` as hero; meta `02` + `2:39 pm` / ticks / `small talk`; left hairline ticks; copy overlaps with photos
- Type like **Ok, so.** (PT Mono); sensory smear stays on **`.story-prose-inner` only** (do not retarget when editing layout)
- **Entrance:** punchy word hits (not soft slide); sec 3+ must not retune this
- Photos on the **right side** (cols 7–12): different sizes, **staggered** tops/bottoms (do not align); tall `some` + larger `sun` + smaller `elephant`; soft ghost-spread; captions `some┐` / `en route` / `elephant┐`

## DJ interview — sekcja 3 (only **without**, below story)

- Section `.dj-prose` under `.story-prose` — **do not modify the hero** / locked flap / **locked sec2**
- Unlock with story (`revealDj`); word `.w` stagger starts when the section enters the viewport (does not fight sensory on story)
- Dark surface `#1a1a1a` + PT Mono; **no cream scrapbook collage dump**
- Must-haves: overlapping **stamp/date cluster** behind soft large `title?`; **left vertical hairline tick stack**; rare soft blur on punch lines only (`dj-soft`); quiet struck fragment / ink smear accents
- Meta: GitHub-style **Languages** bar + CSS/JS/HTML % legend (dark + PT Mono) — real meta, not empty marks; % inventively tied (feel / loop / unnameable title)
- Copy: DJ job-interview monologue (interests / green sleeve / can't remember the title)

## Sec3 typewriter overprint — FINAL LOCK (do not touch)

**2026-12-02 — Adelka: lock the long-text typewriter overprint auto-settle as-is.**

Do **not** edit the sec3 typewriter overprint / auto-settle effect unless Adelka **explicitly** asks. Layout / grain / later sections / other page work must leave this alone.

Frozen surface:
- CSS: `.dj-overlap-stack` / `.dj-overlap-layer` / `.dj-prose.is-overlapping` / `.dj-prose.is-type-settled` / `@keyframes dj-type-settle` / `dj-body-clarify` (~14s settle, no click-dismiss)
- JS in `lamp.js`: typewriter stack build, `DJ_TYPE_SETTLE_MS` (14000), `is-overlapping` / `is-type-settling` / `is-type-settled` (and related class choreography)
- Behavior: dense stacked light-ink copies → slow auto-settle to clean column; **no click to dismiss**

## Film — removed (2026-12-03)

Adelka: the film section (`.film-prose`, `subenglish.mp4`) was a mistake → markup + video deleted on both pages. Leftover film code in `lamp.js` is null-guarded and inert.

## Sekcja „seven” — strona bierze czytelnika dosłownie (only **without**, after „one”)

**2026-12-03 — Adelka picked idea 2** (the page takes the reader literally; answers critique: effects always resolve, nothing stays unsettled).

- Files: `literal.js` + `literal.css` (additive; does not touch lamp.js / locked sec2 / sec3 / link). Markup `.literal-prose` before `</main>`
- Numbering: `seven` = next word alphabetically after `one` (sections go five / four / one …)
- Flow: reader clicks **“We should totally meet up!”** (her own line from 05, roles inverted) → page believes it: **Okay. When?** → `tomorrow, 5 pm` / `saturday, noon` / **“I’d love to, but I don’t have time right now.”**
- Page **remembers** (`localStorage` `wwf-meetup`) and later returns uninvited: fixed note **“Hey, so what about that meetup?”** — only answers are the two excuses from 05; never resolves. ~45s after an excuse (max 3 per visit, not while lit / not while the section is on screen), ~22s after returning on a later visit, or after the chosen slot has passed (`we said …`). Meta shows `asked ×N`
- Copy not from 05 (`your turn.`, `Okay. When?`, slots, `Okay. Later then.`, `Great. See you …`, `see you`, `2:41 pm`) = placeholders for Adelka to rewrite
- Test reset: `/without/?meetup=reset`

## Światło niżej na stronie (only **without**) — 2026-12-03

Adelka's idea 1 (+ refs: dark → white glow → dark; grainy light from a corner). Files `glow.js` + `glow.css`, additive, revealed together with „one”.

- **Pas światła** `.glow-band` (between „one” and „seven”, ~190vh): scrolling down it gets light again — soft white band with a dark „zatoka” hanging into it from the top; brightness = scroll position (`--glow`, full when the band is mid-screen), then dark again. Dark text appears only in full light. Copy `( light )` / `too bright to read. you read it anyway.` = placeholder for Adelka
- **Światło z rogu** `.glow-corner` (last before footer, ~130vh) — **2026-12-04 Adelka: hidden easter egg of the LIT state (HEY!)**: on desktop it exists only while `body.is-lit`; whoever scrolls down instead of switching the lamp off finds it at the very bottom after a long empty stretch; gone after light-off (`display:none`). Phone has no lamp → stays at the bottom as normal. grainy light from the bottom-right corner grows with scroll; tiny random number row, small caps lines (quotes from 05 / 04 / one), `EGO.` codes, embossed `WITHOUT` + live counter = time spent on the page, big white `+`. Soft mask top/bottom (no hard edge into the footer)
- Phone: same, one column; `+` above the title so they don't overlap
- **Powiększony tekst** (Adelka ref, 2026-12-03): giant blurred `too` / `bright` (`.glow-giant`, PT Mono bold ~30vw) cropped by the edges behind the small crisp copy; magnifies + sharpens a bit with `--glow`

## Photos — 2026-12-03

- Adelka's own photos: café through window, cat + birds, cat + lamp, **bike**. Refs (not hers, inspiration only for photo blur): overexposed runner, Muybridge horse echoes + echoed text, blurred silhouette, giant blurred letters
- **bike** (`bike.webp`) → section „seven”, cols 8–12, caption `see you┐` with faded text echo. Echo effect (Muybridge ref): 3 ghost copies (screen blend, masked to the rider only) slide out left with **scroll speed**, then settle back (`--echo`, `literal.js`)
- **Pieczątki z datami** (Adelka ref 2026-12-04: overlapping rubber date stamps over a giant blurred word) → `.glow-stamps` in the light band above `too bright`: a few old dates + **one stamp per excuse the reader gave** in „seven” (`st.excuses` in `wwf-meetup`, event `meetup-excuse`); double-struck, noisy ink mask, slight rotation
- **Para zdjęć + rozsypane litery** (Adelka loose ref: photo + a few words, not literal, our colours) → `.drift-pair` between „seven” and the corner light: `cafe.webp` (chairs up, cropped 3:4) + `cat-birds.webp` (cat outside the flock), same height; caption = reader's today + `closed`, `@ not now`. Letters of `not now` / `later` / `maybe` are scattered with horizontal trails and **assemble into words when the pair is mid-screen** (`--glow`, glow.js)
- Cat + lamp photo: still not placed

## Link mechanism — FINAL LOCK (do not touch)

**2026-11-16 — user: „zapisz to !! i nie ruszaj już tego pod żadnym pozorem”.**

Do **not** edit `splitflap.js`, `.without-link` / `.tile-*` / `.spin` / `.flip` / `.hinge` link rules in `styles.css`, or the link tile markup in `index.html`, unless the user **explicitly** asks to change the link animation. Layout / sound / other page work must leave this alone.

Video ref: https://www.youtube.com/watch?v=cI3jg1Jo650 — mechanism only.

### On **with** (`/` — current) — frozen

- Resting: **with** + **three visible out klapki** (blank light flaps)
- Hover reads **without**:
  - **with**: **rotateX(-360deg)** on own axis
  - **out**: klapki **blank → `o u t`** (stagger); after settle, letters are clean (no hinge / no strikethrough look)
- Underline fixed, a bit longer than “without”
- Link → `/without/`
- Leave `.status-meta` alone when changing the link flip unless asked

### On **without** (`/without/`)

- Resting: **without** (letters `o u t` clean — hinge hidden at rest via `.page-without`)
- Hover reads **with**:
  - **with** tiles: same **rotateX(-360deg)**
  - **out**: letters **`o u t` → blank** (same flip CSS; inverted `data-from` / `data-to`)
- Link → `/`
- Wybór inverted (see above)

## Lamp switch (only on **without**)

- Asset: **`lamp.png` only** (no lamp2 swap) — hangs from **top edge**, ~**column 3**
- Acts as a **light switch** on `/without/` (does **not** navigate between pages)
- Sways harder: **right→left in 2s**, back in 2s (full **4s**); creak on each side (~every 2s); **keeps swaying on hover/click**; no lamp2 image swap
- Sound (`sound/`):
  - `lamp-swaying.mp3` — loop on enter; keeps playing on hover; **volume falls with scroll**; **muted while lit (white)**
  - `lamp-switch.mp3` — plays on dark↔light (and back)
  - `hey.mp3` — plays (slowed) when **HEY!** pops on lit
  - may need first gesture if autoplay blocked
- State: `aria-pressed` + `body.is-lit` via `lamp.js`; lit uses hash `#lit` so browser **Back** returns to dark `/without/`, not to **with**
- Do not change the locked tytuł flap when editing the lamp

### Joke / sensory concept (autism experience)

Clicking the lamp **bursts light from the hero center** (`.light-flood` `clip-path` circle, `body.is-lit`) — not navigation. Hover does **not** flood.

- Lit ≈ sensory overload: soft **blurred circle from center** + natural halo (not a flat white wash); dark vignette edges stay; tytuł/opcje/guides fade
- Glow layers: `.light-flood-core` (brighter blur) + `.light-flood-halo` (wider soft poświata); scales out from mid-hero
- Lamp art stays **`lamp.png`**, visible and clickable (never under the wash)
- Flood has `pointer-events: none` so the second click always reaches the lamp
- On lit: **shout** once (EN), caps, **PT Mono** — **HEY!** then rest lines enter after it
  - Entrance: **pop small→large** + **fast smear/shadow trail**; then text **settles and stops** (no cycling)
  - Placement: **HEY** starts at mid **row 5**; stack leans right
  - `hey.mp3` (slowed) on HEY
  - After light off: shout **exits word-by-word** (fast reading pace) while apology enters the same way in parallel:
    *“I apologize, but when I’m working, a sudden change in my surroundings throws me off rhythm.”*
  - Apology placement: starts at **column 7**, row 5 (`data-col="7"`); stays on dark
  - Apology layout (ref): small type, short lines, open leading in-block, **larger gaps between stanza blocks**
  - Photo **`adelka.png`**: **col 8**, **rows 5→8**; apology text (**col 7**, wider span) **overlaps onto** the photo; enters from top with **uneven pixel-strip** reveal; box uses image **aspect-ratio** so dark **overlay** covers only the photo (no empty band below); caption under photo: **`its me┐`**
  - Story section starts **with „Ok, so.”** (not after it finishes) — same stagger entrance, just earlier
  - After apology: **lamp locks** — still sways + click sound, but **no return to lit**
  - Then **“Ok, so.”** at **col 5 / row 8**, same word-by-word reveal
  - Lamp stays above; sway audio muted on lit
- Tone: empathy for sensory overload / light+noise; site is about that experience

## Design climate — small elements (2026-12-01)

Inspirations: Swiss / editorial / quiet brutalism (studioYEZE-like blur, Tallinn studio grid, ++ orange accents, grainy photo + tiny meta, Pinterest boards of archive/folder layouts). **Adapt to our dark `#1a1a1a` + PT Mono** — not cream posters.

Vocabulary that fits *with/without* (for later, when a photo lands):
- **Tiny meta, not chrome:** timestamp / short label / one index mark — PT Mono ~9–10px, dim white (`rgb(255 255 255 / 0.35–0.55)`), never a card or pill
- **Hairline rules + dotted leaders** (we already use dots in opcje/wybór) — thin 1px lines, vertical type only if it stays quiet
- **Micro marks:** small `+` / crosshair / morse-like bar ticks as anchors, not decoration piles
- **Photo treatment:** grainy, slightly desaturated; **small or mid**, inset on the 12-col grid (cols, not full-bleed hero); text may **overlap** the image (like apology ↔ adelka)
- **Motion language:** horizontal smear / jitter on type (we have sensory chromatic) — keep bursts rare; silence between (≈30s) is part of the joke
- **Avoid from refs:** bright orange UI chrome, light paper backgrounds, folder-icon grids, brochure “LOVE” collage energy, floating badges

Photo for story section: user choosing later — place with `data-col` / `data-row`, keep hero untouched.

