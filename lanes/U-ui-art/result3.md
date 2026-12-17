# Lane U, vòng 3: HUD đi bộ

## Done

**Đã sửa V11, V12 và thẻ tên G6 trong CSS của bản build thường. Còn một điểm nối thuộc điều phối:** menu, rung, chip Santa và ghế nằm trong `createWalkHud`. `src/main.ts` chưa gọi factory này. Ảnh sau có menu chụp bằng bản ghép thử trong bộ nhớ, không phải bản phát hành. Xem lệnh và điểm nối ở cuối.

Mốc đầu `2849f3c`, sau ghi chú round 13 đã fast-forward `lane/u-ui-art` tới `main@5fd9fbb` và kiểm lại. Không đổi `src/main.ts`, `src/social/**`, G, M, X, service worker, dependency hoặc scene 3D.

- `src/ui/winter.css:1`, `src/ui/walk-hud.css:1`: căn theo bốn inset, lề và khoảng trống 12 px, nút hàng trên 46 px (tối thiểu brief 44). Trái có toàn màn hình khi R cung cấp, hai huy hiệu và về gốc cây. Phải là thư, chat và âm thanh. Khi có cuộc gọi, thêm hàng riêng ở máy thấp. Giữ trạng thái ấn, vô hiệu, báo tin, focus và giảm chuyển động.
- `src/ui/walk-hud.css:73`: giữ đúng `.gs-ribbon` của G6 bên dưới huy hiệu và `.gs-nameplate` trên nhân vật. 667×375, “Công Túa” từ 63,70 × 18,50 lên 75,70 × 24,50 px, đệm ngang từ 6 lên 12. Khoảng trống tới tên “Anh” từ 5 lên 23,59 px. Không thêm nhãn trùng.
- `src/ui/walk-hud.css:94`: chuyển nút cửa thật ra giữa đáy, lấy chữ từ aria-label, giữ nguyên tên tiệm bánh và cửa ra. Không đảo z-index để chặn Q. Ẩn lời mời khác khi có cửa, hộp thoại, chụp ảnh hoặc vòng Q đang mở. Thu HUD khi chat; tủ đồ và chat vẫn do X và Q xử lý.
- `src/ui/index.ts:27`, `src/ui/walk-hud.css:150`: nút men xanh dùng chân dung đang chọn và dấu bốn cánh. Mở ra mới hiện hàng công cụ và vòng Tủ đồ, Ngắm cây, Vẫy tay. Dùng chính nút gốc, Esc thu menu trước khi về cây. Không sao chép bánh xe Q7. `src/ui/index.ts:87` đọc collider của Santa, gợi ý ghế của Q. Gặp ông già Noel gọi vẫy tay, việc tặng quà vẫn tự kích hoạt theo khoảng cách. Ngồi đi qua lời mời của Q. `src/ui/feedback.ts:7` yêu cầu rung 8 ms khi nhấn thật trên nút hợp lệ, bỏ qua sự kiện tổng hợp, giảm chuyển động và API không dùng được.
- `src/ui/winter.css:5`: `src/ui/hud-masks.webp` là alpha 400 × 400 của bộ 25 biểu tượng gốc, lượng tử hóa và nén còn 16.250 byte. Vite nhúng vào CSS bằng `?inline`, không cần GET atlas mới thấy dấu đóng, loa và hai mũi tên. Không phụ thuộc riêng vào việc cache đã ấm.

## Evidence

Đã mở bảng tổng hợp `lanes/review/`, xem riêng `r6-walk-jump-667.jpg`, `r7-santa-667.jpg`, `r8-wardrobe-667.jpg`, `r9-q7-wheel-667.jpg`, `r12-names-667.jpg` và hai ảnh của V `shots/r3/q7-doors.webp`, `shots/r3/offline.webp`. Ảnh G6 cho thấy chữ áp viền đỏ. Ảnh Q7 chỉ cho thấy cụm tim gọn, không chứng minh cửa nhận chạm.

Đã xem ảnh chạy và mở lại cả bảy bảng WebP dưới đây. Mỗi hàng so trước (skin `5fd9fbb`) với sau (factory U ghép bằng `--wire`), không ghép giả nút lên ảnh. Cột dưới là số vùng chạm chính thực sự hiện, gồm cả vòng joystick, không tính thẻ chữ hay phần tử chỉ hiện khi focus. Hộp thoại modal chỉ đếm phần tương tác bên trong. Chip ngữ cảnh không phải nút thường trực.

| Ảnh trước/sau | Dạo | Gần nhau, mở Q | Santa | Ghế | Cửa | Trong nhà | Tủ đồ | Chat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [667 × 375](shots3/667x375.webp) | 13→5 | 18→11 | 13→6 | 13→6 | 14→6 | 12→4 | 10→10 | 4→3 |
| [844 × 390](shots3/844x390.webp) | 13→5 | 18→11 | 13→6 | 13→6 | 14→6 | 12→4 | 10→10 | 4→3 |
| [932 × 430](shots3/932x430.webp) | 13→5 | 18→11 | 13→6 | 13→6 | 14→6 | 12→4 | 10→10 | 4→3 |
| [1366 × 768](shots3/1366x768.webp) | 15→15 | 15→15 | 15→16 | 15→15 | 16→16 | 8→8 | 10→10 | 10→3 |

- [Menu và inset](shots3/menu.webp). `tests/e2e/walk-hud.mjs:79` đo `getBoundingClientRect`, giao hai trục trên 0,5 px, biên, kích thước, nhãn bị cắt, khoảng cách hàng trên. `--wire`: 49 trạng thái, 404 vùng chạm, không phát hiện giao nhau. `--css`: 37 trạng thái, 455 vùng chạm, cũng không giao nhau nhưng màn đi bộ điện thoại vẫn 13. Inset giả lập trái/phải 44, trên 6, dưới 21 px. Thử Esc, chuyển Anh rồi về Công Túa, mở tủ, chat, bấm Santa thấy `wave`, bấm Ngồi rồi Dừng. Rung giả lập `[]` khi giảm chuyển động và `[8]` sau một lần nhấn khi bật lại. Hàng thoại là fixture hiện các nút Q, không gọi thật.
- [V11, không cần factory](shots3/V11.webp). Đối chứng G6 + Q7 có 4 giao nhau tại cửa 01: tim ở ba cỡ cảm ứng, ảnh Q ở desktop. Bản đầu 667 chạm thất bại vì `.qs` giữ tâm, dùng E lấy ảnh trước nội thất. Bản sửa dùng `elementFromPoint` và chạm thật, không force, không E: vào đúng `interior_01`, `04`, `07`, ra đủ 3 ở 667×375. Cả `--css` và `--wire` đều đạt. Đặt chân nhân vật bằng `__ctx` khi tiếp cận để đo HUD, không phải kiểm đường đi.
- [V12](shots3/V12.webp). Đã tái hiện cả 4 đĩa trống trên G6 khi tất cả GET `/ui/` trả 503 dù vẫn bấm được. Sau sửa thấy rõ bốn dấu ngay cả khi trả 503 ở cả hai DPR. Hàng cuối là lần reload đầu tiên sau khi ngắt mạng, `dist` thật trên localhost với worker, profile sạch riêng cho từng DPR. Đã mở riêng hai ảnh 04/06 để kiểm tra. Lần chạy sai host `127.0.0.1` không đăng ký được worker, chuyển đúng `localhost` theo `src/net/boot.ts:27` và chạy lại đạt.

### Ảnh và chi phí

`node tools/gen-image.mjs assets-src/U-ui-art/r3/<tên>.png "<prompt>" opaque 1024x1024` qua astra-local. Đã mở 2 bảng 3×3 (thực tế 1254²) trước khi dùng. `sigils`: chọn ô 3, 4, 8, 9 (menu, móc áo, Santa, nhà tuyết). `phone`: ô 1, 5, 9 (nhận, ngắt, tải ảnh). Giữ 7/18 mẫu, alpha từ nền đen, WebP lossless 40 và 80 px mỗi ô. Bốn WebP mới 12.492 byte. Tổng `public/ui` 44 WebP 1.135.328 byte, cộng mask nguồn 16.250 byte vẫn dưới 2,5 MB. Bảng bằng chứng không vào dist.

Tổng byte Vite chưa gzip, cùng checkout G6: CSS 87.339 → 118.774 (+31.435, gồm mask nhúng). JS trước và build thường 1.777.205, ghép factory 1.780.719 (+3.514). Tier 0/1/2 thêm 0 draw call, 0 triangle theo mã: DOM/CSS và một `Group` rỗng, không tạo geometry, pass hoặc vòng render. Không phải phép đo FPS.

### Lệnh và đuôi đầu ra

Node 24.18.0, Chromium 158.0.8127.18 headless, mỗi lần một trình duyệt. Dùng Playwright sẵn có qua `createRequire`, không cài thêm. Ảnh gốc và JSON vùng chạm ở `assets-src/U-ui-art/r3/{before,css,after}` trên máy lane. Đối chứng chỉ gỡ skin mới trong bộ nhớ. Mốc đầu đối chứng từng lẫn import CSS lồng, đã thêm assertion loại `--hud-crew` khỏi CSS nền và chụp lại. Bản thử đầu còn trùng Vẫy tay với Ngắm cây và Esc thoát đi bộ, đã sửa và chạy lại.

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

node --test 'src/**/*.test.mjs'
ℹ tests 97
ℹ suites 0
ℹ pass 97
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4385.0619

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-mXbzMugV.js                   737.27 kB │ gzip: 283.67 kB
✓ built in 1.22s

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium_headless_shell-1254\chrome-headless-shell-win64\chrome-headless-shell.exe"
node tests/e2e/walk-hud.mjs --before
baseline: 4 observations

node tests/e2e/walk-hud.mjs --css
node tests/e2e/walk-hud.mjs --wire
01 Vào nhà Ra quảng trường touch
04 Vào tiệm bánh Ra quảng trường touch
07 Vào nhà mình Ra quảng trường touch
UI 503, DPR 1 next/prev/mute/close OK
UI 503, DPR 2 next/prev/mute/close OK
4 viewports: OK

node tests/e2e/hud-offline.mjs
Cached: 1
DPR 1: first offline reload SW, 04 / 06, 4 masks, next/prev/mute/close OK
Cached: 1
DPR 2: first offline reload SW, 04 / 06, 4 masks, next/prev/mute/close OK
~~~

## Not verified / risks

Chưa thử máy thật, rung phần cứng, VoiceOver, vùng khuyết thật, hai phiên ôm và đồng ý, cuộc gọi, bàn phím ảo hay FPS. Không sửa giao thức Q. Nút ghế dựa trên `data-suggestion=sit` và hành động Q; Santa dựa trên collider `santa` bán kính 0,48 m và khoảng cách 2,75 m của `src/santa/visit.ts`. Nếu lane Santa đổi collider, cần đối chiếu lại. Tải offline thử sau khi cache có index và video, không phải lần mở đầu khi chưa có mạng.

## Requests to coordinator

Trong `src/main.ts` thêm `import { createWalkHud } from './ui';` và thêm `createWalkHud` cuối mảng `factories` ở dòng 91, sau `createSound`. Không import lại `feedback`. Phần này nằm ngoài quyền ghi của U theo `lanes/coord.md`. Đây chính là hai thay đổi mà `--wire` mô phỏng trong bộ nhớ. Sau khi ghép, chạy `node tests/e2e/walk-hud.mjs` **không cờ** để nghiệm thu trên entry thực, rồi build và thử lại offline. Trước khi ghép không coi giới hạn 5 nút là đã phát hành.
