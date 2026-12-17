# S12 | Tóc và chuyển động trang phục

Nhánh `lane/s-char-body`, nền `b26bffb`. Không đổi mặt T, tỉ lệ cơ thể, skeleton, tên clip, chỉ số cắt trang phục hay tệp của K. Giữ chiều cao không mũ Em 1,70 m, Anh 1,80 m.

## Done

1. `tools/blender/characters/locks.py:25`: dải tóc khép kín, UV gập trên hai mặt. Dùng cùng ngân sách lưới để tách lớp chân tóc, ngọn mảnh và sợi bay. Trọng số từ đầu sang xương mai và ahoge cho mái di chuyển. Em tóc thẳng, mái lệch và kẹp hồng chấm; Anh mái nhọn nhiều lớp, nhấc đỉnh, rẽ lọn ở gáy. `:124` thu lọn mai về tai để hở sống mũi khi nhìn nghiêng.
2. `tools/blender/characters/paint.py:40`: đã mở bản astra-local `assets-src/S-char-body/r12/silk.png` (1.485.271 B) và hai bản WebP sau xử lý. Dùng độ sáng sợi làm biến thiên màu và alpha trong 4 dải của ô tóc, không thêm sampler hay texture tải ngoài. `pack.mjs:93` đặt MASK 0,44; `studio.py:110` áp cùng ngưỡng trong Blender. `src/wardrobe/rig.ts:108` áp ngưỡng khi mặc áo lên cả fill và ink của thân S, trả shader khi tháo. Ánh bóng chạy theo hướng UV trong `blackSilk` sẵn có của K (tier 1/2), tier 0 giữ nhánh xấp xỉ.
3. `src/wardrobe/winterMotion.ts:12`: thay bốn dao động dùng chung S10 bằng trạng thái lò xo từng khớp sau mixer. Điểm đo bám theo xương cha, nhận biến thiên vận tốc trong không gian thế giới, lực cản, trọng lực, gió D7 `uWind` và `uTime`. Bước con tối đa 1/90 s. Áo choàng Đêm Sao dùng chuỗi gấu có độ rủ riêng, khăn thay thế nhận cả độ nghiêng. Phép chiếu lên ellipsoid có đệm theo tiết diện sợi/vải và chặn vận tốc hướng vào. Dựng trước danh sách khớp, vector và ma trận khi mặc áo; đổi tier không cấp phát lại. Khôi phục khi giảm chuyển động, dịch chuyển đột ngột, treo khung hoặc tháo. Không thêm dependency.

## Evidence

### Ảnh đã mở

- Xem bảng thu nhỏ 104 ảnh trong `lanes/review/` và bảng phóng lớn gồm `ref-her.jpg`, `ref-him.jpg`, `r34-t6-her.jpg`, `r34-t6-him.jpg`, `r31-s11-him.jpg`, các góc r33. Chú ý mép mái thành mảng, che mắt và chuyển tiếp sau tai.
- Blender 5.1.2 EEVEE, không mũ để kiểm đỉnh: [LOD0](renders/round12/blender-lod0.jpg), [LOD1](renders/round12/blender-lod1.jpg), [góc đối diện và gáy](renders/round12/back.jpg). Đã sửa nấc trên đỉnh, bản thử hở da đầu và vệt tóc cụt ngang má Em. Kiểm lại cả hai LOD ở 0°, 30°, 60°, 90°, -55°, 180°.
- [Trong làng](renders/round12/game.jpg), [HUD thực](renders/round12/hud.jpg), [15 khung Em](renders/round12/her.jpg), [15 khung Anh](renders/round12/him.jpg). Đã mở 7 bảng thành phẩm và xem riêng các PNG gốc `her-gust0`, `her-turn1`, `him-run1`. Đuôi khăn đi lệch ra khỏi lưng rồi quay về, ngọn tóc dài trễ hơn phần đỉnh. Khi chuyển hướng, lọn trước văng ra ngoài vai. Tóc ngắn dịch ít hơn.
- Theo quy trình S9–11 cho bằng chứng S12: một Chromium headless, route nội bộ từ dist, chặn tải ngoài, không dev server. Viewport 667×375, DPR 2. Mọi khung log cuối tier 1. Bật Dạo làng qua UI. Trừ HUD, dùng camera QA bám nhân vật, góc mặt theo xương đầu, tạm ẩn bạn đồng hành và vẽ trực tiếp bằng renderer, không phải ảnh full postprocess. Đã loại lượt thử bị lưu màu khung trước. W, Shift, đảo W sang S và Space đi qua input thật. Hàng gió chủ động đặt uniform D7 0 → 1 → 0 trong trang kiểm rồi hoàn nguyên, không phải chờ thời tiết tự đổi.
- `assets-src/S-char-body/r12/game/{her,him}.json`: góc quay thực 179,51° và 179,46°; độ cao khung giữa nhảy 0,775 m và 0,772 m, tiếp đất 0 m. Trục X cục bộ của tóc sau Em -0,3 → 27,5 → 1,4 mm, khăn 78,3 → 113,9 → 82,3 mm. Anh 0 → 11,6 → 0 mm và 78,6 → 142,3 → 76,4 mm. Ảnh gốc và log chi tiết ở thư mục nguồn gitignored.

### Va chạm

`drape12.test.mjs` nạp GLB bằng GLTFLoader + MeshoptDecoder, phát Walk_Forward, Run_Forward, Turn_R, Jump_Air, Jump_Land, khóa Idle_01 khi đổi gió. Đo lại điểm từ ma trận xương sau cập nhật, chia từng trục theo bán kính collider cộng đệm. Tỉ lệ 1 là chạm. Mỗi bước so với 10 thể tích: đầu, cổ, cổ áo, ngực, eo, hông, hai vai, hai đùi. Tối thiểu theo nhóm, cùng thứ tự hai bên gộp. Cột gió là độ dịch khớp tóc sau / đuôi khăn / gấu trái (mm) trên tư thế khóa.

|Người / tier|Khớp|Phép đo|Đầu|Cổ|Cổ áo|Ngực|Eo|Hông|Vai|Đùi|Gió mm|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
|Em 0|16|28.800|1,3519|2,1835|1,1964|1,0585|1,0001|1,2599|1,2038|1,0001|33,9 / 52,5 / 46,7|
|Em 1|20|72.000|1,1092|2,1944|1,1983|1,0631|1,0001|1,0001|1,2000|1,1074|34,4 / 53,5 / 28,4|
|Em 2|20|72.000|1,1092|2,1944|1,1983|1,0631|1,0001|1,0001|1,2000|1,0001|34,4 / 53,5 / 47,5|
|Anh 0|11|19.800|1,0899|2,6059|1,3851|1,3061|1,9919|1,2582|1,4988|1,0001|11,5 / 44,4 / 40,1|
|Anh 1|15|54.000|1,0821|2,5476|1,3783|1,3071|1,6353|1,0001|1,5012|1,0966|11,6 / 45,7 / 24,4|
|Anh 2|15|54.000|1,0821|2,5476|1,3783|1,3071|1,6353|1,0001|1,5012|1,0001|11,6 / 45,7 / 40,9|

0/300.600 phép đo dưới ngưỡng 0,9999. Tier 0 chạy 30 Hz, tier 1 và 2 chạy 60 Hz; tier 0/2 dùng tham số cape, tier 1 áo Đông ấm. Kiểm đổi tier ngay khi đang chạy. Lần đầu test cũ đòi gấu lùi hơn 20 mm sau 1 s ở 3 m/s bị trượt; đã chỉnh lực cản và cân bằng lúc đứng yên, không sửa điều kiện test.

### Ngân sách

|GLB|Tam giác tóc|Thân gồm tóc|Kèm mặt|Byte|SHA-256 đầu|
|---|---:|---:|---:|---:|---|
|her.glb|8.346|24.414|29.116|1.291.956|93f09a4b8c01|
|her_lod1.glb|2.500|9.532|11.502|895.316|ccb2e9270ba0|
|him.glb|8.916|21.176|25.804|1.134.888|d2575fac3c69|
|him_lod1.glb|3.476|9.896|11.844|867.644|711d13523e50|

Blender kiểm manifold và đỉnh trùng từng phần. Thân có 1 draw, 17 clip. K ưu tiên LOD1. Tính cho Đông ấm trong game, mỗi nhân vật: thân sau cắt 5.088 / 5.848, áo 6.472 / 6.804, mặt 1.338 / 1.344, lớp mắt 632 / 604, bóng 2. Tier 0: 5 draw, 13.532 / 14.602 tam giác. Tier 1 và 2 có cả hai viền: 7 draw, 19.958 / 21.794. Không tính khung cảnh, phụ kiện tùy chọn hoặc hiệu ứng thở.

SHA-256 của 4 GLB và 2 mask khớp giữa public và dist. Bốn GLB tăng 128.016 B, cặp LOD1 tăng 80.004 B, hai mask tăng 53.364 B. WebP 1.024² nhúng: 327.170 / 307.448 B mỗi LOD. Đo bằng Vite build(write:false), nạp hai file TS từ git show b26bffb qua load hook rồi so với working tree, cộng 26 chunk JS: 2.099.806 → 2.102.694 B (+2.888), gzip từng chunk 684.762 → 685.895 B (+1.133).

### Lệnh và đuôi log cuối

PowerShell từ gốc lane, Node 24.18.0. Bake dùng nguồn vải cũ có sẵn và một yêu cầu astra-local mới. Cùng thư mục nguồn mặt như S8.

~~~powershell
node tools/gen-image.mjs assets-src/S-char-body/r12/silk.png "Seamless tileable top down PBR texture, macro flat albedo of straight jet black silky hair, hundreds of extremely fine parallel vertical hair fibers from the top edge to the bottom edge, distinct hairline threads, cool slate lavender filament highlights interspersed in the dark strands, subtle groups of individual strands. Uniform density throughout. Perfectly vertical. Flat even lighting, no shadows, no curves, no hairline, no ends, no text, no people, no border, full bleed square." opaque 1024x1024
python -X utf8 -B tools/blender/characters/paint.py
$blender='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$flags=@('-b','--factory-startup','-t','6','--python-exit-code','1','-P')
& $blender @flags tools/blender/characters/build.py -- her him
& $blender @flags lanes/S-char-body/beauty12.py -- low
& $blender @flags lanes/S-char-body/beauty12.py --
node tools/blender/characters/pack.mjs
$env:NODE_PATH="$(Resolve-Path ../../christmas-tree/node_modules);$env:NODE_PATH"
node tools/blender/characters/verify.mjs public/characters
node --test lanes/S-char-body/drape12.test.mjs lanes/S-char-body/motion10.test.mjs lanes/S-char-body/fit11.test.mjs src/wardrobe/wardrobe.test.mjs src/wardrobe/flight.test.mjs
npm run typecheck
node --test
npx vite build
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node lanes/S-char-body/game9.mjs r12
python -X utf8 -B lanes/S-char-body/sheets12.py
git diff --check
~~~

39/39 kiểm thử tập trung, verify, typecheck, toàn bộ test, build và QA đều exit 0. Vite cảnh báo chunk chính trên 900 kB. Hai bộ VRM tùy chọn báo vượt ngân sách và dùng dự phòng, test VRM vẫn đạt.

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

ℹ tests 381
ℹ suites 0
ℹ pass 381
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11651.5073

dist/assets/index-9biYbfPu.js                   944.24 kB │ gzip: 360.82 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 565ms

158.0.8127.18 [ 667, 375, 1 ]
her 1 5088 6472 true idle idle idle idle walk walk walk run run run run walk run start air land idle idle idle turn 179.51487117789137
him 1 5848 6804 true idle idle idle idle walk walk walk run run run run walk run start air land idle idle idle turn 179.4591038192412
Page errors: 0
~~~

## Not verified / risks

- Kiểm collider ở điểm đại diện, không phải chứng minh mọi tam giác không giao nhau. Không giải tự va chạm giữa tóc và khăn hay va chạm với bạn diễn. Ảnh game là Đông ấm. Cape dùng xương đuôi đã có, kiểm bằng test, không có chuỗi riêng cho tất cả trang phục.
- Không đo heap hay FPS trên điện thoại thật. Không cấp phát vector, ma trận hoặc danh sách khớp trong bước lò xo. Đường biên sợi nhỏ còn phụ thuộc độ phân giải; LOD1 nhìn nghiêng có ít phân đoạn hơn LOD0.
- Ảnh là mặt T có sẵn tại nền, không phải nghiệm thu mặt mới T7. Khi tủ đồ không tải được, shader GLB thay thế của K chưa tự áp cắt alpha của S; hình lọn và shader tóc K vẫn còn. Không thay code K.

## Requests to coordinator

Khi ghép T7/K, kiểm lại giao tuyến mái với trán, góc 90° và nhánh fill/ink của shader. Nếu K thêm hỗ trợ MASK trực tiếp cho thân GLB, bỏ phần nối tạm trong rig.ts để không lấy mẫu alpha hai lần.
