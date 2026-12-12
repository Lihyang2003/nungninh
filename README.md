# Núng Nính

Game xếp khối thạch trái cây trên khay 8×8, dựng từ bản thiết kế Figma
"Núng Nính · Game UI (Bài cuối kỳ)". Chạy thẳng trên trình duyệt, không cần cài đặt.

**Chơi thử:** https://lihyang2003.github.io/nungninh/

## Cách chơi

- Kéo khối thạch từ khay dưới lên bàn 8×8.
- Lấp đầy một hàng ngang hoặc cột dọc thì khối nổ, thạch bay về ô mục tiêu.
- Nổ nhiều hàng cùng lúc được nhân điểm.
- Gom đủ số thạch mục tiêu để qua màn; điểm cao hơn thì thêm sao.
- Đá lạnh chỉ vỡ khi dùng Máy xay.
- Hết chỗ đặt khối: dùng booster để cứu, hoặc chịu thua và mất 1 tim.

Booster: **Muỗng** xúc 1 ô, **Máy xay** phá vùng 3×3, **Đổi khay** đổi 3 khối mới.
Nâng cấp ở màn Nâng cấp để mạnh hơn.

## Chơi trên máy tính

Màn hình ngang (máy tính, tablet xoay ngang) tự chuyển sang bố cục rộng: bàn chơi lớn ở giữa,
điểm, mục tiêu, Núng Nính và booster bên trái, khay khối bên phải. Các màn menu giữ khung dọc ở giữa.

- Kéo khối bằng chuột: khối nằm ngay dưới con trỏ (trên điện thoại khối nổi lên trên ngón tay).
- Phím **1 · 2 · 3**: Muỗng, Máy xay, Đổi khay.
- Phím **Esc**: tạm dừng, hoặc đóng pop-up đang mở.
- Thêm `?layout=phone` hoặc `?layout=wide` vào địa chỉ để ép một bố cục.

## Có gì trong game

- 15 màn trên bản đồ Hồ Gươm đêm (màn 12 và 13 dựng đúng theo Figma).
- Cửa hàng, bộ sưu tập thạch, nâng cấp booster, điểm danh 7 ngày, hũ quà 30 sao.
- Tim hồi theo thời gian, cài đặt âm thanh / nhạc / rung, 3 ô lưu tiến trình.
- Âm thanh và nhạc tạo bằng Web Audio, tiến trình lưu trong trình duyệt (localStorage).

## Chạy trên máy

Mở `index.html` bằng một web server tĩnh bất kỳ, ví dụ:

```
npx serve .
```

Tham số tiện cho kiểm thử: `?level=13` vào thẳng màn 13, `?screen=scr-shop` mở thẳng một màn hình.

## Cấu trúc

```
index.html        trang được ghép sẵn (sinh bởi tools/build.mjs)
fragments/        HTML từng nhóm màn hình
css/              base.css (token, nút, bảng) + css riêng từng nhóm
js/data.js        thạch, hình khối, dữ liệu màn chơi
js/game.js        luật chơi trên khay 8×8
js/main.js        điều hướng, phần thưởng, cửa hàng, lưu tiến trình
js/state.js       trạng thái người chơi
js/audio.js       âm thanh
js/ui.js          khung màn hình, pop-up, toast
assets/           hình xuất từ Figma
tools/            build.mjs ghép index.html; cdp.mjs chụp màn hình bằng Chrome headless
```

Sửa fragment hoặc css xong thì chạy `node tools/build.mjs` để ghép lại `index.html`.
