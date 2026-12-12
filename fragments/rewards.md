# rewards: integration notes

Files: `fragments/rewards.html`, `css/rewards.css`. Assets are in `assets/img/` (plus the existing `assets/ui/i_xu.png`, `assets/ui/i_duong.png`, `assets/play/b_khay.png`, `assets/ui/btn_close.svg`).
Each pop-up is `.overlay > .overlay__scrim + .pop-body`. Card content sits in a `.rw-card` positioned at the Figma card origin, and its children use card-local px.
The Núng art on the pop-ups uses `.breathe`.

## #pop-daily: P01 Điểm danh (17:5663 chưa nhận, 17:5833 đã nhận)
- Root `data-state="ready"` (can claim today) or `"claimed"` (already claimed today). Each state shows its own Núng (wink or happy), hint line and button.
- Days: `.rw-day[data-day="1".."6"]` and `.rw-day7[data-day="7"]` (the wide "Hũ quà" tile). Each one takes one state class:
  - `.is-claimed`: body at 55% opacity, coin at 40%, green tick stamp (pops in)
  - `.is-today`: yellow tile, dark text, coin bobs
  - `.is-future`: plain purple
  - Figma has no claimed or today look for day 7. I made one up: `.is-claimed` dims it and adds a tick, and `.is-today` turns it yellow.
- Binds: `day-N-reward` (amount under day N; design values 20/30/40/60/80/100), `daily-reward` (number in "Nhận 60 xu"), `daily-next-reward` (number in "Mai quay lại nhận 80 xu nhé.").
- Actions: `claim` (green "Nhận … xu", ready state only), `close` (the ✕ button, and "Xong" in the claimed state).
- After `claim`: set day 4 (today) from `.is-today` to `.is-claimed`, then set root `data-state="claimed"`.

## #pop-giftjar: P05 Hũ quà (17:6028 đang đóng, 17:6103 đã mở)
- Root `data-state="closed"` or `"open"`. Switching to `open` animates it like Figma's smart-animate:
  - the panel grows from 330 to 372 px
  - the jar shrinks to the bottom and the glow swaps
  - 3 rewards fly out of the jar mouth (staggered spring), then "Nhận hết" rises in
- While closed, the jar wiggles and the glow pulses. The ✕ button only shows while closed (the Figma open frame has none).
- Actions:
  - `open-jar`: the jar itself (`button.rw-jar`). JS grants the rewards and sets `data-state="open"`.
  - `claim-jar`: "Nhận hết", which collects the rewards and closes.
  - `close`: the ✕ button.
- Binds: `jar-progress` (the "30" in "Đủ 30 sao rồi. Chạm vào hũ!"), `jar-coins` (+150), `jar-sugar` (+3), `jar-swap` (+1).
- `data-bind="jar-fill"` is the fill of a small star bar. **This bar is not in Figma**, so it is hidden. It only shows when JS adds class `.is-filling` to `#pop-giftjar`; set the fill's `style.width` to a %.
- Reward images are fixed: coin bag `2f7fc103e0e69879.png`, sugar `i_duong.png`, swap tray `b_khay.png`.

## #pop-nocoins: P08 Thiếu xu (17:6143)
- Sad Núng and the line "Chơi thêm vài màn hoặc ghé cửa hàng nhé." Bind: `coins` (current coins, 1250).
- Actions: `nav:shop` ("Vào cửa hàng"), `close` ("Để sau" and ✕).

## #pop-buyswap: P06 Mua Đổi khay (17:6233 mời mua, 17:6307 đã mua)
- Root `data-state="offer"` or `"bought"`. On `bought`:
  - the panel shrinks from 372 to 330 px
  - the tray art grows and the glow turns green
  - the green tick badge pops in
- Actions: `buy:swap` ("Mua · 200 xu", offer only), `close` ("Tuyệt!" in bought, and ✕).
- Binds: `swap-count` ("Đang có 0"), `swap-price` (200).

## #pop-overwrite: P09 Ghi đè bản lưu (17:6347)
- Asks before saving over an occupied save slot. Binds: `overwrite-slot` (2) and `overwrite-level` (9) in "Ô 2 đang lưu màn 9."
- Actions:
  - `close`: "Giữ bản cũ", the primary/safe choice, which keeps the old save. ✕ also closes.
  - `confirm-overwrite`: the small purple "Ghi đè", which overwrites the slot.

## #pop-trialend: P10 Hết bản thử (17:6427)
- Shown when the player finishes the last level in this trial/demo build. The next level ("Màn 14 đang được nấu") isn't made yet ("still cooking"), and the pop-up thanks them for playing.
- Binds: `trial-next-level` (14), `trial-last-level` (12, in the replay button).
- Actions:
  - `nav:home`: "Về nhà" with the house icon `c0ffabbf92002e9c.svg`.
  - `level` with `data-level="12"`: "Chơi lại màn 12", replay the last playable level. Update `data-level` together with the bind.
  - `close`: ✕.

## #pop-unpaid: P11 Bản thử chưa thanh toán (18:6238)
- Shown when the player taps a real-money purchase (e.g. a shop pack priced in money) in this prototype. It explains: "Chưa nối cổng thanh toán thật. Khi phát hành, bước này mở bảng thanh toán của kho ứng dụng." In other words, no real payment gateway is connected yet; the released game would open the app store's payment sheet here.
- Nothing is bought. Actions: `close` ("Đã hiểu" and ✕).

## Toasts: #toast-bag (18:6199), #toast-nosugar (18:6212), #toast-saved (18:6225), #toast-locked (19:6557)
- Text: "Đã vào túi đồ!" (green ✓), "Thiếu đường phèn" (pink ⚠), "Đã lưu tiến trình" (green ✓), "Chơi tiếp để mở nhé" (purple lock). Frame T Chưa mở khoá shows the text "Chơi tiếp để mở nhé".
- Position: a pill centred at x=195, top 118, with auto width (204/247/230/261 px, matching Figma). z-index 95, no scrim, `pointer-events:none`. They are direct children of `#stage`.
- Show: remove `hidden` and add `.is-show`. It drops in from top −70 (the Figma "▸ vào" pose) with a bounce, 0.55 s.
- Hide: add `.is-hiding` (slides back up, 0.25 s), then set `hidden` and remove both classes. A good on-screen time is about 1.6 s.
- To re-trigger while already showing: remove `.is-show`, force a reflow, then add it again.

## New data-actions
`claim-jar`, `confirm-overwrite` (plus the existing `claim`, `open-jar`, `buy:swap`, `nav:shop`, `nav:home`, `level`, `close`).
