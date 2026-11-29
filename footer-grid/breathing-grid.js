/*!
 * breathing-grid.js: a generative, slowly breathing grid of pastel cells.
 * No dependencies.
 *
 * Usage:
 *   <script src="breathing-grid.js"></script>
 *   <breathing-grid></breathing-grid>
 *
 * Attributes:
 *   height   any CSS height (default 25vh)
 *
 * Behaviour:
 *   - Recursive layout (columns in rows in columns…) built from the element's
 *     real proportions, so it adapts to phones and wide screens alike.
 *   - One tight hue family per layout; every cell a unique colour, with
 *     similar colours clustered together.
 *   - Cells move as a flock: a wandering focal point compresses nearby cells,
 *     a slow current sweeps swells through them, plus a faint individual drift.
 *   - Every 20–40 s a cell slowly splits in two or two neighbours merge.
 *   - Cursor: a soft lens swells the cell under the pointer; resting in a cell
 *     slowly expands it.
 *   - Click / Enter / Space regenerates layout and hue family.
 *   - Honours prefers-reduced-motion (static grid, click still regenerates).
 *   - Dark mode: follows the page (data-theme="dark" on <html>, or the system
 *     setting when no data-theme is set). In the dark the cells become deep,
 *     muted tones of the same hue family, and recolour live when it changes.
 */
(() => {
  "use strict";

  /* ---------- tuning ---------- */
  const CONFIG = {
    // layout
    maxDepth: 5,
    // flock
    focalShrink: 0.8, // how much cells compress near the focal point
    focalRadius: 1.3, // in grid-height units
    currentStrength: 0.4, // sweeping wave
    drift: 0.08, // individual wobble
    // cursor
    cursorStrength: 0.22, // swell per nesting level under the pointer
    cursorFalloff: 0.12, // reach past a cell's edge, fraction of grid height
    dwellGrowth: 1.5, // resting cell grows up to (1 + this)×
    dwellIn: 8, // seconds to full dwell growth
    dwellOut: 5, // seconds to shrink back
    // live evolution
    firstEvent: [8, 14], // seconds until the first split/merge
    eventEvery: [20, 40], // seconds between later ones
    lifeTime: 7, // seconds for a cell to grow in / fade out
    // regenerate: new cells push out of the seams and squish the old ones away
    invadeTotal: 2.2, // seconds from click until every cell has landed (all finish together)
    invadeWave: 0.6, // start delay between cells nearest and farthest from the click
    invadeJitter: 0.2, // extra random start delay per cell, so it feels organic
    // Each cell's speed is set so it finishes at invadeTotal: cells that start
    // later grow faster, and a new cell is full exactly when the old one is gone.
    // resize
    resizeThreshold: 0.2, // rebuild when aspect ratio changes by ~20%+
  };

  /* ---------- helpers ---------- */
  // flex-grow values are multiplied by this. If the flex-grow of the cells in
  // a box add up to less than 1, CSS leaves part of the box empty (a gap
  // flashes open). Scaling up keeps the proportions but never leaves a gap.
  const FLEX = 1000;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smoothstep = (x) => x * x * (3 - 2 * x);

  /* ---------- colour ----------
   * A colour is { h, k }: h = hue offset from the base (tight family),
   * k = intensity 0…1 (palest tint → deeper pastel).
   */
  const makePalette = () => ({ base: Math.random() * 360, spread: rand(6, 12) });

  // Light or dark, decided by the page (see isDark below).
  let dark = false;
  const isDark = () => {
    const t = document.documentElement.dataset.theme;
    if (t === "dark") return true;
    if (t === "light") return false;
    return !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  };

  // Final rgb() string, so uniqueness is checked on what the screen shows.
  // Light: pale pastels (96.5% → 77% lightness). Dark: deep, muted tones
  // (12% → 30% lightness) so the footer sits in the dark instead of glowing.
  function colorOf(p, { h, k }) {
    const hue = (((p.base + h) % 360) + 360) % 360;
    const l = dark ? (12 + k * 18) / 100 : (96.5 - k * 19.5) / 100;
    const s = dark ? (28 + k * 14) / 100 : (70 - k * 12) / 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const x = (n + hue / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(x - 3, 9 - x, 1))));
    };
    return `rgb(${f(0)}, ${f(8)}, ${f(4)})`;
  }

  // lines between cells: a touch lighter than the cells in light mode, darker in dark mode
  const hairlineOf = (p) => (dark ? `hsl(${p.base.toFixed(1)}, 18%, 7%)` : `hsl(${p.base.toFixed(1)}, 30%, 92%)`);

  const randomColor = (p) => ({ h: rand(-p.spread / 2, p.spread / 2), k: Math.random() });

  // Small but visible shift from a parent colour, so like colours cluster.
  function mutate(p, c) {
    if (Math.random() < 0.1) return randomColor(p);
    const dk = (Math.random() < 0.5 ? -1 : 1) * rand(0.05, 0.16);
    return {
      h: clamp(c.h + rand(-1.5, 1.5), -p.spread / 2, p.spread / 2),
      k: clamp(c.k + dk, 0, 1),
    };
  }

  // Pick a colour no other cell uses (near the cluster first, then anywhere).
  function claim(p, used, c) {
    let params = c;
    let css = colorOf(p, params);
    for (let i = 0; i < 200 && used.has(css); i++) {
      params = i < 30 ? mutate(p, c) : randomColor(p);
      css = colorOf(p, params);
    }
    used.add(css);
    return { css, params };
  }

  /* ---------- shared motion field ("flock") ---------- */
  function fieldAt(t, f, aspect) {
    return {
      fx: aspect / 2 + (aspect / 2) * 0.9 * Math.sin(t * 0.023 + f[0]) * Math.cos(t * 0.011 + f[1]),
      fy: 0.5 + 0.45 * Math.sin(t * 0.037 + f[2]),
      attract: 0.3 + 0.7 * Math.sin(t * 0.017 + f[3]), // mostly converge, sometimes scatter
      current: 0.5 + 0.5 * Math.sin(t * 0.013 + f[4]),
      dirX: Math.cos(t * 0.009 + f[5]),
      dirY: Math.sin(t * 0.009 + f[5]),
      wavePhase: t * 0.22 + f[6],
    };
  }

  function scaleFor(n, field, t) {
    const dx = n.cx - field.fx;
    const dy = n.cy - field.fy;
    const pull = Math.exp(-(dx * dx + dy * dy) / (2 * CONFIG.focalRadius ** 2));
    const focal = 1 - CONFIG.focalShrink * field.attract * pull;
    const along = n.cx * field.dirX + n.cy * field.dirY;
    const wave = 1 + CONFIG.currentStrength * field.current * Math.sin(along * 1.3 - field.wavePhase);
    const drift = 1 + CONFIG.drift * Math.sin(TAU * n.speed * t + n.phase);
    return Math.max(0.06, focal * wave * drift * n.hover);
  }

  /* ---------- styles ---------- */
  const STYLE = `
    :host { display: block; width: 100%; height: 25vh; }
    .wrap {
      position: relative; width: 100%; height: 100%; overflow: hidden;
      cursor: pointer; user-select: none; -webkit-user-select: none;
      -webkit-tap-highlight-color: transparent; outline: none; background: var(--bg, #fff);
    }
    .wrap:focus-visible::after {
      content: ""; position: absolute; inset: 0; pointer-events: none;
      box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.35);
    }
    .grid { position: absolute; inset: 0; transition: background-color 500ms ease; }
    .c { display: flex; min-width: 0; min-height: 0; flex: 1 1 0; }
    /* colour fade only while switching light/dark. New cells must get their
       colour instantly, or they start transparent and the dark gaps flash through. */
    .grid.recoloring .c { transition: background-color 600ms ease; }
    .c.box { gap: 1px; }
    .c.root { width: 100%; height: 100%; flex: none; }
  `;

  /* ---------- element ---------- */
  class BreathingGrid extends HTMLElement {
    static get observedAttributes() {
      return ["height"];
    }

    constructor() {
      super();
      const shadow = this.attachShadow({ mode: "open" });
      shadow.innerHTML = `<style>${STYLE}</style>
        <div class="wrap" role="button" tabindex="0"
             aria-label="Generative pattern. Click to regenerate."></div>`;
      this.wrap = shadow.querySelector(".wrap");
      this.state = null;
      this.t = 0;
      this.nextId = 0;
      this.cursor = { x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 };
      this.reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      this.tick = this.tick.bind(this);
      this.onClick = (e) => this.regenerate({ x: e.clientX, y: e.clientY });
      this.onKey = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.regenerate();
        }
      };
      this.onMove = (e) => {
        const r = this.wrap.getBoundingClientRect();
        const c = this.cursor;
        c.tx = e.clientX - r.left;
        c.ty = e.clientY - r.top;
        if (!c.active && c.strength < 0.01) {
          c.x = c.tx; // start at the pointer rather than gliding in
          c.y = c.ty;
        }
        c.active = true;
      };
      this.onLeave = () => (this.cursor.active = false);
      this.onUp = (e) => {
        if (e.pointerType !== "mouse") this.cursor.active = false; // touch lifted
      };
    }

    attributeChangedCallback() {
      this.style.height = this.getAttribute("height") || "";
    }

    connectedCallback() {
      dark = isDark();
      // Recolour when the page switches between light and dark.
      this.onTheme = () => {
        const next = isDark();
        if (this.themeApplied === next) return;
        dark = next;
        this.recolor();
      };
      this.themeObserver = new MutationObserver(this.onTheme);
      this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      this.themeMq = window.matchMedia?.("(prefers-color-scheme: dark)");
      this.themeMq?.addEventListener("change", this.onTheme);

      this.wrap.addEventListener("click", this.onClick);
      this.wrap.addEventListener("keydown", this.onKey);
      this.wrap.addEventListener("pointermove", this.onMove);
      this.wrap.addEventListener("pointerleave", this.onLeave);
      this.wrap.addEventListener("pointerup", this.onUp);
      this.wrap.addEventListener("pointercancel", this.onLeave);

      // Build once the element has a size, and rebuild when its shape changes
      // a lot (rotate a phone, resize a window) so cells never get squished.
      this.ro = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (!width || !height) return;
        const aspect = width / height;
        if (!this.state) return this.build(false, aspect);
        if (Math.abs(Math.log(aspect / this.state.aspect)) > CONFIG.resizeThreshold) {
          clearTimeout(this.resizeTimer);
          this.resizeTimer = setTimeout(() => this.build(true, aspect), 300);
        }
      });
      this.ro.observe(this);

      if (!this.reduceMotion) {
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick);
      }
    }

    disconnectedCallback() {
      this.themeObserver?.disconnect();
      this.themeMq?.removeEventListener("change", this.onTheme);
      cancelAnimationFrame(this.raf);
      clearTimeout(this.resizeTimer);
      this.ro?.disconnect();
      this.wrap.removeEventListener("click", this.onClick);
      this.wrap.removeEventListener("keydown", this.onKey);
      this.wrap.removeEventListener("pointermove", this.onMove);
      this.wrap.removeEventListener("pointerleave", this.onLeave);
      this.wrap.removeEventListener("pointerup", this.onUp);
      this.wrap.removeEventListener("pointercancel", this.onLeave);
    }

    /* ----- theme ----- */
    // Same cells, same hue family, same intensities: just re-render each
    // colour for the current theme.
    recolor() {
      this.themeApplied = dark;
      const s = this.state;
      if (!s) return;
      s.used = new Set();
      const walk = (n) => {
        if (n.children) return n.children.forEach(walk);
        if (!n.params) return;
        n.color = colorOf(s.palette, n.params);
        s.used.add(n.color);
        n.el.style.background = n.color;
      };
      s.grid.classList.add("recoloring");
      walk(s.root);
      s.grid.style.background = hairlineOf(s.palette);
      clearTimeout(this.recolorTimer);
      this.recolorTimer = setTimeout(() => s.grid.classList.remove("recoloring"), 650);
    }

    /* ----- nodes ----- */
    makeNode(parent, cx, cy, before) {
      const el = document.createElement("div");
      el.className = "c";
      if (parent) parent.el.insertBefore(el, before || null);
      return {
        id: this.nextId++, el, parent, cx, cy,
        depth: parent ? parent.depth + 1 : 0,
        children: null, color: null, params: null,
        weight: 1, speed: 1 / rand(40, 80), phase: rand(0, TAU),
        hover: 1, dwell: 0,
        // life 0…1 scales the cell's size; it eases toward lifeTarget after
        // lifeDelay seconds, taking lifeDur seconds (0 = CONFIG.lifeTime)
        life: 1, lifeTarget: 1, lifeDelay: 0, lifeDur: 0,
      };
    }

    setLeafColor(node, { css, params }) {
      node.color = css;
      node.params = params;
      node.el.style.background = css;
    }

    /* ----- layout ----- */
    // Fresh layout, shown immediately (first load, big resizes, reduced motion).
    build(keepPalette, aspect) {
      const W = this.wrap.getBoundingClientRect();
      if (!aspect) aspect = W.width && W.height ? W.width / W.height : 6;
      const palette = keepPalette && this.state ? this.state.palette : makePalette();
      const used = new Set();
      const animated = [];

      // x, y, w, h in grid-height units: the root is aspect × 1, so a phone
      // footer (~1.8:1) gets fewer, chunkier cells than a desktop one (~6:1).
      const grow = (x, y, w, h, depth, color, parent) => {
        const node = this.makeNode(parent, x + w / 2, y + h / 2);
        const leaf =
          depth >= CONFIG.maxDepth ||
          (w < 0.3 && h < 0.4) ||
          (depth >= 2 && Math.random() < depth * 0.1);
        if (leaf) {
          this.setLeafColor(node, claim(palette, used, color));
          return node;
        }
        const ratio = w / h;
        const pRow = h < 0.35 ? 1 : w < 0.3 ? 0 : ratio > 1.3 ? 0.85 : ratio < 0.6 ? 0.2 : 0.6;
        const row = Math.random() < pRow;
        node.el.style.flexDirection = row ? "row" : "column";
        node.el.classList.add("box");

        const k = randInt(2, row ? 5 : 3);
        const weights = Array.from({ length: k }, () =>
          Math.random() < 0.15 ? rand(2.5, 5) : rand(0.3, 2)
        );
        const total = weights.reduce((a, b) => a + b, 0);
        let offset = 0;
        node.children = weights.map((wt) => {
          const frac = wt / total;
          const child = grow(
            row ? x + w * offset : x,
            row ? y : y + h * offset,
            row ? w * frac : w,
            row ? h : h * frac,
            depth + 1,
            mutate(palette, color),
            node
          );
          offset += frac;
          child.weight = wt;
          child.el.style.flexGrow = wt * FLEX;
          animated.push(child);
          return child;
        });
        return node;
      };

      const root = grow(0, 0, aspect, 1, 0, randomColor(palette), null);
      root.el.classList.add("root");

      const grid = document.createElement("div");
      grid.className = "grid";
      grid.appendChild(root.el);
      grid.style.background = hairlineOf(palette);
      this.state?.grid.remove();
      this.wrap.appendChild(grid);

      this.themeApplied = dark;
      this.state = {
        palette, used, animated, root, aspect, grid,
        pendingCollapse: new Set(),
        flock: this.state?.flock || Array.from({ length: 8 }, () => rand(0, TAU)),
        leafTarget: animated.filter((n) => !n.children).length || 1,
        nextEvent: this.t + rand(...CONFIG.firstEvent),
      };
    }

    /* ----- regenerate: grow out of the seams -----
     * New cells (new hue family) are born at the seams of the existing cells
     * and grow, squishing each old cell until it is gone. Each old cell is
     * invaded in one of two ways, so the squeeze comes from every angle:
     *   - along its row/column: new cells appear beside it in its parent;
     *   - across it: the cell splits the other way and new cells appear on
     *     its other sides.
     * The click point sets the order: cells near it go first.
     */
    regenerate(origin) {
      if (!this.state || this.reduceMotion) return this.build(false);
      const W = this.wrap.getBoundingClientRect();
      const o = origin || { x: W.left + W.width / 2, y: W.top + W.height / 2 };
      // Clicking again mid-transition would invade cells that are still growing
      // in, leaving boxes with nothing in them (gaps). Queue one instead.
      if (this.t < (this.state.invadingUntil || 0)) { this.queued = o; return; }
      this.invade(o);
    }

    invade(origin) {
      const s = this.state;
      const palette = makePalette();
      const used = new Set();
      const old = s.animated.filter((n) => !n.children && n.lifeTarget === 1);
      if (!old.length) return this.build(false);

      // How many cells the new layout should end up with (similar to a fresh
      // layout at this aspect), spread across the old cells.
      const target = Math.max(12, Math.round(rand(6, 16) * s.aspect));
      const ratio = target / old.length;
      const count = new Map(
        old.map((n) => [n, Math.min(4, Math.floor(ratio) + (Math.random() < ratio % 1 ? 1 : 0))])
      );
      // Never leave a box with nothing growing in it (it would show a gap).
      for (const n of old) {
        const sibs = n.parent.children.filter((c) => !c.children);
        if (sibs.length === n.parent.children.length && sibs.every((c) => !count.get(c))) count.set(n, 1);
      }

      // Colour clusters follow the existing boxes, so like colours stay grouped.
      const seeds = new Map();
      const seedOf = (box) => {
        if (!seeds.has(box)) seeds.set(box, box.parent ? mutate(palette, seedOf(box.parent)) : randomColor(palette));
        return seeds.get(box);
      };

      const info = old.map((n) => {
        const r = n.el.getBoundingClientRect();
        return { n, r, d: Math.hypot(r.left + r.width / 2 - origin.x, r.top + r.height / 2 - origin.y) };
      });
      const far = Math.max(1, ...info.map((i) => i.d));

      const born = (parent, before, delay, weight, n) => {
        const b = this.makeNode(parent, n.cx, n.cy, before);
        this.setLeafColor(b, claim(palette, used, mutate(palette, seedOf(n.parent))));
        b.weight = weight;
        b.life = 0;
        b.lifeDelay = delay;
        b.lifeDur = CONFIG.invadeTotal - delay; // finish with everyone else
        b.el.style.flexGrow = 0;
        s.animated.push(b);
        return b;
      };

      for (const { n, r, d } of info) {
        const delay = (d / far) * CONFIG.invadeWave + rand(0, CONFIG.invadeJitter);
        const k = count.get(n);
        let victim = n;

        if (k && n.depth < CONFIG.maxDepth + 2 && Math.random() < 0.5) {
          // across: the cell becomes a box running the other way; its old
          // colour moves into a child that gets squished from the new sides.
          const parentRow = n.parent.el.style.flexDirection !== "column";
          victim = this.makeNode(n, n.cx, n.cy);
          this.setLeafColor(victim, { css: n.color, params: n.params });
          n.el.style.background = "";
          n.el.style.flexDirection = parentRow ? "column" : "row";
          n.el.classList.add("box");
          n.color = n.params = null;
          n.dwell = 0;
          n.children = [victim];
          s.animated.push(victim);
          for (let i = 0; i < k; i++) {
            const before = Math.random() < 0.5 ? victim.el : null;
            const b = born(n, before, delay, rand(0.4, 1.6), n);
            n.children.splice(n.children.indexOf(victim) + (before ? 0 : 1), 0, b);
          }
        } else if (k) {
          // along: new cells appear in the parent right beside the cell.
          const kids = n.parent.children;
          for (let i = 0; i < k; i++) {
            const after = Math.random() < 0.5;
            const before = after ? n.el.nextSibling : n.el;
            const b = born(n.parent, before, delay, (n.weight * rand(0.5, 1.5)) / k, n);
            kids.splice(kids.indexOf(n) + (after ? 1 : 0), 0, b);
          }
        }
        victim.lifeTarget = 0;
        victim.lifeDelay = delay;
        victim.lifeDur = CONFIG.invadeTotal - delay; // gone exactly as its invaders land
      }

      s.palette = palette;
      s.used = used;
      s.leafTarget = target;
      // the faint lines between cells shift colour across the whole transition
      s.grid.style.transition = `background-color ${CONFIG.invadeTotal}s linear`;
      s.grid.style.background = hairlineOf(palette);
      s.nextEvent = this.t + CONFIG.invadeTotal + rand(...CONFIG.firstEvent);
      s.invadingUntil = this.t + CONFIG.invadeTotal + 0.05;
    }

    /* ----- live evolution: split / merge ----- */
    evolve() {
      const s = this.state;
      const settled = (n) => n.life === 1 && n.lifeTarget === 1;
      const leaves = s.animated.filter((n) => !n.children && settled(n));
      // Drift back toward the original cell count so it never runs away.
      const pSplit = clamp(0.5 + ((s.leafTarget - leaves.length) / s.leafTarget) * 2, 0.15, 0.85);
      const merges = [s.root, ...s.animated].filter(
        (n) =>
          n.children &&
          n.children.length >= 2 &&
          (n !== s.root || n.children.length > 2) &&
          n.children.every((c) => !c.children && settled(c))
      );
      if (Math.random() < pSplit || !merges.length) this.split(leaves);
      else this.merge(merges[randInt(0, merges.length - 1)]);
    }

    split(leaves) {
      // Favour bigger cells so splits stay visible and slivers don't multiply.
      const sized = leaves
        .map((n) => ({ n, r: n.el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 28 || r.height > 28);
      if (!sized.length) return;
      const total = sized.reduce((a, { r }) => a + r.width * r.height, 0);
      let pick = Math.random() * total;
      const { n, r } = sized.find(({ r }) => (pick -= r.width * r.height) <= 0) || sized[0];

      const s = this.state;
      const row = r.width > r.height * 0.8; // vertical bars favoured
      const keep = this.makeNode(n, n.cx, n.cy);
      this.setLeafColor(keep, { css: n.color, params: n.params }); // same colour, same claim
      keep.weight = 1;
      const born = this.makeNode(n, n.cx, n.cy, Math.random() < 0.5 ? keep.el : null);
      this.setLeafColor(born, claim(s.palette, s.used, mutate(s.palette, n.params)));
      born.weight = rand(0.5, 1.2);
      born.life = 0; // grows in from nothing
      born.el.style.flexGrow = 0;

      n.el.style.background = "";
      n.el.style.flexDirection = row ? "row" : "column";
      n.el.classList.add("box");
      n.color = n.params = null;
      n.dwell = 0;
      n.children = born.el.nextSibling === keep.el ? [born, keep] : [keep, born];
      s.animated.push(keep, born);
    }

    merge(parent) {
      const victim = parent.children[randInt(0, parent.children.length - 1)];
      victim.lifeTarget = 0; // shrinks away; removed in tick when gone
    }

    remove(n) {
      const s = this.state;
      n.el.remove();
      const i = s.animated.indexOf(n);
      if (i >= 0) s.animated.splice(i, 1);
      if (n.color) s.used.delete(n.color);
      const p = n.parent;
      p.children = p.children.filter((c) => c !== n);
      s.pendingCollapse.add(p);
    }

    // Tidy boxes once their cells have settled: a box holding one plain cell
    // becomes that cell (looks identical); an empty box is removed.
    tidy() {
      const s = this.state;
      for (const p of s.pendingCollapse) {
        if (!p.children) {
          s.pendingCollapse.delete(p);
        } else if (!p.children.length) {
          s.pendingCollapse.delete(p);
          if (p !== s.root) this.remove(p);
        } else if (p.children.length > 1) {
          s.pendingCollapse.delete(p);
        } else {
          const only = p.children[0];
          if (only.children || only.life !== 1 || only.lifeTarget !== 1) continue; // wait
          s.pendingCollapse.delete(p);
          only.el.remove();
          s.animated.splice(s.animated.indexOf(only), 1);
          p.children = null;
          p.el.classList.remove("box");
          p.color = only.color;
          p.params = only.params;
          p.el.style.background = only.color;
          p.dwell = only.dwell;
        }
      }
    }

    /* ----- animation loop ----- */
    tick(now) {
      const dt = Math.min(0.1, (now - this.last) / 1000); // capped for background tabs
      this.last = now;
      this.t += dt;
      const t = this.t;
      const s = this.state;

      if (s) {
        const field = fieldAt(t, s.flock, s.aspect);
        const c = this.cursor;
        c.x += (c.tx - c.x) * 0.05;
        c.y += (c.ty - c.y) * 0.05;
        c.strength += ((c.active ? 1 : 0) - c.strength) * 0.025;

        // Cursor lens + dwell, from where cells are on screen right now.
        // All rects are read before any writes: one layout per frame, and
        // only while the pointer is (or was just) over the grid.
        if (c.strength > 0.001) {
          const R = this.wrap.getBoundingClientRect();
          const reach = CONFIG.cursorFalloff * R.height;
          const px = R.left + c.x;
          const py = R.top + c.y;
          for (const n of s.animated) {
            const b = n.el.getBoundingClientRect();
            const hx = Math.max(b.left - px, 0, px - b.right);
            const hy = Math.max(b.top - py, 0, py - b.bottom);
            let target = 1 + CONFIG.cursorStrength * c.strength * Math.exp(-(hx * hx + hy * hy) / (2 * reach * reach));
            if (!n.children) {
              const inside = c.active && hx === 0 && hy === 0;
              n.dwell = clamp(n.dwell + (inside ? dt / CONFIG.dwellIn : -dt / CONFIG.dwellOut), 0, 1);
              target *= 1 + CONFIG.dwellGrowth * smoothstep(n.dwell);
            }
            n.hover += (target - n.hover) * 0.06;
          }
        } else {
          for (const n of s.animated) {
            if (n.dwell) n.dwell = Math.max(0, n.dwell - dt / CONFIG.dwellOut);
            n.hover += (1 + CONFIG.dwellGrowth * smoothstep(n.dwell) - n.hover) * 0.06;
          }
        }

        const dead = [];
        for (const n of s.animated) {
          if (n.life !== n.lifeTarget) {
            if (n.lifeDelay > 0) {
              n.lifeDelay -= dt;
            } else {
              const dur = n.lifeDur || CONFIG.lifeTime;
              n.life = clamp(n.life + Math.sign(n.lifeTarget - n.life) * (dt / dur), 0, 1);
              if (n.life === n.lifeTarget) n.lifeDur = 0; // later changes use the default pace
              if (n.life === 0) dead.push(n);
            }
          }
          n.grow = FLEX * n.weight * scaleFor(n, field, t) * smoothstep(n.life);
          n.el.style.flexGrow = n.grow;
        }
        // Safety net: if a box's cells add up to less than 1, CSS leaves part
        // of the box empty and the background shows as a gap. Rescale them.
        for (const p of [s.root, ...s.animated]) {
          if (!p.children || !p.children.length) continue;
          let sum = 0;
          for (const c of p.children) sum += c.grow || 0;
          if (sum >= 1) continue;
          for (const c of p.children) c.el.style.flexGrow = sum > 0 ? (c.grow || 0) / sum : 1 / p.children.length;
        }
        dead.forEach((n) => this.remove(n));
        if (s.pendingCollapse.size) this.tidy();

        if (this.queued && t >= (s.invadingUntil || 0)) {
          const o = this.queued;
          this.queued = null;
          this.invade(o);
        }

        if (t >= s.nextEvent) {
          this.evolve();
          s.nextEvent = t + rand(...CONFIG.eventEvery);
        }
      }
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  if (!customElements.get("breathing-grid")) customElements.define("breathing-grid", BreathingGrid);
})();
