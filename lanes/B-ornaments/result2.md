# Lane B-ornaments result 2

## Done

Đối chiếu bốn ảnh `lanes/review/r1-*.jpg`, đặc biệt tim nỉ ở closeup và dải kem ở wide. Giữ 60, 110, 180 điểm treo, 5 cao độ, giao diện `createOrnaments` và nguồn thời gian chung. Không đổi hợp đồng hoặc dependency.

- P1, `public/textures/ornaments/gilt.webp` và `src/ornaments/finishes.ts:15`: thay ảnh ghép kênh bằng họa tiết sơn tay đỏ rượu, sao, lá nhựa ruồi và nhũ vàng champagne. Đọc màu sRGB, tách nét vàng bằng kênh xanh lá tuyến tính cho cả chuông và châu. Thêm chuyển sắc theo góc nhìn, viền Fresnel, lõi sáng ở một phần quả châu, nhũ HDR bám UV. `src/ornaments/index.ts:68` chọn mẫu cổ nhiều màu mỗi 11 châu tròn.
- P1, `src/ornaments/pendants.ts:127` và `src/ornaments/finishes.ts:218`: hai mặt nỉ phồng, eo ép tối, chỉ kem vòng qua mép, thêu sao tám tia và xơ len từ `felt.webp`. `src/ornaments/crown.ts:68` thu bề rộng dải từ 77-123 xuống 42-66 mm, xoắn cả tiết diện, nhún mép và xẻ đuôi. Đỏ rượu ở mặt trước, champagne phía sau, viền chỉ vàng, phản xạ dị hướng từ tier 1.
- P1, `src/ornaments/hanging.ts:45` và `src/ornaments/index.ts:134`: một chạm hợp lệ phát một `tree:touch` với bản sao tọa độ thế giới và một `ornament:tap`. Nhận sóng từ mọi nguồn, kể cả khung ảnh. Biên độ cơ sở `0.43 * strength * (1 - distance / 0.6)` trong bán kính 0,6 m, cùng chuyển động `exp(-3t) * sin(9t)` quanh móc. Sóng không phát lại tiếng chạm. Gỡ listener khi dispose.
- P1/P2, `src/ornaments/crown.ts:6`, `src/ornaments/finishes.ts:103` và `src/ornaments/finishes.ts:235`: lõi nhiều mặt, đinh đá, chỉ vàng uốn thêm ở tier 2, ánh quét đồng bộ trên lõi và khung. Một mặt phẳng hướng camera vẽ lóe chữ thập và hai vòng cung xoay có hạt sáng, lên sáng cuối reveal.
- P2, `src/ornaments/charms.ts:28`: chim thủy tinh có gân lông, lính kẹp hạt dẻ, bánh gừng viền đường, đèn ông sao giấy đỏ có nan và tua, hoa tuyết pha lê, quà hai lớp thắt nơ. Đủ 16 dáng ở từng tier. `src/ornaments/index.ts:57` ghép 6 mẫu mới với thông và băng thành một mesh, giữ ma trận móc riêng qua `uHooks`. Các dáng phổ biến vẫn dùng instancing.

## Evidence

Nhánh `lane/b-ornaments`, mốc trước sửa `54cd93c`. Node v24.18.0. `npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0, NO_COLOR=1):

```text
✓ 58 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-sbv5kKUw.js   1,222.72 kB │ gzip: 368.03 kB

✓ built in 423ms
```

Vite cảnh báo `Some chunks are larger than 900 kB after minification` cả trước và sau. Bản gốc `node node_modules/vite/bin/vite.js build`: 1.209,34 kB JS, gzip 363,13 kB. Chênh lệch +13,38 kB JS, +4,90 kB gzip. CSS không đổi. `git diff --check` không báo lỗi.

### Ảnh

Chạy `node tools/gen-image.mjs` (astra-local, opaque, yêu cầu 1024x1024) hai lần cho họa tiết và sợi nỉ. Mở cả hai ảnh gốc rồi xử lý bằng Pillow, NumPy. Đã bỏ bản nén thử quá lớn, chốt 32 màu lossless cho dải vàng. `python -X utf8 -` so byte với dist, kích thước và đường nối:

```text
saved assets-src/ornaments/r2-gilt.png 1916854 bytes
saved assets-src/ornaments/r2-felt.png 3106476 bytes
felt.webp 768 768 223406 bytes, dist=identical
gilt.webp 1024 512 216450 bytes, dist=identical
seam max: 0 B>R: 0
pile.webp 512 512 61104 bytes, dist=identical
total: 500960 delta: -310190
```

`gilt.webp` từ 750.046 còn 216.450 byte, dưới 250 KB. Chênh lệch lớn nhất ở hai cột biên bằng 0, không pixel nào có B > R.

### Ngân sách và tương tác

`node --input-type=module -` với Three.js thật, TypeScript transpile tại chỗ, TextureLoader và canvas giả lập. Dùng `traverseVisible`, cộng `geometry.index.count / 3 * (mesh.count ?? 1)` và một draw mỗi mesh một material, gồm halo, không gồm mục tiêu ẩn hay hậu kỳ. Số tối đa trong lượt vẽ chính của B, không phải đo toàn ứng dụng. Sau đo trung gian vượt ngân sách, giảm các đoạn uốn móc và số mẫu tim lặp lại.

| Tier | Đồ treo | Draw | Tam giác / trần | Min slot / tâm / đỉnh lụa tới 6 ảnh (m) |
| --- | ---: | ---: | ---: | --- |
| 0 | 60 | 14 | 38.536 / 40.000 | 0,32295 / 0,38463 / 0,39295 |
| 1 | 110 | 14 | 79.821 / 80.000 | 0,32460 / 0,40814 / 0,39290 |
| 2 | 180 | 14 | 169.852 / 170.000 | 0,32079 / 0,39362 / 0,39095 |

Tất cả thuộc tính hữu hạn, không tam giác diện tích dưới 1e-9, độ dài normal nhỏ nhất làm tròn 1,0000000. Kiểm ở tư thế nghỉ với `MEMORY_CLEAR_RADIUS=0.32`. Đặt camera cách từng tâm 0,5 m theo pháp tuyến và phát pointer. Với sóng riêng, dịch và xoay nhóm cha, đặt nguồn cách tâm mẫu 0 / 0,18 / 0,59 / 0,601 / 0,30 / 0,04 m; có cả strength 0. So góc ở 0,15 s (sai số <1e-6 rad), kiểm móc cố định và trở về sau 4 s. Kiểm cả khi đổi gió và khi tải lỗi cả 3 map.

```text
tier=0 taps=60 wave=60 pitches=5 miss=[] cancel/drag/multi/dispose OK
tier=1 taps=110 wave=110 pitches=5 miss=[] cancel/drag/multi/dispose OK
tier=2 taps=180 wave=180 pitches=5 miss=[] cancel/drag/multi/dispose OK
tier=0 swing=14 unchanged=346 pivot OK
tier=1 swing=22 unchanged=638 pivot OK
tier=2 swing=51 unchanged=1029 pivot OK
tier=0 hooks=13 wind=60 steps OK missing maps=3 disposed=39/39
tier=1 hooks=27 wind=60 steps OK missing maps=3 disposed=39/39
tier=2 hooks=46 wind=60 steps OK missing maps=3 disposed=39/39
```

### Shader và cận cảnh

Lấy source sau `onBeforeCompile` qua `WebGLPrograms` và `WebGLProgram` của Three.js r187, biên dịch và liên kết trong EGL pbuffer bằng Python ctypes, không chạy trình duyệt. 14 cặp tier 2 không envMap và 42 cặp với cấu hình PMREM giả lập ở 3 tier. Phép đo riêng lấy trực tiếp `film` và `lacquer` từ `finishes.ts`, dùng WebP thật trên mặt cầu tham chiếu 512 px, không lõi, trừ ánh vỏ, đếm luminance tuyến tính trên 2 trước tone mapping. Đỉnh xấp xỉ do đọc giá trị chia 32 từ RGBA8.

```text
OpenGL ES 3.0 (ANGLE 2.1.26637 git hash: 0154e198225d)
Compiled and linked: 14 of 14
Compiled and linked: 42 of 42
isolated glitter, reveal=0 peak luminance~0.00 pixels>2=0
isolated glitter, reveal=1 peak luminance~20.71 pixels>2=1186
```

Đã xem ảnh studio EGL dùng hình học, shader và WebP của lane. `assets-src/ornaments/r2-details.png` và `r2-macro.png` là lượt kiểm đầu; `r2-rework.png` là lượt sau khi chỉnh chỉ thêu, vân nỉ, gân lông, ria lính gỗ, bánh và halo. Các ảnh này chỉ có ở worktree cục bộ, gitignored. Bộ đo chạy qua stdin, không thêm script hay thư viện vào dự án.

## Not verified / risks

Không mở trình duyệt, không chạy dev server theo `lanes/coord.md`. Chưa đo FPS, bộ nhớ GPU điện thoại, mức bloom sau AgX, che khuất bởi tán cây hoặc phối hợp thật với các lane khác. Lượt gộp dựng lại toàn bộ ảnh và build hết thời gian ở công cụ; đã chạy riêng typecheck, build và phép đo nhũ thành công. Các ảnh studio không phải ảnh chụp ứng dụng tích hợp.

## Requests to coordinator

Không cần thay hợp đồng. Khi ghép, kiểm khung ảnh phát `tree:touch` đúng một lần trước `memory:open`, không tạo thêm sóng từ `ornament:tap`. Kiểm đỉnh sao trước/sau reveal, ruy băng ở hai góc, vùng chạm ảnh, tổng draw/triangles và tốc độ trên điện thoại. Tier 1 còn 179 tam giác, tier 2 còn 148 trong hạn mức B.
