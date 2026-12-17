# S-char-body | Vòng 8: tóc Anh và Em

## Done

Nền `e09f4b9`, nhánh `lane/s-char-body`. Chỉ đổi hình tóc trong bốn GLB thân. Không sửa mặt T, khung xương, shader K, mã game, GLB trang phục X hoặc kỳ vọng test. Không chạy lại quy trình dựng trang phục.

- `tools/blender/characters/locks.py:147` dựng tám lọn mái theo mốc mắt, năm lọn phủ đỉnh, ba lớp tóc mai mỗi bên. Lọn giữa rơi xuống sống mũi, lọn mảnh đi qua mí và vẫn nhìn thấy hai đồng tử. `:196` tạo các hướng hất lên và sang ngang, `:219` tách các lớp gáy dài ngắn khác nhau. Lớp lót ở `:49` nằm dưới lọn ngoài, tóc mai che vùng màu hồng thay vì sửa màu da.
- `locks.py:109` và `:246` tách sợi mai, cho ngọn tóc Em cong theo gió, thay đổi độ dài và tiết diện trước khi thu nhọn. Giữ mái lệch, kẹp hồng, mũ, chuỗi tóc trước và sau. Dùng lại atlas lụa astra-local nhúng sẵn: vấn đề nằm ở đường bao và độ phủ, không phải màu hay độ phân giải. Không phát sinh texture, sampler hoặc draw mới.
- `locks.py:80` kiểm số tam giác tóc cố định từng LOD. `lanes/S-char-body/verify8.mjs:19` đo bề ngang và đối chiếu GLB sau giải mã. Cập nhật số byte trong hai README. `renders7.py:14`, `sheets7.py:6`, `walk6.mjs:10` thêm cờ `--round8` để không ghi đè ảnh S7.

## Evidence

### Ảnh đã mở và đối chiếu

Đã xem bảng thu nhỏ ảnh trong `lanes/review/`, mở riêng [mẫu Anh](../review/ref-him.jpg), [mẫu Em](../review/ref-her.jpg), [Anh S7](../review/r13-s7-him-compare.jpg), [Em S7](../review/r13-s7-her-compare.jpg), [thước S7](../review/r13-s7-height.jpg), [game](../review/r13-ingame-667.jpg) và [đi bộ S7](../review/r13-s7-her-667.jpg). Ảnh nghiêng gốc S7 cho thấy vùng hồng lớn quanh tai và gáy thành một khối. Đã xem lại đủ 12 ảnh sau trên bản S8 cuối:

- [Anh so với mẫu](renders/round8/him-compare.jpg), [Anh ở năm góc](renders/round8/him-turns.jpg). Hàng trên LOD0, dưới LOD1, lần lượt 0°, 30°, 90°, -90°, 180°. Hai bên tai không còn mảng hồng lớn. Nhìn nghiêng thấy các ngọn riêng tới hàm, khoảng hở dưới lọn hất trên đỉnh và nhiều lớp ngắn ở gáy. Lượt nháp có khe lộ da đầu và mái che nhiều mắt, đã chỉnh lớp lót và hướng rơi rồi render lại.
- [Em so với mẫu](renders/round8/her-compare.jpg), [Em ở năm góc](renders/round8/her-turns.jpg), [đuôi tóc trước và sau](renders/round8/her-ends.jpg). Bỏ mũ trong ảnh cận để soi đường tóc. Sợi mảnh bay về phía kẹp, ngọn dài tách trên áo và nơ. LOD1 ít sợi đơn hơn, còn đường gãy khi phóng lớn.
- [Thước 1 m](renders/round8/height.jpg), [tám tư thế](renders/round8/motion.jpg). Eevee dựng từ nguồn xuất GLB, không phải ảnh game. Chân chạm cùng vạch, mốc đỉnh tóc bỏ mũ. Đã xem cả lúc chạy, nhảy, ngồi, giơ tay và quay lưng.
- Ảnh game thật từ `dist`, không dev server, một Chromium headless mỗi lần kiểm, viewport 667×375, DPR 2, tier 1. [Anh đi](renders/round8/him-667.jpg), [Anh phía trước](renders/round8/him-front-667.jpg), [Em đi](renders/round8/her-667.jpg), [Em phía trước](renders/round8/her-front-667.jpg). Giữ W tới khi `walk` và dịch chuyển trên 42 cm. Góc trước dùng sự kiện kéo và cuộn mô phỏng qua trình xử lý thật trên canvas. Không đặt trực tiếp tọa độ camera. Tóc Anh tách khỏi nền trời, mái không phủ kín mắt. Ở xa, sợi mảnh Em ít nổi trên nền cây sáng.
- [Tủ đồ](renders/round8/wardrobe.jpg): ảnh cắt từ tám lần thử trong giao diện, bốn bộ mỗi người. Đổi sang vương miện tháo mũ Em, không mất tóc; vẫn thấy kẹp khi trở lại bộ mùa đông. Không có `pageerror` trong lượt cuối.

### Số đo trên GLB

| Tệp | Tóc | Thân | Cả mặt | Byte thân | Chênh lệch S7 | Khớp tóc có trọng số |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| her.glb | 8346 | 24414 | 29116 | 1270052 | -460 | 14 |
| her_lod1.glb | 2500 | 9532 | 11502 | 852816 | +1644 | 14 |
| him.glb | 8916 | 21176 | 25804 | 1108780 | +4584 | 9 |
| him_lod1.glb | 3476 | 9896 | 11844 | 830140 | +2284 | 9 |

Bốn GLB tăng 8052 B, riêng cặp LOD1 tăng 3928 B. Tất cả giữ số tam giác S7, dưới 9000/4500 cho tóc và 30000/12000 kèm mặt. Cả bốn SHA-256 ở `dist/characters` trùng `public/characters`. So từng vị trí index với S7: 195054 vị trí giữ nhóm vật liệu, 125340 ngoài tóc trùng tọa độ, pháp tuyến, UV, chỉ số khớp và trọng số. So cả dữ liệu track của 17 clip và byte atlas từng tệp. Không khẳng định AO đỉnh bất biến vì được tính lại theo hình học.

Đo Anh bằng giao tuyến ngang qua tam giác tóc, lấy `2 × faceGuide.halfWidth = 178,34 mm` làm bề rộng đầu. Tách lọn chính bằng `_SURFACE.y >= 0,25`, đo thêm cả sợi con. Không phóng đồng loạt khối cũ: ở +80 mm lớp đặc hẹp hơn S7, sợi ngoài vươn xa tạo khoảng trống và đường bao rối. Tỷ lệ khoảng 1,3 là khối chính, không phải khoảng cách tối đa giữa hai ngọn.

| Cao hơn mắt | LOD0 chính | LOD0 cả sợi | LOD1 chính | LOD1 cả sợi |
| --- | ---: | ---: | ---: | ---: |
| 0 mm | 244,0 mm (1,37×) | 249,3 mm | 248,6 mm (1,39×) | 255,7 mm |
| 40 mm | 254,1 mm (1,42×) | 285,2 mm | 248,5 mm (1,39×) | 285,2 mm |
| 80 mm | 228,0 mm (1,28×) | 260,6 mm | 224,5 mm (1,26×) | 259,2 mm |

Ba draw cơ sở mỗi nhân vật (một thân gồm tóc, hai mặt). `src/character/blender.ts:90` ưu tiên LOD1. Theo phép cộng hình học tại `:121` và `:160`, gồm mặt phẳng hai tam giác: tier 0 là 4 draw, 11504/11846 tam giác Em/Anh. Tier 1 và 2 khi có cả hai viền là 6 draw, 22374/23086. Đây là ngân sách nhân vật cơ sở trước thay đồ, không phải `renderer.info` toàn cảnh. Bộ test X đo riêng phần thêm tối đa 13820/14484 tam giác, 5 draw trước khi trừ phần áo gốc.

### Lệnh kiểm và log cuối

Từ gốc repo, Blender 5.1.2, Node 24.18.0, Pillow. Dùng nguồn có sẵn `assets-src/characters/{her,him}` và atlas mặt T như S7, không cài dependency. Lượt đầu dựng cả hai; sau khi nâng sợi trên đỉnh chỉ lặp các lệnh Blender xuất và chụp với đối số `him`, rồi đóng gói, kiểm và chụp game lại.

~~~powershell
$env:NODE_PATH="$(Resolve-Path ../../christmas-tree/node_modules);$env:NODE_PATH"
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$blender='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$flags=@('-b','--factory-startup','-t','5','--python-exit-code','1','-P')
New-Item -Force -ItemType Directory assets-src/S-char-body/r8,lanes/S-char-body/renders/round8
& $blender @flags tools/blender/characters/build.py -- her him
& $blender @flags lanes/S-char-body/renders7.py -- --round8
& $blender @flags lanes/S-char-body/renders7.py -- --round8 heads low
node tools/blender/characters/pack.mjs
& $blender @flags tools/blender/characters/check_motion.py
node lanes/S-char-body/verify8.mjs e09f4b9
node tools/blender/characters/verify.mjs public/characters
node lanes/T-char-face/verify.mjs public/characters
node --test src/wardrobe/wardrobe.test.mjs tools/vrm/vrm.test.mjs src/character/physics.test.mjs src/character/portrait.test.mjs src/character/walk-view.test.mjs
npm run typecheck
node --test
npx vite build
node lanes/S-char-body/walk6.mjs --round8
python -X utf8 -B lanes/S-char-body/sheets7.py --round8
~~~

Lượt cuối các lệnh trên exit 0. BVH 2940 mẫu, 161700 lượt kiểm cặp nhóm. Trích log thật:

~~~text
her full 17 clips 735 samples x 64 pairs: clear
her LOD1 17 clips 735 samples x 64 pairs: clear
him full 17 clips 735 samples x 46 pairs: clear
him LOD1 17 clips 735 samples x 46 pairs: clear
public/characters/her/her.glb -460 B delta; 73242 index slots, 48204 non-hair, 17 clips + atlas matched
public/characters/her/her_lod1.glb 1644 B delta; 28596 index slots, 21096 non-hair, 17 clips + atlas matched
public/characters/him/him.glb 4584 B delta; 63528 index slots, 36780 non-hair, 17 clips + atlas matched
public/characters/him/him_lod1.glb 2284 B delta; 29688 index slots, 19260 non-hair, 17 clips + atlas matched
her.glb sole to hair 1.700000 m, chin 1.473333 m, 7.500 heads
her_lod1.glb sole to hair 1.700000 m, chin 1.473333 m, 7.500 heads
him.glb sole to hair 1.800000 m, chin 1.560000 m, 7.500 heads
him_lod1.glb sole to hair 1.800000 m, chin 1.560000 m, 7.500 heads
him_lod1: 235992 B, 2 draws, 1948 + 9896 = 11844 tris, 70 joints, 15 keys, 17 clips
OK: 1534338 public bytes including 249582 texture bytes

Focused exit=0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7269.6053

npm run typecheck exit=0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test exit=0
ℹ tests 152
ℹ suites 0
ℹ pass 152
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7343.3352

npx vite build exit=0
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CCzagK3F.js                   738.30 kB │ gzip: 284.02 kB

✓ built in 533ms

158.0.8127.18 [ 667, 375, 1 ]
her [ 5088, 75, 2, 4444 ]
her winter none none none
her snow ice crown mist
her star gold halo none
her lantern silk muffs berry
him [ 5848, 70, 2, 4048 ]
him winter none none none
him snow ice crown mist
him star gold halo none
him lantern silk muffs berry
~~~

## Not verified / risks

Chưa đo FPS hoặc cảm ứng trên điện thoại thật. BVH kiểm các cặp trong `check_motion.py`, không kiểm mọi giao nhau giữa sợi tóc hay mọi phối hợp phụ kiện khi chuyển clip. Ảnh cận sáng dùng Eevee, không thay cho shader runtime. Các lỗi trung gian đã xử lý: tách gốc trùng của sợi mai nữ thay vì bỏ kiểm topology, đổi mô phỏng camera sau timeout thao tác chuột, giải phóng bộ đệm xem ảnh rồi xuất lại bảng bị lỗi ghi.

## Requests to coordinator

Không cần dựng lại trang phục. Nhập đồng bộ bốn GLB thân cùng nguồn và giữ mặt, khung xương, bộ cắt S7.
