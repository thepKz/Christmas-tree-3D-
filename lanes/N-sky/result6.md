# Bầu trời N-sky, vòng 6

Nhánh `lane/n-sky`, nền `72d4e7d`. Không đổi camera, dome, nhạc, xã hội, cấu hình chung hoặc dependency của dự án.

## Done

- `src/sky/aurora.ts:6` và `src/sky/index.ts:66`: một dải lụa xanh ngọc viền tím trên nền trời của D. Nhịp chậm theo `uTime`, có phách thì sáng lên theo `sound:beat` của I, nhấn phách đầu. Tier 1/2 gộp quầng lạnh và các tia nghiêng cùng lượt vẽ, dùng hướng và bán kính trăng thật; tuyết có sẵn đi qua phía trước. Không phải ray marching.
- `src/sky/stars.ts:87` và `src/sky/stars.ts:158`: sao đầu lúc 4,5 s Explore, bay 1,92 s, đuôi tắt thêm 0,48 s. Các lượt sau cách 16 đến 18,7 s nếu không phải nhường xe hoặc pháo. Đầu và đuôi dùng chung tọa độ shader với phép bắt chạm khi camera xoay. Dung sai 24 px CSS. Kéo, mở ảnh, chạm cây hay công trình không nhận thiệp. Chạm trống vẫn thả đèn.
- `src/sky/wish.ts:9`: lấy dòng đầu của câu ngắn hợp lệ trong `config.wishes[]`, văn bản thuần NFC, có lời Việt dự phòng. Thiệp không chặn thao tác; tự tan sau 5,6 s hoặc dọn lúc mở ảnh, đổi pha, dispose.
- `src/sky/motes.ts:18` và `src/sky/motes.ts:63`: một batch GPU 88/144 hạt. Nghỉ hơn 0,55 s trong vòng 12 m quanh cây thì một phần bay về, dịu trước khuôn mặt. Đi tiếp thì trở về cây. Vector, buffer và uniform cấp một lần; không tạo hạt, DOM hoặc vector trong update mới.
- `src/sky/index.ts:67` và `src/sky/stars.ts:99`: Q chưa phát `social:together`. Dùng đúng `vfx:cue` loại `hug` từ `src/social/index.ts:61`. Chờ tối đa 35 s nếu góc ôm chưa thấy đỉnh cây. 22/28 sao tụ dần, bám `STAR_TIP`, tái dùng batch sao băng. Tách kích thước glint khỏi độ phóng đại để chụp cận không cháy trắng.
- Tier 0 chỉ nhận cực quang và sao ước trong phần mới; giữ đèn, pháo, xe và finale vòng 5. Giảm chuyển động: dừng nhịp và hạt mới, không phóng sao, tim kết tĩnh. Bổ sung 6 ca trong `src/sky/sky.test.mjs` bên cạnh 3 ca cũ.

## Evidence

Đã mở cả 57 ảnh `lanes/review/` bằng bảng ảnh Pillow. Đối chiếu trực tiếp bố cục của [r5-tier1](../review/r5-tier1-houses-667.jpg), [r6-explore](../review/r6-explore-667.jpg), [r5-walk](../review/r5-walk-667.jpg) và [r8-social](../review/r8-social-arc-667.jpg): ở góc đi bộ đỉnh cây thường nằm ngoài màn hình. Đó là lý do giữ tín hiệu ôm thay vì vẽ tim lên HUD.

### Ảnh đã xem trên bản dist

| Mốc | Tier 1, 667×375 | Tier 2, 1366×768 |
| --- | --- | --- |
| Nhịp nền, phách 1, cận lụa | [calm](shots6/t1-667x375-calm.webp), [beat](shots6/t1-667x375-beat.webp), [aurora](shots6/t1-667x375-aurora.webp) | [calm](shots6/t2-1366x768-calm.webp), [beat](shots6/t2-1366x768-beat.webp), [aurora](shots6/t2-1366x768-aurora.webp) |
| Tia trăng | [shafts](shots6/t1-667x375-shafts.webp) | [shafts](shots6/t2-1366x768-shafts.webp) |
| Sao và thiệp | [shoot1](shots6/t1-667x375-shoot1.webp), [shoot2](shots6/t1-667x375-shoot2.webp), [wish](shots6/t1-667x375-wish.jpg) | [shoot1](shots6/t2-1366x768-shoot1.webp), [shoot2](shots6/t2-1366x768-shoot2.webp), [wish](shots6/t2-1366x768-wish.jpg) |
| Bước, thả phím và nghỉ | [walk](shots6/t1-667x375-walk.webp), [rest](shots6/t1-667x375-rest.webp), [still](shots6/t1-667x375-still.webp) | [walk](shots6/t2-1366x768-walk.webp), [rest](shots6/t2-1366x768-rest.webp), [still](shots6/t2-1366x768-still.webp) |
| Tim kết dần sau ôm | [hug1](shots6/t1-667x375-hug1.webp), [hug2](shots6/t1-667x375-hug2.webp), [hug3](shots6/t1-667x375-hug3.webp) | [hug1](shots6/t2-1366x768-hug1.webp), [hug2](shots6/t2-1366x768-hug2.webp), [hug3](shots6/t2-1366x768-hug3.webp) |
| Cận 11° và góc rộng | [hug-close](shots6/t1-667x375-hug-close.webp), [heart-wide](shots6/t1-667x375-heart-wide.webp) | [hug-close](shots6/t2-1366x768-hug-close.webp), [heart-wide](shots6/t2-1366x768-heart-wide.webp) |
| PerfOverlay | [perf](shots6/t1-667x375-perf.jpg) | [perf](shots6/t2-1366x768-perf.jpg) |

Tier 0, 667×375, render nội bộ 533×300: [calm](shots6/t0-667x375-calm.jpg), [beat](shots6/t0-667x375-beat.jpg), [shoot1](shots6/t0-667x375-shoot1.jpg), [shoot2](shots6/t0-667x375-shoot2.jpg), [wish](shots6/t0-667x375-wish.jpg), [perf](shots6/t0-667x375-perf.jpg).

Một Chromium headless 158.0.8127.18, ANGLE D3D11 RTX 3060, DPR 1. Probe local không commit `node assets-src/N-sky/verify6.cjs 0 1 2` (mở rộng từ verify5, route tĩnh dist qua Playwright, không chạy server, `?debug&tier=N`). Dùng scene và hậu kỳ thật, ẩn UI truyện, chọn Để sau, điều khiển thời gian và góc qua debug. Ảnh canvas WebP, thiệp và overlay chụp trang JPEG. Tier 0 chụp trang khi scale 0,8. Không ghép thêm hiệu ứng vào ảnh.

- Góc thường (-1,044; 4,35; 16,807) nhìn (0; 4,2; 0), FOV 40°. Phát beat thử tại 2,85 s, chụp đỉnh ở 2,99 s. Trăng FOV 23°. Sao 4,99 và 5,47 s. Chạm bằng `touchscreen.tap` tại (510,46) và (1044,94); 3/3 bắt được, slot đèn vẫn -100. Tier 0 không có wishes; tier 1/2 cấp câu thử qua config chặn trong probe, không ghi vào quà thật.
- Phát cue ôm tại 6,2 s, nhìn (0; 6,35; 0) từ (0; 4,35; 16,84), chụp 6,99/8,04/9,04 s và cận 9,75 s. Tắt ở tier 0. Đã sửa quầng mờ che khe tim khi zoom, xem lại cận desktop ở kích thước gốc.
- Đi bộ thật bằng phím W 21 frame rồi nhả. Hệ số hút tại ba mốc tier 1: 0 / 0,4375 / 1 (dừng z=6,218 m); tier 2: 0 / 0,5914 / 1 (z=6,144 m). Đã giảm số hạt hút và độ sáng trước mặt sau khi xem ảnh.

### Chi phí

[GPU và trạng thái từng mốc](shots6/gpu.json). Mỗi ô GPU là p50/p95 ms riêng group N trên target half-float, 14 lượt làm nóng, 30 mẫu hợp lệ mỗi cột, mỗi mẫu 10 render, `EXT_disjoint_timer_query_webgl2`, bỏ disjoint. Đếm `renderer.info.render` sau reset. Bình thường tại finale 55,39 s; ép tải bật cả xe, pháo, chòm sao và mọi lớp dù lịch thật không trùng. `glError=0` cả 3 tier.

| Tier | Lượt thêm so với 8 lớp cũ | Draw thường/ép | Tam giác thường/ép | Điểm thường/ép | GPU thường | GPU ép |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | +1 | 6/9 | 8.670/10.750 | 1.800/1.900 | 0,0051/0,0055 | 0,0082/0,0086 |
| 1 | +2 | 7/10 | 18.866/21.030 | 6.028/6.248 | 0,0136/0,0140 | 0,0166/0,0172 |
| 2 | +2 | 7/10 | 34.434/42.108 | 15.504/15.884 | 0,0678/0,1332 | 0,0504/0,2446 |

Overlay toàn cảnh sau 270 frame requestAnimationFrame, khác với phép đo riêng N. Hitch là số tích lũy, gồm cả khoảng dừng chụp/đổi cảnh.

~~~text
82.4 fps  gpu 4.23ms  p95 26.1ms  hitch 11  calls 110  tris 338k  tier 0  scale 0.80
95.2 fps  gpu 5.4ms  p95 17.9ms  hitch 13  calls 118  tris 610k  tier 1  scale 1.00
86.3 fps  gpu 6.5ms  p95 17.1ms  hitch 16  calls 129  tris 1070k  tier 2  scale 1.00
~~~

Bundle JS chính từ `index-Do6MkA_s.js` 721.909 B lên `index-CGu31QZ5.js` 732.212 B (+10.303 B, gzip 278,17 lên 281,72 kB). Nền giấy nhũ cành thông từ astra-local qua `node tools/gen-image.mjs assets-src/N-sky/wish6.png <prompt> opaque 1536x1024`. Đã xem gốc 2.196.534 B và WebP q90 960×300 24.654 B. Tổng texture sky 200.520 B, SHA-256 của wish.webp trong dist trùng nguồn. Ảnh kiểm chứng không nằm trong bundle.

### Lệnh và cuối log thật

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

node --test src/sky/sky.test.mjs
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 535.9731
focused exit 0

node --test
ℹ tests 138
ℹ suites 0
ℹ pass 137
ℹ fail 1
✖ failing tests:

test at tools\vrm\vrm.test.mjs:1:1
✖ tools\vrm\vrm.test.mjs (2317.0097ms)
  'test failed'
tests exit 1

npm.cmd install --prefix assets-src/N-sky/verify-deps6 --no-package-lock --ignore-scripts --no-audit --no-fund --no-save --prefer-offline --fetch-retries=1 sharp@0.35.6 '@gltf-transform/core@4.5.1' '@gltf-transform/extensions@4.5.1'
added 9 packages in 2s
$env:NODE_PATH=(Resolve-Path 'assets-src/N-sky/verify-deps6/node_modules').Path
node --test
ℹ tests 147
ℹ suites 0
ℹ pass 147
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8853.9156
suite with NODE_PATH exit 0

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CGu31QZ5.js                   732.21 kB │ gzip: 281.72 kB

✓ built in 993ms
build exit 0

node assets-src/N-sky/verify6.cjs 0 1 2
Chromium 158.0.8127.18
missing [ '/characters/vrm/her.vrm', '/characters/vrm/him.vrm' ] WebGL/boot errors []
exit 0
~~~

## Not verified / risks

- Lượt suite mặc định thiếu `sharp` tại `tools/vrm/codec.mjs:8`, tái hiện bằng `node --test tools/vrm/vrm.test.mjs`. Lượt xanh dùng bản đúng lockfile trong thư mục cách ly, không sửa node_modules của dự án. Chạy mặc định ở worktree này vẫn cần các devDependency trên. Hai VRM trả 404 ngoài lane, ảnh dùng nhân vật dự phòng.
- Lượt probe đầu bị dialog chặn, một lượt hết thời gian REPL và một lượt giả định sai kích thước buffer tier 0. Đã sửa probe để đóng dialog đúng pha, giữ scale thực, chạy lại đủ 3 tier. Không suy ra 60 fps trên điện thoại thật. Chưa kiểm trực tiếp âm thanh qua loa, phiên mạng hai máy, hay đo heap bằng profiler. Phần không cấp phát theo frame được kiểm bằng rà mã.

## Requests to coordinator

Không cần đổi hợp đồng. Khi ghép nhánh, kiểm một lần trên điện thoại thật với nhạc và hai người cùng ôm, rồi ngước lên đỉnh cây. Nếu cần thiệp riêng, thêm mảng chuỗi ngắn `wishes` vào cấu hình quà (tối đa 72 ký tự mỗi dòng được chọn).
