// Núng Nính — player state, persistence and 3 save slots (FR-09).
"use strict";

const SAVE_KEY = "nungninh.v1";
const SLOT_KEY = n => `nungninh.slot${n}`;
const MAX_HEARTS = 5;
const HEART_MS = 20 * 60 * 1000; // one heart back every 20 minutes

function defaultState() {
  return {
    v: 1,
    level: 1,               // next level to play (highest unlocked)
    stars: {},              // level -> best stars
    best: {},               // level -> best score
    coins: 1250, sugar: 24, hearts: MAX_HEARTS, heartsAt: 0,
    boosters: { spoon: 3, blender: 1, swap: 0 },
    boosterLv: { spoon: 1, blender: 1, swap: 1 },
    picks: { spoon: true, blender: true },
    flavors: ["dau", "xoai", "ladua", "dauBiec", "cam"], // collection: owned flavours
    newFlavor: null,
    daily: { streak: 0, last: null },
    jar: { opened: 0 },
    settings: { sound: true, music: true, vibrate: true, notify: true, lang: "vi" },
    seen: {},
    playedAt: Date.now(),
  };
}

const Store = {
  s: defaultState(),
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) this.s = Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) { console.warn("load failed", e); }
    this.tickHearts();
    return this.s;
  },
  save() {
    this.s.playedAt = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch (e) { console.warn("save failed", e); }
  },
  tickHearts() {
    const s = this.s;
    if (s.hearts >= MAX_HEARTS) { s.heartsAt = 0; return; }
    if (!s.heartsAt) s.heartsAt = Date.now();
    const gained = Math.floor((Date.now() - s.heartsAt) / HEART_MS);
    if (gained > 0) {
      s.hearts = Math.min(MAX_HEARTS, s.hearts + gained);
      s.heartsAt = s.hearts >= MAX_HEARTS ? 0 : s.heartsAt + gained * HEART_MS;
    }
  },
  loseHeart() {
    if (this.s.hearts >= MAX_HEARTS) this.s.heartsAt = Date.now();
    this.s.hearts = Math.max(0, this.s.hearts - 1);
    this.save();
  },
  totalStars() { return Object.values(this.s.stars).reduce((a, b) => a + b, 0); },

  // ---- 3 save slots ----
  slotInfo(n) {
    try { const raw = localStorage.getItem(SLOT_KEY(n)); return raw ? JSON.parse(raw) : null; } catch { return null; }
  },
  writeSlot(n) {
    const snap = { at: Date.now(), level: this.s.level, stars: this.totalStars(), coins: this.s.coins, data: this.s };
    localStorage.setItem(SLOT_KEY(n), JSON.stringify(snap));
    return snap;
  },
  readSlot(n) {
    const snap = this.slotInfo(n);
    if (!snap) return false;
    this.s = Object.assign(defaultState(), snap.data);
    this.save();
    return true;
  },
  reset() { this.s = defaultState(); this.save(); },
};

function todayKey(d = new Date()) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function daysBetween(a, b) {
  const pa = a.split("-").map(Number), pb = b.split("-").map(Number);
  return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) - new Date(pa[0], pa[1] - 1, pa[2])) / 86400000);
}
