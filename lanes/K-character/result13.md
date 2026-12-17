# K-character 13 | Khối mặt trong ánh sáng của làng

[Đối chiếu ở quảng trường](proof13/plaza.webp) | [Trăng](proof13/moon.webp) | [Đèn](proof13/lamp.webp) | [Lửa](proof13/fire.webp) | [Tầm chơi ×3](proof13/play.webp) | [Đối chứng 60°](proof13/offset.webp) | [Các tier](proof13/tiers.webp)

## Done

Mốc mã trước sửa: `c21307c` trên `lane/k-character`. Bản này **vẫn chứa mặt T6**. Để so đúng T7, cả hai lượt chính đều đọc cùng GLB và SDF từ `2845237` (T7 `9ed352e`, S12 `8139e25`) bằng `git show` vào bộ nhớ. Không merge, không sửa GLB, ánh sáng chung, camera game, rig, hậu kỳ hay tệp của lane khác. Kiểm tra riêng cả ba tier trên tài sản có sẵn ở checkout.

**Nguyên nhân:** ảnh `lanes/review/r36-s12-game.jpg` có hai lỗi khác nhau. Da Em dưới đèn gần như mất các độ chuyển, trong khi Anh ngược sáng vẫn có màu nhưng khối mũi rất phẳng. K12 ghi đè `.24*shade` bằng R của SDF trừ góc đèn. Ra khỏi dải chuyển hẹp của ramp, hầu hết mặt cùng một tông, không còn phản ứng theo pháp tuyến mũi và môi. Màu hắt cộng dồn đẩy da sáng vào vùng lấy bloom. Albedo thực là sRGB, SDF không đổi màu và không lật Y: không phải lỗi gamma. Độ bóng B của T7 chưa được giải mã.

- `src/character/toon.ts:37` và `:257`: thêm ánh bù mềm theo pháp tuyến trong hệ đầu khi ngược sáng, kết hợp ánh chính theo pháp tuyến đã skin và màu hắt ấm. SDF chỉ còn điều tiết bóng rộng. Chỉ lật R theo phía nguồn; giữ G cho AO và B 32..60 cho phản sáng trên môi dưới ở UV gốc. Thiếu SDF vẫn dùng pháp tuyến. Không phủ phản sáng bóng nhựa lên má.
- `src/character/toon.ts:51`: nâng nhẹ phần mái trước của Anh vừa đủ lộ sống mũi ở cự ly gần, dùng cùng biến dạng cho hull. Giữ mái lệch của Em. `:409` giữ đốm mắt nhỏ theo góc nhìn và độ mở mí. `:505` nén mềm vùng sáng da sau khi cộng ánh viền và hắt; không đổi exposure toàn cảnh. Giữ màu má nền, cộng biểu cảm đỏ mặt và tạo bóng mềm bên dưới môi theo UV.
- `src/character/portrait.test.mjs:104`: kiểm albedo mặt và mắt, không gian màu và hướng SDF, GLINT và chu trình mở, khép nửa, nhắm, mở mắt. Không tạo thêm texture với astra-local: T7 đã có phấn, son và mask đúng vị trí, lỗi nằm trong cách dùng chúng.

## Evidence

**Đã mở và xem:** bảng thu nhỏ của `lanes/review/`, R36 game gốc, `r36-t7-compare.jpg`, `r36-t7-her.jpg`, `r36-t7-him.jpg`, `r35-k12-close.jpg`, ảnh lỗi cũ `issue-r24-her-face-667.jpg`, cả hai atlas T7 và cả chín bảng ảnh K13 trong báo cáo. Đây là **phát lại cảnh game trên GPU ngoài màn hình**, không phải screenshot trình duyệt. Đúng mục 9 của coord, không chạy browser hoặc dev server.

Ba bảng trăng, đèn, lửa giữ nguyên kích thước mỗi ô 667×375, tier 1. Cột 0°, 30°, 60°; từng cặp hàng trước/sau cho Em, Anh và cả hai đứng ở tầm chơi. Máy FOV 40°, bán kính 0,431 m quanh đường mắt khi cận và 4,76 m khi xa. Tâm sân: x=0, y=0, z=8,7 m. Cố định pose, gồm cả góc cúi đầu. Cận Em đón trăng, Anh ngược trăng. Phép thử tách nguồn dùng trăng 1,28 hoặc đèn #ffce95 4,45 với trăng 0,46 hoặc lửa #ff862d 1,2 với trăng 0,09. Bảng quảng trường dùng lại nguồn sáng của làng và cây, crop 1:1, thêm 90°.

- **Trăng:** thấy hông mũi, độ chuyển má và cằm, không còn mảng trắng ở giữa mặt Em. Ở Anh, ngay cả phía khuất trăng vẫn phân biệt sống và cánh mũi. Đốm mắt bắt sáng nhưng iris còn tối.
- **Đèn và lửa:** chỗ chuyển bóng trên mũi đổi phía. Son có phản xạ hẹp, môi dưới tách khỏi cằm. Màu má và nốt ruồi của Em không mất ở 30°. Ở 60° thấy mi, môi và đường mũi gần máy. Góc nghiêng 90° của Em vẫn bị mái che mắt.
- **Tầm chơi:** ở khoảng 24 px/đầu, ưu tiên hình mắt, miệng và phía sáng tối, không thể đọc từng sợi mi. Đèn nền lọt sau mũ Em ở 60° khiến mắt hơi mờ kể cả sau sửa. Giữ cả ảnh này và ảnh đối chứng dịch cả cặp + máy 1,7 m tới z=7 m, cùng yaw và bán kính. Mắt và nét môi rõ hơn khi đèn không trùng hình chiếu.

### Đo trên framebuffer FP16 trước hậu kỳ

Probe depth-equal ở mesh Face, lọc 0 < UV.y < 0,63, loại mắt, tóc, cổ và nền; gồm môi. Đếm mẫu có Y tuyến tính > 0,68 (điểm bắt đầu chọn bloom), **không** phải lượng bloom đã xuất hoặc số pixel trắng trên màn hình. Mỗi dòng cận gộp hai người và ba góc. Số mẫu sau tăng do bớt tóc che mặt Anh.

| Nguồn | Cận trước / 81.909 | Cận sau / 87.024 | Đỉnh Y sau | Tầm chơi trước → sau / 926 |
| --- | ---: | ---: | ---: | ---: |
| Trăng | 28.263 | 0 | 0,6360 | 0 → 0 |
| Đèn | 35.576 | 0 | 0,6401 | 164 → 0 |
| Lửa | 48.356 | 0 | 0,6334 | 409 → 0 |
| Quảng trường | 30.824 | 0 | 0,6393 | 0 → 0 |

Không chỉ giảm độ sáng: ở quảng trường 0°, chênh lệch trung vị kênh xanh lá tuyến tính giữa sống và sườn mũi Em là 0,831 − 0,615 = 0,216 trước, 0,564 − 0,378 = 0,186 sau. **Tỷ lệ** sống/sườn tăng 1,35 → 1,49. Anh tăng 1,33 → 1,60 (0,395/0,298 → 0,404/0,252). Vùng đo dùng 0,39 < V < 0,43 với |x nghỉ| < 3 mm và 7 < x nghỉ < 13 mm. Đây là phép đo cục bộ, không suy ra toàn màn.

### Kiểm bổ sung theo NOTE-research

[Ánh xiên, cao, thấp và không bloom](proof13/light.webp) | [Chân dung đôi](proof13/pair.webp)

Theo mục 7, 14.7 và 18B của `lanes/RESEARCH-faces-hair.md`, dùng tỉ lệ SDF/pháp tuyến cho ánh chính Em 65/35, Anh 55/45, độ mềm cận 0,045/0,035, mở phía tối 0,40/0,32 và sàn hệ số ánh chính 0,63/0,59. Giữ hợp đồng kênh T7 thay vì cách đóng gói mẫu của tài liệu. Gần thẳng đứng (|Ly| từ 0,93 đến 1) giảm dần trọng số SDF về 0, tránh lật mảng tối khi đổi phương vị. Chặn chia cho 0 ở vector phân giác khi nguồn đối hướng máy.

Đã soi cả hai dưới đèn trung tính, nghiêng ±45°, 90°, từ trên/dưới và tắt trích sáng. Sống mũi không biến thành tam giác đen ở ánh xiên, màu son và đốm mắt còn rõ khi tắt bloom. Kiểm đèn trong hệ đầu ở các hướng chuẩn hóa (x,1,0), x lần lượt −0,02, 0, +0,02; độ lệch tuyệt đối lớn nhất từng kênh tuyến tính của cùng mẫu da giữa hai bước là 0,00293. Qua phía sau (±0,02; 0,03; −1) lớn nhất 0,00146. Đó là các điểm rời rạc, không thay thế video trên thiết bị.

### Chi phí

Đếm index/3 từng SkinnedMesh cộng một quad bóng chân/người. LOD1, không đổi số pass, không phát sinh download. Cả hai vai đều dưới 25.000 tam giác.

| Tier | Draw/người | T7/S12 Em / Anh | Checkout Em / Anh | CPU K median/p95 ms | GPU cận / xa median ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 4 | 11.482 / 11.818 | 11.504 / 11.846 | 0,065 / 0,149 | 0,02191 / 0,01208 |
| 1 | 6 | 22.330 / 23.030 | 22.374 / 23.086 | 0,068 / 0,156 | 0,03123 / 0,02130 |
| 2 | 6 | 22.330 / 23.030 | 22.374 / 23.086 | 0,114 / 0,322 | 0,03123 / 0,02145 |

CPU: 300 lượt character.update cho cả hai sau 61 lượt nóng, chưa gồm relight. Lượt 61 mẫu đầu của phiên chụp tier 1 có median 0,347 và p95 1,578 ms, vượt 1 ms ở đuôi; không khẳng định mọi frame đều dưới 1 ms. GPU: RTX 3060, ModernGL 330, 667×375, đèn, cận đôi 1,25 m và tầm chơi, 10 lượt nóng rồi 50 nhóm × 10. Đo clear và 6/10 lượt mesh của cặp, không gồm quad bóng, làng, post hay probe. glslangValidator: ESSL 300 và kiểm SPIR-V tĩnh. Pass mặt tier 1: vertex 138 → 140, fragment 238 → 278, tối đa 3 → 4 lệnh lấy mẫu tĩnh (R đảo khi cần); mắt 262/103 không đổi, thân 283/428 → 284/431. Không phải số lệnh máy trên điện thoại.

26 chunk JS: 2.108.037 → 2.110.287 byte (+2.250); tổng gzipSync từng chunk 687.961 → 688.628 (+667). Cảnh báo chunk >900 kB đã có trước. Không thêm dependency.

### Lệnh và đuôi log

```text
node node_modules/vite/bin/vite.js build --outDir assets-src/character/k13-light/base
✓ built in 502ms

node --test src/character/*.test.mjs
ℹ tests 43
ℹ suites 0
ℹ pass 43
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1477.2721
focused:0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck:0

node --test
ℹ tests 388
ℹ suites 0
ℹ pass 388
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11821.2303
tests:0

npx vite build
dist/assets/index-CLszWHCx.js                   949.03 kB │ gzip: 362.35 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 710ms
build:0
```

Đo ảnh cục bộ từ gốc repo. Bộ đo dẫn xuất từ K12 trong `assets-src/character/k13-light/` bị gitignore, không có sẵn ở checkout sạch. Tham số sau SHA của capture là danh sách khung; xuất từng phiên bản rồi chạy render tương ứng. Đầu vào ảnh và log giữ tại máy này.

```powershell
$qa='assets-src/character/k13-light'
$shots=@('moon-her-0','moon-her-30','moon-her-60','moon-him-0','moon-him-30','moon-him-60','moon-play-0','moon-play-30','moon-play-60','lamp-her-0','lamp-her-30','lamp-her-60','lamp-him-0','lamp-him-30','lamp-him-60','lamp-play-0','lamp-play-30','lamp-play-60','fire-her-0','fire-her-30','fire-her-60','fire-him-0','fire-him-30','fire-him-60','fire-play-0','fire-play-30','fire-play-60','plaza-her-0','plaza-her-30','plaza-her-60','plaza-him-0','plaza-him-30','plaza-him-60','plaza-play-0','plaza-play-30','plaza-play-60','plaza-her-90','plaza-her--30','plaza-her--60','plaza-her-120','plaza-him-90','plaza-him--30','plaza-him--60','plaza-him-120','lamp-both-0')
foreach ($v in 'before','after') {
  node $qa/capture.mjs 1 $v 2845237 @shots
  python -X utf8 $qa/render.py
}
python -X utf8 $qa/render.py lamp-both-0 lamp-play-0 bench
python -X utf8 $qa/tiers.py
python -X utf8 $qa/variants.py
python -X utf8 $qa/proof.py
foreach ($v in 'beforeOffset','offset') {
  node $qa/offset.mjs 1 $v 2845237 moon-play-60 lamp-play-60 fire-play-60 plaza-play-60
  python -X utf8 $qa/render.py
}
python -X utf8 $qa/offsetProof.py
node $qa/studio.mjs 1 check 2845237
python -X utf8 $qa/render.py
python -X utf8 $qa/nobloom.py off tree-her-0 tree-him-0 tree-both-0
python -X utf8 $qa/lightQA.py
foreach ($tier in 0,1,2) { node $qa/cpu.mjs $tier steady 2845237 plaza-play-0 }
```

```text
15 ESSL 300 variant pairs linked
45 matching camera pairs, 335 matching mesh-transform, pose and uniform pairs
4 matching camera pairs, 44 matching mesh-transform, pose and uniform pairs
```

## Not verified / risks

Dùng createCharacter, skinning, morph, shader, uniform và hình học làng của dự án. Phát lại bằng ModernGL, xấp xỉ bầu trời, trích sáng, AgX và FilmPrint di động. Không phải WebGL2 trên máy thật, không có toàn bộ composer, HUD, wardrobe động, hiệu ứng thời tiết hay chuyển cảnh trong nhà. Trăng, đèn và lửa là các điều kiện chiếu sáng có kiểm soát trong cùng sân. Còn thấy góc đa giác hàm, tóc và răng cưa ở 667×375. T6 không có cùng hình khối và mask với T7. Chưa xác minh T8, chuỗi hoạt động 30 giây trên hai điện thoại, WebRTC hay bài tải 15 phút.

## Requests to coordinator

Khi tích hợp, ghép đúng GLB và SDF cùng phiên bản. Kiểm tra thêm WebGL2 667×375 với bloom thật lúc quay qua đèn, chớp mắt, cười và chuyển vào phòng có lửa. Giữ B 32..60 theo UV gốc khi thay atlas. Không cần đổi hợp đồng công khai.
