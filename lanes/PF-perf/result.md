# Lane PF-perf result

## Done

V02: **12/12 mẫu đạt cả hai trần**, tính cả đỉnh 60 khung liên tiếp sau mỗi ảnh chụp. V10: thay HEAD rồi GET bằng một GET; không còn cảnh báo giả. Nền `d803328`, nhánh `lane/pf-perf`. Không sửa mã của R, T, K, X, Y, O, Q, M hay W.

- [Đo trước khi sửa](baseline.md): ẩn riêng từng nhóm, lấy JSON của PerfOverlay và đếm đóng góp trong một khung. Lượt vẽ tập trung ở làng, môi trường, khung ảnh và đồ treo; chi phí hình học lớn ở làng, cây và đèn. Không thay `renderer.info`, ngưỡng chất lượng, đồng hồ, điều khiển hay dữ liệu món quà.
- `src/render/facades.ts:56`, `src/render/post.ts:101`: dùng BatchedMesh cho các mặt tiền có cùng shader, defines và texture khi có WEBGL_multi_draw. Giữ LOD, ma trận instance và cửa của M, đồng bộ lại khi đổi vị trí hoặc số instance. Giảm số tầng bloom và kích thước nguồn sáng, giữ AgX, hiệu ứng ống kính, SMAA desktop. Bóng thời gian thực vốn đã tắt. Giữ cap DPR của R.
- `src/render/enamel.ts:6`, `src/environment/index.ts:94`, `src/props/railway.ts:176`, `src/props/path.ts:148`: gộp nhóm GLB, lưu riêng texture, màu, độ nhám, ánh kim và phát sáng. Đầu tàu và hai toa vẫn chuyển động và có đối tượng bắt chạm. `src/memories/batches.ts:46`: gộp kim loại, giấy và ảnh theo nhóm tối đa 8, giữ khung tương tác riêng và chuyển về bề mặt gốc khi xem ảnh/video.
- `src/ornaments/index.ts:28`, `src/ornaments/finishes.ts:181`, `src/ornaments/pendants.ts:5`: hai nhóm đồ treo dùng ma trận theo móc, giữ hoa văn, dao động và đối tượng chạm. `src/lights/index.ts:163`, `src/lights/bulbs.ts:120`: ở xa dùng chính quầng sáng để vẽ lõi theo trục bóng, ở gần giữ kính, dây tóc và đui đèn 3D. `src/tree/growth.ts:153`, `src/tree/foliage.ts:74`, `src/sky/lanterns.ts:24`: giảm chia lưới phần nhỏ, giữ nhánh, nếp gấp và vân vật liệu.
- `src/environment/forest.ts:19`: lọc từng cây theo frustum, giữ GLB gần, dùng tán lá cắt alpha ở xa. Đã xem ảnh nguồn do astra-local tạo bằng `node tools/gen-image.mjs assets-src/PF-perf/spruce.png "<mô tả cây thông phủ tuyết tách nền>" transparent 1024x1536` (mô tả rút gọn). PNG 2.242.837 byte, cắt viền và nén bằng sharp WebP q82, alpha q86: `public/textures/PF-perf/spruce.webp` 432×896, **139.338 byte**. Không đưa PNG thô vào Git.
- `src/core/gltf.ts:10`: một hạn chờ bao gồm nhận phản hồi, đọc thân và parse; hủy GET khi trễ, luôn dọn timer, giữ fallback `null`. Không đổi API. `lanes/PF-perf/gltf.test.mjs:1` kiểm cả file thiếu, sai kiểu và hỏng.

## Evidence

Chromium 158.0.8127.18 headless, WebGL2 ANGLE D3D11, RTX 3060, Vite dev 127.0.0.1:5286, `?debug=perf&tier=N`, cảm ứng mô phỏng. Scale 1. [JSON trước và sau](matrix.json) gồm p95, FPS, GPU, DPR và đỉnh. Mỗi ảnh ghép: trái trước, phải sau; trên ngắm cây, dưới đi bộ. Đã đối chiếu cả 6 cặp cấu hình, còn thấy nhà, gờ mái, cây, tàu, quà, ánh đèn, tuyết, nhân vật. Khác thời điểm của tuyết, đèn trời, hoạt ảnh và độ tỏa sáng; không phải so pixel tuyệt đối.

| Tier và ảnh | Ngắm cây, calls/tris trước → sau | Đi bộ, calls/tris trước → sau | GPU ms sau, ngắm/đi | DPR |
|---|---:|---:|---:|---:|
| [0 667×375](shots/t0-667.webp) | 108/331291 → 70/247521 | 111/339107 → 74/268473 | 4.48/3.87 | 1.25 |
| [0 1366×768](shots/t0-1366.webp) | 108/331295 → 70/247521 | 111/339107 → 74/268473 | 5.74/4.17 | 1 |
| [1 667×375](shots/t1-667.webp) | 115/602945 → 69/380190 | 124/641318 → 76/431281 | 5.01/5.63 | 1.6 |
| [1 1366×768](shots/t1-1366.webp) | 115/593789 → 69/380190 | 126/643608 → 76/431277 | 5.09/4.28 | 1 |
| [2 667×375](shots/t2-667.webp) | 126/1048960 → 79/683990 | 136/1082015 → 85/728789 | 6.07/6.02 | 2 |
| [2 1366×768](shots/t2-1366.webp) | 126/1048956 → 79/683990 | 138/1089697 → 85/728793 | 7.38/7.47 | 1 |

`lanes/ROUND2.md:15` ấn định tier 1 ≤80/450000, tier 2 ≤95/900000, không ghi trần riêng tier 0. Áp trần tier 1 cho tier 0 để kiểm, không suy diễn đây là cam kết trên máy yếu. Trên từng tier đỉnh tương ứng 74/268473, 76/431281, 85/728793. Số gốc khác QA cũ vì khác bản tích hợp, thời điểm, LOD và góc. GPU ms là mẫu riêng, không phải số đảm bảo liên tục.

### Chạy lại

Từ thư mục gốc, mỗi lần chỉ một Chromium. `bench.mjs` dùng harness có sẵn; thay cổng đang bận và thư mục đầu ra bằng hook trong tiến trình Node, không sửa test chung. `PF_BASE=1` dùng mã TS từ `d803328` để tái lập bản gốc; lượt đo gốc đã chạy trước khi sửa. `PF_PROFILE=1` bật đo từng nhóm như bảng gốc. Không bật khi đo toàn cảnh sau sửa.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:PF_RUN='before'; $env:PF_BASE='1'; $env:PF_PROFILE='1'
node lanes/PF-perf/bench.mjs
$env:PF_BASE=''; $env:PF_PROFILE=''; $env:PF_RUN='after'
node lanes/PF-perf/bench.mjs
node lanes/PF-perf/bench.mjs stall
node lanes/PF-perf/bench.mjs 667x375
node lanes/PF-perf/bench.mjs doors
```

```text
t0-1366 explore 70 247521 5.74 1 { calls: 70, triangles: 247521 }
t0-1366 walk 74 268473 4.17 1 { calls: 74, triangles: 268473 }
t0-1366 RECORDED  console groups: 1
matrix=0
{ model: 'handmade', exit: true, spawn: true } [ 'GET' ] timeouts: 1
stall RECORDED  console groups: 4
stall=0
667x375 RECORDED mute, envelope, reveal, explore, 3D tap, gallery, playback, move, run, jump, drag, pinch, back, letter, wish, finale, replay console groups: 2
```

`tests/e2e/gift.mjs`: 6 kỷ niệm, có phát video, trên lượt thử trước ma trận cuối. `stall`: giữ phản hồi `interior_01.glb` 6 giây, dài hơn 4,8 giây. Dùng `loadRoom` thật của M, thu đúng một GET, một cảnh báo và phòng dựng dự phòng có điểm vào/ra. `tests/e2e/doors.mjs`: nút giờ chỉ có aria-label nên phép so `innerText` cũ thất bại. Camera chuyển ngôi thứ nhất khiến vector từ mắt đến chân chiếu lên XZ bằng 0 tại nhà 07, cả trước và sau đều chọn nhầm phím. Hook riêng cho PF đọc nhãn tiếp cận, dùng hướng camera khi vector bằng 0, đợi 5,1 giây sau khi ra từng nhà thay vì đứng yên trong phòng khiến camera tự xoay. Không đổi tuyến, không dịch chuyển nhân vật bằng script.

### V10: đối chứng theo từng phòng

[Dữ liệu GLB và sự kiện](rooms.json), [ảnh ba phòng trước và sau](shots/rooms.webp). Chạy `node lanes/PF-perf/bench.mjs doors` với `$env:PF_RUN='baseFinal'; $env:PF_BASE='1'` và `$env:PF_RUN='finalDoors'; $env:PF_BASE=''`. Mỗi lần vào và ra đều có đủ `world:enter`, `world:exit`; 01, 04, 07 trả HTTP 200, `mount=spawn`, lần lượt 888176, 1023152, 881104 byte. Cảnh báo timeout phòng **3 → 0**. Các nhóm console khác gồm cảnh báo không liên quan đến GLB.

```text
doors RECORDED switch him and her, interior_01 in and out (tap), interior_04 in and out (E), interior_07 in and out (tap), story restored after doors console groups: 15
before=0
doors RECORDED switch him and her, interior_01 in and out (tap), interior_04 in and out (E), interior_07 in and out (tap), story restored after doors console groups: 2
after=0
```

### Kiểm tra mã và kích thước

```text
node --test lanes/PF-perf/gltf.test.mjs src/tree/scale.test.mjs src/sky/sky.test.mjs
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 373.1169

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck=0
npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CRfNX2TY.js                   654.10 kB │ gzip: 253.40 kB

✓ built in 556ms
build=0
```

Tổng 11 tệp JS theo bảng Vite: 1647,29 → 1654,63 kB (+7,34), gzip 511,02 → 513,43 kB (+2,41). Chunk chính 646,94 → 654,10 kB, gzip 251,07 → 253,40 kB. Không thêm gói. Texture tính riêng, ảnh QA không nằm trong `public`.

## Not verified / risks

- Không đo trên điện thoại vật lý, Safari, phiên nhiều người hoặc chạy nóng 10 phút. Không suy 60 fps từ GPU máy tính. Trình duyệt thiếu WEBGL_multi_draw sẽ dùng lại các draw gốc của làng. Chưa đo trần ở mọi góc, sát bóng đèn, khi đang mở ảnh hoặc mỗi bước dạo làng.
- Cảnh báo `THREE.Clock` đã có từ trước. Lượt đầu tier 1 667×375 có một cảnh báo WebGL `GL_INVALID_VALUE: glGetProgramiv: Program object expected`, không có lỗi chương trình shader, không rớt nhóm, các cấu hình tiếp theo không lặp. Chưa cô lập nguyên nhân. Không kết luận về cache offline toàn trang chỉ từ việc bỏ HEAD.

## Requests to coordinator

- [Patch các module dựng hình](patches/render-lanes.patch) đã áp dụng trên nhánh này, không áp lại sau khi tích hợp. Kiểm ngược bằng `git apply --check --reverse --unidiff-zero lanes/PF-perf/patches/render-lanes.patch`. Không sửa tệp của các lane đang chạy.
- M: nếu sửa shader `facade`, kiểm lại nhánh batch ở `src/render/facades.ts:56`, nhất là khai báo ma trận và texture. R: xác minh WEBGL_multi_draw và bộ nhớ trên máy thật. V: đồng bộ cách đọc nút và tính phím thoát trong test chung. Đo lại sau khi ghép các lane đang thay nhân vật, làng và hiệu ứng.
