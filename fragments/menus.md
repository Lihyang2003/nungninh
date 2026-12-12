# menus: integration notes

Files: `fragments/menus.html`, `css/menus.css` (every selector starts with the element id).
All four elements are `<section class="screen" hidden>`. Assets live in `assets/img/` (plus the shared `assets/ui/*`, `assets/play/b_xay.png`, `nung_play.png`, `star_empty.png`).

## #scr-splash: Splash (Figma 9:2 → 9:37 → 9:72)
- The logo grows from the small faded pose (9:2) to the big pose (9:37) with a CSS spring (0.8 s, 0.1 s delay). The bar and caption fade in at 0.6 s. This replays every time the screen is un-hidden.
- `data-bind="load-fill"`: the loading-bar fill. JS sets `style.width = "N%"` (0–100). It has an 18 px minimum (the empty pill in 9:37) and a 0.25 s width transition. At 100 % it matches 9:72.
- `data-bind="load-text"`: the caption. It starts as "Đang đổ thạch vào khuôn…". Set it to "Vào quán thôi!" when loading is done (9:72).
- There are no actions. JS moves on to home when loading finishes.

## #scr-home: Home (9:107)
- Resource pills (also on the map): `data-bind="hearts"`, `"coins"`, `"sugar"`. The coin and sugar pills are `<button data-action="nav:shop">` with a + icon. The hearts pill has no + in Figma, so it is a plain div with no action.
- Settings round button: `nav:settings`.
- Big play button "Chơi · Màn 12": `data-action="nav:map"` (home → level map). The level number is `<span data-bind="next-level">`. Change it to `play` if you want to skip the map.
- Bottom menu: `nav:shop` (Cửa hàng), `nav:collection` (Bộ sưu tập), `nav:upgrade` (Nâng cấp), `open:daily` (Điểm danh).
- Daily badge: `<b data-bind="daily-badge">1</b>` inside `.home-badge`. Setting its text to `""` hides the red dot (CSS `:has(b:empty)`).
- Animations: Núng idle (`.breathe`), sparkles twinkle (1.6 s), glow behind Núng and halo under the play button pulse. The plate is part of the background art.

## #scr-map: Level map "M03 Chọn màn" (9:206; states 14:5091 "mở màn 13", 14:5720)
- `.map-scroll` (`data-scroll="map"`) is a 390×844 scroller holding a 390×1530 world. Its scroll position 0 equals Figma (levels 9–15 visible, 9 cut off at the bottom). JS should scroll so the current node is centred, e.g. `scrollTop = node.offsetTop - 380`. It has `touch-action: pan-y`, because body has `touch-action: none`.
- Nodes 1–15 are all built (positions come from the 1530 px Figma map): `<button class="lv is-…" data-action="level" data-level="N" data-stars="0..3">`. State classes:
  - `.is-done`: blue node with the number and 3 star slots. `data-stars` sets how many are filled; the rest show the empty star (opacity .55, nearly invisible, as in Figma).
  - `.is-current`: big yellow node (76 px body), pulsing halo, 32 px number, z-index above the others.
  - `.is-locked`: purple node with a lock and no number.
  - The default HTML matches 9:206: levels 1–11 done (stars 3,3,2,3,3,1,3,2,3,3,2), 12 current, 13–15 locked.
- `#map-nung` (108×102, absolutely positioned inside `.map-world`): place it at `left = current.left − 84`, `top = current.top − 34`. Figma uses −34 for level 12 and −32 for levels 13 and 14, so −33 is fine. It has a 0.6 s left/top transition, so it walks when you move it.
- Gift jar: `data-action="open:giftjar"` (jar bob, halo pulse, sparkle twinkle).
- Fixed UI over the scroller: pills (same binds and actions as home), settings `nav:settings`, sign "Hồ Gươm đêm", home button `nav:home`, play button `data-action="play"` with `<span data-bind="next-level">`.

## #scr-transition: Transition into a level (20:7873 → 20:7898)
- A full-screen pink jelly wave with scalloped top and bottom edges, bubbles, cheering Núng (`assets/img/243581f8941e8aa9.png`, breathing) and the title `Màn <span data-bind="transition-level">12</span>`. z-index 80. Its `.trans-dim` layer blurs and darkens whatever is behind it.
- With no class it shows the covered pose (20:7898).
- `.is-in`: the wave rises from below and covers the screen in 0.5 s, the dim layer fades in, and Núng pops in.
- `.is-out`: the wave keeps rising off the top and reveals the screen in 0.5 s. It has `pointer-events: none`.
- Suggested JS: set the level text, un-hide, add `.is-in`, wait 500 ms, swap to the play screen, replace `.is-in` with `.is-out`, wait 500 ms, hide and remove the class.
- Figma's MCP rate limit blocked `get_design_context` for these two frames. They were built from screenshots: colours were sampled (#ff5c9a → #bf235e) and the title (t-xl) and Núng sizes measured to match pixel bounds. The Núng art is the same asset another group had downloaded.
