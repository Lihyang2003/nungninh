// Núng Nính — UI core: stage scaling, screens, overlays, toasts, bindings, action dispatch.
"use strict";

const UI = {
  stage: null, W: 0, wide: false, layout: {}, current: null, overlays: [], actions: {}, prefixActions: {},

  init() {
    this.stage = document.getElementById("stage");
    const params = new URLSearchParams(location.search);
    const frame = params.has("frame"); // screenshot mode: stage pinned top-left at 1:1
    const force = params.get("layout"); // "wide" | "phone" to pin a layout
    if (frame) document.body.classList.add("is-frame");
    // Phone: 390×844 portrait. Wide (computer / landscape tablet): 844 tall, width follows the window
    // between 1200 and 1700; the play screen spreads out, other screens stay a centred 390 column.
    const fit = () => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const wide = force ? force === "wide" : vw / vh >= 1.15 && vw >= 760;
      const W = wide ? Math.round(Math.min(1700, Math.max(1200, 844 * vw / vh))) : 390;
      if (W !== this.W) {
        this.W = W; this.wide = wide;
        document.body.classList.toggle("is-wide", wide);
        const cx = W / 2, lc = Math.round((cx - 276) / 2);
        Object.assign(this.layout, { W, cx, lc, rc: W - lc });
        const st = this.stage.style;
        st.width = W + "px";
        st.setProperty("--W", W + "px"); st.setProperty("--cx", cx + "px");
        st.setProperty("--lc", lc + "px"); st.setProperty("--rc", (W - lc) + "px");
        document.dispatchEvent(new CustomEvent("layout", { detail: this.layout }));
      }
      const s = frame ? 1 : Math.min(vw / W, vh / 844);
      this.stage.style.transform = `scale(${s})`;
      this.stage.style.margin = `${(844 * s - 844) / 2}px ${(W * s - W) / 2}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    document.addEventListener("click", e => {
      const t = e.target.closest("[data-action]");
      if (!t || !this.stage.contains(t) || t.disabled) return;
      this.run(t.dataset.action, t, e);
    });
    // tapping the scrim closes a pop-up that has a close button
    document.addEventListener("click", e => {
      if (!e.target.classList.contains("overlay__scrim")) return;
      const ov = e.target.closest(".overlay");
      if (ov && ov.querySelector('[data-action="close"]') && !ov.dataset.modal) this.closeOverlay(ov.id);
    });
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      const top = this.overlays[this.overlays.length - 1];
      if (top) { e.preventDefault(); this.closeOverlay(top); if (top === "pop-pause") Game.paused = false; }
    });
  },

  on(name, fn) { if (name.endsWith(":")) this.prefixActions[name] = fn; else this.actions[name] = fn; },
  run(action, el, e) {
    Sound.unlock();
    if (this.actions[action]) { Sound.sfx.tap(); return this.actions[action](el, e); }
    const i = action.indexOf(":");
    if (i > 0) {
      const p = action.slice(0, i + 1);
      if (this.prefixActions[p]) { Sound.sfx.tap(); return this.prefixActions[p](action.slice(i + 1), el, e); }
    }
    console.warn("no handler for", action);
  },

  // ---------- bindings ----------
  bind(key, value) { document.querySelectorAll(`[data-bind="${key}"]`).forEach(n => { n.textContent = value; }); },
  bindSrc(key, src) { document.querySelectorAll(`[data-bind-src="${key}"]`).forEach(n => { n.src = src; }); },
  $(sel, root = document) { return root.querySelector(sel); },
  $$(sel, root = document) { return [...root.querySelectorAll(sel)]; },

  // ---------- screens ----------
  show(id) {
    const next = document.getElementById(id);
    if (!next || this.current === id) return;
    const prev = this.current && document.getElementById(this.current);
    next.hidden = false;
    next.classList.remove("is-leaving");
    next.classList.add("is-entering");
    setTimeout(() => next.classList.remove("is-entering"), 260);
    if (prev) { prev.hidden = true; }
    this.current = id;
    document.dispatchEvent(new CustomEvent("screen", { detail: id }));
  },

  // ---------- overlays ----------
  openOverlay(id, state) {
    const ov = document.getElementById(id);
    if (!ov) return console.warn("missing overlay", id);
    if (state !== undefined) ov.dataset.state = state;
    if (!this.overlays.includes(id)) this.overlays.push(id);
    ov.style.zIndex = 50 + this.overlays.length;
    ov.hidden = false;
    ov.classList.remove("is-closing", "is-open");
    void ov.offsetWidth;
    ov.classList.add("is-open");
    return ov;
  },
  closeOverlay(id, then) {
    const ov = document.getElementById(id);
    if (!ov || ov.hidden) { if (then) then(); return; }
    this.overlays = this.overlays.filter(x => x !== id);
    ov.classList.add("is-closing");
    setTimeout(() => {
      ov.hidden = true; ov.classList.remove("is-closing", "is-open");
      document.dispatchEvent(new CustomEvent("overlay-closed", { detail: id }));
      if (then) then();
    }, 180);
  },
  closeAll() { [...this.overlays].forEach(id => this.closeOverlay(id)); },
  topOverlay() { return this.overlays[this.overlays.length - 1]; },

  toast(id, ms = 1800) {
    const t = document.getElementById(id);
    if (!t) return;
    clearTimeout(t._t);
    t.hidden = false; t.classList.remove("is-show"); void t.offsetWidth; t.classList.add("is-show");
    t._t = setTimeout(() => { t.classList.remove("is-show"); t.hidden = true; }, ms);
  },

  autosave() { Store.save(); },
};
