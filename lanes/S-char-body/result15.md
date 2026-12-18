# S-char-body, vòng 15: tóc theo lọn

Nhánh `lane/s-char-body`, nền `524dd54`. [So sánh chính diện R44 và S15](../review/r45-hair-now-new.jpg). Chỉ commit nhánh S. Không merge hoặc push.

## Done

- `tools/blender/characters/locks.py:20`: thay các dải phẳng bằng Curve Blender, bevel hạnh nhân kín và taper riêng, lấy vòng từ `evaluated_get(...).to_mesh()`, xoay theo hướng da đầu, bịt hai đầu. Chóp có bán kính 0,21 mm để tránh tam giác suy biến. Giữ số tam giác trước/sau mũ theo chỉ mục tủ đồ, không đổi rig hoặc clip.
- `locks.py:146`: Em có 9 lọn mái chính, 2 lọn mảnh thêm ở LOD0. Ba lọn ôm mặt mỗi bên đi qua trước tai, tách ở vai, độ dài khác nhau. Lớp sau có 12 lọn chính, lọn phủ, đuôi chữ V. Thu vành mũ, giữ kẹp hồng. Anh có 9 lọn mái theo hai hướng, rẽ trái trên ảnh, hai bên thu sát tai, hai lớp gáy, tối đa hai sợi vểnh trên đỉnh. Theo `faceGuide.halfWidth` 89,17 mm, tóc Anh vươn thêm tối đa 11,69 mm (LOD0), 10,94 mm (LOD1) ở tư thế nghỉ.
- `tools/blender/characters/build.py:167` và `pack.mjs:65`: tách màu xem trước Blender khỏi dữ liệu K. UV0 theo chiều ngang và chiều dài cung từ 0 đến 1. R là ID ổn định chia 255 (0 dành cho nền), G cờ ôm mặt, B từ 1 xuống 0,09; không nhân AO và không làm tròn ID. Không thêm texture: dùng lại sợi astra-local đã tạo ở S12, vì lỗi lần này ở hình khối và atlas cũ không còn là UV của tóc.
- `src/wardrobe/rig.ts:107`: bỏ đoạn của S14 thay chuỗi GLSL, dùng RGB làm màu, cắt tóc theo alpha của atlas cũ và tắt outline. Nếu giữ đoạn này các kênh mới thành màu tóc hoặc lỗ thủng. Không sửa shader K, không bỏ `eye_over` của T. Các tệp `lanes/MO-model/geometry/*.bin` và ba CSV là đầu ra của `npm run models:refit`, không sửa mã MO.
- `locks15.test.mjs`: kiểm bốn GLB đã giải nén, từng lọn có UV tận hai mép và hai đầu, ID, cờ, độ mảnh, trọng số spring. `silk13.test.mjs` thay điều kiện cũ bắt buộc tóc che kín mắt trái bằng hai vùng mắt phải thông; vẫn giữ đủ 221 tia phía sau, hai trạng thái gió, trễ theo khớp. `silk14.test.mjs` kiểm tủ đồ không thay mã shader tóc, vẫn kiểm lớp mắt ở hai thứ tự gắn.

## Evidence

Đã mở trực tiếp [Em cũ](../review/r44-hair-her-now.jpg), [Anh cũ](../review/r44-hair-him-now.jpg), [ảnh phản hồi](../review/r44-user-hair-complaint.webp), [tham khảo Em](../review/ref-her.jpg) và [tham khảo Anh](../review/ref-him.jpg). Trên R44 mái Em che trọn một mắt, Anh có nhiều mũi nhọn ngang vành tai. Sau mỗi lượt dựng đã xem ảnh game, chỉnh độ cong bên má, tách hai đỉnh trùng sau lượng tử hóa, sửa vành mũ và bù thể tích sau đầu LOD1. Đã mở lại cả sáu bảng cuối:

- [R44 và S15](../review/r45-hair-now-new.jpg): ảnh gốc bên trái, bên phải là camera game zoom bằng sự kiện wheel, khung 755 × 889 nguyên cỡ. Thấy cả hai mắt Em và kẹp hồng. Tóc Anh không còn tua ngang tai.
- [Em](../review/r45-hair-her.jpg), [Anh](../review/r45-hair-him.jpg): trước/sau ở 0°, 30°, 60°, 90°, 180°. Hàng trước là game build lại từ Git `524dd54`. Hàng sau zoom 0,82 m, FOV 43°, sai lệch góc lớn nhất khoảng 1,1° theo đầu ngay trước khi chụp. Nhân vật thở và nhìn người bên cạnh, không khóa tư thế hoặc hậu cảnh. Ở nghiêng 90° một lọn Em còn che một phần má, không còn tấm mái ngang mắt.
- [Đi bộ](../review/r45-hair-follow.jpg): 20 ảnh game 667 × 375, hai bản, hai vai, năm góc theo thân. Xoay về phía tránh người đồng hành để camera không bị ép vào gần. Đầu nhỏ ở khoảng cách này, đọc được dáng tóc, không thể đếm lọn như ở ảnh zoom.
- [Bóng đen](../review/r45-hair-silhouette.jpg): chiếu trực giao các tam giác bề mặt 4 từ `getVertexPosition` trên GLB đang mặc đồ trong game, tọa độ theo đầu, bỏ mặt và mũ, không phải render Blender. Mặt trước/sau là hai hình chiếu đảo nhau vì chỉ tô tóc; nhìn đuôi V và gáy, dùng hàng cận để xét khe mái.
- [Chuyển động](../review/r45-hair-motion.jpg): đi, chạy, xoay, nhảy từ phím trong game; lấy lại cảnh bằng camera kiểm tra S12. Ôm, hôn má bằng menu game với bạn đồng hành cục bộ, chụp HUD thật. Không thấy lỗi xuyên rõ ở các mẫu này.

| Đo sau giải nén | Em | Anh |
| --- | ---: | ---: |
| Lọn LOD0 / LOD1 | 45 / 34 | 49 / 43 |
| Tam giác tóc LOD0 / LOD1 | 8.346 / 2.500 | 8.916 / 3.476 |
| GLB thân LOD0 / LOD1 (byte) | 1.258.448 / 872.124 | 1.093.304 / 840.212 |
| Thân + mặt, LOD0 / 1 / 2 sau MO | 29.266 / 11.532 / 4.844 | 25.828 / 11.868 / 4.894 |
| Khớp mô phỏng tier 0 / 1 / 2, cả vải | 16 / 20 / 20 | 11 / 15 / 15 |
| Khớp tóc có trọng số | 14 | 9 |

Thân một primitive, một draw, dùng chung vật liệu cho tóc. Trước khi thay đồ, MO đếm 3 draw và 3 vật liệu gồm mặt và mắt ở mỗi LOD. Bộ Đông ấm trong game: tier 0 bỏ outline, 4 draw, Em 13.560 và Anh 14.624 tam giác; tier 1/2 có hai lượt viền thân và áo, 6 draw, Em 20.160 và Anh 21.984. Tính từ index sau cắt và các pass, không gồm bóng rời, hơi thở, hậu kỳ. Ảnh chụp tier 2 dùng LOD1 theo `src/character/blender.ts:101`. Bốn GLB giảm tổng 14.800 byte, hai tệp MO giảm 4.020 byte. Chunk chính từ 965,96 xuống 962,86 kB, gzip 368,86 xuống 367,59 kB.

Blender 5.1.2, Node 24.18.0, PowerShell từ gốc repo, dùng nguồn texture có sẵn. Dựng đối chứng vào thư mục tạm riêng, không đổi nhánh. Camera chạy trên dist qua route cục bộ Playwright, không mở dev server.

~~~powershell
$env:PYTHONDONTWRITEBYTECODE=1
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup --python-exit-code 1 -P tools/blender/characters/build.py -- her him
node tools/blender/characters/pack.mjs
npm run models:refit
node --test lanes/S-char-body/*.test.mjs lanes/MO-model/model.test.mjs
node tools/blender/characters/verify.mjs public/characters
npm run typecheck
node --test
npx vite build
$out='assets-src/S-char-body/r15'
$base="$out/origin524dd54"
New-Item -ItemType Directory -Path $base -Force | Out-Null
git archive 524dd54 --format=tar -o "$out/baseline.tar" index.html vite.config.ts package.json tsconfig.json public src 'lanes/*/*.ts' 'lanes/*/*.mjs' 'lanes/*/*.bin' ':(exclude)*.test.*'
tar -xf "$out/baseline.tar" -C $base
git archive 524dd54 --format=tar -o "$out/social.tar" 'server/social-rules.*' ':(exclude)*.test.*'
tar -xf "$out/social.tar" -C $base
npx vite build $base --outDir ../dist-before
$env:QA_TIER='2'
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node lanes/S-char-body/game9.mjs r15 before
node lanes/S-char-body/game9.mjs r15
node lanes/S-char-body/game9.mjs r15 motion
python -X utf8 lanes/S-char-body/sheets15.py
git diff --check
~~~

Kết quả cuối (trích nguyên văn; `false` trong log chuyển động nghĩa là không dùng mặt nạ alpha S14):

~~~text
before 574 objects, 65 failed, 9040 contacts
after 574 objects, 0 failed, 0 contacts
her lod1:herBody pass 2 9532 -> 3604 tris, error 0.00585 broken fans 0
him lod1:himBody pass 4 9896 -> 3654 tris, error 0.00624 broken fans 0
her 1024 1024 294944 bytes
him 1024 1024 287050 bytes

ℹ tests 35
ℹ suites 0
ℹ pass 35
ℹ fail 0

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

ℹ tests 453
ℹ suites 0
ℹ pass 453
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10575.8194

dist/assets/index-B23x2JB6.js                   962.86 kB │ gzip: 367.59 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 738ms

158.0.8127.18 [ 667, 375, 2 ]
her 2 5088 6472 false idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 181.01283734137348
him 2 5848 6804 false idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 181.12112636511446
Page errors: 0
~~~

Với bộ đọc K14 tách riêng từ `eeb26ae:src/character/blender.ts`, `hairLayout` gọi trên cả bốn geometry thật tải bằng GLTFLoader + MeshoptDecoder trả về:

~~~text
her HAIR_LOCKS
her_lod1 HAIR_LOCKS
him HAIR_LOCKS
him_lod1 HAIR_LOCKS
~~~

## Not verified / risks

- Đo BVH tám hướng ở mặt cắt 65 mm trên đường mắt, từ đầu T9 tới bề mặt tóc dưới vành: Em 16,3–27,5 mm ở LOD0, 15,5–25,2 mm ở LOD1. Đây là độ phồng tại vành, không phải khoảng cách thẳng đứng tại đỉnh. Đúng tâm dưới mũ còn 10 mm do đỉnh đầu T9 1,69 m và chuẩn chiều cao tóc 1,70 m. Không sửa mặt T hoặc tăng chiều cao nhân vật để bù 5 mm. Anh giữ 1,80 m. Cả hai 7,500 đầu, 17 clip.
- 300.600 cặp probe/collider trong `drape12.test.mjs` không báo lỗi. 622 tia mỗi tier ở `silk13.test.mjs`. Audit MO và ảnh mẫu không chứng minh không có xuyên ở mọi điểm trên từng tam giác trong toàn bộ thời gian. Chưa đo FPS trên điện thoại thật. Vite vẫn cảnh báo chunk chính trên 900 kB. Hai VRM tùy chọn vẫn vượt ngân sách, test fallback đạt.
- Lần chụp đầu gặp lớp xoay màn hình khi giả lập cảm ứng. Đã chuyển sang viewport desktop DPR 1, kiểm góc, FOV, khoảng cách và chụp lại; chỉ dùng lượt hoàn tất, không dùng ảnh bị che. Không có lỗi trang ở ba lượt cuối.

## Requests to coordinator

Ảnh ở đây dùng shader nền nhánh S, không phải K14/K15 ghép. Kiểm lại màu đen và dải sáng sau khi ghép K, đặc biệt ở gáy và lọn mảnh. Bộ nhận diện K14 đã nhận dữ liệu S15, không khôi phục phép thay chuỗi GLSL S14. Vẫn cần duyệt bằng mắt trước merge theo ROUND15.
