# U-ui-art, vòng 6: hướng dẫn tại chỗ và chụp ảnh đôi

## Done

- `src/ui/index.ts:45`, `src/ui/firstSteps.ts:10`, `src/ui/firstSteps.css:1`: gợi ý kéo cần, nhảy, mở tim và đi theo dấu chân. Chỉ hiện một gợi ý, không nhận chạm. Quan sát bước đi của K, sự kiện nhảy đã được nhận, trạng thái mở vòng đôi Q và chuyển động theo hướng dấu chân thật của G. Nếu lờ đi, nhãn nhường chỗ sau 10 giây hiện trên màn hình. Không chỉ tới nút tim hoặc dấu chân ẩn. Lưu các bước đã thấy ở `winter:first-steps:1`, dùng bộ nhớ phiên nếu trình duyệt chặn lưu. “Xem lại hướng dẫn” chỉ đặt lại bốn bước này.
- `src/ui/walk-hud.css:62`, `src/ui/camera.ts:26`: vào “Chụp ảnh” từ menu. Thu HUD, kéo để xoay, chụm hoặc dùng hai nút để zoom. Có phím mũi tên, cộng, trừ, Esc và nút đóng. `src/ui/portrait.ts:51` lấy ba dáng Vẫy tay, Nắm tay, Ôm nhau từ bộ chuyển động có sẵn `social/motion` (photo, hands, hug). Dùng bản sao trạng thái điều khiển cục bộ, không gửi lời mời Q, không di chuyển người chơi thật. Dùng `boomLimit`, giới hạn góc cao, bán kính điều khiển 1,25 đến 5,4 m và khoảng cách mặt đất. Trả biến đổi cho camera và nhân vật sau lượt vẽ.
- `src/ui/print.ts:121`, `src/ui/camera.css:1`: một lớp trang trí dùng chung cho xem trước và ảnh tải xuống. Khung giấy Polaroid có chữ Great Vibes, vàng Noel, cầu tuyết và ảnh gốc. Tem ngày theo máy có thể tắt. Lấy hình sau post trong vòng vẽ hiện có, ghép bằng Canvas 2D rồi `toBlob` PNG, tối đa 2.048 px cạnh dài, không đưa HUD hoặc điều khiển chụp vào tệp, không tải ảnh lên máy chủ.
- `public/ui/yuletide.webp`: tạo một ảnh bằng astra-local qua `node tools/gen-image.mjs assets-src/U-ui-art/r6/holly.png "<góc chữ L mạ vàng, nhựa ruồi men đỏ, lá thông và sao>" transparent 1024x1024` (mô tả prompt rút gọn). Đã mở ảnh RGBA trả về 1.536 × 1.024 và xem lại trên nền đậm sau xử lý alpha. Giữ một góc 576 × 426, 68.550 byte, lật theo bốn góc khi vẽ.

## Evidence

### Ảnh đã mở

Đã mở lưới 87 ảnh trong `lanes/review/`, xem riêng [HUD gần nhất](../review/r24-ingame-667.jpg) và [menu cũ](../review/r14-menu-667.jpg). Đối chiếu vị trí tim, cần, nhảy, nhãn nhân vật, la bàn, thẻ hành trình và khoảng trống cho hai lệnh mới. Hai tệp `NOTE` cũ trong thư mục U không nằm trong commit này.

Đã mở cả tám bảng dưới đây sau sửa. Đọc từ trái qua phải, từ trên xuống. Bảng hướng dẫn: đi, nhảy, tim, dấu chân. Bảng khung và PNG: vàng Noel, Polaroid, cầu tuyết, ảnh gốc đã tắt tem. Bảng phụ: menu, xem lại, zoom gần, trở về. Bảng PNG ghép từ tệp tải thực tế, không phải ảnh chụp màn hình của giao diện xem trước.

| Khung CSS | Hướng dẫn | Máy ảnh | Bản tải xuống | Thao tác phụ |
| --- | --- | --- | --- | --- |
| 667 × 375 | [Bốn bước](shots6/667-hints.webp) | [Bốn khung](shots6/667-frames.webp) | [Bốn PNG](shots6/667-prints.webp) | [Menu và cận cảnh](shots6/667-extras.webp) |
| 844 × 390 | [Bốn bước](shots6/844-hints.webp) | [Bốn khung](shots6/844-frames.webp) | [Bốn PNG](shots6/844-prints.webp) | [Menu và cận cảnh](shots6/844-extras.webp) |

Lượt đầu phát hiện dấu giày đè lên dòng chữ và nhân vật nữ mất ở một số PNG dù cả tám lượt tải đều thành công. Đo sau vẽ cho thấy đầu đổi giữa +1,49 và -1,49 m so với chân. Việc khôi phục quaternion có thể cho bộ góc Euler tương đương nhưng khác từng trục; khi K ghi riêng trục Y thì nhân vật bị lật. Đã giữ nguyên bộ góc Euler, thêm kiểm tra hồi quy cho cả hai vai, dời nhãn dấu chân xuống thấp và chừa khoảng chân cho khung giấy và cầu tuyết. Lượt cuối cả hai người đều có trong tám ảnh tải, không có nhãn HUD. Không còn dấu chân vẽ đè lên chữ trong hai ảnh hướng dẫn.

### Phép thử

`capture6.mjs` dựng Vite trong bộ nhớ, một Chrome headless theo quyền U2, không chạy dev server. Bản so là `bbaa591`. Mô phỏng cảm ứng DPR 2, tier 1, 667 giảm chuyển động, 844 bình thường. Cấu hình thử đặt `opened: true`, tên Anh và Công Túa, bỏ mã trong phản hồi thử; bắt đầu với kho hướng dẫn trống, không thử lại luồng nhập mã. Tệp lẻ nằm trong `assets-src/U-ui-art/r6/qa/` ngoài Git.

```powershell
$env:QA_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
node lanes/U-ui-art/capture6.mjs
```

```text
before css 139952
before js 1950610
now css 147728
now js 1963587
159.0.8154.107
667 {"count":239,"invalid":0,"min":1.4812700463309112,"max":1.5719511293547253}
844 {"count":361,"invalid":0,"min":1.4812698015846075,"max":1.571951142854196}
OK: 2 viewports, 8 hints, 8 PNG downloads
```

- Tự động kiểm gợi ý không nhận chạm, ẩn sau hành động, nội dung khóa lưu đủ bốn bước và trở lại `walk` khi xem lại. Hai cỡ đều thử mở máy, xoay, đổi dáng, đổi khung, tắt tem và tải. Đóng bằng nút ở 667, bằng Esc ở 844, chạm nhảy lại được. Mỗi cỡ đo 4 nút của nhóm mới và thẻ hành trình, 12 nút trong máy ảnh; cạnh nhỏ nhất 46 px, tâm bấm được, không giao nhau trong từng nhóm.
- 239 + 361 = 600 khung máy ảnh có hai thân hiện và độ cao đầu trong giới hạn 1 đến 2 m. Đây là kiểm tra hình học, không phải FPS. PNG thực lần lượt 1.067 × 600 và 1.315 × 608 px theo độ phân giải WebGL thích ứng. Đã kiểm chữ ký PNG, dung lượng và mở ảnh bằng Pillow.
- `src/ui/portrait.test.mjs:1`: 3/3 test riêng. Hai vai, ba dáng, bốn góc; kiểm vị trí sau hoàn tác và đầu nằm trong khung, chụm hai con trỏ, hủy, mất focus, giới hạn zoom và góc.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`node --test` ban đầu đạt 263/264, lỗi nạp `tools/vrm/codec.mjs`: môi trường thiếu `sharp`, rồi thiếu `@gltf-transform/core`. Dùng ba devDependency đã có trong lockfile trong thư mục riêng, không đụng `node_modules` chung, `package.json` hay lockfile. Lệnh tái hiện và đuôi kết quả:

```powershell
$tmp='assets-src/U-ui-art/r6/deps'
npm install --prefix $tmp --no-save --package-lock=false --ignore-scripts --no-audit --no-fund --prefer-offline --fetch-retries=1 --fetch-timeout=16000 sharp@0.35.6 '@gltf-transform/core@4.5.1' '@gltf-transform/extensions@4.5.1'
$env:NODE_PATH="$(Resolve-Path $tmp/node_modules);$env:NODE_PATH"
node --test
```

```text
ℹ tests 274
ℹ suites 0
ℹ pass 274
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12772.9536
```

```text
npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DkrB5tNQ.js                   866.23 kB │ gzip: 330.16 kB

✓ built in 816ms
```

Typecheck, full test với `NODE_PATH`, build và capture đều thoát 0. Chênh lệch trước gzip +7.776 byte CSS, +12.977 byte JS. `public/ui` gồm 46 tệp, 1.211.672 byte. Cộng phần hình học mới của U ở tier 0/1/2: 0 draw call, 0 tam giác theo kiểm kê, không tạo mesh hay pass WebGL mới. Số vật thể sẵn có lọt vào camera có thể đổi theo góc.

## Not verified / risks

Chưa thử thiết bị thật, Safari, hai máy qua mạng, toàn bộ nội thất, mọi hướng va chạm hoặc ngân sách FPS. Kiểm tra tải xuống trên Chromium không chứng minh ảnh tự vào thư viện iOS. Đã kiểm trạng thái ghi và đọc lại trong trang, chưa thử đóng hẳn trình duyệt rồi mở lại. Dáng đôi là mẫu cục bộ của Q, không làm đối phương đổi dáng trên máy họ.

## Requests to coordinator

Không cần đổi hợp đồng. Khi ghép R3, thử tải PNG và thoát máy ảnh ở điện thoại thật có phần khuyết màn hình. Giữ đủ nhóm devDependency VRM cho lượt chạy toàn kho.
