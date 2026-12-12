// Núng Nính — app flow: wires every screen and pop-up to the game state.
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const S = () => Store.s;

const JELLIES = {
  dau:     { title: "Thạch Dâu",      desc: "Mềm nhất tiệm, hay rung khi vui.", img: "assets/play/nung_play.png" },
  xoai:    { title: "Thạch Xoài",     desc: "Ngọt lịm, mê nắng hè.",            img: "assets/img/b6028caa11b9df70.png" },
  ladua:   { title: "Thạch Lá dứa",   desc: "Thơm mát, ít nói.",                img: "assets/img/483ae24c3022ce47.png" },
  dauBiec: { title: "Thạch Đậu biếc", desc: "Đổi màu khi gặp chanh.",           img: "assets/img/6d699e343e98dd5c.png" },
  cam:     { title: "Thạch Cam",      desc: "Nhiều nước, hay cười to.",         img: "assets/img/54d4e00f3a201b66.png" },
  vai:     { title: "Thạch Vải",      desc: "Áo gai, lòng trong veo.",          img: "assets/img/58b26dc910862928.png", unlockAt: 13 },
  dua:     { title: "Thạch Dừa",      desc: "", img: null, unlockAt: 16 },
  caphe:   { title: "Thạch Cà phê",   desc: "", img: null, unlockAt: 20 },
  cauvong: { title: "Thạch Cầu vồng", desc: "", img: null, stars: 60 },
};
const DAILY = [20, 30, 40, 60, 80, 100, "jar"];
const JAR = { stars: 30, coins: 150, sugar: 3, swap: 1 };
const SHOP = {
  spoon:   { cost: ["coins", 120], give: { spoon: 1 } },
  blender: { cost: ["coins", 300], give: { blender: 1 } },
  swap:    { cost: ["coins", 200], give: { swap: 1 } },
  "coins-500":  { cost: ["sugar", 5],  give: { coins: 500 } },
  "coins-1500": { cost: ["sugar", 12], give: { coins: 1500 } },
  "coins-5000": { cost: ["sugar", 35], give: { coins: 5000 } },
  combo: { money: true }, "sugar-20": { money: true }, "sugar-60": { money: true }, "sugar-150": { money: true },
};
const UPGRADE = {
  spoon:   { name: "Muỗng",    art: "assets/play/b_muong.png", price: 400, lv: [null, ["Xúc 1 khối", [12]], ["Xúc 2 khối", [12, 13]]] },
  blender: { name: "Máy xay",  art: "assets/play/b_xay.png",   price: 500, lv: [null, ["Phá 3×3", [6, 7, 8, 11, 12, 13, 16, 17, 18]], ["Phá 3×4", [6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19]]] },
  swap:    { name: "Đổi khay", art: "assets/play/b_khay.png",  price: 450, lv: [null, ["Đổi cả 3 mảnh", [10, 12, 14]], ["Được giữ 1 mảnh", [10, 14], 12]] },
};

let currentLevel = 1;      // level shown in the goal pop-up / being played
let upgradeTab = "spoon";
let pendingOverwrite = null;
let lastPlayed = null;

// ---------- shared refresh ----------
function refreshTop() {
  Store.tickHearts();
  UI.bind("coins", fmt(S().coins));
  UI.bind("sugar", S().sugar);
  UI.bind("hearts", S().hearts);
  UI.bind("next-level", Math.min(S().level, LEVEL_COUNT));
  UI.bind("daily-badge", canClaimDaily() ? "1" : "");
  $$('[data-bind="daily-badge"]').forEach(b => { b.hidden = !canClaimDaily(); });
  for (const k of ["spoon", "blender", "swap"]) UI.bind(`count-${k}`, S().boosters[k]);
  syncSettings();
}
function grant(give) {
  for (const [k, v] of Object.entries(give)) {
    if (k === "coins" || k === "sugar") S()[k] += v; else S().boosters[k] = (S().boosters[k] || 0) + v;
  }
  Store.save(); refreshTop();
}
function spend(cur, amount) {
  if (S()[cur] < amount) return false;
  S()[cur] -= amount; Store.save(); refreshTop(); return true;
}

// ---------- splash ----------
async function runSplash() {
  UI.show("scr-splash");
  const minSplash = wait(1800); // let the logo animation play even when everything is cached
  const fill = $('[data-bind="load-fill"]');
  const imgs = [...new Set($$("img").map(i => i.getAttribute("src")).filter(Boolean))];
  let done = 0;
  const step = () => { done++; fill.style.width = Math.round(100 * done / imgs.length) + "%"; };
  await Promise.race([
    Promise.all(imgs.map(src => new Promise(res => { const i = new Image(); i.onload = i.onerror = () => { step(); res(); }; i.src = src; }))),
    wait(6000),
  ]);
  await minSplash;
  fill.style.width = "100%";
  UI.bind("load-text", "Vào quán thôi!");
  await wait(700);
  goHome();
}

// ---------- home & map ----------
function goHome() { refreshTop(); UI.closeAll(); UI.show("scr-home"); }
function goMap(afterWin) {
  refreshTop(); UI.closeAll(); UI.show("scr-map");
  renderMap(afterWin);
}
function renderMap(afterWin) {
  const cur = S().level;
  $$("#scr-map .lv").forEach(n => {
    const lv = +n.dataset.level;
    n.classList.remove("is-done", "is-current", "is-locked");
    n.classList.add(lv < cur ? "is-done" : lv === cur ? "is-current" : "is-locked");
    n.dataset.stars = S().stars[lv] || 0;
  });
  const node = $(`#scr-map .lv[data-level="${Math.min(cur, LEVEL_COUNT)}"]`);
  const nung = $("#map-nung");
  const place = n => { if (!n || !nung) return; nung.style.left = (n.offsetLeft - 84) + "px"; nung.style.top = (n.offsetTop - 34) + "px"; };
  const scroller = $("#scr-map .map-scroll");
  if (afterWin) {
    // Núng starts next to the level just finished, then walks to the new one (M03 "vừa xong màn N" → "mở màn N+1")
    const prev = $(`#scr-map .lv[data-level="${afterWin}"]`);
    if (prev) { nung.style.transition = "none"; place(prev); void nung.offsetWidth; nung.style.transition = ""; }
    setTimeout(() => place(node), 500);
  } else place(node);
  if (scroller && node) scroller.scrollTop = Math.max(0, node.offsetTop - 380);
}
function openLevel(n) {
  if (n > LEVEL_COUNT) return openTrialEnd();
  if (n > S().level) return UI.toast("toast-locked");
  currentLevel = n;
  const L = getLevel(n);
  UI.bind("goal-level", n);
  const goals = Object.entries(L.goals);
  $$("#pop-goal [data-goal]").forEach((slot, i) => {
    const g = goals[i];
    slot.hidden = !g;
    if (g) { UI.bindSrc(`goal-${i}-img`, FLAVORS[g[0]].img); UI.bind(`goal-${i}-count`, g[1]); }
  });
  renderPicks();
  UI.openOverlay("pop-goal");
}
function renderPicks() {
  for (const k of ["spoon", "blender"]) {
    const b = $(`#pop-goal [data-action="pick:${k}"]`);
    if (b) b.classList.toggle("is-picked", !!S().picks[k] && S().boosters[k] > 0);
    UI.bind(`pick-${k}-count`, S().boosters[k]);
  }
}
function openTrialEnd() {
  UI.bind("trial-next-level", LEVEL_COUNT + 1);
  UI.bind("trial-last-level", LEVEL_COUNT);
  const b = $('#pop-trialend [data-action="level"]');
  if (b) b.dataset.level = LEVEL_COUNT;
  UI.openOverlay("pop-trialend");
}

// ---------- entering a level (with the jelly-wave transition) ----------
async function startLevel(n) {
  if (S().hearts <= 0) return toastText("toast-locked", "Hết tim rồi, chờ một lát nhé");
  currentLevel = n; lastPlayed = n;
  const tr = $("#scr-transition");
  UI.bind("transition-level", n);
  UI.closeAll();
  tr.hidden = false; tr.classList.remove("is-out"); tr.classList.add("is-in");
  await wait(650);
  UI.show("scr-play");
  Game.start(n);
  Game.el.nung.style.visibility = "";
  tr.classList.remove("is-in"); tr.classList.add("is-out");
  await wait(550);
  tr.hidden = true; tr.classList.remove("is-out");
  // FR-06: a new mechanic is explained with a picture before the player meets it
  const L = getLevel(n);
  if (n === 1 && !S().seen.howto) { S().seen.howto = true; Store.save(); UI.openOverlay("pop-howto"); }
  else if (L.intro === "frozen" && !S().seen.frozen) { S().seen.frozen = true; Store.save(); UI.openOverlay("pop-frozen"); }
  else if (!S().seen.frozen && Object.keys(L.goals).includes("ice")) { S().seen.frozen = true; Store.save(); UI.openOverlay("pop-frozen"); }
}

// ---------- results ----------
function onWin({ level, score, stars }) {
  const firstClear = level >= S().level;
  const coins = 40 + stars * 20 + (firstClear ? 20 : 0), sugar = stars === 3 ? 2 : stars === 2 ? 1 : 0;
  const newBest = score > (S().best[level] || 0);
  S().stars[level] = Math.max(S().stars[level] || 0, stars);
  S().best[level] = Math.max(S().best[level] || 0, score);
  if (firstClear) S().level = level + 1;
  S().coins += coins; S().sugar += sugar;
  let unlocked = null;
  for (const [id, j] of Object.entries(JELLIES)) {
    if (S().flavors.includes(id)) continue;
    if ((j.unlockAt && level >= j.unlockAt) || (j.stars && Store.totalStars() >= j.stars)) { S().flavors.push(id); S().newFlavor = id; unlocked = id; break; }
  }
  Store.save(); refreshTop();
  const win = $("#scr-win");
  win.dataset.stars = stars;
  UI.bind("win-level", level);
  UI.bind("win-score", fmt(score));
  UI.bind("win-note", newBest ? "Kỷ lục mới" : `${stars} sao`);
  UI.bind("reward-coins", coins);
  UI.bind("reward-sugar", sugar);
  $$('#scr-win [data-reward="sugar"]').forEach(r => { r.hidden = !sugar; });
  UI.show("scr-win");
  win.classList.remove("is-playing"); void win.offsetWidth; win.classList.add("is-playing");
  [0, 1, 2].forEach(i => { if (i < stars) setTimeout(() => Sound.sfx.star(i), 550 + i * 400); });
  setTimeout(() => Sound.sfx.coin(), 1800);
  if (unlocked) setTimeout(() => showUnlock(unlocked, level, coins), 2600);
}
function showUnlock(id, level) {
  const j = JELLIES[id];
  UI.bindSrc("unlock-img", j.img || "assets/img/58b26dc910862928.png");
  UI.bind("unlock-name", j.title);
  UI.bind("unlock-note", `Thưởng qua màn ${level}`);
  UI.bind("unlock-reward", "+50");
  S().coins += 50; Store.save(); refreshTop();
  UI.openOverlay("pop-unlock");
}
// show a toast with a different message, then restore its designed text
function toastText(id, text) {
  const t = $(`#${id} .toast__text`);
  if (!t) return UI.toast(id);
  const orig = t.dataset.orig || (t.dataset.orig = t.textContent);
  t.textContent = text;
  UI.toast(id, 2200);
  setTimeout(() => { t.textContent = orig; }, 2600);
}
function onStuck() {
  UI.openOverlay("pop-rescue");
}
function lose() {
  Store.loseHeart(); refreshTop();
  const missing = Game.missing();
  $$("#scr-lose [data-goal]").forEach((slot, i) => {
    const g = missing[i];
    slot.hidden = !g;
    if (g) { UI.bindSrc(`lose-goal-${i}-img`, FLAVORS[g.f].img); UI.bind(`lose-goal-${i}-count`, g.left); }
  });
  UI.bind("lose-hearts-lost", 1);
  UI.bind("lose-tip", missing.some(g => g.f === "ice") ? "Mẹo: chỉ Máy xay phá được đá lạnh." : "Mẹo: luôn chừa một ô 3×3 trống.");
  Sound.sfx.lose();
  const sc = $("#scr-lose");
  UI.closeAll(); UI.show("scr-lose");
  sc.classList.remove("is-playing"); void sc.offsetWidth; sc.classList.add("is-playing");
}

// ---------- daily check-in (FR-11: missing one day keeps the streak) ----------
function canClaimDaily() { return S().daily.last !== todayKey(); }
function dailyIndex() {
  const d = S().daily;
  if (!d.last) return 0;
  const gap = daysBetween(d.last, todayKey());
  if (gap <= 0) return (d.streak - 1) % 7;          // already claimed today
  return gap <= 2 ? d.streak % 7 : 0;               // 1 day off is forgiven
}
function openDaily() {
  const ready = canClaimDaily(), idx = dailyIndex();
  $$("#pop-daily [data-day]").forEach(el => {
    const d = +el.dataset.day - 1;
    el.classList.remove("is-claimed", "is-today", "is-future");
    el.classList.add(d < idx || (!ready && d === idx) ? "is-claimed" : d === idx ? "is-today" : "is-future");
  });
  const r = DAILY[idx];
  UI.bind("daily-reward", r === "jar" ? JAR.coins : r);
  const nx = DAILY[(idx + 1) % 7];
  UI.bind("daily-next-reward", nx === "jar" ? JAR.coins : nx);
  UI.openOverlay("pop-daily", ready ? "ready" : "claimed");
}
function claimDaily() {
  if (!canClaimDaily()) return;
  const idx = dailyIndex(), r = DAILY[idx];
  const d = S().daily;
  d.streak = idx + 1; d.last = todayKey();
  grant(r === "jar" ? { coins: JAR.coins, sugar: JAR.sugar, swap: JAR.swap } : { coins: r });
  Sound.sfx.coin();
  openDaily();
}

// ---------- gift jar (every 30 stars) ----------
function jarReady() { return Store.totalStars() - S().jar.opened * JAR.stars >= JAR.stars; }
function openJar() {
  const have = Store.totalStars() - S().jar.opened * JAR.stars;
  const pop = $("#pop-giftjar");
  pop.classList.toggle("is-filling", !jarReady());
  UI.bind("jar-progress", jarReady() ? JAR.stars : `${Math.max(0, have)}/${JAR.stars}`);
  $$('#pop-giftjar [data-bind="jar-fill"]').forEach(f => { f.style.width = Math.min(100, 100 * have / JAR.stars) + "%"; });
  UI.bind("jar-coins", JAR.coins); UI.bind("jar-sugar", JAR.sugar); UI.bind("jar-swap", JAR.swap);
  UI.openOverlay("pop-giftjar", "closed");
}

// ---------- collection ----------
function renderCollection() {
  const owned = S().flavors;
  $$("#scr-collection [data-jelly]").forEach(card => {
    const id = card.dataset.jelly, has = owned.includes(id);
    card.classList.toggle("is-owned", has);
    card.classList.toggle("is-locked", !has);
    card.classList.toggle("is-new", S().newFlavor === id);
  });
  const total = $$("#scr-collection [data-jelly]").length;
  UI.bind("collection-count", `${owned.length} / ${total}`);
  $$('[data-bind-progress="collection"]').forEach(b => b.style.setProperty("--p", owned.length / total));
}
function viewJelly(id) {
  if (!S().flavors.includes(id) || !JELLIES[id].img) return UI.toast("toast-locked");
  const j = JELLIES[id];
  UI.bindSrc("jelly-img", j.img);
  UI.bind("jelly-name", j.title);
  UI.bind("jelly-desc", j.desc);
  UI.bind("jelly-popped", fmt((S().popped && S().popped[id]) || 0));
  $("#pop-jelly").dataset.jelly = id;
  if (S().newFlavor === id) { S().newFlavor = null; Store.save(); renderCollection(); }
  UI.openOverlay("pop-jelly");
}

// ---------- upgrades ----------
function renderUpgrade() {
  const k = upgradeTab, U = UPGRADE[k], lv = S().boosterLv[k] || 1;
  const scr = $("#scr-upgrade");
  scr.dataset.booster = k; scr.dataset.level = lv;
  const maxed = lv >= 2;
  scr.dataset.state = maxed ? "locked" : "buy";
  UI.bind("upgrade-name", U.name);
  UI.bindSrc("upgrade-art", U.art);
  const now = U.lv[lv], next = maxed ? [`Mở ở màn 20`, now[1], now[2]] : U.lv[lv + 1];
  UI.bind("upgrade-now", now[0]); UI.bind("upgrade-next", next[0]);
  UI.bind("upgrade-price", U.price);
  UI.bind("upgrade-locked-label", "Cấp 3 ở màn 20");
  const paint = (grid, [, cells, key]) => $$(`#scr-upgrade [data-grid="${grid}"] i`).forEach((c, i) => {
    c.classList.toggle("is-on", cells.includes(i) || i === key);
    c.classList.toggle("is-key", i === key);
  });
  paint("now", now); paint("next", next);
}
function doUpgrade() {
  const k = upgradeTab, lv = S().boosterLv[k] || 1;
  if (lv >= 2) return UI.toast("toast-locked");
  if (!spend("coins", UPGRADE[k].price)) return UI.openOverlay("pop-nocoins");
  S().boosterLv[k] = lv + 1; Store.save();
  Sound.sfx.win();
  renderUpgrade();
}

// ---------- settings & saves ----------
function syncSettings() {
  const st = S().settings;
  for (const k of ["sound", "music", "vibrate", "notify"]) $$(`[data-action="toggle:${k}"]`).forEach(t => t.classList.toggle("is-off", !st[k]));
  $$(".lang").forEach(l => l.classList.toggle("is-en", st.lang === "en"));
  Sound.setSfx(st.sound); Sound.setMusic(st.music);
}
function renderSaves(state = "idle") {
  const scr = $("#scr-saves");
  scr.dataset.state = state;
  const cur = S().slot || 0;
  for (let n = 1; n <= 3; n++) {
    const info = Store.slotInfo(n), el = $(`#scr-saves .sv-slot[data-slot="${n}"]`);
    if (!el) continue;
    el.classList.remove("is-current", "is-filled", "is-empty");
    el.classList.add(n === cur && info ? "is-current" : info ? "is-filled" : "is-empty");
    UI.bind(`slot-${n}-label`, n === cur && info ? `Ô ${n} · đang chơi` : `Ô ${n}`);
    UI.bind(`slot-${n}-title`, info ? `Màn ${Math.min(info.level, LEVEL_COUNT)} · ${info.stars} sao` : "Còn trống");
  }
  const lastCloud = S().cloudLevel || 1;
  UI.bind("unsaved-count", Math.max(1, S().level - lastCloud));
}
function saveSlot(n, force) {
  const info = Store.slotInfo(n);
  if (info && S().slot !== n && !force) {
    pendingOverwrite = n;
    UI.bind("overwrite-slot", n);
    UI.bind("overwrite-level", Math.min(info.level, LEVEL_COUNT));
    return UI.openOverlay("pop-overwrite");
  }
  S().slot = n;
  Store.writeSlot(n); Store.save();
  renderSaves($("#scr-saves").dataset.state === "saving" ? "idle" : $("#scr-saves").dataset.state);
  UI.toast("toast-saved");
}
async function cloudSave() {
  const scr = $("#scr-saves");
  renderSaves("saving");
  for (let p = 0; p <= 1.001; p += 0.05) { scr.style.setProperty("--progress", p.toFixed(2)); await wait(60); }
  if (!navigator.onLine) return renderSaves("offline");
  S().cloudLevel = S().level; S().cloudAt = Date.now(); Store.save();
  renderSaves("saved");
  UI.bind("cloud-saved-info", `Vừa xong · Màn ${Math.min(S().level, LEVEL_COUNT)} · ${Store.totalStars()} sao`);
  UI.toast("toast-saved");
}

// ---------- navigation history for "back" ----------
const navStack = [];
function nav(id, render) {
  if (UI.current && UI.current !== id && !["scr-play", "scr-win", "scr-lose", "scr-splash"].includes(UI.current)) navStack.push(UI.current);
  UI.closeAll(); refreshTop();
  if (render) render();
  UI.show(id);
}

// ---------- actions ----------
function wire() {
  UI.on("nav:home", () => { if (UI.current === "scr-play") { Game.over = true; } navStack.length = 0; goHome(); });
  UI.on("nav:map", () => nav("scr-map", () => setTimeout(() => renderMap(), 0)));
  UI.on("nav:shop", () => nav("scr-shop"));
  UI.on("nav:collection", () => nav("scr-collection", renderCollection));
  UI.on("nav:upgrade", () => nav("scr-upgrade", renderUpgrade));
  UI.on("nav:settings", () => nav("scr-settings"));
  UI.on("nav:saves", () => nav("scr-saves", () => renderSaves("idle")));
  UI.on("back", () => { const prev = navStack.pop() || "scr-home"; UI.closeAll(); refreshTop(); if (prev === "scr-map") renderMap(); if (prev === "scr-collection") renderCollection(); UI.show(prev); });
  UI.on("close", el => {
    const ov = el.closest(".overlay");
    if (!ov) return;
    const confirm = el.dataset.confirm;
    UI.closeOverlay(ov.id, () => {
      if (confirm) { S().seen[confirm] = true; Store.save(); Game.setAiming(confirm); }
      if (ov.id === "pop-pause") Game.paused = false;
      if (ov.id === "pop-unlock" && UI.current === "scr-win") {} // stay on the win screen
    });
  });

  // map & goal pop-up
  UI.on("level", el => { UI.closeAll(); if (UI.current !== "scr-map") goMap(); openLevel(+el.dataset.level); });
  UI.on("play", el => {
    if (el.closest("#pop-goal")) return startLevel(currentLevel);
    if (S().level > LEVEL_COUNT) return openTrialEnd();
    openLevel(Math.min(S().level, LEVEL_COUNT));
  });
  UI.on("pick:", (k, el) => {
    if (el.closest("#scr-upgrade")) { upgradeTab = k; return renderUpgrade(); }
    if (S().boosters[k] <= 0) { S().picks[k] = false; renderPicks(); return UI.toast("toast-nosugar"); }
    S().picks[k] = !S().picks[k]; Store.save(); renderPicks();
  });
  UI.on("open:daily", openDaily);
  UI.on("claim", claimDaily);
  UI.on("open:giftjar", openJar);
  UI.on("open-jar", () => {
    if (!jarReady()) { $("#pop-giftjar").classList.add("is-filling"); return toastText("toast-locked", "Chưa đủ sao, chơi tiếp nhé"); }
    S().jar.opened++; Store.save();
    Sound.sfx.win();
    $("#pop-giftjar").classList.remove("is-filling");
    $("#pop-giftjar").dataset.state = "open";
  });
  UI.on("claim-jar", () => { grant({ coins: JAR.coins, sugar: JAR.sugar, swap: JAR.swap }); Sound.sfx.coin(); UI.closeOverlay("pop-giftjar"); UI.toast("toast-bag"); });
  UI.on("open:howto", () => UI.openOverlay("pop-howto"));

  // gameplay
  UI.on("pause", () => { if (Game.over) return; Game.paused = true; $("#pop-pause").dataset.level = currentLevel; UI.openOverlay("pop-pause"); });
  UI.on("resume", () => UI.closeOverlay("pop-pause", () => { Game.paused = false; }));
  UI.on("replay", () => startLevel(lastPlayed || currentLevel));
  UI.on("booster:", k => Game.useBooster(k));
  // keyboard on a computer: Esc pauses, 1/2/3 use the boosters (the pop-up Escape is handled by UI)
  document.addEventListener("keydown", e => {
    if (UI.current !== "scr-play" || UI.topOverlay() || e.repeat || e.defaultPrevented) return;
    if (e.key === "Escape") UI.run("pause", null, e);
    const k = { 1: "spoon", 2: "blender", 3: "swap" }[e.key];
    if (k) UI.run("booster:" + k, null, e);
  });
  UI.on("rescue:", () => {
    UI.closeOverlay("pop-rescue", () => {
      if (S().boosters.blender > 0) { Game.resumeAfterRescue(); Game.setAiming("blender"); return; }
      if (spend("coins", SHOP.blender.cost[1])) { grant({ blender: 1 }); Game.renderBoosters(); Game.resumeAfterRescue(); Game.setAiming("blender"); UI.toast("toast-bag"); return; }
      UI.openOverlay("pop-nocoins"); setTimeout(() => { if (!UI.topOverlay()) lose(); }, 50);
    });
  });
  UI.on("give-up", () => UI.closeOverlay("pop-rescue", lose));
  UI.on("next-level", () => { const done = lastPlayed; goMap(done); setTimeout(() => { if (S().level > LEVEL_COUNT) openTrialEnd(); else openLevel(S().level); }, 1300); });

  // shop
  UI.on("buy:", (id, el) => {
    if (id === "swap" && el.closest("#pop-goal")) {
      UI.bind("swap-count", S().boosters.swap); UI.bind("swap-price", SHOP.swap.cost[1]);
      return UI.openOverlay("pop-buyswap", "offer");
    }
    const item = SHOP[id];
    if (!item) return;
    if (item.money) return UI.openOverlay("pop-unpaid");
    const [cur, price] = item.cost;
    if (!spend(cur, price)) return cur === "coins" ? UI.openOverlay("pop-nocoins") : UI.toast("toast-nosugar");
    grant(item.give); Sound.sfx.coin();
    if (UI.current === "scr-play") Game.renderBoosters();
    if (el.closest("#pop-buyswap")) { UI.bind("swap-count", S().boosters.swap); $("#pop-buyswap").dataset.state = "bought"; }
    else UI.toast("toast-bag");
  });
  UI.on("view:", id => {
    if (id === "collection") { UI.closeAll(); if (S().newFlavor) {} return nav("scr-collection", renderCollection); }
    viewJelly(id);
  });
  UI.on("upgrade", doUpgrade);

  // settings
  UI.on("toggle:", k => {
    S().settings[k] = !S().settings[k]; Store.save(); syncSettings();
    if (k === "vibrate") vibrate(30);
  });
  UI.on("lang", () => { S().settings.lang = S().settings.lang === "en" ? "vi" : "en"; Store.save(); syncSettings(); });

  // saves
  UI.on("save:", n => saveSlot(+n));
  UI.on("load:", n => { if (Store.readSlot(+n)) { S().slot = +n; Store.save(); refreshTop(); renderSaves("idle"); UI.toast("toast-saved"); } });
  UI.on("confirm-overwrite", () => UI.closeOverlay("pop-overwrite", () => { if (pendingOverwrite) saveSlot(pendingOverwrite, true); pendingOverwrite = null; }));
  UI.on("cloud-save", cloudSave);
  UI.on("cloud-retry", cloudSave);
  UI.on("cloud-done", () => renderSaves("idle"));
}

// booster without stock → buy one with coins, or the swap offer pop-up
function onBoosterEmpty(k) {
  if (k === "swap") {
    UI.bind("swap-count", S().boosters.swap); UI.bind("swap-price", SHOP.swap.cost[1]);
    return UI.openOverlay("pop-buyswap", "offer");
  }
  if (spend("coins", SHOP[k].cost[1])) { grant({ [k]: 1 }); Game.renderBoosters(); UI.toast("toast-bag"); return; }
  UI.openOverlay("pop-nocoins");
}
function onBoosterIntro(k) {
  if (S().seen[k]) return false;
  UI.openOverlay(k === "spoon" ? "pop-spoon" : "pop-blender");
  return true;
}

// count popped jellies per flavour for the collection detail ("Đã nổ … khối")
function trackPopped() {
  const orig = Game.burstCells.bind(Game);
  Game.burstCells = function (cells, opts) {
    S().popped = S().popped || {};
    cells.forEach(([r, c]) => { const f = this.grid[r][c]; if (f && f !== "ice") S().popped[f] = (S().popped[f] || 0) + 1; });
    return orig(cells, opts);
  };
}

// ---------- boot ----------
Store.load();
UI.init();
Game.init({ onWin, onStuck, onBoosterEmpty, onBoosterIntro });
trackPopped();
wire();
refreshTop();
setInterval(() => { if (UI.current === "scr-home" || UI.current === "scr-map") refreshTop(); }, 30000);
document.addEventListener("visibilitychange", () => { if (document.hidden) Store.save(); });
window.addEventListener("online", () => { if (UI.current === "scr-saves" && $("#scr-saves").dataset.state === "offline") renderSaves("idle"); });
UI.bind("version", "Núng Nính · bản thử 0.1");

const q = new URLSearchParams(location.search);
if (q.get("level")) { UI.show("scr-play"); Game.start(+q.get("level")); lastPlayed = currentLevel = +q.get("level"); }
else if (q.get("screen")) { UI.show(q.get("screen")); }
else runSplash();
