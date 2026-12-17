# K-character 12 | Ánh sáng trên hai nhân vật

## Done

Mốc trước: `1c70d47` trên `lane/k-character`. Đã giữ 4 draw/người ở tier 0 và 6 ở tier 1/2, bao gồm bóng dưới chân. Không thêm pass, không thay GLB, rig, góc máy hay điều khiển.

- `src/character/toon.ts:495`: atlas tuyến tính 64×9 dùng chung, ngưỡng sáng, sắc bóng và độ chuyển riêng cho dạ, da thuộc, vàng, da, tóc, mặt, đá, len, lông. Nhận lông sáng trong ô UV thứ tư của vải S, không áp lên quần tối cùng ô. Dùng lại vân len cho gấu áo, cổ tay và ủng. Không nhân AO lần hai.
- `src/character/toon.ts:330` và `:664`: hướng sáng theo từng đầu điều khiển SDF, chuyển mềm theo kích thước ảnh, tách nét khỏi da. Không lấy bóng thân hay nhiễu sợi trên mặt. Vén lọn gần thái dương Em ở góc khuất; nhìn chính diện vẫn giữ mái gốc. Không tắt depth test của mắt.
- `src/character/toon.ts:255`, `:416`, `:440`: dải bắt sáng đi theo lọn và hướng đèn trong hệ đầu. Viền sáng dùng hướng, màu đèn chính và ánh hắt. Vàng dùng `public/textures/character/gilt.webp` sRGB 128×128, 3.514 byte. Khi chưa tải được vẫn còn ramp và phản sáng. Tier 0 không nạp silk.
- `src/character/toon.ts:105`, `:302`: tận dụng hull mặt và thân có sẵn, skin pháp tuyến mượt `_outline` đã bake; độ dày theo pixel, độ sâu, loại vật liệu và hệ số từng đỉnh. Nét nâu tím, nâu đỏ, đồng và hồng sẫm, không dùng đen tuyệt đối. Tier 0 không vẽ hull theo BRIEF.
- `src/character/toon.ts:247`, `:638`: bóng mềm xấp xỉ bằng hình chiếu khối đầu lên trang phục, mở rộng vùng nửa tối theo khoảng cách và giảm dần ra xa. Không có shadow map. `src/character/index.ts:92` cập nhật danh sách đèn khi vào/ra nhà vì nội thất được gắn sau khi vào chế độ đi bộ.
- `src/character/blender.ts:15`, `:164`: chỉ biên dịch biến thể hai trọng số khi toàn bộ Z/W bằng 0. `src/character/portrait.test.mjs:70`, `:214`: kiểm GLB, hull, ramp, matcap, hướng sáng độc lập, gỡ đèn và mái góc nghiêng. Lượt đầu ba test `walk-view` lỗi vì BoxGeometry không có skinWeight. Đã sửa điều kiện chọn shader để thiếu thuộc tính hoặc không đủ bốn kênh vẫn dùng đường cũ; không nới test.

## Evidence

### Ảnh đã mở và đối chiếu

Đã xem 97 ảnh trong `lanes/review/` qua bốn bảng thu nhỏ, mở riêng `r20-t5-portrait.jpg`, `r24-ingame-667.jpg`, `r27-k10-yaw.jpg`, `r30-k11-him-yaw.jpg`. Ảnh R24 là lỗi lịch sử, không phải ảnh trước trong các cặp dưới đây. Đã xem cả nguồn astra-local `gilt.png` 1.170.293 byte và WebP sau cắt, giãn màu mép và thu nhỏ. Một lượt `node tools/gen-image.mjs assets-src/character/k12-film/gilt.png "<champagne gold metallic matcap>" opaque 1024x1024` (mô tả rút gọn).

Đã mở cả sáu bảng sau. Trái trước, phải sau, trừ bảng bóng. So ma trận camera, projection, transform mesh, xương, inverse bind và morph trước/sau: 48/48 cặp máy, 338/338 cặp mesh khớp. K11 đọc bằng `git show 1c70d47`, không reset worktree.

| Bằng chứng | Quan sát |
| --- | --- |
| [Cận cảnh 667×375](proof12/close.webp) | Trăng, đèn, lửa từ trên xuống. Bóng mũi và má đổi bên theo đèn; trước đây SDF dùng riêng hướng trăng. |
| [Cự ly chơi 667×375](proof12/play.webp) | Cùng ba bộ đèn, toàn thân, camera cách tâm 4,76 m theo phương ngang. Vẫn phân biệt được khăn, tay áo và đường nẹp. |
| [Chân dung từ 1366×768](proof12/portrait.webp) | Đường sáng trên tóc, mắt Anh, góc nghiêng Em. Trong riêng khung nghiêng, pixel UV mống mắt Em tăng 0 lên 121 ở tier 1, 5 lên 512 ở tier 2. |
| [Khuy, đai, gấu áo và góc sau](proof12/trim.webp) | Khuy vàng có vùng sáng và phản chiếu tối; mép lông ấm tách khỏi dải tím. |
| [Tier 0](proof12/low.webp) | Lửa cận, đèn xa, không hull. |
| [Bóng trên thân](proof12/caster.webp) | Trái K12; phải chênh lệch HDR khuếch đại khi tắt riêng bóng bằng cách đưa tâm chắn ra xa. Bóng đổi trên khăn, vai, tay áo, không trên mặt. |

Phép đo mắt: vẽ lại `eye_over` với depth bằng nhau vào buffer riêng, đếm ô 0,116 < U < 0,282 và 0,671 < V < 0,957 trước hậu kỳ. Đây là diện tích UV, không phải số pixel đồng tử chính xác. Ở khung chơi dưới trăng, Em 14 và Anh 15 pixel vùng này, trước/sau không đổi. Bóng tier 2: số pixel đổi trên 0,004 ở ít nhất một kênh tuyến tính là 46.258 dưới trăng, 70.829 dưới đèn và 2.390 dưới lửa.

### Chi phí

Đếm SkinnedMesh thực với index/3, cộng một quad bóng mỗi người. Tier 0: thân, mặt, mắt, bóng. Tier 1/2: thêm hai hull. Cả hai dùng LOD1 như trước. Thời gian GPU là median/p95 ms cho **hai người**, 50 nhóm × 10 lượt sau 10 lượt làm nóng, timer query ModernGL RTX 3060. Đo clear và 6 hoặc 10 mesh skinned, **không** gồm hai quad bóng chân, cảnh, tải texture hay postprocessing. CPU là `character.update` 61 mẫu, không gồm relight, không phải thời gian toàn game.

| Tier | Em draw / tris | Anh draw / tris | GPU cận đèn | GPU xa đèn | CPU median/p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 4 / 11.504 | 4 / 11.846 | 0,020/0,020 | 0,013/0,014 | 0,216/0,558 |
| 1 | 6 / 22.374 | 6 / 23.086 | 0,031/0,032 | 0,023/0,037 | 0,111/0,363 |
| 2 | 6 / 22.374 | 6 / 23.086 | 0,135/0,271 | 0,038/0,039 | 0,083/0,289 |

Lệnh tĩnh **vertex / fragment**, trước → sau. Kiểm ESSL 300 và biên dịch bản GLSL 450 tương đương bằng `glslangValidator` 11.7.0 `-G --auto-map-bindings --auto-map-locations -Os`. Đếm opcode SPIR-V trong hàm trừ 0, 8, 54, 55, 56, 248, 317. Dùng nguồn sau mở rộng chunk, trước probe, không tính tone mapping và đổi không gian màu. Không phải số lệnh máy, số lần thực thi động hay kết quả driver điện thoại.

| Pass GLB | Tier 0 | Tier 1 và 2 |
| --- | --- | --- |
| Thân | 299/321 → 264/396 | 318/352 → 283/428 |
| Viền thân | Không | 342/18 → 321/30 |
| Mặt | 210/450 → 138/238 | 210/487 → 138/238 |
| Viền mặt | Không | 265/18 → 207/30 |
| Mắt | 334/437 → 262/103 | 334/474 → 262/103 |

Fragment thân tăng do phản chiếu, lông và bóng; số lệnh lấy mẫu tĩnh tăng 2 lên 4 ở tier 0, 4 lên 6 ở tier 1. Vertex giảm từ 17 xuống 9 lệnh đọc texture trên cả 5 pass GLB. Đã kiểm thêm 10 stage ESSL của fallback, biến thể bốn trọng số và thiếu SDF. Tổng 24 chunk JS trước/sau: 2.031.423 → 2.034.041 byte (+2.618), cộng gzipSync từng chunk 660.290 → 661.210 (+920). Tổng WebP trong `public/textures/character`: 735.122 byte. Không thêm phụ thuộc vào dự án.

### Lệnh và đuôi log

```text
npx vite build --outDir assets-src/character/r12/original
✓ built in 506ms
before build:0

pwsh -NoProfile -File assets-src/character/k12-film/measure.ps1
Tier 1 OK
Tier 0 OK
Tier 2 OK
python -X utf8 assets-src/character/k12-film/proof.py
0 16 camera pairs 78 mesh transforms and morphs match
1 16 camera pairs 130 mesh transforms and morphs match
2 16 camera pairs 130 mesh transforms and morphs match

node --test src/character/*.test.mjs
ℹ tests 43
ℹ suites 0
ℹ pass 43
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 864.1518
focused:0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck:0

node --test
ℹ tests 353
ℹ suites 0
ℹ pass 353
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9023.9491
tests:0

npx vite build
dist/assets/index-CGO8Tv4_.js                   934.70 kB │ gzip: 356.72 kB
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 531ms
build:0
```

## Not verified / risks

- Theo `coord.md` không mở trình duyệt hay dev server. Ảnh dùng GLB, skinning, shader và dữ liệu cảnh trong dự án trên ModernGL 330 FP16. Cố định camera và pose ngoài quảng trường để cô lập nguồn: trăng, đèn `#ffce95` 4,45 hoặc lửa `#ff862d` 1,2, giảm trăng khi thử đèn/lửa. Không phải chụp trong phòng thật. Nền, bloom và xử lý màu xấp xỉ. Không chứng minh 60 FPS trên máy thật, toàn bộ composer, VRM ngoài hoặc mọi trang phục thay thế.
- Cận cực gần còn thấy cạnh đa giác ở mái và vài nét mảnh dưới pixel. Viền lông dựa vào quy ước ô UV hiện tại. Nếu đổi atlas cần kiểm tra lại phân loại. Vite vẫn báo chunk trên 900 kB như mốc trước.
- Bộ đo và trình biên dịch chỉ nằm trong `assets-src/character/k12-film/` bị gitignore. Ảnh đã đưa vào lane; lệnh đo không có sẵn ở checkout sạch. Khi chuẩn bị đã chép bốn helper từ r11 sang thư mục tạm `assets-src/character/r12/` trước khi phát hiện ở đó có dữ liệu đo cũ. Không có bản đối chiếu cho các helper trùng tên nếu có. Các số liệu K12 ở đây dùng thư mục tách riêng.

## Requests to coordinator

Không cần đổi hợp đồng. Khi tích hợp, kiểm thêm chuyển cửa lúc có lửa, liếc nghiêng bên mái và chuyển động qua đèn trên WebGL2 điện thoại với bloom thật.
