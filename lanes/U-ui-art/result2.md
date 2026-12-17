# Lane U-ui-art result2

## Done

- Nền so sánh: `e2064ae` trên `lane/u-ui-art`. Đã đọc brief hai vòng, ART-DIRECTION, TYPE, MOBILE, phần liên quan trong nghiên cứu 11, 14, 15 và xem 29 ảnh ở lanes/review. Không thay đổi entry, luồng chơi, bố cục đi bộ, mã điều khiển Q hoặc phụ thuộc.
- `src/mobile/mobile.css:1` nạp skin. `src/ui/winter.css:1` khai báo WebP 1x và 2x, mask giữ đúng chức năng của mic và các nút data-action Q. Không còn bảy nút cùng hình dấu đóng khi thử thanh hành động mới. Các nút chưa có mask dùng SVG gốc.
- `src/ui/keepsakes.css:1`: quả cầu tuyết lúc tải, nút Mở quà đính lá nhựa ruồi, ô mật mã và lỗi. Dòng 36: Dạo làng có nhà tuyết, đèn và cây thông, Thư gửi Em dùng men đỏ. Dòng 67: khung sao mạ vàng, huy hiệu tim trên thư, nơ trên chú thích ảnh ngang. Dòng 121: Xem lại từ đầu. Dòng 128: hộp thoại, xoay máy, toàn màn hình, cài đặt và trình duyệt nhúng.
- `src/ui/keepsakes.css:189` và [README cho X](../../src/ui/README.md): ui-panel, ui-card, ui-tab. Dòng 224: hộp chat, thẻ tên, nhập điều ước và hoạt động, bong bóng giấy viền ngọc, vòng câu nhanh sáu cánh. Sau khi dùng khung speech từ public/ui, lỗi tải assets/textures/social/paper.webp trong bản ghép Q không còn xuất hiện.
- `src/ui/feedback.css:1`: sao theo con trỏ, nhấn co, tia sáng lúc nhả, nhịp sáng trên huy hiệu đang chọn. `src/ui/feedback.ts:1`: helper rung 8 ms, chặn click tổng hợp, bàn phím và giảm chuyển động. **Chưa nối helper vào entry chính**, xem yêu cầu ghép bên dưới.

## Evidence

### Hình ảnh từ astra-local

[Chi tiết WebP mới ở mật độ cao](sheet2.jpg). 22 lần tạo thành công, 22 PNG, mỗi ảnh 16 thiết kế, tổng cộng **352 biến thể**, không phải 352 lần gọi. Đã xem tất cả bảng trước khi chọn. Dùng 21 ô từ 20 bảng cho 13 tài nguyên mới, mỗi tài nguyên có hai mật độ. Loại bảng mount có lớp mờ và notice có chi tiết chạm hàng. Không đưa bản thô vào gói web.

~~~text
python -X utf8 assets-src/U-ui-art/r2/generate.py
node tools/gen-image.mjs assets-src/U-ui-art/r2/<name>.png "<prompt>" transparent 1024x1024
python -X utf8 assets-src/U-ui-art/r2/export.py
webp total 1122836
~~~

Công cụ nội bộ và prompt nằm trong assets-src/U-ui-art/r2 (gitignore). Tối đa ba tiến trình tạo ảnh. Ví dụ hướng dẫn: “Original exquisite winter romance RPG sprite sheet of exactly SIXTEEN different variations” với bố cục 4×4 hoặc 2×8, nền trong suốt, nét khắc mạ vàng, tách riêng từng vật. Đếm từ 1, trái sang phải rồi xuống: holly = open 5, chalet = hero 4 lật ngang, ruby = plaque 11, snowcap = tabs 13, speech = say 9, enamel = panel 1, tile = cards 5, gilt = cards 10 lọc nền, globe = badge 3, compass = wheel2 3 + wheel 13, plate 1, garland = swag 1. Atlas tokens: bell 4, stamp 1, glint 7, magic 1, sprig 1, wreath 1, bow 6, village 1. Cắt lại thủ công biên hàng lệch, khử rìa alpha, đối xứng và thu nhỏ WebP.

### Ảnh trước và sau

Một Chromium headless 158.0.8127.18 tại một thời điểm, GPU RTX 3060, không chạy dev server. Dùng Vite build write:false và Playwright route tới bundle cùng tài nguyên local, không sửa file entry. Dùng module thật cho scene, story, album, walk, guide. 667×375 và 844×390 mô phỏng cảm ứng DPR 2 tier 1; 1366×768 DPR 1 tier 2. Ảnh ở kích thước CSS, giảm chuyển động để so sánh cùng trạng thái; tuyết, ánh sáng và camera có thể khác từng khung hình.

Cả hai lượt dùng hud.ts và social.css từ Q **aea28c5** qua git show trong bộ nhớ, không merge. Gọi hud với dữ liệu chat, vị trí và trạng thái online mô phỏng. Đã dùng T và 3 để chọn câu. Dùng dữ liệu mật mã thử và gọi guide.show trực tiếp vì mở xoay máy khi đang ngang sẽ tự đóng. Tủ đồ là **fixture** cùng markup trước và sau, chưa phải sản phẩm của X. Đặt helper U vào riêng bundle QA sau để kiểm chứng sự kiện.

| Trạng thái | 667×375 | 844×390 | 1366×768 |
|---|---|---|---|
| activities | [trước](shots2/before/667x375/activities.jpg) / [sau](shots2/after/667x375/activities.jpg) | [trước](shots2/before/844x390/activities.jpg) / [sau](shots2/after/844x390/activities.jpg) | [trước](shots2/before/1366x768/activities.jpg) / [sau](shots2/after/1366x768/activities.jpg) |
| browser | [trước](shots2/before/667x375/browser.jpg) / [sau](shots2/after/667x375/browser.jpg) | [trước](shots2/before/844x390/browser.jpg) / [sau](shots2/after/844x390/browser.jpg) | [trước](shots2/before/1366x768/browser.jpg) / [sau](shots2/after/1366x768/browser.jpg) |
| bubbles | [trước](shots2/before/667x375/bubbles.jpg) / [sau](shots2/after/667x375/bubbles.jpg) | [trước](shots2/before/844x390/bubbles.jpg) / [sau](shots2/after/844x390/bubbles.jpg) | [trước](shots2/before/1366x768/bubbles.jpg) / [sau](shots2/after/1366x768/bubbles.jpg) |
| chat | [trước](shots2/before/667x375/chat.jpg) / [sau](shots2/after/667x375/chat.jpg) | [trước](shots2/before/844x390/chat.jpg) / [sau](shots2/after/844x390/chat.jpg) | [trước](shots2/before/1366x768/chat.jpg) / [sau](shots2/after/1366x768/chat.jpg) |
| explore | [trước](shots2/before/667x375/explore.jpg) / [sau](shots2/after/667x375/explore.jpg) | [trước](shots2/before/844x390/explore.jpg) / [sau](shots2/after/844x390/explore.jpg) | [trước](shots2/before/1366x768/explore.jpg) / [sau](shots2/after/1366x768/explore.jpg) |
| finale | [trước](shots2/before/667x375/finale.jpg) / [sau](shots2/after/667x375/finale.jpg) | [trước](shots2/before/844x390/finale.jpg) / [sau](shots2/after/844x390/finale.jpg) | [trước](shots2/before/1366x768/finale.jpg) / [sau](shots2/after/1366x768/finale.jpg) |
| fullscreen | [trước](shots2/before/667x375/fullscreen.jpg) / [sau](shots2/after/667x375/fullscreen.jpg) | [trước](shots2/before/844x390/fullscreen.jpg) / [sau](shots2/after/844x390/fullscreen.jpg) | [trước](shots2/before/1366x768/fullscreen.jpg) / [sau](shots2/after/1366x768/fullscreen.jpg) |
| install | [trước](shots2/before/667x375/install.jpg) / [sau](shots2/after/667x375/install.jpg) | [trước](shots2/before/844x390/install.jpg) / [sau](shots2/after/844x390/install.jpg) | [trước](shots2/before/1366x768/install.jpg) / [sau](shots2/after/1366x768/install.jpg) |
| intro | [trước](shots2/before/667x375/intro.jpg) / [sau](shots2/after/667x375/intro.jpg) | [trước](shots2/before/844x390/intro.jpg) / [sau](shots2/after/844x390/intro.jpg) | [trước](shots2/before/1366x768/intro.jpg) / [sau](shots2/after/1366x768/intro.jpg) |
| letter | [trước](shots2/before/667x375/letter.jpg) / [sau](shots2/after/667x375/letter.jpg) | [trước](shots2/before/844x390/letter.jpg) / [sau](shots2/after/844x390/letter.jpg) | [trước](shots2/before/1366x768/letter.jpg) / [sau](shots2/after/1366x768/letter.jpg) |
| loading | [trước](shots2/before/667x375/loading.jpg) / [sau](shots2/after/667x375/loading.jpg) | [trước](shots2/before/844x390/loading.jpg) / [sau](shots2/after/844x390/loading.jpg) | [trước](shots2/before/1366x768/loading.jpg) / [sau](shots2/after/1366x768/loading.jpg) |
| memories-next | [trước](shots2/before/667x375/memories-next.jpg) / [sau](shots2/after/667x375/memories-next.jpg) | [trước](shots2/before/844x390/memories-next.jpg) / [sau](shots2/after/844x390/memories-next.jpg) | [trước](shots2/before/1366x768/memories-next.jpg) / [sau](shots2/after/1366x768/memories-next.jpg) |
| memories | [trước](shots2/before/667x375/memories.jpg) / [sau](shots2/after/667x375/memories.jpg) | [trước](shots2/before/844x390/memories.jpg) / [sau](shots2/after/844x390/memories.jpg) | [trước](shots2/before/1366x768/memories.jpg) / [sau](shots2/after/1366x768/memories.jpg) |
| passcode-error | [trước](shots2/before/667x375/passcode-error.jpg) / [sau](shots2/after/667x375/passcode-error.jpg) | [trước](shots2/before/844x390/passcode-error.jpg) / [sau](shots2/after/844x390/passcode-error.jpg) | [trước](shots2/before/1366x768/passcode-error.jpg) / [sau](shots2/after/1366x768/passcode-error.jpg) |
| passcode | [trước](shots2/before/667x375/passcode.jpg) / [sau](shots2/after/667x375/passcode.jpg) | [trước](shots2/before/844x390/passcode.jpg) / [sau](shots2/after/844x390/passcode.jpg) | [trước](shots2/before/1366x768/passcode.jpg) / [sau](shots2/after/1366x768/passcode.jpg) |
| rotate | [trước](shots2/before/667x375/rotate.jpg) / [sau](shots2/after/667x375/rotate.jpg) | [trước](shots2/before/844x390/rotate.jpg) / [sau](shots2/after/844x390/rotate.jpg) | [trước](shots2/before/1366x768/rotate.jpg) / [sau](shots2/after/1366x768/rotate.jpg) |
| signature | [trước](shots2/before/667x375/signature.jpg) / [sau](shots2/after/667x375/signature.jpg) | [trước](shots2/before/844x390/signature.jpg) / [sau](shots2/after/844x390/signature.jpg) | [trước](shots2/before/1366x768/signature.jpg) / [sau](shots2/after/1366x768/signature.jpg) |
| toast | [trước](shots2/before/667x375/toast.jpg) / [sau](shots2/after/667x375/toast.jpg) | [trước](shots2/before/844x390/toast.jpg) / [sau](shots2/after/844x390/toast.jpg) | [trước](shots2/before/1366x768/toast.jpg) / [sau](shots2/after/1366x768/toast.jpg) |
| walk | [trước](shots2/before/667x375/walk.jpg) / [sau](shots2/after/667x375/walk.jpg) | [trước](shots2/before/844x390/walk.jpg) / [sau](shots2/after/844x390/walk.jpg) | [trước](shots2/before/1366x768/walk.jpg) / [sau](shots2/after/1366x768/walk.jpg) |
| wardrobe-fixture | [trước](shots2/before/667x375/wardrobe-fixture.jpg) / [sau](shots2/after/667x375/wardrobe-fixture.jpg) | [trước](shots2/before/844x390/wardrobe-fixture.jpg) / [sau](shots2/after/844x390/wardrobe-fixture.jpg) | [trước](shots2/before/1366x768/wardrobe-fixture.jpg) / [sau](shots2/after/1366x768/wardrobe-fixture.jpg) |
| wheel-picked | [trước](shots2/before/667x375/wheel-picked.jpg) / [sau](shots2/after/667x375/wheel-picked.jpg) | [trước](shots2/before/844x390/wheel-picked.jpg) / [sau](shots2/after/844x390/wheel-picked.jpg) | [trước](shots2/before/1366x768/wheel-picked.jpg) / [sau](shots2/after/1366x768/wheel-picked.jpg) |
| wheel | [trước](shots2/before/667x375/wheel.jpg) / [sau](shots2/after/667x375/wheel.jpg) | [trước](shots2/before/844x390/wheel.jpg) / [sau](shots2/after/844x390/wheel.jpg) | [trước](shots2/before/1366x768/wheel.jpg) / [sau](shots2/after/1366x768/wheel.jpg) |
| wish | [trước](shots2/before/667x375/wish.jpg) / [sau](shots2/after/667x375/wish.jpg) | [trước](shots2/before/844x390/wish.jpg) / [sau](shots2/after/844x390/wish.jpg) | [trước](shots2/before/1366x768/wish.jpg) / [sau](shots2/after/1366x768/wish.jpg) |

### Lệnh và kết quả

~~~text
node assets-src/U-ui-art/r2/capture.mjs before
node assets-src/U-ui-art/r2/capture.mjs before 844 1366
node assets-src/U-ui-art/r2/capture.mjs after
errors 0 ui requests 20 reduced vibrations 0
Motion 1366x768 {"reduced":["none","1","none",[]],"held":["1.02 0.93","1","winter-signal",[]],"burst":["none","0.918655","none",[8]],"end":["none","0","winter-signal",[8]]}
Skin 1366x768 holly.webp"),chalet.webp"),snowcap.webp"),holly.webp")

python -X utf8 assets-src/U-ui-art/r2/audit.py
UI: 40 WebP, 1122836 bytes
Built relative CSS URLs, bytes, decode, 2:1 OK
667x375 23 pairs OK
844x390 23 pairs OK
1366x768 23 pairs OK
138 decoded screenshots, 17637267 bytes

node --test src/story/walk.test.mjs src/social/hud.test.mjs
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 159.6901
test exit 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

npx vite build
dist/assets/GLTFLoader-LuQok_bL.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js    147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-loHzZcba.js                   623.92 kB │ gzip: 242.25 kB

✓ built in 336ms
vite exit 0
~~~

- 23 cặp mỗi viewport. So sánh x, y, rộng, cao làm tròn pixel CSS của các điều khiển hiển thị trong intro, passcode, explore, walk, letter, memories và finale bằng getBoundingClientRect: không có chênh lệch sau khi chỉnh khoảng cách ở bộ đếm ảnh. Mỗi viewport sau ghi nhận 20 đường dẫn ui, không có pageerror hay 404. Thử click thật nút âm thanh với navigator.vibrate giả lập: một lần [8] khi bật chuyển động, không thêm lần gọi sau Enter; không rung khi giảm chuyển động. Đo scale, opacity của ::before và animationName của ::after sau khi đổi chế độ, không suy từ ảnh tĩnh.
- Bản build thường: tổng CSS dist/assets từ 50.208 lên 61.669 byte (+11.461), JS 1.622.763 không đổi. public/ui từ 354.500 lên 1.122.836 byte (+768.336) so với trần 2.500.000. Riêng 1x 302.636, 2x 820.200 byte. Tổng tăng CSS + cả hai mật độ 779.797 byte. Ảnh QA không thuộc dist. Đối chiếu bằng Get-ChildItem và Measure-Object Length -Sum theo đuôi.
- Tier 0, 1 và 2: tăng 0 draw call, 0 triangle WebGL theo kiểm kê mã (CSS, ảnh DOM, không mesh, pass hay vòng lặp mới). Không phải phép đo thời gian GPU hoặc FPS.

## Not verified / risks

- Chưa thử máy thật, rung phần cứng, iOS, WebView, mạng hai người, cuộc gọi, bàn phím ảo, tier 0, tải offline hoặc luồng video. Không suy diễn từ mô phỏng desktop.
- Lượt chụp đầu gặp timeout khi ép xoay ngang và khi ô nhập còn focus; đã tách guide và chuyển focus về thanh chat. Một tiến trình QA bị ngắt giữa lúc xuất ảnh; đã chạy lại và giải mã toàn bộ bằng Pillow. Harness, dữ liệu đo và PNG gốc là tệp tạm gitignore trên máy lane, không phải test runner cài kèm.

## Requests to coordinator

1. Nạp một lần `import './ui/feedback';` trong `src/main.ts` khi tích hợp. Quy tắc sở hữu không cho lane U sửa entry hay TypeScript của lane khác. CSS và hiệu ứng đã nối; riêng rung chưa có trong bundle thường.
2. Ghép Q và kiểm lại chat thật. Chuyển [hướng dẫn](../../src/ui/README.md) cho X. Kiểm tra thiết bị thật, nhất là chính sách rung và chiều cao bàn phím. Nếu cần cache chủ động khi offline, thêm ui ở danh sách warm do lane mạng sở hữu.
