# Group `system` — integration notes

Files: `fragments/system.html`, `css/system.css`. No JS. Every screen has a back button: `.rbtn[data-action="back"]`.

## #scr-upgrade — M10 Nâng cấp (Figma 19:6976, 19:7132, 19:7297, 19:7452, 19:7616, 19:7771)
Root attributes (JS sets these, CSS does the rest):
- `data-booster="spoon|blender|swap"`: which tab is selected. The selected tab scales 1.3056× and the yellow ring `.upg-ring` moves under it. It also sets the big art's size and position on the shelf.
- `data-level="1..5"`: current level. It turns on the first N pips. Level ≥2 also scales the big art 1.0889×, raises the rays to 0.9 opacity (0.35 at level 1) and shows the sparkle overlay `.upg-sparkle`.
- `data-state="buy|locked"`: `buy` shows a yellow button with "Nâng cấp · {price} xu". `locked` shows the locked button style with the `upgrade-locked-label` text, fades the next grid to 0.35, shows the lock icon and swaps the description colours (now = green, next = lilac).

Actions: `pick:spoon`, `pick:blender`, `pick:swap` (tabs), `upgrade` (big button; acts on the selected booster), `nav:shop` (the coin and sugar pills), `back`.
Binds: `coins`, `sugar`, `upgrade-name`, `upgrade-now`, `upgrade-next`, `upgrade-price`, `upgrade-locked-label`, `count-spoon`, `count-blender`, `count-swap` (number badges on the tabs). `data-bind-src="upgrade-art"` takes assets/play/b_muong.png, b_xay.png or b_khay.png.
Effect grids: `.upg-grid[data-grid="now"]` and `[data-grid="next"]` each hold 25 `<i>` cells in row-major order (index 0–24). Add `.is-on` to fill a cell (pink in the now grid, green in the next grid). Add `.is-on.is-key` for the cream-bordered "kept" cell.

| booster · level | upgrade-name | pips | now text → cells | next text → cells | button |
|---|---|---|---|---|---|
| spoon 1 (19:6976) | Muỗng | 1 | Xúc 1 khối → 12 | Xúc 2 khối → 12,13 | buy, "Nâng cấp · 400 xu" |
| spoon 2 (19:7132) | Muỗng | 2 | Xúc 2 khối → 12,13 | Mở ở màn 20 → 12,13 | locked, "Cấp 3 ở màn 20" |
| blender 1 (19:7297) | Máy xay | 1 | Phá 3×3 → 6,7,8,11,12,13,16,17,18 | Phá 3×4 → 6,7,8,9,11,12,13,14,16,17,18,19 | buy, "Nâng cấp · 500 xu" |
| blender 2 (19:7452) | Máy xay | 2 | Phá 3×4 → 6–9,11–14,16–19 | Mở ở màn 20 → 6–9,11–14,16–19 | locked, "Cấp 3 ở màn 20" |
| swap 1 (19:7616) | Đổi khay | 1 | Đổi cả 3 mảnh → 10,12,14 | Được giữ 1 mảnh → 10,14 + 12 as is-key | buy, "Nâng cấp · 450 xu" |
| swap 2 (19:7771) | Đổi khay | 2 | Được giữ 1 mảnh → 10,12,14 | Mở ở màn 20 → 10,14 + 12 is-key (the lock covers 12) | locked, "Cấp 3 ở màn 20" |

What changes from level 1 to level 2: the pip count, art ×1.0889, rays 0.35 → 0.9 opacity, sparkles on, the next grid fades, the lock shows and the button becomes locked. Tab badges in Figma show 3 (spoon), 1 (blender) and 0 (swap).
Note: for swap 2 the design context call was rate-limited, so its texts and cells come from the screenshot.
Animation: the rays rotate continuously (24 s loop). Sparkles twinkle (1.6 s) at level ≥2. Tab selection springs.

## #scr-settings — M11 Cài đặt (Figma 20:7393)
- Toggles: `.toggle` with `data-action="toggle:sound|toggle:music|toggle:vibrate|toggle:notify"`. Add the class `.is-off` for off. The design has notify off and the rest on.
- Language: `.lang[data-action="lang"]`. Add the class `.is-en` for English (base.css moves the knob).
- Buttons: "Lưu và tải tiến trình" → `nav:saves`; "Cách chơi" → `open:howto`; plus `back`.
- Bind: `version` ("Núng Nính · bản thử 0.1").

## #scr-saves — M12 Lưu và tải (Figma 20:7476 idle, 20:7573 saving, 20:7662 offline, 20:7758 saved)
Root `data-state="idle|saving|offline|saved"` picks the cloud card content. Each state block is a `[data-state="…"]` child inside `.sv-content`:
- idle: orange ring around the cloud icon, "Có {unsaved-count} màn chưa lưu" / "Lưu lên mây để không mất khi đổi máy.", yellow button "Lưu ngay" → `cloud-save`.
- saving: white ring, "Đang lưu…" / "Giữ mạng thêm vài giây nhé.", green progress bar. Set the CSS variable `--progress` (0..1, design value 0.61) on `#scr-saves`. Every slot button turns into the locked style and can't be pressed. The cloud icon pulses.
- offline: pink ring, "Mất mạng, chưa lưu được" / "Tiến trình vẫn còn trên máy này.", button "Thử lại" → `cloud-retry`.
- saved: green ring, "Đã lưu xong" / bind `cloud-saved-info` ("Vừa xong · Màn 12 · 32 sao"), green button "Đã lưu" → `cloud-done` (just closes or acknowledges).

Binds: `unsaved-count`, `cloud-saved-info`, `slot-N-label`, `slot-N-title` (N = 1..3).
Slots: `.sv-slot[data-slot="1|2|3"]` (3 shelves; the content area scrolls vertically, 780 px tall). Each slot takes one state class:
- `.is-current`: full jar, button "Lưu" (secondary) → `save:N`. Design: "Ô 1 · đang chơi" / "Màn 12 · 32 sao".
- `.is-filled`: full jar, buttons "Tải" (yellow) → `load:N` and "Ghi đè" (secondary) → `save:N`. Design: "Ô 2" / "Màn 9 · 21 sao".
- `.is-empty`: dark jar at 0.8 opacity, title in lilac, button "Lưu vào đây" → `save:N`. Design: "Ô 3" / "Còn trống".

## Assets
Downloaded to `assets/img/`: the screen art and icons for these three screens (rays, sparkles, lock, arrow, ring, tab art, pill icons, settings icons, toggles, cloud icons, jars, shadows, button icons).
Reused: assets/play/bg_play.png, b_muong.png, b_xay.png, b_khay.png and assets/ui/i_xu.png, i_duong.png.
