// Núng Nính — static game data (levels, flavours, piece shapes, boosters).
"use strict";

const FLAVORS = {
  dau:     { name: "Dâu",      img: "assets/play/k_dau.png",     color: "#ff5c9a" },
  xoai:    { name: "Xoài",     img: "assets/play/k_xoai.png",    color: "#ffc93c" },
  ladua:   { name: "Lá dứa",   img: "assets/play/k_ladua.png",   color: "#3fc76f" },
  dauBiec: { name: "Đậu biếc", img: "assets/play/k_dauBiec.png", color: "#4a8dff" },
  cam:     { name: "Cam",      img: "assets/play/k_cam.png",     color: "#ff8a3d" },
  ice:     { name: "Đá lạnh",  img: "assets/play/k_da.png",      color: "#bfe7ff" },
};
const PLAY_FLAVORS = ["dau", "xoai", "ladua", "dauBiec", "cam"];

// Piece shapes as [row, col] cells. Weights favour small/medium pieces.
const SHAPES = [
  { id: "1",    w: 3, cells: [[0,0]] },
  { id: "2h",   w: 6, cells: [[0,0],[0,1]] },
  { id: "2v",   w: 6, cells: [[0,0],[1,0]] },
  { id: "3h",   w: 7, cells: [[0,0],[0,1],[0,2]] },
  { id: "3v",   w: 7, cells: [[0,0],[1,0],[2,0]] },
  { id: "4h",   w: 4, cells: [[0,0],[0,1],[0,2],[0,3]] },
  { id: "4v",   w: 4, cells: [[0,0],[1,0],[2,0],[3,0]] },
  { id: "5h",   w: 2, cells: [[0,0],[0,1],[0,2],[0,3],[0,4]] },
  { id: "5v",   w: 2, cells: [[0,0],[1,0],[2,0],[3,0],[4,0]] },
  { id: "o2",   w: 7, cells: [[0,0],[0,1],[1,0],[1,1]] },
  { id: "o3",   w: 2, cells: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]] },
  { id: "c1",   w: 4, cells: [[0,0],[1,0],[1,1]] },
  { id: "c2",   w: 4, cells: [[0,0],[0,1],[1,0]] },
  { id: "c3",   w: 4, cells: [[0,0],[0,1],[1,1]] },
  { id: "c4",   w: 4, cells: [[0,1],[1,0],[1,1]] },
  { id: "l1",   w: 3, cells: [[0,0],[1,0],[2,0],[2,1]] },
  { id: "l2",   w: 3, cells: [[0,0],[0,1],[0,2],[1,0]] },
  { id: "l3",   w: 3, cells: [[0,0],[0,1],[1,1],[2,1]] },
  { id: "l4",   w: 3, cells: [[0,2],[1,0],[1,1],[1,2]] },
  { id: "j1",   w: 3, cells: [[0,1],[1,1],[2,0],[2,1]] },
  { id: "j2",   w: 3, cells: [[0,0],[1,0],[1,1],[1,2]] },
  { id: "t1",   w: 3, cells: [[0,0],[0,1],[0,2],[1,1]] },
  { id: "t2",   w: 3, cells: [[0,1],[1,0],[1,1],[1,2]] },
  { id: "s1",   w: 2, cells: [[0,1],[0,2],[1,0],[1,1]] },
  { id: "z1",   w: 2, cells: [[0,0],[0,1],[1,1],[1,2]] },
  { id: "L5",   w: 2, cells: [[0,0],[1,0],[2,0],[2,1],[2,2]] },
  { id: "L5b",  w: 2, cells: [[0,0],[0,1],[0,2],[1,2],[2,2]] },
];
const SHAPE_BY_ID = Object.fromEntries(SHAPES.map(s => [s.id, s]));

// Board strings: 8 rows × 8 chars. . empty, D dâu, X xoài, L lá dứa, B đậu biếc, C cam, I đá lạnh (frozen)
const CHAR_FLAVOR = { D: "dau", X: "xoai", L: "ladua", B: "dauBiec", C: "cam", I: "ice" };

// stars: score thresholds for 1/2/3 stars. goals: flavour -> count ("ice" = break frozen blocks with the blender).
// tray: the first tray of the level (as in Figma), later trays are generated.
const LEVELS = {
  1:  { goals: { dau: 8 },  stars: [300, 600, 900] },
  2:  { goals: { xoai: 10 }, stars: [350, 700, 1000] },
  3:  { goals: { dau: 8, ladua: 8 }, stars: [450, 900, 1300] },
  4:  { goals: { dauBiec: 12 }, stars: [500, 950, 1400],
        board: ["........","........","........","........","........","BB....BB","XXL..LXX","XXL..LXX"] },
  5:  { goals: { cam: 12, dau: 8 }, stars: [600, 1100, 1600] },
  6:  { goals: { ladua: 14 }, stars: [650, 1200, 1700],
        board: ["........","........","C......C","C......C","........","........","DD.XX.DD","DD.XX.DD"] },
  7:  { goals: { xoai: 12, dauBiec: 10 }, stars: [800, 1400, 2000] },
  8:  { goals: { dau: 16 }, stars: [850, 1500, 2100],
        board: ["........","........","........","LL....LL","BB....BB","CCX..XCC","CCX..XCC","........"] },
  9:  { goals: { cam: 14, ladua: 12 }, stars: [900, 1700, 2400] },
  10: { goals: { dau: 14, xoai: 14 }, stars: [1000, 1800, 2600],
        board: ["........","........","........","........","X......X","XB....BX","XBL..LBX","XBLCCLBX"] },
  11: { goals: { dauBiec: 16, cam: 10 }, stars: [1100, 2000, 2800] },
  12: { goals: { dau: 12, dauBiec: 10 }, stars: [2700, 3200, 3700],
        startScore: 2480,
        board: [".......L","....X..L","......DD","XXBB.DBB","DDCC...L","DDCC...L","XXCXBBL.","BCCX.B.C"],
        tray: [["3h","dau"], ["o2","xoai"], ["L5","dauBiec"]] },
  13: { goals: { dau: 12, ice: 3 }, stars: [1800, 2400, 3000], intro: "frozen",
        startScore: 1340,
        board: ["D...XCCC","D...XCC.","DD..C.BC","DXXI.ILX","BXX.IBBC","DD.BB.BB","D.DLLBX.",".DDDLD.C"],
        tray: [["l1","cam"], ["o3","dau"], ["4h","xoai"]] },
  14: { goals: { xoai: 14, ice: 4 }, stars: [1400, 2200, 3000],
        board: ["........","........","..I..I..","........","........","..I..I..","LL....CC","LL....CC"] },
  15: { goals: { dau: 15, ladua: 15 }, stars: [1500, 2400, 3200],
        board: ["........","........","........","...II...","...II...","........","BB....XX","BB....XX"] },
};
const LEVEL_COUNT = 15; // map "Hồ Gươm đêm" has 15 nodes; after that the trial-end pop-up (P10)

// Levels past the hand-made ones are generated from the level number (deterministic).
function getLevel(n) {
  if (LEVELS[n]) return { n, ...LEVELS[n] };
  const rnd = mulberry32(n * 7919);
  const pick = () => PLAY_FLAVORS[Math.floor(rnd() * PLAY_FLAVORS.length)];
  const a = pick(); let b = pick(); while (b === a) b = pick();
  const goals = { [a]: 12 + (n % 5) * 2, [b]: 10 + (n % 4) * 2 };
  if (n % 3 === 0) { delete goals[b]; goals.ice = 2 + (n % 3); }
  const board = Array.from({ length: 8 }, () => Array(8).fill("."));
  for (let i = 0; i < 6 + (n % 6); i++) {
    const r = 4 + Math.floor(rnd() * 4), c = Math.floor(rnd() * 8);
    board[r][c] = "DXLBC"[Math.floor(rnd() * 5)];
  }
  if (goals.ice) for (let i = 0; i < goals.ice; i++) board[1 + Math.floor(rnd() * 5)][Math.floor(rnd() * 8)] = "I";
  const base = 1200 + n * 60;
  return { n, goals, board: board.map(r => r.join("")), stars: [base, Math.round(base * 1.6), Math.round(base * 2.2)] };
}

function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Praise shown when lines burst (FR-02: several lines at once multiply the score)
const PRAISE = ["Ngon!", "Tuyệt!", "Núng nính!", "Quá đỉnh!"];

const BOOSTERS = {
  spoon:   { name: "Muỗng",    img: "assets/play/b_muong.png" },
  blender: { name: "Máy xay",  img: "assets/play/b_xay.png" },
  swap:    { name: "Đổi khay", img: "assets/play/b_khay.png" },
};
