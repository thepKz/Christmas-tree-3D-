# S13 | Tóc lụa cho Em và Anh

Nhánh `lane/s-char-body`, nền `3e00b17`. [So sánh trực tiếp S12 và S13 với mặt T7](renders/round13/compare.jpg).

## Done

- `tools/blender/characters/locks.py:126`: lưới dải có mặt trong, mặt ngoài và cạnh khép kín. Mái lệch ở :169 dùng mảng nền và hai lớp 4 + 3 dải. Tóc mai ở :196 có cùng xương và cùng phép chỉnh khoảng cách với cổ áo cho cả lõi và lớp phủ. Giữ kẹp hồng chấm, mũ và đường rẽ. Tóc lưng ở :227 dùng một khối liên tục ôm từ đỉnh qua gáy, hai lớp so le 9 + 8 dải ở LOD0 hoặc 8 + 7 ở LOD1, thêm 5 hoặc 3 sợi bay. Đo khoảng cách hai mép ngoài của từng dải lưng trong Blender sau style, trước refit: chân 4,21–5,51 cm và 4,24–5,52 cm tương ứng, ngọn cả hai 1,63–1,69 cm. Đã thu lại các đầu xiên bị quá rộng. Tóc Anh giữ khối rối nhiều tầng, giảm bề dày lọn và tương phản giữa các lớp.
- `tools/blender/characters/paint.py:40`: tạo một ảnh astra-local, mở so với silk.png vòng 12 rồi bake. Ô tóc có một dải alpha đặc cho khối nền và ba dải xén mềm chỉ ở mép, ngọn; GLB vẫn MASK 0,44, không dùng alpha blending. Giữ hướng V từ chân đến ngọn, đổi độ sáng theo chiều dài. `tailor.py` và `build.py:80` dùng tiếp tuyến bề mặt để loại nếp đen tại cạnh dải; `studio.py:111` mô phỏng hai vệt phản sáng cho EEVEE bằng SilkArc, không ghi đè màu albedo.
- `src/wardrobe/rig.ts:32` và :140: dùng điểm nối vật liệu S12 khi mặc áo. Phối hướng UV đã biến dạng với tiếp tuyến dọc mặt tóc. Hai thùy Kajiya–Kay lệch +0,085 và −0,145 cộng biến thiên theo sợi, ánh chính trắng lạnh và phụ tím hồng. Trong bản thử, đo ô đen RGB 31/18/29 trên tóc khớp màu INK. Bỏ phần tóc khỏi lượt viền lưng riêng, giữ cắt alpha trên lượt màu, viền vật thể khác và hoàn nguyên shader khi tháo. Không sửa shader gốc K hoặc tệp mặt T.
- `src/wardrobe/winterMotion.ts:47`: hai chuỗi tóc sau cùng pha trái/phải. Giảm độ cứng từ 282 xuống 148 rồi 84, tăng tầm từ 9 lên 24 rồi 39 mm, trễ pha dần về ngọn. Dùng lại khớp, collider và bước con S12. Giữ giới hạn hai ảnh hưởng xương mỗi đỉnh, chiều cao Em 1,70 m, Anh 1,80 m, 17 clip và các chỉ số cắt áo. Sau khi xuất đã chạy refit, kèm đúng các CSV, hai bin và hai WebP MO do lệnh sinh ra.

## Evidence

### Ảnh đã mở và đối chiếu

- Đã xem bảng thu nhỏ từ 112 ảnh trong `lanes/review/`, mở riêng `r36-s12-her.jpg` và `r36-s12-game.jpg`, xem cận `ref-her.jpg`, `ref-him.jpg`, `r36-t7-her.jpg`, `r36-t7-him.jpg`. S12 có khe dài qua lưng tới thắt lưng và các đầu mái rời, rõ nhất lúc quay, có gió và nhìn nghiêng.
- Blender 5.1.2 EEVEE, ẩn mũ để nhìn đỉnh: [Em](renders/round13/blender-her.jpg), [Anh](renders/round13/blender-him.jpg), [góc −45° và 135°](renders/round13/quarter.jpg). Đã mở cả ba bảng, gồm hai mức chi tiết, chính diện, góc 3/4, nghiêng và sau. Kiểm lại mép trán trái, ngọn tóc mai và đường sáng ở gáy.
- Chromium một phiên headless mỗi lượt, nạp dist qua route cục bộ, không máy chủ, chặn tải ngoài. 667×375, DPR 2, tier 1. Đã mở [HUD thật](renders/round13/hud.jpg), [cận 0/30/60/90°](renders/round13/game.jpg), [trước/sau](renders/round13/compare.jpg), [15 khung Em](renders/round13/her.jpg), [15 khung Anh](renders/round13/him.jpg), thêm PNG gốc her-face0 và her-gust1. Mái thành dải liên tục, không thấy các ô viền đen hoặc các khe xuyên lưng như S12. Lọn mai tách khỏi lưng ở vai, chủ ý rủ ra trước. Anh giữ đỉnh bồng và đường viền nhọn.
- Hai lần chụp độc lập cùng mặt T7 và góc camera, không khóa đồng hồ tuyết hoặc biểu cảm. Mở Dạo làng qua UI; ngoài HUD, camera QA bám nhân vật, tạm ẩn bạn đồng hành, vẽ trực tiếp bằng renderer, không phải đầu ra đầy đủ của postprocessing. W, Shift, đổi từ W sang S và Space qua input game. Ép uWind 0 → 1 → 0 trong bài đo rồi hoàn nguyên. JSON ghi X cục bộ hair_left_2 (mm) Em 0 → 16,1 → 2,1; Anh −1,2 → 12,1 → 0. `sequences12.mjs` kiểm shader thực đã nhận hai thùy và bỏ INK tóc.

### Kiểm tra hình học và ngân sách

| GLB | Tam giác tóc | Thân | Kèm mặt T7 | Byte | Đầu SHA-256 |
|---|---:|---:|---:|---:|---|
|her.glb|8346|24414|29238|1249868|d5cce124b25b|
|her_lod1.glb|2500|9532|11480|869832|ae47d7ba42a4|
|him.glb|8916|21176|25800|1111376|689822cb6db4|
|him_lod1.glb|3476|9896|11816|847812|1571c7d3a646|

Mỗi thân 1 draw, tóc không thêm draw. Theo model.test.mjs, thân + mặt + lớp mắt trước thay đồ: 3 draw ở mỗi LOD. LOD2 sau giản lược 4.910 / 4.848 tam giác, không còn quạt đỉnh lỗi. Không đồng nhất tier với LOD theo khoảng cách. Khi dùng LOD1 Đông ấm ở khoảng gần: thân sau cắt 5.088 / 5.848, áo 6.472 / 6.804, mặt 1.316 / 1.316, lớp mắt 632 / 604. Cộng hình bóng dưới chân 2 tam giác: tier 0 không viền 5 draw, 13.510 / 14.574 tam giác. Tier 1–2 với hai lượt viền thân và mặt 7 draw, 19.914 / 21.738 tam giác. Đây là tổng theo hình học, không cộng làng, phụ kiện và hiệu ứng thở.

- `silk13.test.mjs:17`: GLTFLoader + MeshoptDecoder, nạp bin refit và đo tia vào riêng dải nền đặc trên lưng và mái, trước và sau gió, 884/884 điểm mỗi tier. Kiểm đáp ứng ngọn trễ hơn chân sau chuẩn hóa và hai phía lệch dưới 2 mm. Tier 0/1 dùng LOD1; tier 2 dùng LOD0.
- `drape12.test.mjs`: 300.600 phép so điểm dò với collider qua sáu clip, 0 xuyên ngưỡng. Khớp mô phỏng gồm tóc và áo ở tier 0/1/2: Em 16/20/20, Anh 11/15/15. Lần refit đầu còn 32 giao điểm khi ngồi và nâng tay. Đã sửa chiều dài, nhóm tóc mai và thử lại, không sửa quy tắc audit.
- So với nền: bốn GLB -110916 B (cặp LOD1 -45316 B), hai mask -45056 B, WebP MO -63920 B, hai bin +8812 B. Đầu SHA-256 của 8 file public trùng dist. Tổng 26 JS Vite: 2.134.561 → 2.136.315 B (+1.754), gzip từng file 697.460 → 698.263 B (+803).

### Lệnh và đuôi log

Node 24.18.0. Worktree này thiếu các dependency MO đã khai báo nên đã dùng `npm install --offline --no-save --ignore-scripts --no-audit --no-fund` trên node_modules riêng, không đổi manifest/lock. Dùng nguồn vải có sẵn. Bản trước chụp với cờ `before` ở beauty12 và game9 khi thân và runtime còn ở nền, trước bake. Các lệnh chính từ gốc lane:

~~~powershell
$env:BLENDER_PATH='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$flags=@('-b','--factory-startup','-t','6','--python-exit-code','1','-P')
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node tools/gen-image.mjs assets-src/S-char-body/r13/veil.png "Seamless tileable straight silk hair albedo texture. Extreme macro scan of a single broad veil of perfectly combed soft black Asian hair. Hundreds of hair-thin parallel vertical fibres from edge to edge, subtle layered ribbons of dark graphite, charcoal black, cool slate lavender, jet black. Uniform density, flat even diffuse lighting, restrained painterly value variation. Flat texture fills the square, no part, no skin, no ends, no gloss hotspots, no shadows, no text, no border, no horizontal bands." opaque 1024x1024
python -X utf8 -B tools/blender/characters/paint.py
& $env:BLENDER_PATH @flags tools/blender/characters/build.py -- her him
& $env:BLENDER_PATH @flags lanes/S-char-body/beauty12.py -- r13
& $env:BLENDER_PATH @flags lanes/S-char-body/beauty12.py -- r13 low
node tools/blender/characters/pack.mjs
npm run models:refit
npx vite build
node lanes/S-char-body/game9.mjs r13
node tools/blender/characters/verify.mjs public/characters
node --test lanes/S-char-body/silk13.test.mjs lanes/S-char-body/drape12.test.mjs lanes/S-char-body/motion10.test.mjs lanes/S-char-body/fit11.test.mjs lanes/MO-model/model.test.mjs src/wardrobe/wardrobe.test.mjs src/character/portrait.test.mjs
npm run typecheck
node --test
python -X utf8 -B lanes/S-char-body/sheets12.py r13
npx vite build
git diff --check
~~~

Bản cuối: tất cả lệnh kiểm tra trên exit 0. Lỗi refit bản nháp đã được sửa trước lượt này.

~~~text
before 574 objects, 65 failed, 10182 contacts
after 574 objects, 0 failed, 0 contacts
her lod1:herBody pass 3 9532 -> 3678 tris, error 0.00639 broken fans 0
her lod1:eye_over pass 1 632 -> 392 tris, error 0.00191 broken fans 0
her lod1:Face pass 1 1316 -> 840 tris, error 0.00322 broken fans 0
him lod1:himBody pass 1 9896 -> 3614 tris, error 0.00647 broken fans 0
him lod1:eye_over pass 1 604 -> 394 tris, error 0.00171 broken fans 0
him lod1:Face pass 1 1316 -> 840 tris, error 0.00292 broken fans 0
158.0.8127.18 [ 667, 375, 1 ]
her 1 5088 6472 true idle idle idle idle walk walk walk run run run run walk run start air land idle idle idle turn 179.52655106611016
him 1 5848 6804 true idle idle idle idle walk walk walk run run run run walk run start air land idle idle idle turn 179.42056410907526
Page errors: 0
tier 0 opaque hits 884 gust mm 4.96/11.01/14.48/4.96/11.01/14.48
tier 1 opaque hits 884 gust mm 4.97/10.96/14.48/4.97/10.96/14.48
tier 2 opaque hits 884 gust mm 4.97/10.96/14.48/4.97/10.96/14.48
ℹ tests 54
ℹ pass 54
ℹ fail 0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
ℹ tests 418
ℹ suites 0
ℹ pass 418
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11388.7411
dist/assets/index-CxrVaamx.js                   974.66 kB │ gzip: 371.81 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 500ms
~~~

## Not verified / risks

- Chưa đo FPS trên điện thoại thật. Tia và điểm dò không chứng minh mọi tư thế hoặc tự va chạm từng tam giác.
- Ảnh game kiểm bộ Đông ấm. Ảnh Blender mô phỏng dải sáng, không phải shader GLSL hay hình học runtime sau refit MO. Khi tủ đồ không tải, shader dự phòng của K không nhận phần ghép S. Ở chính diện, lớp eye_over có thể vẽ mày và mi trước mái theo K6/K11. Góc 90° tóc mai che một phần mặt.
- Vite cảnh báo chunk chính > 900 kB. Hai VRM tùy chọn vượt ngân sách và dùng nhân vật dự phòng, test tương ứng đạt. Ảnh nguồn astra nằm ở assets-src theo quy ước không commit.

## Requests to coordinator

Khi ghép K13, kiểm lại điểm nối blackSilk và fresnel ở rig.ts, chạy lại game9.mjs r13. Nếu K thay chữ ký shader hoặc đưa hai thùy vào shader chính thì hợp nhất để chỉ còn một nguồn ánh bóng.
