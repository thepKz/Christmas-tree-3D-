# W-vrm, vòng 5: bóng mềm cho cặp VRoid

18/12/2026, nhánh `lane/w-vrm`, đối chứng `579be96` (W4 đã ghép). Giữ màu ấm của W4, không đổi hai tệp VRM, rig, chuyển động, hậu kỳ, đèn làng, LOD hay `src/perf`. Không dùng astra-local: cả hai đã có atlas albedo và shade riêng khớp UV. Không phát sinh texture, lượt vẽ hay phụ thuộc mới.

## Ảnh đã xem

Đã mở bảng thu nhỏ 170 ảnh từ `lanes/review`, xem riêng [r50 trong làng](../review/r50-vroid-ingame.jpg), [r51 chỉnh màu](../review/r51-w4-color.jpg) và bốn bảng cận/toàn thân W4. Ở r51, cổ Em gần như liền với cằm và ve áo Anh chỉ còn nét mờ. Đã soi ảnh UV, pháp tuyến, ảnh PNG từ GPU và mở lại cả sáu bảng W5 dưới đây sau khi nén.

**Trái W4, phải W5. Hàng từ trên xuống: trăng, đèn, lửa.** 24 khung hình, giữ nguyên kích thước từng ô.

| Vai | Cận 755 × 889 | Chơi 667 × 375 |
|---|---|---|
| Em | [Hoodie đỏ](r5/her-close.webp) | [Toàn thân](r5/her-play.webp) |
| Anh | [Áo khoác be](r5/him-close.webp) | [Toàn thân](r5/him-play.webp) |

- [Mắt ở khoảng cách chơi](r5/eyes.webp): cắt 37 × 34 từ PNG 667 × 375, phóng 8 lần bằng nearest, WebP lossless. Bốn cột: Em trước/sau, Anh trước/sau. Không vẽ bù pixel.
- [Năm góc camera](r5/angles.webp): Em trên, Anh dưới, trăng. Kiểm thêm hai góc, chớp mắt, vui và ảnh cặp đôi đang bước. Đổi góc bằng camera thay vì giật xoay rig giữa hai lần cập nhật spring. Trong lúc thử đã phát hiện mặt nạ chân tóc ăn vào tai ở góc nghiêng, sau đó giới hạn lại ở giữa trán.

## Đã sửa

- `src/character/vrm/studio.ts:61`: chỉ gắn lớp sáng khi nhận đúng dấu hiệu thân, xương, số đỉnh mặt và hai tên vật liệu MToon của bộ này. Không áp UV của bộ này lên fixture khác.
- `src/character/vrm/studioLight.ts:3`: ánh gián tiếp trong MToon dùng diffuse, không dùng shade. W4 còn nén vùng sáng sau khi cộng rim. Giờ lấy tỷ lệ shade/base đã giải mã, dùng `getShading` với shift theo vùng **sau** nén và trước emissive. Hướng sáng kết hợp trăng, ánh hắt giả lập từ tuyết và đèn điểm theo hướng, cường độ đã suy hao, không thêm nguồn sáng. Không ghi đè các uniform K dùng chung cả atlas.
- `src/character/vrm/studioLight.ts:55`: bóng đào dưới mái và hàm, cổ dưới cằm, dải hồng ngang má. Hệ số 1 cho Em và 0,38 cho Anh. Cổ Anh phần lớn bị áo len che. Hạ sáng cổ len thay vì tô màu da lên vải. Mặt nạ UV bám theo biểu cảm, không phải shadow map động của từng sợi tóc.
- `src/character/vrm/studioLight.ts:22`: quy hai mảnh áo về tọa độ riêng, thêm nếp thuôn ở nách, khuỷu, dưới mũ và ve áo. Nhấn lại nút theo vị trí trên atlas 1024, giảm chi tiết khi chiếm quá ít pixel. Nếp đi theo UV, không mô phỏng vải.
- `src/character/vrm/studioLight.ts:110`: ánh viền lạnh ở góc lướt hướng trăng, giữ vệt sáng gốc trên lọn. `src/character/vrm/studioLight.ts:73`: phản sáng nhỏ trong mống mắt thay đổi theo `fwidth`, không thêm đốm vào mí hoặc tròng trắng.
- `tools/vrm/vrm.test.mjs:161` và `:300`: kiểm fixture không nhận lớp này, các điểm ghép shader còn tồn tại sau K và đúng vùng mắt/tóc/loại áo. Bằng chứng biên dịch GLSL và hình ảnh đến từ EGL, không chỉ kiểm chuỗi.

## Đo trên các bảng WebP đính kèm

RGB sRGB 8 bit trung bình 9 × 9, làm tròn, tọa độ trong mỗi ô từ trái trên. Cả hai má (410,300). Em: hàm (401,350), cổ (390,398), tay áo (582,758). Anh: hàm (400,379), cổ len (389,420), nếp ve (461,588). Số trước → sau.

| Vai và ánh sáng | Má | Hàm | Cổ | Nếp áo |
|---|---|---|---|---|
| Em trăng | 194,173,164 → 201,160,155 | 195,165,159 → 183,142,134 | 201,165,154 → 188,134,120 | 176,68,63 → 145,43,47 |
| Em đèn | 200,174,162 → 206,162,154 | 200,171,158 → 192,153,140 | 205,169,153 → 192,138,120 | 191,81,69 → 182,73,64 |
| Em lửa | 200,172,161 → 207,160,153 | 201,166,158 → 194,148,139 | 207,166,153 → 194,135,118 | 188,76,65 → 168,59,54 |
| Anh trăng | 194,173,165 → 196,169,162 | 194,164,158 → 178,133,126 | 26,20,31 → 20,16,27 | 168,139,121 → 146,119,102 |
| Anh đèn | 198,175,162 → 202,171,161 | 200,171,158 → 189,146,133 | 33,24,32 → 25,19,28 | 185,152,129 → 166,133,111 |
| Anh lửa | 198,173,163 → 201,169,160 | 201,166,158 → 190,141,130 | 30,22,32 → 23,17,28 | 179,143,121 → 160,124,105 |

- Vải ngay cạnh nếp ve (461,568), trăng: 169,141,121 → 172,143,124. Chênh kênh đỏ giữa vải và nếp tăng từ 1 lên 26, không làm tối cả áo.
- Viền tóc cận trăng: trong [250,485) × [85,162), chọn pixel tối trước (R < 19, B < 39) có B tăng ≥ 9 và B sau > R sau + 10. Em 2.232 pixel, RGB trung bình 11,10,27 → 19,23,49. Anh 3.090 pixel, 11,10,27 → 17,21,48. Đây là vùng có thay đổi, không phải trung bình cả mái.
- Mắt bên phải ảnh chơi: cực đại 0,2126R + 0,7152G + 0,0722B trên ô 2 × 2 từ (336,116) Em và (336,105) Anh. Trăng, đèn, lửa: Em 53,5 → 141,0; 65,4 → 141,5; 62,1 → 141,8. Anh 45,5 → 112,1; 58,8 → 115,4; 50,9 → 115,7. Đây là chỉ số sáng pixel mã hóa, nhạy với góc nhìn và pha chuyển động, không phải độ chói vật lý.

## Dựng và ngân sách

Cầu EGL/ANGLE W4 cục bộ trong `assets-src/W-vrm/w5` (gitignored), RTX 3060, WebGLRenderer r187, tier 1, DPR 1, `glReadPixels`. Chạy `createVillage`, `parseVrm`, `tuneMToon`, `animate` và `createPost` với AgX, bloom, FilmPrint. Hai bản dùng cùng camera, 57 bước nghỉ ở 30 Hz, cùng nguồn VRM. Bản trước dùng loader trong `orig`. Trăng #bdd6ff 1,28 và hemisphere như W4. Ở hai hàng sau, thêm riêng đèn #ffce95 4,45 hoặc lửa #ff862d 1,2 vào cùng quảng trường, không phải chụp trong nhà.

```text
git archive --format tar -o assets-src/W-vrm/w5/orig.tar 579be96 src
tar -xf assets-src/W-vrm/w5/orig.tar -C assets-src/W-vrm/w5/orig
python assets-src/W-vrm/w5/capture.py flow turn batch
her-after-close-moon 22 94588
her-after-play-moon 25 103906
him-after-close-moon 22 92464
him-after-play-moon 25 101782
python assets-src/W-vrm/w5/proof.py
python assets-src/W-vrm/w5/capture.py flow perf batch
```

Các số log ảnh là lượt vẽ và tam giác cả cảnh mẫu. Đếm riêng bằng `tools/vrm/runtime.mjs:totals` sau K: **tier 0, 1, 2 đều giống nhau**, Em 2 lượt/19.584 tam giác, Anh 2 lượt/17.460 tam giác. Cả hai đi cùng ở 667 × 375: trước và sau 27 lượt, 121.366 tam giác, 70 texture, 30 geometry. Đã xem khung 60 hai bản. Không kết luận FPS: đo gồm giao tiếp JS/Python, `glFinish` và `gpuMs` null. Bộ đếm còn trả p95 sau 15,66 ms lớn hơn worst 11,4 ms, không dùng các mốc đó làm bằng chứng hiệu năng.

## Kiểm tra

Node 24.18.0. Các lệnh đều exit 0. Chạy `node --test` trên bản xuất sạch từ index để tránh quét lại các checkout cũ trong `assets-src`. Đối chiếu ngay tại worktree với cả 63 tệp test do Git quản lý.

```text
node --test tools/vrm/vrm.test.mjs src/character/portrait.test.mjs src/character/walk-view.test.mjs
ℹ tests 35
ℹ pass 35
ℹ fail 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

git checkout-index --all --prefix=assets-src/W-vrm/w5/check/
Push-Location assets-src/W-vrm/w5/check; node --test; Pop-Location
ℹ tests 469
ℹ suites 0
ℹ pass 469
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13500.737

$tests = @(git ls-files '*.test.mjs'); node --test $tests
ℹ tests 469
ℹ pass 469
ℹ fail 0
ℹ duration_ms 9779.68

npx vite build
✓ 255 modules transformed.
dist/assets/index-Cpw1iA3w.js                   969.72 kB │ gzip: 369.99 kB
✓ built in 715ms

git diff --cached --check
```

JS + CSS của `dist/assets`: 2.325.406 → 2.331.618 byte (+6.212). Chunk VRM chính 10,56 → 16,77 kB, gzip 4,88 → 6,91 kB. Cả hai lần build cùng cảnh báo chunk index lớn hơn 900 kB. Sáu ảnh chỉ ở `lanes/W-vrm/r5`, không đưa vào bundle.

## Giới hạn và đề nghị điều phối

Không mở browser hay dev server theo `coord.md` mục 9. Cảnh EGL dùng nền trời trơn, không có cây, thời tiết, HUD hay toàn bộ bootstrap. Chưa kiểm trên điện thoại. Khi ghép, kiểm lại lối chơi 667 × 375 với hai người và camera xoay gần đèn thật. Nếu xuất lại atlas hoặc nâng three-vrm, cần kiểm UV, tên vật liệu và các điểm ghép shader. Giữ nguyên `NOTE-T-face.md` có sẵn ngoài Git.
