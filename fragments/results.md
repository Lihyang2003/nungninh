# results group — integration notes

Files: `fragments/results.html`, `css/results.css`. No JS. All coordinates are Figma frame px.

## #scr-win — M06 Qua màn (14:3589…14:4002; màn 13: 14:4109…14:4521)
- Root `data-stars="0|1|2|3"`: how many of the stars `[data-star="1|2|3"]` are earned. Without `.is-playing` it shows the end pose (frame /5).
- Add `.is-playing` to run the Figma sequence: rays and glow grow, Núng pops in, confetti bursts from (195,230) and drifts down, the card rises 150px. Earned stars then drop in with a spring (0.40 s each, at 0.55 s / 0.95 s / 1.35 s). The note and rewards pop in at 1.75 s, and the buttons slide up at 2.0 s. Remove the class and add it again (with a reflow in between) to replay.
- Rays rotate all the time (14 s per turn). Núng does an idle hop loop.
- `data-bind="win-level"` (title "Qua màn N!"), `"win-score"` (Figma writes the score as "3 340", with a space between thousands; JS counts it up during stars 1–3), `"win-note"` (the line under the score: "Kỷ lục mới" for màn 12, "Dùng 1 Máy xay" for màn 13).
- Rewards: `data-bind="reward-coins"` and `"reward-sugar"` (number only; the "+" is static). Each reward block is `[data-reward="coins|sugar"]`, so you can hide it.
- Actions: `next-level` ("Màn tiếp"), `nav:home`.
- What differs between màn 12 and màn 13: the level, score, note text and reward amounts. Both have 3 stars.

## #scr-lose — M07 Thua màn (14:4669 → 14:4726)
- `.is-playing` runs the entrance: Núng melts in, the puddle spreads, drops scatter, the card rises, buttons slide in. Without it, it shows the end pose. Núng does a sad wobble loop.
- Goals still missing: `.goal-slot[data-goal="0..2"]`, each with an img `data-bind-src="lose-goal-N-img"` and a count `data-bind="lose-goal-N-count"`. Hide unused slots with `hidden`. With 2 slots the layout matches Figma. With 1 slot it is centred. With 3 it becomes a compact centred row (uses CSS `:has`).
- `data-bind="lose-hearts-lost"` (the "1" in "−1"). The heart row is `[data-part="heart-loss"]`, so you can hide it. `data-bind="lose-tip"` is the tip text.
- Actions: `replay` ("Chơi lại"), `nav:home`.

## #pop-pause — M05 Tạm dừng (16:5629; 24:7925)
- Actions: `close`, `resume` ("Chơi tiếp"), `replay` ("Chơi lại"), `nav:home` ("Về nhà"), `toggle:sound`, `toggle:music` (`.toggle`; add `.is-off` for the off state).
- The màn 13 variant looks the same as màn 12 and shows no level number. I added `data-level` on the root as a data-only hook and no visible text.
- The "Chơi lại" and "Về nhà" buttons are the medium size (`.btn--m`: 54 tall, 20px label, 22px icon), defined in results.css.

## #pop-rescue — P07 Hết chỗ · cứu ván (16:5751)
- Actions: `rescue:blender` ("Dùng Máy xay"), `give-up` ("Chịu thua", medium secondary button).
- The 5×3 tray with the blender is a static demo. The blender bobs.
- The design has no booster count here, so nothing is bindable.

## #pop-goal — P02 Mục tiêu màn (16:4794 màn 12, 16:4916 màn 13)
- `data-bind="goal-level"` (title "Màn N").
- Goal slots `[data-goal="0..2"]`, each with an img `data-bind-src="goal-N-img"` and a count `data-bind="goal-N-count"` (number only; the "×" is static). Unused slots get `hidden`. The 1-slot and 3-slot layouts work the same way as in #scr-lose.
- Booster picks, from the "Booster mang theo" component (15:557 / 15:568 not picked; 15:562 / 15:573 picked):
  - `button.pick[data-action="pick:spoon"]` and `button.pick[data-action="pick:blender"]`. Toggle `.is-picked`: green background, bigger art and a check mark. When not picked it shows the count badge `data-bind="pick-spoon-count"` / `"pick-blender-count"`.
- `buy:swap`: the "Ô booster · Đổi khay · Hết" tile (greyed tray with a green +).
- Actions: `play` ("Chơi"), `close`.
