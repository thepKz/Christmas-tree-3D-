# Lane N-sky result

## Done

- `src/sky/index.ts:40` giữ `createSky(ctx): Promise<SceneModule>`. Chạm phần trời trong Explore để thả đèn, bỏ qua kéo, chạm cây, collider, vật tương tác và lúc mở ảnh. Dọn listener, vật liệu và texture khi dispose. Không thay dome, trăng, cực quang của D.
- `src/sky/layers.ts:12` dùng uniform chung, WebGL2, hạt tính trong shader. `src/sky/lanterns.ts:4` dựng đèn giấy xếp nếp, đai tre, bốn nan đỡ bấc, thân in sao, lửa và quầng sáng. 18/34/56 đèn theo tier cộng tối đa bốn cụm thả bằng tay.
- `src/sky/fireworks.ts:38` tính đầu đạn, pháo mẫu đơn, liễu rủ, sao năm cánh, trái tim và đuôi tàn lấp lánh trên GPU. `src/sky/fireworks.ts:112` dùng chung tấm mây cho tầng mây hắt ánh làng và khói tản sau nổ. `src/sky/fireworks.ts:165` điều khiển nhịp Explore, bốn quả ở Finale, ánh sáng môi trường tắt dần và `sound:sfx {name:'firework'}` trễ theo khoảng cách chia 343 m/s.
- `src/sky/flight.ts:14` cú đêm vỗ cánh rồi lượn. `src/sky/flight.ts:52` đọc hướng và bán kính trăng từ D. `src/sky/flight.ts:129` nhận hình học xe J ở lượt update đầu sau khi props được thêm, dùng bản sao chuẩn hóa, tắt lớp vẽ xe cũ và phục hồi khi dispose. Xe bay theo cung, tuần lộc chạy lệch nhịp, hai dải bụi vàng theo sau. Nếu thiếu J, dùng ảnh cắt nền Astra có biến dạng theo từng vùng.
- `src/sky/stars.ts:6` sao băng kéo đuôi, chòm sao hội tụ thành hình tim sau thư và loạt pháo. Giảm chuyển động: tĩnh mây và đèn, bỏ pháo và các chuyến bay, hiện chòm sao không di chuyển.

## Evidence

Nhánh `lane/n-sky`, nền `888ae3f`. Không thêm dependency, không chạy browser hoặc dev server. Ba ảnh tạo qua `node tools/gen-image.mjs` (astra-local). Giấy: `opaque 1024x1024`; mây: `opaque 1536x1024`; xe: `transparent 1536x1024`. Đã mở kiểm tra cả ba trên contact sheet và kiểm tra viền sau khi nén bằng Pillow.

```text
saved assets-src/N-sky/mist.png 981808 bytes
saved assets-src/N-sky/paper.png 3060073 bytes
saved assets-src/N-sky/sleigh.png 1029769 bytes
```

`public/textures/sky/`: `cirrus.webp` 1024×304 (18.154 B), `mulberry.webp` 512×512 (41.706 B), `nocturne.webp` 1024×272 (83.632 B). Tổng **143.492 B** dưới 2,5 MB. `Get-FileHash` đối chiếu ba bản trong `dist/textures/sky` trùng nguồn.

### Đo module

Hai lệnh dưới dùng Node 24 và Three.js thật, canvas, tải ảnh và event giả lập, không chạy WebGLRenderer. Probe tạm và ảnh gốc nằm trong `assets-src/N-sky/` được gitignore tại worktree này. Lượt `--props` lấy `midnight.ts`, `craft.ts` và GLB trực tiếp từ `git show e1f0b15:...` trên main, không merge. Tier 0/1 dùng hình học của J, tier 2 giải mã GLB với Meshopt. Node cảnh báo `stripTypeScriptTypes` còn thử nghiệm khi đọc mã J. Hai lệnh đều exit 0.

```text
node assets-src/N-sky/probe.mjs
tier 0: 8 calls / 8608 triangles / 1900 points max; 4 shells; delays 183/167/167/183 ms; touch, focus, timing, replay, reduced motion, disposal OK
tier 1: 8 calls / 19618 triangles / 6160 points max; 4 shells; delays 183/167/167/183 ms; touch, focus, timing, replay, reduced motion, disposal OK
tier 2: 8 calls / 38890 triangles / 15740 points max; 4 shells; delays 183/167/167/183 ms; touch, focus, timing, replay, reduced motion, disposal OK

node assets-src/N-sky/probe.mjs --props
tier 0: 8 calls / 10368 triangles / 1900 points max; 4 shells; delays 183/167/167/183 ms; touch, focus, timing, replay, reduced motion, disposal OK
tier 1: 8 calls / 21210 triangles / 6160 points max; 4 shells; delays 183/167/167/183 ms; touch, focus, timing, replay, reduced motion, disposal OK
tier 2: 8 calls / 45644 triangles / 15740 points max; 4 shells; delays 183/167/167/183 ms; touch, focus, timing, replay, reduced motion, disposal OK
```

Đếm cả đối tượng ẩn, một lượt cho mỗi mesh/points đơn vật liệu, `forceSinglePass`, lấy số index hoặc position nhân số instance rồi chia 3 nếu là tam giác. Tối đa **8/10 lượt**. Độ trễ ghi ở camera `(0,3,15)` lấy mẫu 60 Hz, kiểm tra sai số dưới một frame cho mỗi lần phát. Probe kiểm tra cả khôi phục lớp xe J khi dispose.

### GPU ngoại tuyến

```text
foreach ($tier in 0,1,2) { python -X utf8 assets-src/N-sky/gpu.py $tier }
Renderer: b'NVIDIA GeForce RTX 3060/PCIe/SSE2' b'4.6.0 NVIDIA 560.94' GL_ARB_ES3_compatibility True
8 programs compiled and linked
tier 0 8 draws, 1024x768 RGBA16F, GL_TIME_ELAPSED 30 samples, ms median/p95/max [0.0164 0.0174 0.0215]
tier 1 8 draws, 1024x768 RGBA16F, GL_TIME_ELAPSED 30 samples, ms median/p95/max [0.0236 0.0236 0.0246]
tier 2 8 draws, 1024x768 RGBA16F, GL_TIME_ELAPSED 30 samples, ms median/p95/max [0.0358 0.0358 0.0369]
```

WGL native, GLSL ES 3.00 với khai báo đầu vào tương ứng Three, geometry và uniform từ lượt `--props`. Đo tám lệnh vẽ sau 15 lượt làm nóng, phối snapshot pháo trái tim và xe qua trăng, không phải mọi hạt cùng sáng. Đã xem `assets-src/N-sky/proof.png` và `assets-src/N-sky/crossing.png` với nền kiểm tra đơn giản, không có cây, làng hay postprocessing. Tier 1 dưới 1,5 ms **trên RTX 3060 ở phép đo này**, không suy ra tốc độ trên điện thoại.

### Typecheck và build

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck: 0

npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 71 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-DvShZXou.js   1,248.02 kB │ gzip: 378.33 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 457ms
build: 0
```

`npx vite build` trước thay đổi: `index-DWLh5JeC.js` 1.223.423 B (369,58 kB gzip), `✓ built in 638ms`, cũng có cảnh báo chunk. Bản sau 1.248.023 B, **+24.600 B JS**, khoảng **+8,75 kB gzip**; CSS và HTML không đổi kích thước. Ba WebP tính riêng.

## Not verified / risks

- Chưa kiểm WebGL2 trên điện thoại, bloom sau ghép cảnh, che khuất từ làng hay camera tự xoay. Chưa xác nhận ngân sách trên GPU di động hoặc 60 fps. Vị trí bệ phóng `(0,7.5,-38)` theo `lanes/ROUND3.md`, nhánh này còn stub làng.
- Đã kiểm event và thời điểm phát, chưa nghe âm thanh. `src/sound/performance.ts:61` trên nền này chưa có cue `firework`.
- Không sửa lane J. N chặn vẽ xe cũ nhưng vòng cập nhật J vẫn có thể thêm đốm vàng hoặc sao băng riêng vào batch chung, nhất là khi trăng ngoài khung và N dời giờ bay.

## Requests to coordinator

- Giữ `sky.sleigh` của J trong scene để N nhận hình học. Khi N hoạt động, bỏ gọi `sky.update(lights)` cũ của J, không tắt cả batch đèn. Nhờ I ánh xạ cue `firework`.
- Kiểm vị trí nhà thờ thực tế khi ghép M. Chạy thử chạm trời và xem hết Finale trên máy dọc, đo chênh GPU bật/tắt N qua timer WebGL2 ở tier 1.
