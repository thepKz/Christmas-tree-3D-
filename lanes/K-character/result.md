# Lane K-character result

## Done (what, where: file:line)

- `src/character/index.ts:63` nhận `mode:change`, trả pose, FOV và zoom cũ khi rời `walk`. `ctx.player` chỉ tồn tại trong chế độ đi bộ. Đổi Em/Anh giữ nguyên vị trí, hướng, vận tốc; nhân vật còn lại ở quảng trường. Không sửa đầu vào chung, story hay network.
- `src/character/input.ts:5`, `src/character/walk.css:1`: WASD/mũi tên, Shift, Space, Q/E xoay, F vẫy, kéo và cuộn. Joystick trái (đẩy hết để chạy), nút nhảy, chạm kéo, pinch và “Về gốc cây”. `src/character/camera.ts:5` bám mềm và tự căn lại; `src/character/physics.ts:114` chặn cần camera bằng giao tia với hộp và trụ.
- `src/character/physics.ts:7` dùng `resolve`, `floorAt`, `groundHeight`, bậc 0,35 m, trọng lực, coyote, đệm nhảy, biên mềm 70 m. `src/character/physics.ts:51` thoát kẹt khi chồng lấn 0,5 s hoặc giữ hướng mà đứng yên 1,5 s, ưu tiên tách va chạm rồi vị trí an toàn. Có xử lý tâm tròn trùng nhau và rơi dưới đất.
- `src/character/rig.ts:24`, `src/character/tailor.ts:11`, `src/character/design.ts:7`, `src/character/design.ts:95`, `src/character/fallback.ts:7`: hai thiết kế anime gốc, mặt và lọn tóc theo biên dạng, áo kem và duffle xanh đậm, khăn thêu, khóa, găng, mũ nồi và ủng. Mỗi người dùng một hình học skinned dùng chung cho phần tô và viền, thêm bóng tiếp xúc.
- `src/character/toon.ts:5` ID theo đỉnh, ramp 2D, trường khoảng cách mặt theo hướng sáng trong hệ đầu, lông mày qua tóc, chớp mắt, phản quang mống mắt theo camera, má hồng, dải sáng tóc, matcap kim loại giải tích, viền theo Fresnel và đạo hàm độ sâu, sắc đèn và cây, đá phát sáng HDR. Tắt inverted hull ở tier 0. Sử dụng `uTime`, `uWind`, `uReveal` của cảnh.
- `src/character/animation.ts:8` chuỗi Verlet góc giới hạn theo tiết diện capsule thân; `src/character/animation.ts:27` điều khiển xương, chân theo địa hình, chuyển trạng thái, thở, nhìn, bước, chạy, nhảy/tiếp đất, quay, vẫy. Phát `step-snow` và `jump`. `object.getObjectByName('her' hoặc 'him').userData.clips` nhận `ClipSlots` chứa `THREE.AnimationClip` đã retarget theo rig đích; không có bộ giải mã VRMA riêng.
- `src/character/index.ts:13`, `src/character/avatar.ts:6`: hiện fallback ngay, nạp `characters/her.vrm` và `characters/him.vrm` độc lập, hạn 12 s. Tệp lỗi, thiếu xương hoặc vượt ngân sách giữ fallback. VRM 0/1 dùng xương normalized, MToon và spring theo dữ liệu trong tệp. Bản ESM phát hành nguyên gốc `@pixiv/three-vrm@3.6.1` từ `npm pack @pixiv/three-vrm@3.6.1 --ignore-scripts --pack-destination assets-src/character --silent` + LICENSE MIT ở `src/character/vendor/three-vrm-3.6.1/`. Đóng gói riêng để tuân thủ cấm sửa manifest chung. SHA-256 module trùng gói nguồn: `461425635022D4AA198911FCFA2A3EF6D38B1B2C8E91CAA37B8FC8F1A10D6512`. Không tải model, clip hoặc ảnh từ trò chơi khác.

## Evidence

### Texture và ảnh kiểm tra

Chạy `node tools/gen-image.mjs` qua cấu hình astra-local của worktree. Hai prompt mặt dùng tiền tố `face` sau (gồm dấu cách cuối), chạy song song với phần mô tả riêng. Lần đầu đối số PowerShell tách sai hai prompt, đã chạy lại bằng danh sách argv, nhận đủ ảnh. Đã mở cả ba ảnh, kiểm alpha, nén bằng Pillow; làm mềm đường nối bản dệt trước khi đóng gói.

```powershell
$face='An original polished anime fantasy RPG face UV texture decal for a 3D mesh. ONLY a matched pair of very expressive large detailed eyes with white sclera, delicate detailed dark eyelashes, shaded luminous irises containing winter star reflections, tapered eyebrows, tiny subtle nose mark and a tiny closed smiling mouth. Orthographic perfectly frontal symmetric full face details floating isolated on a fully transparent background. Empty space between details is transparent. No skin fill, NO head outline, hair, ears, chin, neck, decoration or text. Clean hand-painted cel art, flat colours, unlit. '
node tools/gen-image.mjs assets-src/character/her.png ($face+'Young adult woman. Soft happy face. Lovely round sparkling teal jade eyes flecked with gold, wispy eyelashes, auburn brows and rose lip.') transparent 1024x1024
node tools/gen-image.mjs assets-src/character/him.png ($face+'Handsome young adult man. Calm caring smile, warm golden amber copper eyes flecked with gold, slightly narrower masculine almond eyes, dark brown angled brows.') transparent 1024x1024
node tools/gen-image.mjs assets-src/character/wool.png 'Seamless tileable texture, top-down flat even lighting, no shadows, no text, creamy ivory fine knitted cashmere wool with elegant repeating Nordic snowflake Fair Isle cables in slightly darker ivory yarn, exquisite tactile cozy raised stitches, macro photorealistic, uniform greyscale height, edge to edge.' opaque 1024x1024
```

`public/textures/character/`: `her.webp` 768x512 44,434 B, `him.webp` 768x512 38,906 B, `wool.webp` 768x768 145,304 B. Tổng **228,644 byte**.

Không dùng browser/dev server theo coord mục 9. Ảnh và script đo cục bộ dưới `assets-src/character/` được gitignore, không nằm trong gói web. [Bảng góc nhìn](../../assets-src/character/proof.jpg) SHA-256 `13BBE852BFAF97E3A2291F71283486DD9D26EC4F1E450809DF85304B25FEC34C`. Đã sửa mái che mắt và chân xuyên vạt ở tư thế chạy dựa trên các lượt render. [Dáng chạy](../../assets-src/character/run.jpg).

| Góc | 1366x768 trước / sau | 390x844 trước / sau |
|---|---|---|
| Chính diện | [trước](../../assets-src/character/before-1366-0.webp) / [sau](../../assets-src/character/after-1366-0.webp) | [trước](../../assets-src/character/before-390-0.webp) / [Em](../../assets-src/character/her-390-0.webp) / [Anh](../../assets-src/character/him-390-0.webp) |
| 3/4 | [trước](../../assets-src/character/before-1366-40.webp) / [sau](../../assets-src/character/after-1366-40.webp) | [trước](../../assets-src/character/before-390-40.webp) / [Em](../../assets-src/character/her-390-40.webp) / [Anh](../../assets-src/character/him-390-40.webp) |
| Sau lưng | [trước](../../assets-src/character/before-1366-180.webp) / [sau](../../assets-src/character/after-1366-180.webp) | [trước](../../assets-src/character/before-390-180.webp) / [Em](../../assets-src/character/her-390-180.webp) / [Anh](../../assets-src/character/him-390-180.webp) |

Trước là nền trống tương ứng `new THREE.Group()` của stub `888ae3f`, không phải screenshot trang. Sau là render cách ly tier 2 ở thế nhìn thẳng, ánh sáng thử, từ buffer hình học, ma trận xương và shader thật; đổi tiền tố GLSL sang OpenGL 330 và dùng gamma xem trước, không gồm hậu kỳ của trang.

### Đo hiệu năng và tích hợp cách ly

`node assets-src/character/measure.mjs` dùng Rolldown, DOM giả lập và world 101 collider. Ép fetch 404. Đếm index/3 tất cả pass mỗi người, kể cả viền và bóng. CPU cả hai khi idle, 250 frame làm nóng + 1.200 mẫu, gồm update module, matrixWorld và skeleton, không tính renderer.

| Tier | Draw/người | Tam giác Em | Tam giác Anh | CPU median / p95 (ms) |
|---|---:|---:|---:|---:|
| 0 | 2 | 6434 | 6366 | 0.0298 / 0.0527 |
| 1 | 3 | 19226 | 19054 | 0.0222 / 0.0478 |
| 2 | 3 | 22922 | 22634 | 0.0281 / 0.0564 |

```text
Walk/run/step/jump/swap/wave/return/dispose OK

node assets-src/character/vrm-test.mjs
VRM 0 joints 15 materials [ 'MeshStandardMaterial' ] loaded, posed
VRM 1 joints 15 materials [ 'MToon' ] loaded, posed
over-budget and invalid file rejected

python assets-src/character/preview.py
NVIDIA GeForce RTX 3060/PCIe/SSE2
1366 768 GPU ms median p95 [0.0338 0.0358]
390 844 GPU ms median p95 [0.0297 0.0307]
```

ModernGL ngoại tuyến, timer query GPU, 15 lượt làm nóng + 100 mẫu gồm clear và 6 draw của hai người toàn thân, framebuffer FP16. [Cặp desktop](../../assets-src/character/pair-1366-0.webp), [cặp dọc](../../assets-src/character/pair-390-0.webp). Không phải GPU trên điện thoại hoặc thời gian cả scene.

### Kiểm thử và build tại gốc repo

```text
node --test src/character/*.test.mjs
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 183.2549
tests exit 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

npx vite build
✓ 79 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-04oiiMnp.css                   17.70 kB │ gzip:   5.42 kB
dist/assets/avatar-BMTh_zu8.js                    1.43 kB │ gzip:   0.85 kB
dist/assets/three-vrm.module.min-BqJA5bCj.js    146.94 kB │ gzip:  34.64 kB
dist/assets/index-BOA7z_EA.js                 1,259.01 kB │ gzip: 384.48 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 383ms
build exit 0
```

So với `npx vite build` ở `888ae3f`: index JS 1223.42 / 369.58 gzip lên 1259.01 / 384.48 (+35.59 / +14.90 kB); CSS 15.91 / 5.03 lên 17.70 / 5.42 (+1.79 / +0.39). Cộng chunk avatar 1.43 / 0.85 và VRM 146.94 / 34.64, toàn bộ JS tăng 183.96 / 50.39 kB. Chunk thư viện chỉ được import khi dữ liệu có magic GLB. Cảnh báo index >900 kB có trước thay đổi.

## Not verified / risks

- Không kiểm WebGL2 trong browser, giao diện cảm ứng trên máy thật, AGX/bloom toàn cảnh, 60 fps điện thoại hay việc story và network đã tích hợp. Ảnh ngoại tuyến không thay thế bước nghiệm thu đó.
- VRM thử bằng GLB tối giản sinh trong RAM, không phải hai avatar thật. Chưa đo chi phí spring trên tài sản thật, retarget clip ngoài, kiểm mọi tư thế xuyên vải hoặc mô phỏng mạng treo đủ 12 s. Hình học vải và chân là xấp xỉ theo pose, không phải solver vải tổng quát.

## Requests to coordinator

- Story phát `mode:change` với `{mode:'walk'}` và tạm dừng toàn bộ cập nhật camera-controls trong walk, có đường quay lại `{mode:'story'}`. Kiểm thao tác trên màn dọc và nút trở về không đè HUD. Bản story ở nhánh gốc chưa có sự kiện này.
- Khi có nguồn được duyệt, đặt `public/characters/her.vrm` và `public/characters/him.vrm` tự chứa, tối đa 5 draw và 24.998 tam giác kể cả outline để còn bóng. Nếu không có, không cần chờ tệp để thử fallback. Lane O có thể đọc thêm `character`, `yaw`, `velocity`, `anim`, `emote` trên player lúc chạy; muốn đưa vào type chung cần coordinator quyết định.
