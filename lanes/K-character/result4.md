# Lane K-character, vòng 4

## Done

Nhánh `lane/k-character`, gốc `a2ae935`. Phạm vi là hai nhân vật gốc dự phòng. Không thay camera, thao tác, va chạm, mạng, bộ nạp VRM hay dependency.

1. `src/character/toon.ts:47`, `src/character/toon.ts:116`, `src/character/toon.ts:201`, `src/character/animation.ts:92`: tách mống mắt, đồng tử, hai điểm bắt sáng, lòng trắng, bóng mí và mi trên. Thêm lông mày, má hồng, bóng mũi, cười khép/mở, hướng nhìn theo mục tiêu và chớp lệch pha. Khoảng cách giữa các lần chớp là 3,9 / 5,6 / 3,5 / 4,7 giây. Bóng mặt lấy ngưỡng từ trường khoảng cách 128² theo góc sáng trong không gian đầu, có bù sáng khi ngược trăng. Mắt có lớp dự phòng khi atlas chưa tải được.
2. `src/character/design.ts:35`, `src/character/tailor.ts:81`, `src/character/rig.ts:49`, `src/character/animation.ts:147`, `src/character/toon.ts:149`: lọn có tiết diện, lớp sợi nổi thu nhọn, tóc con, hai lọn mai có xương và dao động riêng, dải sáng cong biến thiên theo sợi và góc nhìn. Nối pháp tuyến ở đường ráp, giảm tam giác ở đầu nhọn và trang sức.
3. `src/character/design.ts:203`: găng len cong theo lòng bàn tay, ngón cái tách khối, viền cổ tay và đường chỉ nổi.
4. `src/character/toon.ts:166`, `src/character/toon.ts:237`, `src/character/toon.ts:294`: viền trăng xanh và sắc vàng theo nguồn sáng cây, PointLight và vị trí đèn lớn của `lanterns/glints` khi có. Không bắt buộc có module làng. Nâng màu xanh áo Anh để tách khỏi nền đêm.
5. `src/character/design.ts:158`, `src/character/design.ts:180`, `src/character/design.ts:219`, `src/character/design.ts:266`, `src/character/toon.ts:128`: ve áo có khối, đường ráp trước/sau, khuy viền kim loại, hạt giữa, vòng lông cổ tay và ủng, dây bắt chéo và khoen, khăn len dệt hình thoi và tua thuôn. Dùng lại `wool.webp`.
6. `src/character/animation.ts:55`, `src/character/animation.ts:123`, `src/character/fallback.ts:12`, `src/character/toon.ts:247`: đảo mắt, nhìn quanh, cúi đầu xoa tay khi đứng yên, hơi thở theo đầu, gió và `uTime`. Hai người khác pha. Xoa tay nhường chỗ cho động tác khác, không thêm trạng thái mạng.

## Evidence

### Ảnh đã mở và đối chiếu

Đã mở cả 12 tệp trong `lanes/review/`: `issue-typo-intro.png`, bốn ảnh `r1-*`, `r2-wide.jpg`, `r2a-wide.jpg`, `r3-intro.jpg`, `r3-village.jpg`, `r3-village-blender.jpg`, [đi bộ trước](../review/r3-walk-front.jpg) và [sau](../review/r3-walk-back.jpg). Hai JPEG đi bộ trong checkout thực tế là 480×360. Mặt nhỏ thiếu tương phản, phần sau tóc phẳng, áo Anh dễ mất vào nền. Không chỉnh lane khác.

Bảng dưới là ảnh render cách ly đã xem, không phải ảnh chụp trình duyệt. Cùng hai nhân vật, ống kính dọc 36°, đầu thẳng, cùng hướng sáng thử, góc 0° / 40° / 180° như vòng trước. Trước lấy code `a2ae935` và texture cũ, sau lấy code vòng 4. Khung chung lùi đủ để không cắt tóc con. Các ảnh trong `proof4/` đi cùng commit, không vào gói web.

| Góc | 1366×768 | 844×390 |
|---|---|---|
| Trước mặt | [cũ](proof4/old-close-1366-0.webp) / [mới](proof4/final-close-1366-0.webp) | [cũ](proof4/old-close-844-0.webp) / [mới](proof4/final-close-844-0.webp) |
| Ba phần tư | [cũ](proof4/old-close-1366-40.webp) / [mới](proof4/final-close-1366-40.webp) | [cũ](proof4/old-close-844-40.webp) / [mới](proof4/final-close-844-40.webp) |
| Sau lưng | [cũ](proof4/old-close-1366-180.webp) / [mới](proof4/final-close-1366-180.webp) | [cũ](proof4/old-close-844-180.webp) / [mới](proof4/final-close-844-180.webp) |
| Toàn thân | [găng và dây ủng](proof4/final-pair-1366-0.webp) | [cả hai](proof4/final-pair-844-0.webp) |

[Bảng chuyển động](proof4/motions.webp): trên là Em xoa tay, Anh xoa tay, hơi thở; dưới là chớp mắt và hai nụ cười khi vẫy. Cắt từ các lượt thử `warm`, `warmHim`, `exhale`, `blink`, `wave` bằng xương và uniform tại các mốc 9,10 / 16,70 / 20,32 / 19,90 / 20,62 s. Đã chỉnh góc cổ tay sau khi thấy hai găng còn hở, giảm độ đục hơi thở và bóng hai bên má, chỉnh lọn ở đỉnh đầu và họa tiết khăn. Đã xem thêm tư thế chạy, nhảy và bản [tier 0 không viền](proof4/low-close-844-0.webp), [tier 1](proof4/mid-close-844-40.webp).

### Texture

Chạy hai lệnh astra-local qua `node tools/gen-image.mjs`, yêu cầu `transparent 1024x1024`. Đã mở cả hai ảnh PNG gốc, kiểm tra atlas và bản render. Backend trả ảnh RGBA 1254×1254, đã cắt viền, chuẩn hóa từng mắt về 1024² rồi ghép atlas WebP lossless 1024². Hai ô trên là mống mắt ngọc và hổ phách; dưới là mặt nạ RGB cho lòng trắng, mi, bóng mí. Thay hai decal `her.webp` / `him.webp` không còn dùng. File thô và script sản xuất nằm cục bộ dưới `assets-src/character/` theo quy định.

```powershell
$prompt='A single large perfectly circular IRIS disk, original hand painted high-end anime fantasy RPG eye texture asset, straight orthographic front, perfectly centered floating isolated on a fully transparent background. One round vividly coloured glassy iris only, deep ink dark limbal outline, dark round pupil with luminous rim centered, deep indigo shaded top grading into glowing jewel lower crescent with fine radial brush facets like cut gemstone, tiny gold dust sparkles. The entire circle is visible. Absolutely NO eyelids, lashes, sclera, head, face, text, frame, big white reflections, drop shadows or anything outside the disk. Clean precise cel illustration, no realism. '
node tools/gen-image.mjs assets-src/character/iris-her.png ($prompt+'Emerald jade teal iris with glacial aqua and lemon accents at bottom.') transparent 1024x1024
node tools/gen-image.mjs assets-src/character/iris-him.png ($prompt+'Rich warm amber copper brown iris with fiery honey gold and orange accents at bottom.') transparent 1024x1024
python assets-src/character/r4-atlas.py
```

`expressions.webp` 554.344 B + `wool.webp` 145.304 B = 699.648 B, tăng 471.004 B, dưới 2,5 MB. SHA-256 atlas trùng giữa public và dist: `f989e5ae0d4507ebce25fcc345777cb361248579452d7d486f375aa4767ebea9`. Ảnh chính diện sau 1366: `ed9fd4b5bc07ddd67d64557a7249fa967eb3be242fae2b83fd998de39299d010`.

### Đo ngoại tuyến

Script QA cục bộ dựa trên `measure.mjs` / `preview.py` của vòng trước. Từ gốc worktree chạy theo cặp (mỗi lượt xuất lại buffer trước khi render). Đã chạy `old` trước khi gỡ decal cũ. Để tái hiện `old` trong worktree này, dùng lại hai bản `assets-src/character/round3-her.webp` và `round3-him.webp` cho bộ đọc texture cũ.

```text
node assets-src/character/r4.mjs old
python assets-src/character/r4.py old
node assets-src/character/r4.mjs low 0
python assets-src/character/r4.py low
node assets-src/character/r4.mjs mid 1
python assets-src/character/r4.py mid
node assets-src/character/r4.mjs final 2
tier 0 CPU ms median/p95 0.0478 0.1533
her 3 7133
him 3 7231
tier 1 CPU ms median/p95 0.0527 0.1597
her 4 20210
him 4 20910
tier 2 CPU ms median/p95 0.0468 0.1258
her 4 23472
her final expression [ '-0.08', '0.01', '0.00', '0.03' ] light [ '-0.13', '0.61', '0.91' ]
him 4 24132
him final expression [ '-0.01', '0.05', '0.00', '0.00' ] light [ '-0.76', '0.96', '0.77' ]
Walk/run/step/jump/swap/wave/return/dispose OK
python assets-src/character/r4.py final
NVIDIA GeForce RTX 3060/PCIe/SSE2
close 1366 768 GPU ms median p95 [0.086  0.0963]
pair 1366 768 GPU ms median p95 [0.042 0.044]
close 844 390 GPU ms median p95 [0.0307 0.0328]
pair 844 390 GPU ms median p95 [0.0246 0.0276]
```

Đếm mỗi người theo mesh và index/3 gồm thân, viền nếu có, bóng và hơi thở. Tối đa 4/6 draw và 24.132/25.000 tam giác. CPU gồm cả hai, 101 collider, DOM giả, fetch 404, update + matrixWorld + skeleton, bỏ 250 frame rồi lấy 1.200 mẫu. Không tính renderer. P95 cao nhất 0,1597 ms trong lượt final, không phải cam kết thời gian tối đa từng frame.

GPU timer query ModernGL, 15 lượt nóng + 100 mẫu trên FP16, clear và cả hai nhân vật. Dùng buffer, xương, texture và shader ứng dụng với tiền tố GLSL 330, gamma xem trước, không có hậu kỳ. Để so sánh, trước sửa tier 2 cận 1366 là 0,0522 / 0,0532 ms và 844 là 0,0256 / 0,0266 ms. Sau sửa cận 844 tier 0 là 0,0256 / 0,0276 ms, tier 1 là 0,0379 / 0,0461 ms (median / p95). Tất cả đo trên cùng RTX 3060.

### Kiểm tra tại gốc repo

`src/character/portrait.test.mjs:1` thêm ba test cho vòng đời atlas và trạng thái riêng, phản ứng ánh sáng, pha hơi thở và depth. Không thêm gói. Sau lỗi cú pháp PowerShell ở lệnh ghép ban đầu, đã chạy lại tất cả lệnh dưới đây. Bước gom ảnh có một lần timeout, sau đó đã kiểm đủ 17 ảnh và đối chiếu SHA-256 16 bản sao với nguồn. Tệp còn lại là bảng cắt chuyển động đã mở xem.

```text
node --test src/character/*.test.mjs
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 290.8827
focused exit 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

node --test src/character/*.test.mjs src/net/*.test.mjs server/*.test.mjs
ℹ tests 30
ℹ suites 0
ℹ pass 30
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1955.9681
all exit 0

npx vite build
✓ 113 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                 1.03 kB │ gzip:   0.53 kB
dist/assets/hug-DjcbIP3r.webp                  43.55 kB
dist/assets/midwinter-DxdjCmSp.webp            89.39 kB
dist/assets/travellers-BPCeEcaJ.webp          126.03 kB
dist/assets/index-DRmEMNn4.css                 29.07 kB │ gzip:   8.27 kB
dist/assets/avatar-hxdeLihi.js                  1.49 kB │ gzip:   0.88 kB
dist/assets/preload-helper-H8nXrarY.js         53.40 kB │ gzip:  15.66 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-CDL-R11M.js                 626.32 kB │ gzip: 241.83 kB
✓ built in 458ms
build exit 0
```

So với build trước chỉnh `a2ae935`: index 616,80 / 238,15 gzip lên 626,32 / 241,83 kB. Preload 53,37 / 15,63 lên 53,40 / 15,66 kB. Tổng JS tăng khoảng 9,55 / 3,71 kB gzip. CSS giữ nguyên.

## Not verified / risks

Theo mục 9 của coord, không chạy browser hay dev server. Chưa đo WebGL2 + bloom toàn cảnh hoặc GPU điện thoại thật, chưa xác nhận 60 fps điện thoại. Chưa thử mọi giao cắt tóc, khăn và găng giữa các khung hình. Đèn lớn được nhận diện theo tên mesh và kích thước instance lúc vào chế độ đi bộ; nếu thiếu vẫn có trăng, cây và các PointLight hiện hữu. Các thay đổi mỹ thuật áp dụng cho fallback, không thay vật liệu của file VRM bên ngoài.

## Requests to coordinator

Không cần thay hợp đồng. Khi ghép, kiểm lại trước/sau ở quảng trường và gần cột đèn với hậu kỳ thật, cả máy ngang 844×390. Giữ ảnh, vật liệu và test trong cùng commit.
