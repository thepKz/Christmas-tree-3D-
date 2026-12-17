# Lane U-ui-art | Vòng 5

## Done

Đã rà giao diện tại mốc `a00254c`. Nhánh `lane/u-ui-art` bắt đầu vòng này ở `0ee4fff`, chỉ khác mốc trên ở ba tệp brief, không khác mã ứng dụng.

- `src/ui/keepsakes.css:1`, `:82`, `:107`: đưa mép thư, ảnh, nút âm thanh và nút đóng vào vùng an toàn của R. Thư cuộn trong lòng giấy, vẫn nhìn thấy chữ ký và viền khi dùng bàn phím. Giữ riêng khoảng trống cho nút ảnh ở màn ngang thấp.
- `src/ui/keepsakes.css:150`, `:245`, `:282`: thống nhất khung men, bo 14 px, nẹp vàng, nút phụ, hướng dẫn xoay, thẻ sao G7 và đối thoại Y. Tách chiều cao ô đồ khỏi hàng Mặc ngay, thu chiều cao ảnh thay vì cắt chữ khi có phần khuyết màn hình. Không thay nội dung hay logic chọn đồ.
- `src/ui/walk-hud.css:55`, `:92`, `:164`: dời nút mở kỷ niệm lúc focus, chừa mép nhãn Công Túa, dành chỗ cho bong bóng và vòng đôi. Ẩn HUD dưới hộp thoại, tủ đồ, hướng dẫn xoay. Khi Ông già Noel đang nói, bỏ cả thanh chat lẫn nhãn nhân vật khỏi bố cục. Không ghi đè trạng thái tên, vai, quà hay máy quay.
- `src/ui/winter.css:21`, `:168`, `:217`, `:255`: chung biểu tượng đóng, viền focus và chế độ giảm chuyển động. Huy hiệu sao men đỏ dùng cho nút hành trình và tâm menu. Tạo một tấm bốn mẫu bằng `node tools/gen-image.mjs` qua astra-local, xem tấm gốc và chọn mẫu 4, xử lý alpha, thu về `public/ui/north.webp` 96 × 96, 7.794 byte. Tệp gốc nằm ngoài Git tại `assets-src/U-ui-art/r5/north.png`.
- `src/ui/index.ts:43`: khi một lần chạm canvas đã mở máy chiếu, ngăn click tương thích phát sinh từ chính lần chạm đó đóng phim ngay. Chỉ áp dụng cho touchend hủy được trên canvas lúc máy chiếu mở. Nút đóng và lần chạm mới vẫn dùng được. `src/ui/prompts.ts:28` xuất `isWalkInputBlocked()` dùng chung danh sách điều kiện chặn hiện có theo đề nghị F4, không thêm lớp nhận chạm.

## Evidence

### Ảnh đã mở và đối chiếu

Đã xem lưới 72 ảnh trong `lanes/review/`. Xem kỹ [lần đầu](../review/r12-first-visit-667.jpg), [trở lại](../review/r12-welcome-back-667.jpg), [nhãn tên](../review/r12-names-667.jpg), [HUD](../review/r14-hud-667.jpg), [menu](../review/r14-menu-667.jpg), [thoại](../review/r14-santa-talk-667.jpg), [cửa](../review/r16-door-chip-667.jpg), [thẻ sao](../review/r18-g7-journey.jpg), [tủ đồ](../review/r8-wardrobe-667.jpg) và [vòng đôi](../review/r9-q7-wheel-667.jpg). Đối chiếu thêm `santa.webp`, `names.webp`, `projector.webp` trong `../V-qa/lanes/V-qa/shots/r5/` của worktree QA.

Đã xem cả chín bảng dưới đây. Hai bảng mỗi cỡ có cột trái trước sửa, cột phải sau sửa. Bảng 1 gồm tải, phong bì, trở lại, toàn màn hình, ngắm cây, HUD, menu và hành trình, thư, vòng đôi, chat, xoay máy. Bảng 2 gồm chip, thoại, cửa, gác mái, ảnh, máy chiếu và bốn thẻ tủ đồ. Desktop dùng bố cục riêng, không giả lập lời mời toàn màn hình hoặc màn xoay điện thoại.

| Khung CSS | Bảng 1 | Bảng 2 | Cặp ảnh | Lượt đo điều khiển | Lượt đo nhãn |
|---|---|---|---:|---:|---:|
| 667 × 375 | [HUD và thư](shots5/667-1.webp) | [Thoại và tủ đồ](shots5/667-2.webp) | 29 | 171 | 69 |
| 844 × 390 | [HUD và thư](shots5/844-1.webp) | [Thoại và tủ đồ](shots5/844-2.webp) | 29 | 171 | 69 |
| 932 × 430 | [HUD và thư](shots5/932-1.webp) | [Thoại và tủ đồ](shots5/932-2.webp) | 29 | 171 | 69 |
| 1366 × 768 | [HUD và thư](shots5/1366-1.webp) | [Thoại và tủ đồ](shots5/1366-2.webp) | 27 | 219 | 75 |

- **114 cặp ảnh giảm chuyển động.** 732 lượt đo sau sửa, cạnh nhỏ nhất 46 px. Số lần vượt biên 37 → 0, cặp điều khiển giao nhau 3 → 0, nhãn bị cắt 5 → 0 trong 282 lượt kiểm. Không thấy tâm nút khả dụng bị che. Không có animation DOM đang chạy khi lấy mẫu. 32/32 phép thử focus-visible có outline từ 2 px, dùng Tab rồi đặt focus lên đích, không phải kiểm toàn bộ thứ tự Tab.
- **667 có inset:** năm thẻ trang phục trước sửa kết thúc tại y=339,3 trong khi Mặc ngay bắt đầu ở y=290,5. Sau sửa hai mốc là 266,1 và 283,0. Nhìn rõ cả dòng dưới của Tuyết Tinh, Đèn Lồng, Dạ đêm. Nút Vào phòng áp mái bấm được ở giữa, không vướng tim đôi. Ảnh và loa không phải đĩa trống. Chữ Công Túa không chạm nẹp.
- **[V16, 20 cặp ảnh có chuyển động](shots5/V16.webp)**: mỗi cỡ gồm trước và sau, từ lúc đến gần qua ba câu thoại tới nhận quà. Ở 667, V5 ghi nhận chat che tên bên phải tới 46 × 26 px. Trong lần chụp đối chứng U, góc máy khác, tên bị huy hiệu bên trái che chứ không lặp đúng vị trí của V5. Sau sửa, 12/12 khung thoại ở FOV 29° không hiện thanh chat hay nhãn cảnh. Hết thoại, cả 4 cỡ nhận đúng một sự kiện thêm quà, hai tên Anh và Công Túa trở lại, mở và đóng chat được. Tám bảng đầu chụp trước khi bổ sung quy tắc bỏ hẳn hộp tên/chat trong thoại; bảng V16 và hồi quy HUD kiểm bản cuối.
- **V17:** trước sửa, cả ba điện thoại mô phỏng đều đóng ngay sau chạm đầu, nên ảnh trước trong bảng dùng chuột mở lại. Sau sửa một lần chạm đã phát phim, currentTime đo tại 667/844/932 lần lượt 0,5407/0,547/0,5401 giây, chuột 1366 đạt 0,525 giây. Đã đóng bằng nút, chạm mở lại và chạm lần mới để dừng ở cả ba cỡ.

### Cách đo và kết quả lệnh

[capture5.mjs](capture5.mjs) build Vite trong bộ nhớ, nạp nội dung gốc bằng git show khi chạy before. Một Chrome headless 159.0.8154.107 mỗi lần, không dev server. Trang thử dùng cấu hình cục bộ với tên Anh và Công Túa, bỏ mã vào chỉ trong phản hồi giả lập. Đưa nhân vật tới điểm tương tác qua __ctx rồi dùng tap/click. Ba điện thoại tier 1, DPR 2, đảo chiều khung để kiểm hướng dẫn xoay; desktop tier 2, DPR 1. Thử thêm inset trái/phải 44, trên 6, dưới 21 px qua biến CSS. Đã tải Be Vietnam Pro, Cormorant Garamond, Great Vibes. Ảnh PNG và JSON từng phép đo nằm trong `assets-src/U-ui-art/r5/<lượt>/` ngoài Git.

```powershell
$env:QA_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
node lanes/U-ui-art/capture5.mjs before
node lanes/U-ui-art/capture5.mjs after
node lanes/U-ui-art/capture5.mjs before-v16
node lanes/U-ui-art/capture5.mjs after-v16
```

```text
node lanes/U-ui-art/capture5.mjs after-v16
1366 near {"chat":true,"names":["Anh","Công Túa"],"overlaps":[],"gifts":0,"fov":59}
1366 line1 {"chat":false,"names":[],"overlaps":[],"gifts":0,"line":"Tiếp","fov":29}
1366 line2 {"chat":false,"names":[],"overlaps":[],"gifts":0,"line":"Tiếp","fov":29}
1366 line3 {"chat":false,"names":[],"overlaps":[],"gifts":0,"line":"Nhận quà","fov":29}
1366 return {"chat":true,"names":["Anh","Công Túa"],"overlaps":[],"gifts":1,"fov":57}
1366 gift + chat reopened OK
```

```text
$env:QA_CHROME='C:/Users/Admin/AppData/Local/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe'
node tests/e2e/walk-hud.mjs
1366 door 17
1366 inside 9
UI 503, DPR 1 next/prev/mute/close OK
UI 503, DPR 2 next/prev/mute/close OK
4 viewports: OK
```

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

```text
node --test 'src/**/*.test.mjs'
ℹ tests 131
ℹ suites 0
ℹ pass 131
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5147.8005
```

```text
npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DvV5io4K.js                   782.71 kB │ gzip: 300.56 kB

✓ built in 807ms
```

Typecheck, tests và build thoát 0. `node --check lanes/U-ui-art/capture5.mjs` không báo lỗi. Impeccable detect trên năm tệp UI trả về `[]`.

**Chi phí:** so cặp build trong bộ nhớ before-v16 và after-v16, CSS 124.119 → 128.553 byte (+4.434), JS 1.844.997 → 1.845.160 byte (+163), chưa gzip. Lượt before đầu tiên ghi 1.844.971 byte JS; chênh 26 byte giữa hai lượt nền. Tổng 45 WebP trong public/ui là 1.143.122 byte, dưới 2,5 MB. Chín bảng bằng chứng không nằm trong dist. Cộng phần hình học thêm bởi U: tier 0, 1 và 2 đều **0 draw call, 0 tam giác** vì chỉ thêm DOM/CSS và ảnh giao diện, không thêm mesh hoặc pass WebGL. Không có dependency mới.

## Not verified / risks

Chưa đo FPS, chưa thử máy vật lý, Safari, bàn phím ảo thật, tên dài tùy ý hay hai máy chơi qua mạng. Các phép đo CSS chỉ áp dụng cho trạng thái đã chụp, không chứng minh mọi khung chuyển tiếp. Bản này chưa ghép thay đổi F4, không kết luận V15 hay toàn bộ phòng 06 đã qua kiểm thử.

## Requests to coordinator

Khi ghép F4 và K, đối chiếu `isWalkInputBlocked()` với điều kiện của F. Chạy lại `node lanes/F-memories/touch4.mjs` cùng bộ V trên bản tích hợp, kiểm V15 và V17, mở ảnh, kéo cần, phát và dừng phim bằng thao tác riêng. Nếu F4 đã xử lý đủ cặp down/up, kiểm chứng lại khi bỏ chặn touchend của U để chỉ còn một nơi xử lý. Giữ kiểm tra V16 ở cả hai góc máy.
