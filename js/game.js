// Núng Nính — gameplay engine for the M04 screen (8×8 tray, 3 pieces per turn, line bursts, goals, boosters).
"use strict";

const N = 8;
const DRAG_LIFT = 86;                            // piece floats above the finger while dragging (touch)
// Board geometry in stage px. phone = Figma frame 390×844; wide = computer layout (see UI.init / play.css).
const LY = { cell: 43, blk: 42, off: 8, bx: 23, by: 204, trayBlk: 26, trayStep: 27, slots: [[75, 636], [195, 636], [315, 636]], k: 1 };
function setLayout(ui) {
  if (ui.W > 390) {
    const { cx, rc } = ui.layout, bl = cx - 276;                     // board 552×552 centred, top 146
    Object.assign(LY, { cell: 66, blk: 64, off: 13, bx: bl + 13, by: 159, trayBlk: 32, trayStep: 33,
      slots: [[rc, 238], [rc, 422], [rc, 606]], k: 66 / 43 });
  } else Object.assign(LY, { cell: 43, blk: 42, off: 8, bx: 23, by: 204, trayBlk: 26, trayStep: 27, slots: [[75, 636], [195, 636], [315, 636]], k: 1 });
}

const cellX = c => LY.bx + LY.cell * c;
const cellY = r => LY.by + LY.cell * r;
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const Game = {
  el: {}, level: null, grid: null, cellEls: null, tray: [], goals: [], score: 0,
  busy: false, paused: false, aiming: null, drag: null, over: false, rng: Math.random, hintTimer: null,
  cb: { onWin() {}, onStuck() {}, onBoosterEmpty() {}, onBoosterIntro() { return false; } },

  init(cb) {
    Object.assign(this.cb, cb);
    const $ = id => document.getElementById(id);
    this.el = {
      screen: $("scr-play"), cells: $("play-cells"), blocks: $("play-blocks"), ghost: $("play-ghost"),
      pieces: $("play-pieces"), fx: $("play-fx"), hint: $("play-hint"), aim: $("play-aim"),
      nung: document.querySelector("#scr-play .play-nung"),
      starFill: document.querySelector('#scr-play [data-bind="star-fill"]'),
      score: document.querySelector('#scr-play [data-bind="score"]'),
      praise: document.querySelector('#scr-play [data-bind="praise"]'),
      plus: document.querySelector('#scr-play [data-bind="plus"]'),
    };
    setLayout(UI);
    this.renderCells();
    document.addEventListener("layout", () => this.relayout());
    this.el.pieces.addEventListener("pointerdown", e => this.onPieceDown(e));
    this.el.screen.addEventListener("pointerdown", e => this.onBoardTap(e));
    window.addEventListener("pointermove", e => this.onMove(e), { passive: false });
    window.addEventListener("pointerup", e => this.onUp(e));
    window.addEventListener("pointercancel", e => this.onUp(e));
  },

  // ---------- level setup ----------
  start(n) {
    const L = getLevel(n);
    this.level = L; this.over = false; this.busy = false; this.paused = false; this.aiming = null;
    this.rng = mulberry32(Date.now() & 0xffff);
    this.score = L.startScore || 0;
    this.grid = Array.from({ length: N }, () => Array(N).fill(null));
    (L.board || []).forEach((row, r) => [...row].forEach((ch, c) => { if (CHAR_FLAVOR[ch]) this.grid[r][c] = CHAR_FLAVOR[ch]; }));
    this.goals = Object.entries(L.goals).map(([f, count]) => ({ f, need: count, left: count }));
    this.renderBoard();
    this.renderGoals();
    this.setNung("idle");
    UI.bind("play-level", `Màn ${n}`);
    this.updateScore(true);
    this.renderBoosters();
    this.el.ghost.innerHTML = "";
    this.tray = L.tray ? L.tray.map(([s, f]) => ({ shape: SHAPE_BY_ID[s], f })) : this.makeTray();
    this.renderTray(true);
    this.setAiming(null);
    clearTimeout(this.hintTimer);
    this.el.hint.hidden = true;
    if (!Store.s.seen.firstDrop) this.hintTimer = setTimeout(() => this.showHint(), 900);
  },

  // ---------- rendering ----------
  renderCells() { // board background cells (checker opacity as in Figma)
    let html = "";
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++)
      html += `<i class="${(r + c) % 2 === 0 ? "is-light" : ""}" style="left:${LY.off + LY.cell * c}px;top:${LY.off + LY.cell * r}px;width:${LY.blk}px;height:${LY.blk}px"></i>`;
    this.el.cells.innerHTML = html;
  },
  relayout() {
    setLayout(UI);
    this.renderCells();
    if (!this.level) return;
    if (this.drag) { this.drag.el.remove(); this.drag = null; }
    this.drawGhost(null);
    this.renderBoard();
    this.renderTray(false);
    if (!this.el.hint.hidden) { this.hideHint(); this.showHint(); }
  },
  goalIcon(i) { // centre of the goal icon in stage px (the HUD moves between layouts)
    const r = document.querySelector(`#scr-play .play-goal[data-goal="${i}"] .play-goal__img`).getBoundingClientRect();
    const [x, y] = this.toStage({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
    return [x, y];
  },
  blockEl(f, x, y, size = LY.blk) {
    const d = document.createElement("div");
    d.className = "blk";
    d.dataset.f = f;
    d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    d.innerHTML = `<img src="${FLAVORS[f].img}" alt="">`;
    return d;
  },
  renderBoard() {
    this.el.blocks.innerHTML = "";
    this.cellEls = Array.from({ length: N }, () => Array(N).fill(null));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const f = this.grid[r][c];
      if (f) { const b = this.blockEl(f, cellX(c), cellY(r)); this.el.blocks.appendChild(b); this.cellEls[r][c] = b; }
    }
  },
  renderGoals() {
    const slots = document.querySelectorAll("#scr-play .play-goal");
    slots.forEach((slot, i) => {
      const g = this.goals[i];
      slot.hidden = !g;
      if (!g) return;
      slot.querySelector(".play-goal__img").src = FLAVORS[g.f].img;
      slot.querySelector(".play-goal__count").textContent = g.left;
      slot.classList.toggle("is-done", g.left <= 0);
    });
  },
  renderBoosters() {
    for (const k of ["spoon", "blender", "swap"]) {
      const n = Store.s.boosters[k] || 0;
      UI.bind(`boost-${k}`, n);
      document.querySelector(`#scr-play [data-booster="${k}"]`).classList.toggle("is-empty", n <= 0);
    }
  },
  pieceBox(shape) {
    const rows = 1 + Math.max(...shape.cells.map(p => p[0])), cols = 1 + Math.max(...shape.cells.map(p => p[1]));
    return { rows, cols };
  },
  renderTray(enter) {
    this.el.pieces.innerHTML = "";
    this.tray.forEach((p, i) => {
      if (!p) return;
      const { rows, cols } = this.pieceBox(p.shape);
      const w = cols * LY.trayStep - 1, h = rows * LY.trayStep - 1;
      const [cx, cy] = LY.slots[i];
      const d = document.createElement("div");
      d.className = "piece" + (enter ? " is-enter" : "");
      d.style.cssText = `left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;animation-delay:${i * 60}ms`;
      d.dataset.i = i;
      d.innerHTML = `<div class="piece__hit"></div>`;
      p.shape.cells.forEach(([r, c]) => d.appendChild(this.blockEl(p.f, c * LY.trayStep, r * LY.trayStep, LY.trayBlk)));
      this.el.pieces.appendChild(d);
    });
    this.markDeadPieces();
  },
  markDeadPieces() {
    this.el.pieces.querySelectorAll(".piece").forEach(d => {
      const p = this.tray[+d.dataset.i];
      d.classList.toggle("is-dead", !!p && !this.canFitAnywhere(p.shape));
    });
  },
  setNung(mood, ms) {
    this.el.nung.dataset.mood = mood;
    clearTimeout(this._nungT);
    if (ms) this._nungT = setTimeout(() => { if (!this.over) this.el.nung.dataset.mood = "idle"; }, ms);
  },
  updateScore(instant) {
    this.el.score.textContent = fmt(this.score);
    if (!instant) { this.el.score.classList.add("is-bump"); setTimeout(() => this.el.score.classList.remove("is-bump"), 160); }
    const [s1, s2, s3] = this.level.stars, sc = this.score;
    // star icons sit at 40.8% / 71.8% / 99% of the 174px bar
    let frac;
    if (sc < s1) frac = 0.408 * sc / s1;
    else if (sc < s2) frac = 0.408 + (0.718 - 0.408) * (sc - s1) / (s2 - s1);
    else frac = Math.min(1, 0.718 + (0.99 - 0.718) * (sc - s2) / (s3 - s2));
    this.el.starFill.style.width = (174 * frac).toFixed(1) + "px";
    const stars = this.starsFor(sc);
    document.querySelectorAll("#scr-play .play-star").forEach(s => {
      const on = +s.dataset.star <= stars;
      if (on && !s.classList.contains("is-on") && !instant) Sound.sfx.star(+s.dataset.star - 1);
      s.classList.toggle("is-on", on);
    });
  },
  starsFor(sc) { const [a, b, c] = this.level.stars; return sc >= c ? 3 : sc >= b ? 2 : sc >= a ? 1 : 0; },

  // ---------- rules ----------
  fits(shape, r0, c0, grid = this.grid) {
    return shape.cells.every(([r, c]) => { const R = r0 + r, C = c0 + c; return R >= 0 && R < N && C >= 0 && C < N && !grid[R][C]; });
  },
  canFitAnywhere(shape, grid = this.grid) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (this.fits(shape, r, c, grid)) return true;
    return false;
  },
  fullLines(grid = this.grid) {
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      if (grid[i].every(Boolean)) rows.push(i);
      if (grid.every(row => row[i])) cols.push(i);
    }
    return { rows, cols };
  },
  goalFlavors() { return this.goals.filter(g => g.left > 0 && g.f !== "ice").map(g => g.f); },

  pickShape(small) {
    const pool = small ? SHAPES.filter(s => s.cells.length <= 3) : SHAPES;
    const total = pool.reduce((a, s) => a + s.w, 0);
    let x = this.rng() * total;
    for (const s of pool) { x -= s.w; if (x <= 0) return s; }
    return pool[0];
  },
  pickFlavor() {
    const want = this.goalFlavors();
    if (want.length && this.rng() < 0.55) return want[Math.floor(this.rng() * want.length)];
    return PLAY_FLAVORS[Math.floor(this.rng() * PLAY_FLAVORS.length)];
  },
  makeTray() {
    const filled = this.grid.flat().filter(Boolean).length;
    for (let attempt = 0; attempt < 30; attempt++) {
      const small = filled > 40 && attempt > 5;
      const tray = [0, 1, 2].map(() => ({ shape: this.pickShape(small && this.rng() < 0.7), f: this.pickFlavor() }));
      if (tray.some(p => this.canFitAnywhere(p.shape))) return tray;
    }
    return [0, 1, 2].map(() => ({ shape: SHAPE_BY_ID["1"], f: this.pickFlavor() }));
  },

  // ---------- drag & drop (FR-01) ----------
  toStage(e) {
    const r = UI.stage.getBoundingClientRect(), s = r.width / UI.W;
    return [(e.clientX - r.left) / s, (e.clientY - r.top) / s];
  },
  onPieceDown(e) {
    if (this.busy || this.paused || this.over || this.aiming || this.drag) return;
    const pd = e.target.closest(".piece");
    if (!pd) return;
    const i = +pd.dataset.i, p = this.tray[i];
    if (!p) return;
    e.preventDefault();
    Sound.unlock(); Sound.sfx.pick();
    this.hideHint();
    const { rows, cols } = this.pieceBox(p.shape);
    const w = cols * LY.cell - 1, h = rows * LY.cell - 1;
    const d = document.createElement("div");
    d.className = "drag-piece";
    d.style.cssText = `width:${w}px;height:${h}px`;
    p.shape.cells.forEach(([r, c]) => d.appendChild(this.blockEl(p.f, c * LY.cell, r * LY.cell)));
    this.el.screen.appendChild(d);
    pd.style.visibility = "hidden";
    const [x, y] = this.toStage(e);
    this.drag = { i, p, el: d, src: pd, w, h, pointer: e.pointerId, target: null, mouse: e.pointerType === "mouse" };
    this.moveDrag(x, y);
  },
  moveDrag(x, y) {
    const d = this.drag;
    // a finger hides the piece, so lift it above; a mouse holds it by its centre
    const lift = d.mouse ? 0 : Math.min(DRAG_LIFT, d.h / 2 + 40) + 20;
    const left = x - d.w / 2, top = y - d.h / 2 - lift;
    d.el.style.left = left + "px"; d.el.style.top = top + "px";
    const c0 = Math.round((left - LY.bx) / LY.cell), r0 = Math.round((top - LY.by) / LY.cell);
    const ok = this.fits(d.p.shape, r0, c0);
    const key = ok ? `${r0},${c0}` : null;
    if (key === (d.target && d.target.key)) return;
    d.target = ok ? { r0, c0, key } : null;
    this.drawGhost(ok ? d.p.shape : null, r0, c0);
  },
  drawGhost(shape, r0, c0) {
    this.el.ghost.innerHTML = "";
    this.el.blocks.querySelectorAll(".is-preview").forEach(b => b.classList.remove("is-preview", "is-glow"));
    if (!shape) return;
    const g = this.grid.map(r => r.slice());
    shape.cells.forEach(([r, c]) => { g[r0 + r][c0 + c] = "x"; });
    const { rows, cols } = this.fullLines(g);
    const lineSet = new Set();
    rows.forEach(r => { for (let c = 0; c < N; c++) lineSet.add(r * N + c); });
    cols.forEach(c => { for (let r = 0; r < N; r++) lineSet.add(r * N + c); });
    shape.cells.forEach(([r, c]) => {
      const q = document.createElement("div");
      q.className = "ghost" + (lineSet.has((r0 + r) * N + c0 + c) ? " is-line" : "");
      q.style.cssText = `left:${cellX(c0 + c)}px;top:${cellY(r0 + r)}px;width:${LY.blk}px;height:${LY.blk}px;border-radius:${11 * LY.k}px`;
      this.el.ghost.appendChild(q);
    });
    lineSet.forEach(k => { const b = this.cellEls[Math.floor(k / N)][k % N]; if (b && this.grid[Math.floor(k / N)][k % N] !== "ice") b.classList.add("is-preview", "is-glow"); });
  },
  onMove(e) {
    if (!this.drag || e.pointerId !== this.drag.pointer) return;
    e.preventDefault();
    const [x, y] = this.toStage(e);
    this.moveDrag(x, y);
  },
  onUp(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointer) return;
    this.drag = null;
    this.drawGhost(null);
    if (d.target) {
      d.el.remove();
      this.place(d.i, d.target.r0, d.target.c0);
    } else {
      Sound.sfx.bad();
      const r = d.src.getBoundingClientRect(), s = UI.stage.getBoundingClientRect(), k = s.width / UI.W;
      d.el.classList.add("is-back");
      d.el.style.left = (r.left - s.left) / k + "px"; d.el.style.top = (r.top - s.top) / k + "px";
      d.el.style.transform = `scale(${LY.trayBlk / LY.blk})`; d.el.style.transformOrigin = "0 0";
      setTimeout(() => { d.el.remove(); d.src.style.visibility = ""; }, 200);
    }
  },

  async place(i, r0, c0) {
    const p = this.tray[i];
    this.tray[i] = null;
    this.busy = true;
    Store.s.seen.firstDrop = true;
    p.shape.cells.forEach(([r, c]) => {
      const R = r0 + r, C = c0 + c;
      this.grid[R][C] = p.f;
      const b = this.blockEl(p.f, cellX(C), cellY(R));
      b.classList.add("is-drop");
      this.el.blocks.appendChild(b);
      this.cellEls[R][C] = b;
    });
    Sound.sfx.drop(); vibrate(12);
    this.score += p.shape.cells.length * 10;
    this.updateScore();
    this.renderTray(false);
    await wait(260);
    await this.resolveLines();
    await this.afterTurn();
  },

  // FR-02: full rows/columns burst; several at once multiply the score
  async resolveLines() {
    const { rows, cols } = this.fullLines();
    const lines = rows.length + cols.length;
    if (!lines) return 0;
    const set = new Map();
    rows.forEach(r => { for (let c = 0; c < N; c++) set.set(r * N + c, [r, c]); });
    cols.forEach(c => { for (let r = 0; r < N; r++) set.set(r * N + c, [r, c]); });
    const cells = [...set.values()].filter(([r, c]) => this.grid[r][c] !== "ice");
    // 1) the line lights up
    cells.forEach(([r, c]) => this.cellEls[r][c] && this.cellEls[r][c].classList.add("is-glow"));
    rows.forEach(r => this.ray(false, r)); cols.forEach(c => this.ray(true, c));
    [...set.values()].filter(([r, c]) => this.grid[r][c] === "ice").forEach(([r, c]) => this.cellEls[r][c] && this.cellEls[r][c].classList.add("is-crack"));
    Sound.sfx.clear(lines); vibrate(25);
    this.setNung("happy", 2200);
    const gained = cells.length * 10 * lines;
    this.praise(PRAISE[Math.min(lines, PRAISE.length) - 1] + (lines > 1 ? ` ×${lines}` : ""), `+${gained}`);
    await wait(180);
    // 2) jelly bursts and flies to the order
    this.burstCells(cells);
    this.score += gained;
    this.updateScore();
    await wait(560);
    return lines;
  },
  burstCells(cells, { countIce = false } = {}) {
    cells.forEach(([r, c], k) => {
      const f = this.grid[r][c], b = this.cellEls[r][c];
      this.grid[r][c] = null; this.cellEls[r][c] = null;
      if (!b) return;
      b.classList.remove("is-glow", "is-preview");
      b.classList.add("is-burst");
      setTimeout(() => b.remove(), 560);
      this.droplets(cellX(c) + LY.blk / 2, cellY(r) + LY.blk / 2, FLAVORS[f].color);
      const gi = this.goals.findIndex(g => g.f === f && g.left > 0);
      if (gi >= 0 && (f !== "ice" || countIce)) {
        this.goals[gi].left--;
        this.fly(f, cellX(c), cellY(r), gi, k * 35);
      }
    });
    setTimeout(() => Sound.sfx.pop(), 120);
  },
  fly(f, x, y, gi, delay) {
    const el = document.createElement("div");
    el.className = "flyer";
    el.style.cssText = `left:${x}px;top:${y}px;width:${LY.blk}px;height:${LY.blk}px`;
    el.innerHTML = `<img src="${FLAVORS[f].img}" alt="">`;
    this.el.fx.appendChild(el);
    const [tx, ty] = this.goalIcon(gi);
    const dx = tx - (x + LY.blk / 2), dy = ty - (y + LY.blk / 2);
    const a = el.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 40}px) scale(1.1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.8)`, opacity: .9 },
    ], { duration: 620, delay, easing: "cubic-bezier(.5,0,.3,1)", fill: "both" });
    a.onfinish = () => {
      el.remove();
      Sound.sfx.collect();
      const slot = document.querySelector(`#scr-play .play-goal[data-goal="${gi}"]`);
      slot.classList.remove("is-hit"); void slot.offsetWidth; slot.classList.add("is-hit");
      this.renderGoals();
    };
  },
  droplets(x, y, color) {
    for (let i = 0; i < 4; i++) {
      const s = (5 + Math.random() * 9) * LY.k, d = document.createElement("i");
      d.className = "drop";
      d.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px;background:${color};box-shadow:0 0 6px ${color}`;
      this.el.fx.appendChild(d);
      const ang = Math.random() * Math.PI * 2, dist = (30 + Math.random() * 60) * LY.k;
      d.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist + 20}px) scale(.4)`, opacity: 0 }],
        { duration: 550 + Math.random() * 300, easing: "cubic-bezier(.2,.6,.4,1)" }).onfinish = () => d.remove();
    }
  },
  ray(isCol, i) {
    const d = document.createElement("div");
    d.className = "ray" + (isCol ? " is-col" : "");
    const t = 3 * LY.k, len = N * LY.cell + 4 * t, th = LY.blk + 2 * t;
    d.style.cssText = isCol ? `left:${cellX(i) - t}px;top:${LY.by - 2 * t}px;width:${th}px;height:${len}px;border-radius:${th / 2}px`
      : `left:${LY.bx - 2 * t}px;top:${cellY(i) - t}px;width:${len}px;height:${th}px;border-radius:${th / 2}px`;
    this.el.fx.appendChild(d);
    setTimeout(() => d.remove(), 520);
  },
  praise(text, plus) {
    const { praise: p, plus: q } = this.el;
    p.textContent = text; q.textContent = plus || "";
    [p, q].forEach(n => { n.classList.remove("is-show"); void n.offsetWidth; n.classList.add("is-show"); });
  },

  async afterTurn() {
    await wait(80);
    if (this.goals.every(g => g.left <= 0)) return this.finish();
    if (this.tray.every(t => !t)) { this.tray = this.makeTray(); this.renderTray(true); }
    this.markDeadPieces();
    this.busy = false;
    UI.autosave();
    if (!this.tray.some(t => t && this.canFitAnywhere(t.shape))) this.stuck();
  },
  async finish() {
    this.over = true; this.busy = true;
    this.setNung("happy");
    this.praise("Hoàn thành!", "");
    Sound.sfx.win();
    await wait(1500);
    this.cb.onWin({ level: this.level.n, score: this.score, stars: Math.max(1, this.starsFor(this.score)) });
  },
  // FR-04: no space → tell the player, offer a rescue, only then count it as a loss
  async stuck() {
    this.busy = true;
    this.setNung("sad");
    Sound.sfx.stuck(); vibrate([30, 60, 30]);
    await wait(900);
    this.cb.onStuck();
  },
  resumeAfterRescue() { this.busy = false; this.setNung("idle"); },
  missing() { return this.goals.filter(g => g.left > 0).map(g => ({ f: g.f, left: g.left })); },

  // ---------- boosters ----------
  useBooster(k) {
    if (this.busy && !this.isStuck() || this.over || this.drag) return;
    if (this.aiming === k) return this.setAiming(null);
    if ((Store.s.boosters[k] || 0) <= 0) return this.cb.onBoosterEmpty(k);
    if (k === "swap") {
      Store.s.boosters.swap--; this.renderBoosters();
      Sound.sfx.swoosh();
      // level 2: keep one piece (the first one still in the tray)
      const keep = Store.s.boosterLv.swap >= 2 ? this.tray.findIndex(Boolean) : -1;
      const fresh = this.makeTray();
      this.tray = fresh.map((p, i) => (i === keep ? this.tray[i] : p));
      this.renderTray(true);
      Store.save();
      if (this.isStuck()) { this.busy = false; this.setNung("idle"); }
      return;
    }
    if (this.cb.onBoosterIntro(k)) return;  // first time: explain the booster, then arm it
    this.setAiming(k);
  },
  isStuck() { return !this.tray.some(t => t && this.canFitAnywhere(t.shape)); },
  setAiming(k) {
    this.aiming = k;
    this.el.screen.classList.toggle("is-aiming", !!k);
    this.el.aim.hidden = !k;
    document.querySelectorAll("#scr-play .play-booster").forEach(b => b.classList.toggle("is-armed", b.dataset.booster === k));
    if (k) this.busy = false;
  },
  onBoardTap(e) {
    if (!this.aiming || this.paused) return;
    const [x, y] = this.toStage(e);
    const c = Math.floor((x - LY.bx + 0.5) / LY.cell), r = Math.floor((y - LY.by + 0.5) / LY.cell);
    if (r < 0 || r >= N || c < 0 || c >= N) { if (!e.target.closest(".play-booster")) this.setAiming(null); return; }
    e.preventDefault();
    if (this.aiming === "spoon") this.scoop(r, c); else this.blend(r, c);
  },
  async scoop(r, c) {
    const f = this.grid[r][c];
    if (!f || f === "ice") { Sound.sfx.bad(); const b = this.cellEls[r][c]; if (b) { b.classList.remove("is-crack"); void b.offsetWidth; b.classList.add("is-crack"); } return; }
    this.setAiming(null);
    this.busy = true;
    Store.s.boosters.spoon--; this.renderBoosters(); Store.save();
    const sp = document.createElement("img");
    sp.className = "spoon-fx"; sp.src = BOOSTERS.spoon.img; sp.alt = "";
    sp.style.cssText = `left:${cellX(c) + 6 * LY.k}px;top:${cellY(r) - 26 * LY.k}px;scale:${LY.k}`;
    this.el.fx.appendChild(sp); setTimeout(() => sp.remove(), 650);
    Sound.sfx.swoosh();
    await wait(250);
    const cells = [[r, c]];
    if (Store.s.boosterLv.spoon >= 2) { // level 2 scoops a neighbour too
      const nb = [[r, c + 1], [r, c - 1], [r + 1, c], [r - 1, c]].find(([i, j]) => i >= 0 && i < N && j >= 0 && j < N && this.grid[i][j] && this.grid[i][j] !== "ice");
      if (nb) cells.push(nb);
    }
    this.burstCells(cells);
    this.score += 10 * cells.length; this.updateScore();
    await wait(450);
    await this.resolveLines();
    await this.afterTurn();
  },
  async blend(r, c) {
    this.setAiming(null);
    this.busy = true;
    Store.s.boosters.blender--; this.renderBoosters(); Store.save();
    const wide = Store.s.boosterLv.blender >= 2;   // level 2 clears 3×4
    const R = Math.min(N - 2, Math.max(1, r)), C = Math.min(N - (wide ? 3 : 2), Math.max(1, c));
    const fx = document.createElement("div");
    fx.className = "blender-fx";
    fx.style.cssText = `left:${cellX(C) + LY.blk / 2 - 127.5}px;top:${cellY(R) + LY.blk / 2 - 127.5}px;width:255px;height:255px;scale:${LY.k}`;
    fx.innerHTML = `<img class="blender-fx__glow" src="assets/play/blender_glow.svg" alt=""><img class="blender-fx__art" src="assets/play/b_xay.png" alt="">`;
    this.el.fx.appendChild(fx); setTimeout(() => fx.remove(), 1150);
    Sound.sfx.blender(); vibrate(60);
    this.setNung("happy", 1800);
    await wait(650);
    const cells = [];
    for (let i = R - 1; i <= R + 1; i++) for (let j = C - 1; j <= C + (wide ? 2 : 1); j++) if (this.grid[i][j]) cells.push([i, j]);
    this.burstCells(cells, { countIce: true });
    this.score += cells.length * 10; this.updateScore();
    this.praise("Xay nhuyễn!", cells.length ? `+${cells.length * 10}` : "");
    await wait(600);
    await this.resolveLines();
    await this.afterTurn();
  },

  // ---------- hint hand (level 1) ----------
  showHint() {
    if (this.drag || this.over || Store.s.seen.firstDrop) return;
    const i = this.tray.findIndex(t => t && this.canFitAnywhere(t.shape));
    if (i < 0) return;
    let best = null;
    for (let r = N - 1; r >= 0 && !best; r--) for (let c = 0; c < N && !best; c++) if (this.fits(this.tray[i].shape, r, c)) best = [r, c];
    const [sx, sy] = LY.slots[i];
    const { rows, cols } = this.pieceBox(this.tray[i].shape);
    const tx = cellX(best[1]) + (cols * LY.cell) / 2, ty = cellY(best[0]) + (rows * LY.cell) / 2;
    const h = this.el.hint;
    h.style.left = (sx - 39) + "px"; h.style.top = (sy - 192) + "px";
    h.style.setProperty("--hx", (tx - sx) + "px"); h.style.setProperty("--hy", (ty - sy) + "px");
    h.hidden = false;
  },
  hideHint() { clearTimeout(this.hintTimer); this.el.hint.hidden = true; },
};

const wait = ms => new Promise(r => setTimeout(r, ms));
