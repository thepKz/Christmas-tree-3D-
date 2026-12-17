# Lane E-particles result 2

## Done

Đã mở cả bốn ảnh trong `lanes/review/`. Ảnh dọc thiếu bông gần máy, trong khi góc rộng và cận cảnh đã nhiều đèn. Giữ cây là điểm sáng chính, không thêm hạt nền để bù cho màn hình hẹp.

- P1, `src/particles/powder.ts:53` và `src/particles/index.ts:49`: nghe `tree:touch` trên bus, rải 40 đến 56/84/120 hạt theo lực và tier. Ba ô dùng lại cho chạm liên tiếp. Hạt trượt ra ngoài, rơi với trọng lực và lực cản, trôi theo gió, ấm gần đường dây đèn rồi lạnh dần và tan khi sát đất. Một lượt vẽ tạm thời, tối đa 1,26 giây sau chạm cuối. Khi mở ảnh, giữ đợt tuyết trên cành nhưng ẩn tuyết nền. Hủy listener và thu hồi tài nguyên khi dispose.
- P1, `src/particles/snow.ts:74`: dành 10/13/16 tinh thể cho vùng gần ống kính, có độ sâu, thị sai, nghiêng xoay chậm và mờ ở biên. Đường kính tính theo DPR hiệu dụng kể cả khi adaptive scale giảm. Mặt băng bắt sáng HDR, giảm độ đục ở giữa khung. Vẫn một lượt vẽ tinh thể với hai atlas, tổng số bông không đổi.
- P1, `src/particles/sparks.ts:24`: bụi bay lên chậm, 9/15/22 đom đóm trong cùng buffer bay vòng và thay đổi độ sáng. Chủ đạo vàng, xen hồng và ít xanh ngọc. Sửa viền vuông của quầng sáng thấy trong bản thử bằng mặt nạ tròn ở `src/particles/sparks.ts:12`.
- P2, `src/particles/finale.ts:41` và `src/particles/lettering.ts:49`: căn giữa theo khung dọc và biên mực thực, cả dấu tiếng Việt. Tim rộng 82% trước nhịp đập, tên tới 90%, vẫn chừa chỗ cho câu chúc ở dưới. Không thêm sao băng, phần này của J.

## Evidence

### Texture

Một lượt astra-local, đã xem cả ảnh gốc và bản ghép trên nền tối ở 18/28/40 px. Lệnh từ gốc worktree:

```text
node tools/gen-image.mjs assets-src/particles/r2-stellar.png 'Cutout sprite sheet of exactly FOUR different luminous single stellar dendrite ice snowflakes. Invisible 2 by 2 square grid; one isolated flake centered in each equal square, diameter 80 percent of its cell. Each has six perfectly spaced slender straight crystal arms at sixty degrees, slim hexagonal center, and two or three tiny crisp side branches per arm like a fir tree. Keep wide empty fully transparent gaps between all arms. Four markedly different outer silhouettes, one forked arrow, one elegant Art Nouveau needles, one little diamond tips, one fernlike. Readable at postage stamp size. Enchanting macro photograph of silver white cut glass and clear frozen water with moonlit glacial blue and pale champagne facet highlights, frost on edges, precise inner ribs, iridescent refraction, top down, all in focus. Transparent background, no solid circular plate, no shadows, no particles, no glow, no vignette, no lettering, no border.' transparent 1024x1024
saved assets-src/particles/r2-stellar.png 2147419 bytes
python -X utf8 assets-src/particles/r2-atlas.py
alpha bounds (25, 16, 231, 240) coverage 0.176
alpha bounds (24, 16, 232, 240) coverage 0.156
alpha bounds (23, 16, 233, 240) coverage 0.155
alpha bounds (24, 16, 232, 240) coverage 0.18
public\textures\particles\stellar.webp 91312 bytes
```

WebP 512 x 512, bốn ô có lề trong suốt tối thiểu 16 px. Giữ sáu mẫu cũ cho trung cảnh. Tổng 274.942 byte, tăng 91.312 byte ngoài JS. Đối chiếu SHA256 bằng `Get-FileHash public/textures/particles/*.webp,dist/textures/particles/*.webp`: hai bản stellar cùng `DFE535E67BC55AFC27907FF5082F8FC59AB3F34938DD388583EBFCF7A8E1D22F`, hai bản crystals cùng `F293BC4E700C137B63F75B0BABE7039B860BD7F45672FCC581346A645CE9EB8D`.

### Geometry, hành vi và shader

Node 24.18.0, module và geometry thật, DOM giả, EventTarget phát CustomEvent, Canvas 2D mô phỏng qua PIL với Times New Roman Bold Italic. Mỗi layer hiện là một draw: 2 trước reveal, 3 sau reveal, 4 khi tuyết bột rơi, tối đa 6 nếu ép cả trail và finale cùng hiện. Chỉ ice dùng tam giác, số đỉnh chia 3 nhân instanceCount. Các layer còn lại dùng GL_POINTS. Không tăng số tam giác so với R1.

```text
node assets-src/particles/r2-snapshot.mjs
tier=0 snow=2000 crystals=64 near=10 dust=280 fireflies=9 powder=40-56 pool=168 finale=3072 peakCalls=6 triangles=768
tier=1 snow=5000 crystals=144 near=13 dust=640 fireflies=15 powder=40-84 pool=252 finale=6144 peakCalls=6 triangles=1728
tier=2 snow=12000 crystals=280 near=16 dust=1280 fireflies=22 powder=40-120 pool=360 finale=12288 peakCalls=6 triangles=3360
OK: touch strength, copied origin, 3 overlapping bursts, ring reuse, expiry, reveal, memory/letter, pointer, timed finale, replay, reduced motion, finite buffers, disposal
```

EGL pbuffer, ANGLE D3D11, shader GLSL ES 3.00 với khai báo tương đương ShaderMaterial, buffer và hai WebP thật. Ảnh kiểm riêng hạt trên nền tối với bloom xấp xỉ. Tier 0 là 320 x 568 CSS ở DPR 0,875, tier 1 là 375 x 812 ở DPR 1,6, tier 2 là 1024 x 768 ở DPR 1. Đo khung bao hạt tim/tên ở ngưỡng kênh HDR > 0,18, chỉ tính layer finale. Lần lượt là Em, Thảo Vy (đầu vào NFD), Nguyễn Thị Ánh Tuyết hai dòng. Tách riêng lớp gần ở 12 mốc, đếm vùng liên thông có kênh > 0,15 và cạnh dài ít nhất 10 CSS px. Thử giảm chuyển động ở hai mốc, so buffer tuyết và bụi khi đứng yên.

```text
python -X utf8 assets-src/particles/r2-offscreen.py
OpenGL ES 3.0 (ANGLE 2.1.26637 git hash: 0154e198225d) ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.15.6094)
timer: True float: True
tier 0: 280x497 RGBA16F
t=3.04 width=91.8% center=50.5%,50.3%
t=4.02 width=89.6% center=51.2%,50.4%
t=7.00 width=90.0% center=50.0%,50.1%
near-only n=12 areasCSSpx2=1981..2783 shapes>=10px=7..10 motion0=static
GL_NO_ERROR
tier 1: 600x1299 RGBA16F
t=3.04 width=90.8% center=50.1%,50.3%
t=4.02 width=89.3% center=51.0%,50.2%
t=7.00 width=90.3% center=50.0%,50.0%
powder 0.10 samples=763 centerY=638.7 peak=4.55
powder 0.25 samples=1575 centerY=656.6 peak=3.08
powder 0.46 samples=1677 centerY=707.5 peak=2.89
powder 0.72 samples=1211 centerY=777.9 peak=3.22
powder 0.94 samples=402 centerY=817.1 peak=1.01
near-only n=12 areasCSSpx2=2423..3550 shapes>=10px=11..13 motion0=static
powder t=0.22 R/B unlit=0.57 lit=2.76
GL_NO_ERROR
tier1 t=-2.00: GPU n=60 median=0.0133 p95=0.0192 ms disjoint=0
tier1 t=0.20: GPU n=60 median=0.0676 p95=0.8265 ms disjoint=0
tier1 t=1.20: GPU n=60 median=0.0778 p95=0.6695 ms disjoint=0
tier1 t=3.04: GPU n=60 median=0.1019 p95=0.1383 ms disjoint=0
tier1 t=7.00: GPU n=60 median=0.0451 p95=0.0778 ms disjoint=0
tier 2: 1024x768 RGBA16F
t=3.04 width=42.5% center=50.0%,45.2%
t=4.02 width=41.7% center=50.6%,45.0%
t=7.00 width=41.1% center=50.0%,44.9%
near-only n=12 areasCSSpx2=3303..4202 shapes>=10px=13..16 motion0=static
GL_NO_ERROR
compiled+linked 6 programs
```

Tâm tuyết bột đi xuống khoảng 178 px từ 0,10 tới 0,94 giây. Cùng vị trí, tỉ lệ đỏ/xanh lam từ 0,57 lên 2,76 khi bật đèn. Lần đo màu đầu trỏ nhầm program; đã sửa script đo để kiểm location của đúng shader rồi chạy lại. GPU dùng GL_EXT_disjoint_timer_query, 10 lần làm nóng, 60 mẫu mỗi mốc. Dao động giữa các lần chạy: p95 ở 0,20 giây từng lên 1,4816 ms. Đây là số đo riêng hạt trên RTX 3060, không phải thiết bị di động.

Script kiểm, ảnh nguồn và ảnh xem thử ở `assets-src/particles/` cục bộ trong worktree E, gitignored theo quy định. Xem `r2-contact.png`, `r2-powder.png` và `r2-preview-0.png` đến `r2-preview-2.png`.

### Typecheck và build

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0
```

Mốc trước sửa, HEAD 54cd93c:

```text
npx vite build
dist/assets/index-rL2LL4Rn.js   1,209.34 kB │ gzip: 363.13 kB
✓ built in 346ms
baseline exit 0
```

Sau sửa:

```text
npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 58 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-h77sXJi8.js   1,215.76 kB │ gzip: 365.19 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 313ms
build exit 0
```

JS tăng 6,42 kB minify và 2,06 kB gzip. Cảnh báo chunk > 900 kB đã có trước.

## Not verified / risks

Không mở browser hoặc dev server. Chưa xác nhận trực tiếp trên điện thoại, ngân sách GPU 1,5 ms trên máy tầm trung, FPS toàn cảnh, depth của cành, camera chuyển động, font và overlay thật. Ánh ấm dùng xấp xỉ khoảng cách tới xoắn đèn theo profile, không lấy mẫu từng bóng.

## Requests to coordinator

Tại 54cd93c có kiểu `tree:touch` nhưng chưa có nơi phát trong src. Khi ghép, kiểm một event cho mỗi chạm vào đồ treo hoặc ảnh, với point world và strength 0..1. Kiểm tuyết bột trước khi lightbox che cành, cùng tim ở giây 3,04 và tên ở giây 7 trên điện thoại. Không cần đổi contract.
