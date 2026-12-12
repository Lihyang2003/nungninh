# tutorials: integration notes

Files: `fragments/tutorials.html`, `css/tutorials.css`. Every element is a base.css overlay (`.overlay > .overlay__scrim + .pop-body`). The scrim is not clickable.
Common parts: `.panel`, `.awning`, `.sign`, and `.rbtn` close (X) with `data-action="close"`. The medium buttons are `.btn.tut-btn` (160×54, label 20px).

## #pop-howto: P00 Cách chơi (Figma 16:5176)
- `data-action="close"` on the X and on "Chơi thôi".
- Illustration "Hướng dẫn / Đầy hàng thì nổ" (15:173: 15:41 → 15:74 → 15:107 → 15:140). It loops every 3.5 s in CSS:
  the orange piece drops into the empty cell (spring), the row glows (`.ill__ray`), the row bursts (blocks scale 1.5 and fade, 12 coloured sparks `.ill__drop` fly out), and then everything springs back.

## #pop-frozen: P03 Cơ chế mới · Thạch đông đá (16:5036)
- `data-action="close"` on the X and on "Hiểu rồi".
- Illustration "Hướng dẫn / Thạch đông đá" (15:310). The loop is the same as howto, but the ice block (`.ill__ice`, `assets/play/k_da.png`) stays when the row bursts.

## #pop-spoon: P03 Cơ chế · Muỗng (16:5315)
- X: `data-action="close"`.
- "Hiểu rồi": `data-action="close"` + `data-confirm="spoon"`. After closing, JS arms the spoon booster.
- Illustration "Hướng dẫn / Muỗng" (15:405: 15:315 → 15:345 → 15:375). It loops every 3.1 s: the spoon springs in over the centre block, the block lifts (scale 1.15), the spoon scoops it up and right (the block fades out), and then everything springs back.

## #pop-blender: P03 Cơ chế · Máy xay (16:5451)
- X: `data-action="close"`.
- "Hiểu rồi": `data-action="close"` + `data-confirm="blender"`. After closing, JS arms the blender booster.
- Illustration "Hướng dẫn / Máy xay" (15:553: 15:409 → 15:457 → 15:505). It loops every 3.1 s: the blender springs over the 5×3 tray, and the middle 3×3 (ice included) shrinks into the blender centre and fades (`.ill__sucked`, with per-block `--dx/--dy`). Then everything springs back.

## #pop-unlock: P04 Mở khoá thạch mới (17:5924)
- `data-bind-src="unlock-img"`: the art of the new jelly (default is lychee `assets/img/58b26dc910862928.png`, 160.8×178 box, `object-fit: contain`).
- `data-bind="unlock-name"`: the jelly name ("Thạch vải").
- `data-bind="unlock-note"`: the subtitle ("Thưởng qua màn 13"). This is new: fill it with the level text, or leave it static.
- `data-bind="unlock-reward"`: the coin bonus text ("+50"). This is new.
- "Xem bộ sưu tập": `data-action="view:collection"` (Figma: SET_VARIABLE + navigate to the collection).
- "Để sau": `data-action="close"` (Figma: SET_VARIABLE + close).
- Rays `.unlock-rays` (pop/tia, "Hiệu ứng/Tia sáng xoay" 6:158): Figma turns them 90° every 9 s, linear. In CSS this is `rotate(360deg)` over 36 s, linear, infinite.
- No close X in Figma.

## Animation notes
- Base styles equal Figma "Bước=1", so with `prefers-reduced-motion` the illustrations rest on step 1.
- None of these pop-ups has a "pop/núng" in Figma, so no Núng was added.
- Keyframes: `tut-piece tut-burst tut-ray tut-drop` (3.5 s), `tut-spoon tut-scoop tut-blender tut-suck` (3.1 s), `tut-rays` (36 s). Timings come from the Figma AFTER_DELAY chains, and the springs use `--ease-spring`.
- Loops start when the overlay is shown, not on open. To restart them on open, JS can toggle `hidden` (they already restart because `display:none` resets the animations).

## Assets added to assets/img
Sparks `73c8a771edf3431e.svg` (pink), `69ac35eb45af8bfb.svg` (yellow), `f5335461685c951b.svg` (orange), `1299bfea58da2ad0.svg` (blue), `06352c244cbb01f7.svg` (green), and lychee `58b26dc910862928.png`.
These were downloaded too but are unused: the opacity-0 spark SVGs `7ae3025f1c3f09d7`, `5726ca3bef80768d`, `a92b491484b4c91e`, `9bbcb442e771463c`, `f4d13338ee4840d0`, and `5e4abf756f9c79a5.png`, which is identical to `assets/play/k_da.png`.
