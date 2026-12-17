# Lane U, vòng 4: một lời mời khi đi bộ

## Done

Trên nhánh `lane/u-ui-art`, mốc trước sửa `37e1c84`. Nút duy nhất gọi hành động của đối tượng đang được ưu tiên. Không còn nút riêng `.noel-meet`, `.village-door` hay đường đi từ Noel sang Vẫy tay.

- `src/ui/prompts.ts:12` và `src/ui/index.ts:42`: `prompt:show` nhận `{ id, label, icon, key, priority, action }`, `prompt:hide` nhận `{ id }`. Mỗi nguồn chỉ phát khi thay đổi. `mountPrompts` chọn điểm cao nhất, giữ thứ tự đến nếu hòa, chọn lại khi nguồn rút. Không quét collider mỗi khung hình. API ở `src/ui/README.md`.
- `src/village/doors.ts:91` giữ tên riêng của cả tám cửa, kiểm tra lại khoảng cách lúc kích hoạt. `src/santa/encounter.ts:79` giữ hội thoại, quà và điều kiện mời của Y. `src/social/index.ts:47` dùng đúng lệnh mời ngồi của Q; `src/social/hud.ts:438` khóa nút phụ khi thu vòng hoặc có gợi ý ghế trên desktop.
- `src/ui/prompts.ts:28`: thu lời mời khi mở menu, vòng đôi, cửa sổ hội thoại, bàn phím ảo hoặc màn chuyển cảnh. Nút ẩn có `hidden`, `disabled` và `inert`, xóa nhãn, icon và phím; kiểm lại trạng thái khi nhấn. Bỏ qua IME, ô nhập, phím bổ trợ và không kích hoạt lặp khi giữ phím.
- `src/ui/walk-hud.css:86` và `:103`: hai thẻ tên đều 82 × 24,5 px, tâm trùng huy hiệu, không vẽ tên trong cảnh khi mở menu. Chip dùng viền men xanh, chân dung có sẵn từ hội thoại và các mask cửa, ghế của bộ Astra. Huy hiệu phím chỉ hiện với con trỏ chính xác.

## Evidence

Đã mở bảng 68 ảnh trong `lanes/review/`, xem riêng [menu cũ](../review/r14-menu-667.jpg), [HUD cũ](../review/r14-hud-667.jpg), [hội thoại cũ](../review/r14-santa-talk-667.jpg), [tên trước đó](../review/r12-names-667.jpg) và [cảnh đi bộ](../review/r13-ingame-667.jpg). Vấn đề nút thừa không thể kết luận chỉ từ ảnh. Kiểm tra DOM và hành vi trên bản Vite chạy thật, không dùng `--wire`.

### Ảnh đã mở xem, 667 × 375

| Lời mời | Ưu tiên | Kích thước CSS | Chạm và phím |
| --- | ---: | ---: | --- |
| [Cửa nhà mình](shots4/667-door-07.jpg), [tiệm bánh](shots4/667-door-04.jpg) | 30 | 176,17 × 46 và 183,91 × 46 | Chạm vào/ra 01 và 07, E vào/ra 04. Kiểm đúng `interior_XX` và biển Ra quảng trường. |
| [Gặp ông già Noel](shots4/667-santa.jpg) | 20 | 216,41 × 52 | Chạm, đóng rồi G mở lại [hội thoại](shots4/667-talk.jpg) có tên Công Túa. |
| [Ngồi](shots4/667-bench.jpg) | 10 | 111,70 × 46 | Chạm, Dừng, B và Dừng. [Hai người ngồi](shots4/667-sit.jpg) chụp khi bong bóng đã tự tan. |

[Menu tại Noel](shots4/667-menu-santa.jpg): hai thẻ bắt đầu ở x=110 và 200, cùng y=63, cách nhau 8 px. Không có tên cảnh đang hiển thị. [Menu có inset mô phỏng](shots4/667-notch.jpg) trái/phải 44, trên 6, dưới 21 px. [Phím trên desktop](shots4/1366-keys.png) là ba phần cắt 300 × 86 từ 1366 × 768, giữ tỉ lệ 1:1. Tám JPEG là bản sao nguyên tệp từ lần chạy cuối. Ảnh và JSON đo gốc ở `assets-src/U-ui-art/r4/after`, không vào dist.

`tests/e2e/walk-hud.mjs:105`, `:196`, `:207` kiểm đúng một nút trong DOM gồm cả selector cũ, đúng một nút theo vai trò và tên, tâm nhận chạm bằng `elementFromPoint`, phím, vùng bấm ≥46 px, không ép click. Thử hai đề nghị giả lập đồng thời với Noel để kiểm ưu tiên và phục hồi. Thử focus, `click()`, sự kiện tổng hợp và phím khi ẩn. Mở vòng đôi thì chip nhường chỗ, thu lại thì Ngồi hoạt động. `src/village/doors.test.mjs:81` dùng chính bộ xử lý mới cho cả ba tier.

Bốn cỡ: 52 trạng thái, 419 lượt đo vùng chạm, 0 lỗi giao nhau hoặc ra biên trong bộ đo HUD. Không tính nhãn vào số vùng chạm.

| Khung hình | Trạng thái | Lượt đo |
| --- | ---: | ---: |
| 667 × 375 | 20 | 137 |
| 844 × 390 | 12 | 92 |
| 932 × 430 | 12 | 92 |
| 1366 × 768 | 8 | 98 |

Hai lỗi phát hiện trong khi chạy đã sửa và kiểm lại: sự kiện click tổng hợp từ nút ẩn làm đóng menu ở pha capture; Tiếp và Để sau chồng 1 px theo chiều ngang. `src/santa/encounter.css:41` tăng khoảng dành cho nút đóng, nay mép phải Tiếp x=585, mép trái Để sau x=597, cách 12 px.

### Lệnh và trích đầu ra thật

Node 24.18.0, Chromium 158.0.8127.18 headless, từng trình duyệt một. Tất cả lệnh dưới thoát 0.

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test src/**/*.test.mjs
ℹ tests 104
ℹ suites 0
ℹ pass 104
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5955.5222

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-ZcxcrHJ0.js                   751.00 kB │ gzip: 288.13 kB
✓ built in 701ms

$env:QA_CHROME="C:/Users/Admin/AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe"
node tests/e2e/walk-hud.mjs
667 priority, menu inert, hidden key, focus and script OK
667 Santa dialog tap
667 Santa dialog g
667 seat yields to wheel and returns OK
667 bench sit/stop tap
667 bench sit/stop b
01 Vào nhà Ra quảng trường tap
04 Vào tiệm bánh Ra quảng trường E
07 Vào nhà mình Ra quảng trường tap
UI 503, DPR 1 next/prev/mute/close OK
UI 503, DPR 2 next/prev/mute/close OK
4 viewports: OK
~~~

Kiểm tra tĩnh Impeccable trên TS và CSS đã sửa: `[]`. `git diff --check` sạch. Tổng `dist/assets` chưa gzip: JS 1.812.578 → 1.812.290 byte (−288), CSS 120.482 → 119.122 (−1.360), WebP 376.618 không đổi. Tier 0/1/2 thêm 0 draw call và 0 tam giác theo kiểm kê mã, chỉ DOM và CSS. Không phát sinh texture: giữ đúng chân dung đã nhúng và bộ Astra có sẵn, `public/ui` vẫn 44 WebP, 1.135.328 byte.

## Not verified / risks

Kiểm thử đặt vị trí qua `__ctx` để đến gần đối tượng, không chứng minh lộ trình từ lúc xuất phát. Dùng người đồng hành cục bộ, không thử hai máy thật, VoiceOver, TalkBack, rung vật lý hoặc FPS. Không chạy riêng hành trình qua dev server của `tests/e2e/doors.mjs`; đã đổi hai selector và kiểm cú pháp bằng `node --check tests/e2e/doors.mjs`. Hai lần giả lập HTTP 503 không thay cho thử offline hoàn toàn.

## Requests to coordinator

Không cần sửa entry hoặc kiểu dùng chung. Khi ghép phiên bản cửa, giữ sự kiện của M thay cho nút cũ và chạy lại `node tests/e2e/walk-hud.mjs`.
