# T-char-face 12 | Vẽ lại texture VRoid

[Công Túa](renders/round12/her.webp) | [Anh](renders/round12/him.webp) | [Tầm chơi](renders/round12/play.webp) | [Đèn và lửa](renders/round12/lights.webp)

## Kết quả

Mốc trước `c6e7ca7`, nhánh `lane/t-char-face`. Hai tệp trong `public/characters/vrm/` thay ảnh, không thay hình học, UV, rig, biểu cảm, vật liệu hay mã chạy. Không sửa `src/character/vrm/` hoặc tệp của W/K. Không thêm gói.

- `lanes/T-char-face/paint12/paint.py:25,57,89` và `her.svg`, `him.svg`: đồng tử, viền tròng, bóng mi trên, vân hướng tâm, cung sáng dưới và hai chấm phản quang. Chấm chính trùng vị trí shader W6, xóa nét phản quang cũ trên lớp phủ để tránh chồng. Em xám đen phớt tím, Anh xám. Mi hất nhẹ và mày có nét tách sợi. Mi dưới Anh bám mép hốc trên atlas da vì không có dải mi dưới như Em. Má, chóp mũi, màu môi và ánh môi dưới Em đi theo UV mặt. Vẽ cả bản màu và bản bóng.
- `paint.py:121,150,174,194,214`: phân lớp chân, thân, ngọn tóc, thêm vệt tím lạnh cho Em và xanh cho Anh. Dùng hai mẫu vải Astra đã lọc sáng nền (`rib.png`, `weave.png`), căn đường chỉ theo tay, bo, túi, ve và nẹp. Giữ phần nhuộm của tủ đồ W6.
- `lanes/T-char-face/repaint12.mjs:21`: kiểm SHA nguồn, dùng `io.binaryToJSON`, thay 4 ảnh PNG, căn lại buffer view, `pack`, `optimize(..., 2048)`. Chỉ ghi ra public với `--ship` sau khi cả hai đạt trần. Chạy lại không có cờ cho kết quả trùng SHA-256 với public và dist.

**Lưu ý nguồn:** `assets-src/vroid/her.vrm` trong checkout là bản 53.164 tam giác, 7 lượt vẽ, không phải bản phát hành. Không dùng kết quả đó. Đã kiểm `her-lite.vrm` và `her-lite2.vrm` từ `assets-src/vroid/` của checkout chính. `optimize(her-lite2, 1024)` khớp từng byte với bản Em ban đầu (1.605.852 byte); dùng bản này và `him-lite.vrm` để giữ nguyên mesh. Nguồn VRoid, dữ liệu thô, công cụ chụp tạm và 5 tệp ghi chú có sẵn đều ngoài commit.

## Ảnh đã mở và đối chiếu

Trong `lanes/review/` đã xem `ref-her.jpg`, `ref-him.jpg`, `r49-faces-ingame.jpg`, `r50-vroid-ingame.jpg`, `r51-w4-color.jpg`, `r52-w5-shading.jpg`, `r53-w6-her.jpg`, `r53-w6-him.jpg`, `r53-w6-hug-issue.jpg`. Cũng đã mở cả hai mẫu Astra, UV và các lát ảnh đã giải nén từ VRM.

Dùng đúng `capture.py`, `capture.mjs`, `flow.mjs` của W6, chép vào `assets-src/T-char-face/t12/` cùng độ sâu để nạp runtime của nhánh này. Cầu EGL/ANGLE trên RTX 3060, Three WebGLRenderer, tier 1, DPR 1, `createVillage`, `parseVrm`, `tuneMToon`, `animate`, `createPost`. Chạy cùng lệnh `flow after batch turn` trên public gốc trước khi ghi và trên bản đã thay. `after` là nhánh mã W6 trong cả hai lần. Lưu PNG lần đầu ở `t12/base/`. `proof12.py` chỉ ghép, cắt, đổi cỡ và ghi nhãn, không sửa màu cảnh.

Đã mở cả 7 bảng WebP. Các bảng đối chứng đặt cột trước bên trái, sau bên phải.

| Bảng | Quan sát |
| --- | --- |
| [Em](renders/round12/her.webp), [Anh](renders/round12/him.webp) | Hàng đầu nguyên khung 755 × 889 dưới trăng, dưới là phần cắt từ camera sát hơn. Tròng Em không còn vệt trắng xước lớn. Mày nâu cam Anh thành sợi tối. Lần đầu tóc Em vẫn chìm dưới vành mũ và nẹp Anh quá đậm. Đã hạ dải sáng trên mái Em, giảm tương phản nẹp, xoay vân tay áo và chụp lại. |
| [Đèn và lửa](renders/round12/lights.webp) | Cắt cùng vùng trán đến khăn. Mặt vẫn tách nền, môi Em hồng hơn môi Anh. |
| [Tầm chơi](renders/round12/play.webp) | 667 × 375 mỗi ô. Đọc được tóc, mảng áo và hàng cúc. Không phân biệt đủ hai đốm sáng ở khoảng cách này. |
| [Biểu cảm](renders/round12/expressions.webp) | Hai vai nghỉ, ngượng, cười, ngạc nhiên và chớp. Khi nhắm không còn đốm sáng tròng. |
| [Tóc và áo](renders/round12/orbit.webp) | Ba phần tư, nghiêng, sau và khi đi. Thấy vệt sáng đứt theo lọn, bo tay, miệng túi và ve áo. |
| [Atlas](renders/round12/atlas.webp) | Cắt từ WebP nằm trong tệp phát hành, không phải PNG nguồn. Thấy nét mày, mi, hai phản quang, môi và vân vải. |

## Bằng chứng

| VRM | Trước (byte) | Sau (byte) | Tổng ảnh bên trong (byte) | Lượt vẽ / tam giác mặc định, từng tier 0, 1, 2 |
| --- | ---: | ---: | ---: | ---: |
| `her.vrm` | 1.605.852 | 1.728.568 | 562.002 | 3 / 20.961 |
| `him.vrm` | 1.307.524 | 1.391.096 | 294.430 | 3 / 18.100 |

Tăng 122.716 + 83.572 = **206.288 byte** tài nguyên tĩnh. Không có thay đổi JS/CSS nguồn. Cả hai dưới 3.000.000 byte mỗi tệp. Face và shade mặt 2.048², thân và shade thân 1.024², ảnh phụ không quá 1.024. `verify12.mjs:11,25` so với Git sau khi bỏ offset vật lý và độ dài ảnh thay đổi. 135/140 khối mỗi tệp giống từng byte, bao gồm meshopt, UV, weights, morph và xương. Khối 0, 3, 7, 10 thay ảnh. Kiểm tra sơ bộ dùng `.equals` trên Uint8Array không hợp lệ, đã dùng `Buffer.compare`. So byte còn phát hiện khối 1 (emissive) được optimizer mã hóa lại khi tăng cỡ mặt, nên kiểm thêm từng pixel giải mã, không có sai khác. Metadata và snapshot nạp lại khớp. Đo riêng rig sau K bằng `totals`; số của capture dưới đây tính cả cảnh.

Lệnh đã chạy ở gốc nhánh, trích log. Node 24.18.0, Python 3.14.6, NumPy 2.5.4, Pillow 12.3.0.

```text
node tools/gen-image.mjs assets-src/T-char-face/t12/rib.png "Seamless tileable texture of dense cotton knit sweatshirt fabric. 48 columns of tiny fine jersey knit short Vs running vertically, flecks of soft spun fibre, clean warm grey monochrome albedo, even flat diffuse light straight from overhead, all over, no gradient no seam no folds no text." opaque 1024x1024
saved assets-src/T-char-face/t12/rib.png 3509098 bytes
node tools/gen-image.mjs assets-src/T-char-face/t12/weave.png "Seamless tileable swatch of fine warm grey herringbone brushed wool cashmere for winter trench coats, top down, flat even diffused lighting. Sixteen columns of subtle chevrons across the full square with fine flecked natural yarn, plush and sophisticated, monochrome albedo. No edges, no text, no shadows." opaque 1024x1024
saved assets-src/T-char-face/t12/weave.png 3449946 bytes

node lanes/T-char-face/repaint12.mjs --ship
her { bytes: 1728568, triangles: 19584, calls: 2 } 562002 image bytes, 14 expressions, 61 joints
him { bytes: 1391096, triangles: 17460, calls: 2 } 294430 image bytes, 14 expressions, 84 joints

python assets-src/T-char-face/t12/capture.py flow after batch turn
her-after-close-moon 23 95965
her-after-play-lamp 26 105283
him-after-close-moon 23 93104
him-after-play-lamp 26 102422

node --experimental-transform-types --disable-warning=ExperimentalWarning lanes/T-char-face/verify12.mjs --maps
emissive WebP 1926 -> 1924 bytes, decoded pixels identical
her metadata, snapshot OK; identical 135 / 140 views; delta [ 0, 1, 3, 7, 10 ] sha256 1122917011d31c384cd37081603859827476c35fa4ef8e42d521d6b0769eaedc
tier 2 before=after { calls: 3, triangles: 20961 }
him metadata, snapshot OK; identical 135 / 140 views; delta [ 0, 1, 3, 7, 10 ] sha256 d8d1da909a1c7f4c15b98afc5634cb4e17baf04a65cd620f4bf2272f56e79c35
tier 2 before=after { calls: 3, triangles: 18100 }
python lanes/T-char-face/proof12.py

node --test tools/vrm/vrm.test.mjs src/wardrobe/wardrobe.test.mjs
ℹ tests 30
ℹ pass 30
ℹ fail 0
ℹ duration_ms 7672.1608

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$tests = @(git ls-files '*.test.mjs'); node --test $tests
ℹ tests 485
ℹ suites 0
ℹ pass 485
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 14731.7891

npx vite build
✓ 260 modules transformed.
dist/assets/index-Cl1qDQXo.js                   981.29 kB │ gzip: 373.99 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 2.40s

npm run check:dau
check-dau: 0 hits
git diff --cached --check
```

Các lệnh kiểm tra cuối exit 0, bộ đầy đủ gồm 66 tệp test. Cảnh báo VRM vượt ngưỡng trong test dự phòng cho mẫu VRM 0.x không xuất hiện khi dựng cặp phát hành. Vite vẫn cảnh báo chunk JS lớn.

## Giới hạn và đề nghị điều phối

Không mở trình duyệt hay dev server theo `coord.md`. Chưa đo FPS, bộ nhớ GPU trên điện thoại hoặc ghép K18/W7. Hai atlas mặt lớn hơn làm tăng bộ nhớ giải mã dù tệp nén nhỏ. Mép tóc mảnh vẫn có răng cưa ở DPR 1; vân ve áo Anh mềm khi dí sát vì ô áo chỉ rộng 256 texel sau nén. Hình tay áo và tư thế ôm thuộc mesh/chuyển động W, không chỉnh bằng texture. Khi ghép K18 kiểm tra lại phản quang để không thêm chấm thứ ba và thử bộ nhớ khi hai người cùng xuất hiện trên máy thật.
