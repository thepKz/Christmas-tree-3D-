# Lane E result

## Done (what, where: file:line)

- `src/particles/index.ts:7`: giữ `createParticles(ctx)` làm điểm vào duy nhất, dùng clock và uniform chung. Tắt hạt khi xem kỷ niệm, giảm khi đọc thư, hỗ trợ giảm chuyển động, giải phóng buffer, material, atlas và listener con trỏ.
- `src/particles/snow.ts:5`: tuyết tính trong vertex shader, trôi theo gió, mờ dần ở mép, bắt ánh đèn gần tán cây. Hạt xa và bokeh khẩu độ mềm chung một lượt vẽ. `src/particles/snow.ts:104`: tinh thể trung cảnh có 12 mặt gấp, pháp tuyến riêng, xoay hai trục và dùng atlas 6 mẫu.
- `src/particles/sparks.ts:23`: bụi vàng HDR bay lên theo `uReveal`. `src/particles/sparks.ts:77`: raycast đến mặt phẳng qua cây, lấy mẫu đường chạm khoảng 7 CSS px/lần vào bộ đệm vòng. Không giành điều khiển camera.
- `src/particles/finale.ts:8`: `finale:heart` khởi động 9,6 giây theo `uTime`. Hạt rời dây đèn, xoắn hai dải, kết thành tim 3D vàng hồng với hai nhịp chính ở 3,04 và 4,02 giây. Từ 4,45 giây chuyển sang tên, rõ hoàn toàn khoảng 6,6 giây, sau đó tan dần. Có thể phát lại.
- `src/particles/lettering.ts:12`: chuẩn hoá NFC, đo biên thực của glyph, lấy mẫu theo alpha Canvas 2D, ghép từ trái qua phải với vỏ tim. Tên dài có khoảng trắng chia hai dòng. Không thêm dependency. Không làm burst `ornament:tap` tuỳ chọn.

## Evidence

### Texture

Lệnh astra-local đã chạy một lần:

```text
node tools/gen-image.mjs assets-src/particles/six.png 'Create a transparent PNG sprite sheet for a cinematic snow VFX artist: exactly SIX individual real snow crystals, one centered per cell in an invisible evenly spaced THREE COLUMN by TWO ROW landscape grid. Each crystal of equal diameter 78 percent of cell width. Completely isolated on a fully transparent background, clear alpha between and around every branch. Pinhole sharp focus stacked photomicrograph, looking perpendicularly down on six naturally distinct stellar dendrite snowflakes, every one with six-fold symmetry, true glacial ice. Vary from broad ornate fernlike branching to sectored plates with arrowheads and double trident spines, visibly different silhouettes. Intricate tiny hexagonal steps of raised clear ice, micro-frost white ridges on facets, internal refraction with delicate pale arctic blue shadows, bright silver ivory highlights. Each single flat crystal is intact, entire outline in frame; large visual weight, clearly cut gaps between strong arms. No printed graphics, shadows, lens flares, glow, falling snow, other flakes, loose specks or any text. No grid lines or checkerboard.' transparent 1536x1024
saved assets-src/particles/six.png 2653590 bytes
```

Đã mở PNG RGBA gốc và bản WebP ghép trên nền `#0B1930`. PIL cắt theo alpha, lọc viền rồi thu mỗi mẫu vừa 224 px trong ô 256 px. Kiểm đủ 6 ô có lề trong suốt ít nhất 15 px. `public/textures/particles/crystals.webp`: 768 x 512, 183630 byte, dưới 2,5 MB. `Get-FileHash -Algorithm SHA256 public/textures/particles/crystals.webp,dist/textures/particles/crystals.webp` cùng trả `F293BC4E700C137B63F75B0BABE7039B860BD7F45672FCC581346A645CE9EB8D`.

### Draw calls, triangles và GPU

Đo từ geometry thực của module trên Node 24.18.0 với camera Three, DOM và event giả lập. Mỗi layer hiện có một material, một draw. Trước reveal 2, sau reveal 3, tối đa 5 khi trail và finale cùng hiện (giới hạn 6). Chỉ `ice` dùng triangle: `geometry.attributes.position.count / 3 * geometry.instanceCount`. Bốn layer còn lại dùng GL_POINTS. `snow` đã bao gồm các tinh thể.

```text
node assets-src/particles/snapshot.mjs
tier=0 snow=2000 crystals=64 dust=280 trail=64 activeTrail=29 finale=3072 peakCalls=5 triangles=768
tier=1 snow=5000 crystals=144 dust=640 trail=96 activeTrail=29 finale=6144 peakCalls=5 triangles=1728
tier=2 snow=12000 crystals=280 dust=1280 trail=144 activeTrail=29 finale=12288 peakCalls=5 triangles=3360
OK: reveal, memory/letter, pointer, timed finale, replay, reduced motion, finite buffers, disposal
```

Kiểm độc lập bằng EGL pbuffer, GLSL ES 3.00 với khai báo tương đương ShaderMaterial, cùng shader, buffer và atlas của lane; không mở browser/dev server. Đo `GL_EXT_disjoint_timer_query` trên NVIDIA GeForce RTX 3060, ANGLE D3D11, sau 10 lượt làm nóng mỗi mốc. Mốc âm là trước finale. Đây là thời gian riêng phần vẽ hạt, không phải FPS toàn scene hoặc kết quả điện thoại.

```text
python -X utf8 assets-src/particles/offscreen.py
tier 0: 400x710 RGBA16F, 2 frames, GL_NO_ERROR
tier 1: 624x1350 RGBA16F, 6 frames, GL_NO_ERROR
tier1 t=-2.00: GPU n=60 median=0.0061 p95=0.0094 ms disjoint=0
tier1 t=0.05: GPU n=60 median=0.0174 p95=0.0186 ms disjoint=0
tier1 t=1.20: GPU n=60 median=0.0143 p95=0.0236 ms disjoint=0
tier1 t=3.04: GPU n=60 median=0.0205 p95=0.0307 ms disjoint=0
tier1 t=7.00: GPU n=60 median=0.0133 p95=0.0216 ms disjoint=0
tier 2: 1920x1080 RGBA16F, 2 frames, GL_NO_ERROR
compiled+linked 5 programs
```

Hai script kiểm cục bộ và ảnh ghép `assets-src/particles/review.jpg` ở worktree lane E, thuộc thư mục bỏ qua bởi Git. Ảnh dùng nền tối riêng và bloom mô phỏng. Canvas trong phép thử dùng PIL thay cho browser. Font Georgia Bold Italic trên máy thiếu 88/90 glyph U+1EA0..U+1EF9. Đã thay fallback bằng Times New Roman, kiểm lại 0/90 thiếu và xem ảnh `Em`, `Thảo Vy` (đầu vào NFD), `Nguyễn Thị Ánh Tuyết` hai dòng.

### Typecheck và build

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0
```

`npx vite build` trước thay đổi, HEAD `e896962`:

```text
dist/assets/index-diBP1lfx.js   958.39 kB │ gzip: 274.61 kB
✓ built in 547ms
```

`npx vite build` sau thay đổi:

```text
✓ 25 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-6Kxp8DJy.css    0.87 kB │ gzip:   0.51 kB
dist/assets/index-D_Z49B-6.js   974.75 kB │ gzip: 280.18 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 206ms
build exit 0
```

Delta JS +16,36 kB minify, +5,57 kB gzip. WebP riêng, không gộp vào JS. Cảnh báo chunk trên 900 kB có từ trước.

## Not verified / risks

- Chưa xác minh 1,5 ms GPU trên điện thoại tầm trung hay 60 fps toàn scene. Chưa kiểm trên browser thật với camera, tree, font, depth, bloom và overlay sau tích hợp. Không suy kết quả mobile từ RTX 3060.
- `ctx.on` không trả hàm huỷ đăng ký. Callback chỉ giữ state nhỏ theo tuổi thọ bus, không giữ GPU resource. Nếu thay toàn module nhiều lần trên cùng bus, cần xem lại vòng đời listener.

## Requests to coordinator

- Không cần đổi contract. Bản scaffold chưa phát `finale:heart`; khi ghép lane G, phát `ctx.emit('finale:heart', { name: ctx.config.herName })` sau đóng kỷ niệm và giữ vùng giữa hình thoáng khoảng 9,6 giây.
- Kiểm chữ có dấu trên camera cuối, ở khoảng 7 giây kể từ event. Đo lại timer GPU tier 1 trên điện thoại thật khi có toàn scene.
