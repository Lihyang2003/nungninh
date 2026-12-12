# meta: integration notes (shop, collection, jelly detail)

Files: `fragments/meta.html`, `css/meta.css`. New assets are in `assets/img/`. Existing project assets are reused (bg_play, b_*, nung_play, i_xu, i_duong, btn_close).
Note: Figma draws the sign's wood border *inside* the box, but base `.sign` draws it outside, so the title sits 4px low. meta.css fixes this for my three signs (`padding:2px 22px 4px`). Other groups probably have the same 4px offset.

## #scr-shop: M08 Cửa hàng (Figma 18:6306)
- `data-action="back"` is the round back button (top-left).
- `data-bind="coins"` / `data-bind="sugar"` are the resource pill numbers. The design has **no hearts pill** on this screen, so there is no `hearts` bind.
- `.scroll` (top 132, height 712) scrolls vertically. Its content is 1026px tall. The header (bg, awning, sign, pills) stays fixed above it.
- Buy buttons are the `.price` buttons, `data-action="buy:<id>"`:

| id | label in design | price | currency | gives |
|---|---|---|---|---|
| `combo` | Combo khai trương | 49 000đ | real money | 1 000 xu + 3 Muỗng + 2 Máy xay |
| `spoon` | Muỗng ×1 | 120 | xu (coins) | 1 Muỗng booster |
| `blender` | Máy xay ×1 | 300 | xu | 1 Máy xay booster |
| `swap` | Đổi khay ×1 | 200 | xu | 1 Đổi khay booster |
| `coins-500` | 500 xu | 5 | đường phèn (sugar) | 500 xu |
| `coins-1500` | 1 500 xu | 12 | đường phèn | 1 500 xu |
| `coins-5000` | 5 000 xu | 35 | đường phèn | 5 000 xu |
| `sugar-20` | 20 viên | 22 000đ | real money | 20 đường phèn |
| `sugar-60` | 60 viên | 59 000đ | real money | 60 đường phèn |
| `sugar-150` | 150 viên | 129 000đ | real money | 150 đường phèn |

## #scr-collection: M09 Bộ sưu tập (Figma 18:6661; Vải-unlocked variant 18:6761)
- `data-action="back"` is the back button. The pills are `<button data-action="nav:shop">` with `data-bind="coins"` / `"sugar"`.
- Progress: `[data-bind-progress="collection"]` is the bar. Set `el.style.setProperty('--p', owned/total)` (0–1; the fill animates). `data-bind="collection-count"` is the text, e.g. `5 / 9`.
- Cards are `button.card[data-jelly="<id>"][data-action="view:<id>"]`, in this order: dau, xoai, ladua / dauBiec, cam, vai / dua, caphe, cauvong.
  - `.is-owned` (default): colour art + name (`.card__name`).
  - `.is-locked`: dark silhouette + lock icon + unlock condition (`.card__need`), with the name hidden. Cards with `.has-shade` have a designed silhouette (`.card__shade`). The others fall back to a CSS-darkened copy of their art. The `.card__need` text is empty for the 5 cards that start owned in the design.
  - `.is-new` (frame 18:6761): pulsing glow behind the jelly, a "Mới" badge, and a pop-in on the art. Add it when a flavour unlocks and remove it after the first view.
  - `.no-art` (dua, caphe, cauvong): the design has no colour art for these yet, so they keep showing the silhouette even when owned.
- Design state: 5/9 owned, with vai, dua, caphe and cauvong locked. In variant 18:6761, vai becomes `is-owned is-new` and the count reads 6 / 9.

## #pop-jelly: P12 Chi tiết thạch (Figma 18:6462 Xoài; also 18:6562, 19:6572, 19:6670, 19:6767, 19:6864)
- Binds: `data-bind-src="jelly-img"` (the image sits in a 200×200 box with `object-fit:contain`, so any art fits), `data-bind="jelly-name"` (sign text), `data-bind="jelly-desc"`, and `data-bind="jelly-popped"` (the number only, inside "Đã nổ … khối"). The root has a `data-jelly` attribute (informational).
- `data-action="close"` is on the × button, the "Đóng" button and the scrim.
- Animation: the light rays rotate (18s loop). The pop-in comes from base `.overlay.is-open`.

Flavour data (texts copied exactly from Figma; popped counts are the design's sample values):
```js
const JELLIES = {
  dau:     { name: "Dâu",      title: "Thạch Dâu",      desc: "Mềm nhất tiệm, hay rung khi vui.", popped: "2 310", img: "assets/play/nung_play.png" },            // 19:6572 (Dâu = Núng herself)
  xoai:    { name: "Xoài",     title: "Thạch Xoài",     desc: "Ngọt lịm, mê nắng hè.",            popped: "1 204", img: "assets/img/b6028caa11b9df70.png" },   // 18:6462
  ladua:   { name: "Lá dứa",   title: "Thạch Lá dứa",   desc: "Thơm mát, ít nói.",                popped: "980",   img: "assets/img/483ae24c3022ce47.png" },   // 19:6670
  dauBiec: { name: "Đậu biếc", title: "Thạch Đậu biếc", desc: "Đổi màu khi gặp chanh.",           popped: "1 045", img: "assets/img/6d699e343e98dd5c.png" },   // 19:6767
  cam:     { name: "Cam",      title: "Thạch Cam",      desc: "Nhiều nước, hay cười to.",         popped: "1 122", img: "assets/img/54d4e00f3a201b66.png" },   // 19:6864
  vai:     { name: "Vải",      title: "Thạch Vải",      desc: "Áo gai, lòng trong veo.",          popped: "0",     img: "assets/img/58b26dc910862928.png",
             shade: "assets/img/c67f33ffcf57a233.png", unlock: "Qua màn 13" },                                                                       // 18:6562
  // collection-only (no detail frame, no colour art in the design: only the locked silhouette)
  dua:     { name: "Dừa",      title: "Thạch Dừa",      desc: "", img: null, shade: "assets/img/7dbf3c3cc0c5b57f.png", unlock: "Qua màn 16" },
  caphe:   { name: "Cà phê",   title: "Thạch Cà phê",   desc: "", img: null, shade: "assets/img/38a49a8474ab7c96.png", unlock: "Qua màn 20" },
  cauvong: { name: "Cầu vồng", title: "Thạch Cầu vồng", desc: "", img: null, shade: "assets/img/e9fcc9c55f9848d1.png", unlock: "Đủ 60 sao" },
};
```
The titles for dua, caphe and cauvong ("Thạch …") follow the pattern of the others and are not in Figma. Their desc and colour art are not designed. The detail pop-up for a locked jelly is not designed either.
