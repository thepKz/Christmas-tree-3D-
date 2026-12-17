# Lane D result

## Done

- `src/environment/sky.ts:5`, `:67`, `:108`: vòm trời theo hướng camera, dải Ngân Hà, cực quang hai lớp, sao lấp lánh, mặt trăng có địa hình và quầng. Hai vòng núi và thông xa có thị sai. Chụp PMREM một lần từ trời HDR, thêm ánh trăng và ánh sáng bán cầu.
- `src/environment/clearing.ts:41`, `:79`, `:106`, `:171`, `:203`: địa hình tuyết, dấu giày có rãnh, bóng cây và quà, ánh phản chiếu khi bật đèn, tinh thể lóe sáng, sương sát đất, vệt trăng và khói ống khói.
- `src/environment/forest.ts:6`, `:20`, `:65`: tính chi phí hình học, ưu tiên GLB cho cây gần, dùng cành gấp nhiều lớp có texture tuyết cho cây xa. Instancing cho 20/34/52 cây. Tính số cây GLB sau khi trừ chi phí phần cảnh còn lại.
- `src/environment/index.ts:11`, `:27`, `:49`, `:65`: nạp từng GLB qua `loadGLB`, đặt quà thấp hơn tán, làm ấm giấy và nơ theo `uReveal`, tăng phát sáng cửa sổ, lấy điểm khói từ đỉnh mái. `src/environment/props.ts:5` dựng nhà gỗ và hộp quà khi thiếu GLB. `src/environment/assets.ts:35` giải phóng tài nguyên.
- `public/textures/env/`: 8 ảnh gốc qua `node tools/gen-image.mjs` với astra-local (galaxy, luna, powder, alps, bough, timber, foil, spruce). Đã xem từng ảnh trước khi dùng. PIL/NumPy xử lý viền, resize, suy độ dốc RG và độ sáng B từ tuyết, tạo bản đồ đế giày và nhiễu tuần hoàn. Tối đa 1024 px trên tier 0/1; tier 2 dùng hai bản HD 2048 px. Không thêm dependency.

## Evidence

Trong worktree `lane/d-environment`, so với nền `e896962`:

```text
> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

> npx vite build
✓ 31 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index-6Kxp8DJy.css      0.87 kB │ gzip:   0.51 kB
dist/assets/index-DPhpH6-i.js   1,056.10 kB │ gzip: 303.91 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 387ms
vite exit 0
```

JS nền `index-diBP1lfx.js` 958,39 kB (gzip 274,61 kB, `✓ built in 286ms`). Chênh lệch **+97,71 kB, gzip +29,30 kB**, gồm GLTFLoader/Meshopt trước đây chưa được gọi trong stub. Cảnh báo chunk >900 kB có sẵn. `Get-ChildItem public/textures/env/*.webp | Measure-Object Length -Sum` cho **12 file, 1.200.592 byte** gồm cả hai biến thể, dưới 2,5 MB. GLB của H không nằm trong commit D.

Đo bằng `cost()` trên object của `createEnvironment` trước culling, tính mỗi nhóm vật liệu, nhân số instance, tính cả draw của Points nhưng không biến điểm thành tam giác. Không cộng lần chụp PMREM lúc khởi tạo hay postprocessing của lane khác. Mỗi ô là **draw calls / tam giác**.

| Cấu hình | Tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: |
| Không có GLB | 15 / 16.426 | 15 / 46.422 | 15 / 137.050 |
| Đủ 3 GLB H | 18 / 56.461 | 18 / 104.653 | 16 / 254.045 |
| Tối đa từng chỉ số trong 8 tổ hợp | 19 / 56.461 | 19 / 104.653 | 17 / 254.045 |
| Giới hạn | 25 / 60.000 | 25 / 120.000 | 25 / 300.000 |

Đo cục bộ bằng Node 24, dùng `GLTFLoader`/Meshopt thật, đọc riêng ba tệp đang được H sản xuất, không ghi sang lane H. Snapshot SHA-256 rút gọn: pine `8AAE8997C432` (3.752 tam giác), cabin `53B8DB478FA5` (13.328), gifts `C7FE3BE33877` (20.647). Harness thay fetch, giải mã bitmap và đích PMREM, kiểm cả khởi tạo, uniform dùng chung, tọa độ hữu hạn, số cây, vùng tránh thân/tán, khôi phục scene khi dispose. Mask 1/2/4 lần lượt là pine/cabin/gifts. Các công cụ đo, ảnh nguồn và ảnh kiểm tra ở `assets-src/D-environment/` trên máy này, gitignored theo quy ước, không phải dependency của app.

```text
> $env:PLATES='1'; node assets-src/D-environment/check.mjs ../H-blender/public/models
mask tier calls triangles stars pineGLB pineProc giftIntrusions
0 0 15 16426 3495 0 20 0
0 1 15 46422 6697 0 34 0
0 2 15 137050 10495 0 52 0
... (6 tổ hợp pha trộn)
7 0 18 56461 3495 4 16 0
7 1 18 104653 6697 11 23 0
7 2 16 254045 10495 52 0 0
runs 24 capture requests 24 shaders 5
node exit 0

> python assets-src/D-environment/render.py
linked: ['Polar night', 'Scintillation', 'Woodsmoke', 'Moon shafts and ground mist', 'Windblown powder']
offline framing: 0 (1152, 648)
offline framing: 7 (1152, 648)
glsl exit 0
```

Kiểm tra GLES 3.0 ngoại tuyến qua ANGLE trên RTX 3060 phát hiện từ khóa GLSL `cast` bị cấm, đã đổi thành `treeShade` và link lại cả năm cặp shader. Đã chỉnh kích thước/độ lệch cụm quà sau khi đo giao tán, bổ sung lớp rừng xa sau khi xem ảnh thử.

## Not verified / risks

- Không chạy trình duyệt hoặc dev server. Ảnh thử ngoại tuyến dùng camera mẫu, shader môi trường và vật liệu thay thế cho PBR, bỏ bước chuyển màu đầu ra của Three. Không phải khung hình tích hợp cây chính, PMREM, bloom, AgX và chuyển động camera thực.
- Chưa có phép đo GPU ≤2,5 ms trên điện thoại tier 1 hoặc xác nhận 60 fps. Số tam giác/draw calls không chứng minh thời gian GPU. H đang làm song song nên số đo chỉ ứng với snapshot trên. Nếu cabin vượt 6 draw/15k tam giác hoặc gifts vượt 8 draw/30k tam giác, module dùng bản dựng dự phòng tương ứng.

## Requests to coordinator

Không cần đổi hợp đồng. Sau khi tích hợp H, kiểm tra `Content-Type` GLB cho request HEAD, ánh sáng quà khi reveal, góc dọc lúc bay vào và một vòng orbit. Đo `renderer.info` và GPU timer trên điện thoại tier 1 sau warm-up, so sánh khi bật/tắt riêng cảnh nền.
