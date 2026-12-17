# Lane F-memories | Vòng 5

Nhánh `lane/f-memories`, nền `7157cc6`. TypeScript, 262 test Node và Vite đạt. Đã xem ảnh dựng EGL, chưa chạy trình duyệt theo điều 9 của [coord](../coord.md).

## Done

- `src/memories/market.ts:51`: bảng gỗ hai mặt dưới dây đèn nối cặp quầy đầu tiên. Lấy vị trí từ `layout(tier)`, đặt lệch về quầy 01, tâm (-16.544, 1.482, 14.569). Có chân đế, vòm hạt sáng, chốt, kẹp lò xo, nơ và nền nhung ép nhũ. Năm vật cản nhỏ theo cạnh bảng, tháo khi dispose. Bảng chỉ hiện trong phạm vi 12 m khi đi ngoài làng. Không có làng hoặc không có ảnh thì không dựng bảng.
- `src/memories/index.ts:45`, `input.ts:11`: dùng chung bộ phân xử cần di chuyển và chạm ảnh. Ảnh chợ mở từ đúng khung đã chạm, không kích hoạt phản ứng dây chuyền của cây. Bảng chọn tối đa sáu ảnh đầu tải được, hai hàng ba. Vuốt xem các ảnh, album có cả phim. Giữ thứ tự gốc và không tự thêm m4.
- `src/memories/prints.ts:134`: ảnh đầu là Polaroid cả khi chỉ có một ảnh. Xen kẽ khung đồng, lùi móc vào tán và đưa mặt ảnh ra trước lá. Dùng khoảng cách XZ đến người đi bộ trong vertex shader để tăng ánh vàng trên viền, không thêm đèn hay lượt vẽ. Không tăng sáng trên gương mặt.
- `src/memories/album.ts:4`, `memories.css:227`: đăng ký Kỷ niệm khi scene-ready theo quy ước menu của Hành trình. Bản này chưa có listener nhận menu:register nên có nút riêng trong vòng menu nhỏ, trên thanh HUD ở màn lớn. Tạo trang khi mở lần đầu, thu nhỏ từ canvas đã tải. Đóng ảnh trở về album, đóng album về menu. Không thay đường tắt bàn phím `.memories-enter` hay sửa HUD của lane U.
- `src/memories/lightbox.ts:256`, `memories.css:316`, `projector.ts:105`: tối nhẹ rìa phim, cả màn chiếu. Trước đây mixer chỉ biết mục lúc mở. Khi chuyển vào hoặc ra khỏi phim, phát `memory:open` với mục mới để cập nhật mixer; khi đóng trả index của lần mở gần nhất. Chuyển ảnh sang ảnh không phát thêm sự kiện mở. Không phát lại `tree:touch` khi vuốt. Chỉ một decoder. Chú thích, ngày và nơi từ config; không bịa ngày khi chỉ có Hội An. Không đổi schema, dependency, file nguồn quà hay mã lane khác.

## Evidence

### Hình ảnh thực sự đã xem

Xem cả 85 ảnh trong `lanes/review/` trên bốn bảng. Xem riêng [menu nhỏ](../review/r14-menu-667.jpg), [gác 06](../review/r15-f3-attic.jpg), [Hành trình](../review/r18-g7-journey.jpg), phóng lớn [cây](../review/r21-a6-tree.jpg) và [HUD](../review/r22-ingame-667.jpg). Dùng các ảnh này để đối chiếu vị trí trống của menu, giấy, nơ và độ tương phản với tán cây.

Đã mở cả hai bảng WebP bên dưới. Trái 667×375, phải 844×390. Đã xem 18 khung mỗi lượt dựng, kể cả cận cảnh tier 2 ở 1366×768. Sau lượt đầu, nâng dây trên từ 0,427 lên 0,451 m, giảm tỷ lệ ảnh hai hàng từ 0,927 xuống 0,91 để góc ảnh dọc không chạm dây dưới. Tăng độ rộng viền sáng gần người chơi và dựng lại.

![Chợ: chính diện, khoảng trống cạnh quầy, kẹp và mép giấy](egl/market5.webp)

![Cây: cùng camera khi xa, khi gần, cận cảnh nơ và kẹp](egl/tree5.webp)

Đây là **khung dựng ngoại tuyến** từ hình học của module F, cây Three.js thật, bốn quầy market.glb và ảnh config. ANGLE D3D11 RTX 3060. Ánh sáng, bloom, chữ ngày và shader được dựng gần đúng trên EGL, không phải ảnh Chromium. Không có mặt đất, HUD, người chơi, dây đèn chung của làng hay hậu kỳ toàn cảnh. Không dùng các ảnh này để khẳng định CSS hay hit test. So sánh khung cây cùng camera, có 23.893 / 25.521 pixel thay đổi trên 10 mức ở ít nhất một kênh RGB. Công cụ cục bộ theo cách làm F4, không đưa tệp tạm vào commit:

~~~text
node assets-src/F-memories/f5/inspect5.mjs
python -X utf8 assets-src/F-memories/f5/capture5.py
~~~

### Chạm, điều hướng, tiếng

`src/memories/attic.test.mjs:351` chạy cả hai cỡ bằng Three.js, raycast, vùng điều khiển K, module F và World thật; DOM, pointer và phần tử media mô phỏng. Mỗi cỡ kiểm 5 tâm ảnh chợ ở cả canvas và vùng cần trái, 1 khung cây, 6 thumbnail, ngày trống, nơi chụp, chuyển qua phim và trở lại, dừng khi đóng, dọn vật cản và tương tác. Hồi quy gác 06: 5 lượt mỗi cỡ, mỗi lượt 5 ảnh và 1 lần chiếu. Lệnh inspect5 kiểm thêm config thật, tọa độ CSS sau chỉnh dây:

| Cỡ | m1 | m2 | m3 | m5 | m6 |
|---|---|---|---|---|---|
| 667×375 | 232,152 | 331,144 | 439,144 | 283,248 | 383,248 |
| 844×390 | 316,158 | 420,150 | 531,150 | 370,258 | 473,258 |

Mô phỏng AudioContext của sound, chạy chính createSound và mixer với nguồn nhạc giải mã bằng ffmpeg. Sửa loader của công cụ đo cục bộ sau khi hai hook thêm đuôi .ts hai lần, không thay mã âm thanh. Gain đích -6 dB, trả về 1 khi sang ảnh hoặc đóng:

~~~text
$ node assets-src/F-memories/f5/gain.mjs
album -> video 0.5011872336272722
video -> image 1
image -> video 0.5011872336272722
closed 1
~~~

`ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames public/gift/v1.mp4`: 1 stream H.264 720×720, 180 khung, 6 giây, không có track âm thanh. Đo gain không phải kiểm nghe.

### Chi phí

Một yêu cầu Astra-local qua `node tools/gen-image.mjs assets-src/F-memories/f5/nocturne.png "…" opaque 1536x1024`. Đã xem PNG gốc và [WebP](../../public/textures/memories/nocturne.webp) 1024×683, 102.178 byte, dùng chung cho bảng và album. Tổng `public/textures/memories` 570.146 byte.

Đếm mesh có material hiển thị bằng traverseVisible, tổng index/3, config 5 ảnh và 1 phim, không mở viewer. Không gồm làng, cây nền hay sprite lấp lánh tối đa 1 lượt vẽ, 2 tam giác. Chi phí bảng là phần tăng khi đến chợ.

| Tier | Ảnh cây: calls / tris | Bảng chợ: calls / tris | Tổng ở chợ |
|---|---|---|---|
| 0 | 3 / 12.079 | 5 / 10.180 | 8 / 22.259 |
| 1 | 3 / 13.327 | 5 / 12.820 | 8 / 26.147 |
| 2 | 3 / 28.271 | 5 / 24.180 | 8 / 52.451 |

Hai lần build cùng worktree, số byte tệp entry và node:zlib.gzipSync: JS 835.990 → 843.001 (+7.011), gzip 316.971 → 319.318 (+2.347). CSS 123.676 → 127.056 (+3.380), gzip 42.535 → 43.434 (+899).

### Kiểm tra | Node 24.18.0

~~~text
$ node --test src/memories/attic.test.mjs
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 373.0878

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck=0

$ node --test
ℹ tests 262
ℹ suites 0
ℹ pass 262
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12681.9525
tests=0

$ npm run check:dau
check-dau: 0 hits

$ npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CXVUy726.js                   843.00 kB │ gzip: 321.37 kB

✓ built in 686ms
build=0
~~~

## Not verified / risks

Chưa chạy Chromium, dev server hoặc máy thật. Chưa xác minh bố cục album, trật tự focus và điều khiển video gốc, shader sau khi ghép, FPS, phân phối chạm thực tế. Mixer giữ nhạc ở mức giảm suốt lúc chọn phim ngoài gác, kể cả khi tạm dừng; riêng máy chiếu trả nhạc khi ngừng phát. Test VRM tùy chọn có cảnh báo vượt ngân sách và dùng dự phòng, vẫn đạt. Không sửa lane khác.

## Requests to coordinator

Trong lượt kiểm trình duyệt được cấp, trỏ QA_PORT vào app Vite có debug như lane V. Chạy `node lanes/F-memories/touch5.mjs` và `node lanes/F-memories/touch4.mjs`. [Replay F5](touch5.mjs) đã qua `node --check lanes/F-memories/touch5.mjs`, chưa chạy Playwright. Dùng hai viewport, thẻ menu thật, chạm từng thumbnail, đo currentTime và số khung phim, đặt vị trí nhân vật thử rồi xoay camera bằng cử chỉ, chạm từng tâm ảnh chợ và một ảnh cây. Xem JSON và JPG f5-667, f5-844 trong assets-src/V-qa/r4. Kiểm phím Esc, safe area, chữ trên nền và hướng camera sau khi ghép HUD. Không yêu cầu sửa API.
