# L-village-blender | Vòng 6 | 17/12/2026

## Done

Tám GLB trong public/models/village, dựng bằng Blender 5.1.2 headless. Mã nguồn bpy nằm trong tools/blender/village. Không sửa src, vật thể ngoài trời, logic tương tác, thư viện hay giao diện của lane khác.

- rooms.py:695 gọi keepsakes.py:342 sau khi bố trí nội thất. Giữ cây thông, ảnh, lửa, cửa và collider. Giảm đèn nền từ 74 xuống 39 W, thêm vùng sáng cục bộ. Lửa ở lò, lò bánh 05 hoặc bát lửa 08 dùng fire_hearth của M, không tạo đồng hồ mới. Đèn, nến và ánh hắt xanh từ ô kính đi vào bake.
- keepsakes.py:11, :34, :54, :81, :98 dựng băng, tuyết, khung, nến, chăn rủ liên tục qua cạnh ghế, tua viền, sách mạ gáy và đèn vòng. 01/03/04/07 thêm phố ở ô ghế, giữ ô còn lại thông ra cảnh của M. 02/05/06 thêm cửa bên. 08 có hai ô hai bên cửa chính, không thay kính màu. Phố này là tranh tĩnh có nhiều lớp hình học, không phải camera trực tiếp.
- room_art.py:48 và :88, room_tiles.py:1, winter_rooms.py:19, bake_rooms.py:45 và :173. Dùng astra-local cho phố tuyết và len Fair Isle; đã mở cả hai trước khi ghép. Atlas 1024 dùng chung cho vật liệu, phố và đèn. Giữ kênh UV2 cho diffuse Cycles 2048. pack_rooms.py:17 nén Meshopt, WebP q24. rooms.test.mjs:65 kiểm vùng UV đèn, cửa và chăn trong bản đã nén.

## Evidence

Đã xem bảng ảnh trong lanes/review, soi riêng [phòng vòng 5](../review/r11-l5-rooms.jpg), [dây ảnh áp mái](../review/r15-f3-attic.jpg) và [cửa 667](../review/r16-door-chip-667.jpg). Đối chiếu với 23 góc Cycles cũ. Đã mở và kiểm 24 ảnh Cycles mới ở cao độ 1,6 m từ GLB giải nén và 8 ảnh Chromium không chỉnh pixel. Ví dụ: ở 02 mèo không nằm dưới cần di chuyển; 05 có phố và nến ở mảng tường trống. Khe ván 4 mm thành vệt chấm ở 667 px nên đã ghép sát mép, bake và kiểm lại. 06 bản đầu dây ảnh che hộp nhạc; đã dời hộp lên kệ riêng phía trái đàn, mở lại ảnh với cả dây và máy chiếu.

| Nhà | Chi tiết | Cycles 1280 × 810 | Game 667 × 375 |
|---|---|---|---|
| 01 | Đèn lục giác và quà trên lò, vòng nến trên bàn cacao | [home](renders/r6/01-home.jpg), [lantern](renders/r6/01-lantern.jpg), [street](renders/r6/01-street.jpg) | [web](renders/r6/01-web.jpg) |
| 02 | Mèo mướp ngủ trên chăn, bàn đọc và cửa sổ cạnh thang | [library](renders/r6/02-library.jpg), [reader](renders/r6/02-reader.jpg), [street](renders/r6/02-street.jpg) | [web](renders/r6/02-web.jpg) |
| 03 | Gấu khâu chân ở bàn thợ, cạnh sổ lắp đồ chơi | [atelier](renders/r6/03-atelier.jpg), [bear](renders/r6/03-bear.jpg), [street](renders/r6/03-street.jpg) | [web](renders/r6/03-web.jpg) |
| 04 | Ấm ngọc vòi cong, tách, đĩa và đèn treo trên quầy | [cafe](renders/r6/04-cafe.jpg), [street](renders/r6/04-street.jpg), [tea](renders/r6/04-tea.jpg) | [web](renders/r6/04-web.jpg) |
| 05 | Công thức đang mở, đèn, quà và tất treo dưới kệ | [kitchen](renders/r6/05-kitchen.jpg), [recipes](renders/r6/05-recipes.jpg), [street](renders/r6/05-street.jpg) | [web](renders/r6/05-web.jpg) |
| 06 | Hộp nhạc thiên nga có chìa lên dây, kệ riêng bên trái đàn | [moon](renders/r6/06-moon.jpg), [music](renders/r6/06-music.jpg), [street](renders/r6/06-street.jpg) | [web](renders/r6/06-web.jpg) |
| 07 | Đôi chim nơ đỏ và mũ lễ phục cạnh nến | [couple](renders/r6/07-couple.jpg), [pair](renders/r6/07-pair.jpg), [street](renders/r6/07-street.jpg) | [web](renders/r6/07-web.jpg) |
| 08 | Thánh ca mở, chăn trên băng ghế, quà hai bên và tất trên gác hát | [nave](renders/r6/08-nave.jpg), [street](renders/r6/08-street.jpg), [vespers](renders/r6/08-vespers.jpg) | [web](renders/r6/08-web.jpg) |

### Dựng lại và đo

Dùng lại ảnh nguồn cũ ở assets-src/L-village-blender. Nếu thiếu, tạo bằng sources.py, room_art.py và room_art.py --miniatures trước. Đã dùng tools/gen-image.mjs trực tiếp; lệnh --winter dưới đây lưu lại cùng prompt và kích thước. Không commit PNG thô hoặc .env. Hai nhóm 01 02 03 04 và 05 06 07 08 chạy riêng. Sau sửa kệ, chạy lại 06 và góc máy 08. Các lệnh tương đương từ gốc repo:

~~~powershell
$exe='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$env:npm_config_offline='true'
python -X utf8 -B tools/blender/village/room_art.py --winter
python -X utf8 -B tools/blender/village/room_art.py --atlas
& $exe -b --factory-startup -t 6 --python-exit-code 1 -P tools/blender/village/bake_rooms.py -- 01 02 03 04 05 06 07 08
python -X utf8 -B tools/blender/village/pack_rooms.py 01 02 03 04 05 06 07 08
& $exe -b --factory-startup -t 6 --python-exit-code 1 -P tools/blender/village/see_rooms.py -- 01 02 03 04 05 06 07 08
~~~

Trích log cuối theo từng phòng. Số lượt vẽ và tam giác GLB hiện, cùng một bộ cho tier 0/1/2, không tính collider ẩn, nhân vật, ảnh và hiệu ứng động. GLB thấp hơn giới hạn 2 MB với 01/04/07 và 1,2 MB với các phòng còn lại; kể cả hộp ẩn vẫn dưới 60.000 tam giác mỗi phòng. glTF Transform validate 8/8 bản giải nén không lỗi, không cảnh báo, có thông tin UV không dùng trên cube collider.

~~~text
PACKED interior_01 793412 bytes 137450 texture bytes 40134 triangles 6 draws
PACKED interior_02 821576 bytes 145670 texture bytes 41520 triangles 6 draws
PACKED interior_03 715364 bytes 138416 texture bytes 34750 triangles 6 draws
PACKED interior_04 934568 bytes 134724 texture bytes 50536 triangles 6 draws
PACKED interior_05 837208 bytes 141452 texture bytes 42373 triangles 6 draws
PACKED interior_06 700440 bytes 144144 texture bytes 36346 triangles 7 draws
PACKED interior_07 818336 bytes 131730 texture bytes 42604 triangles 6 draws
PACKED interior_08 921200 bytes 171814 texture bytes 47012 triangles 7 draws
TEXTURES 2356216
~~~

Tổng texture mọi GLB lane L 2.356.216/2.500.000 byte. Tám nội thất từ 5.768.420 lên 6.542.104 byte (+773.684 so với bbaa591), tải theo cửa. SHA-256 các bản dist khớp public 8/8. Không có thay đổi mã JS/CSS chạy trên web.

### Kiểm thử

~~~powershell
node --test tools/blender/village/rooms.test.mjs src/village/doors.test.mjs
npm run typecheck
$env:NODE_PATH="$env:LOCALAPPDATA/npm-cache/_npx/425967af1abfabd4/node_modules"
$tests=git ls-files '*.test.mjs'
node --test --test-concurrency=3 $tests
npx vite build
$env:PW_EXE="$env:LOCALAPPDATA/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe"
node lanes/L-village-blender/verify6.cjs dist
~~~

Log test tập trung, typecheck, bộ test và build (exit 0). Lần đầu toàn repo thiếu sharp ở tools/vrm/codec.mjs. NODE_PATH chỉ cho phiên kiểm, trỏ tới bộ đã có sharp 0.35.6 và glTF Transform trong cache, không npm ci hay sửa node_modules.

~~~text
ℹ tests 21
ℹ suites 0
ℹ pass 21
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3644.4498

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

ℹ tests 271
ℹ suites 0
ℹ pass 271
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 19620.8871

dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-Bcdv-SVk.js                   853.25 kB │ gzip: 325.21 kB

✓ built in 897ms
~~~

### Tám lần vào, tám lần ra

verify6.cjs dùng một Chromium headless, Playwright chặn mạng ngoài và service worker, phục vụ dist qua route nội bộ không dev server. Tier 1, viewport cảm ứng, debug đặt người chơi ngoài ngưỡng, chạm chip thật, kiểm HTTP 200 và byte đúng, điểm sinh, ảnh, quay bằng chuột, đo min/max cường độ đèn lửa trong 12 khung, chụp ảnh, dùng W tới cửa rồi chạm ra. So từng tham chiếu collider theo thứ tự và groundHeight. Trích stdout:

~~~text
Chromium 158.0.8127.18 667 375
interior_01 {"yaw":-1.2246467991473532e-16,"status":200,"bytes":793412,"mount":"spawn","distance":0,"boxes":13,"prints":2}
Fire 01 [ 1.163795493413428, 1.3802090047028517 ]
Back 01 {"restored":true,"events":["world:enterhouse_01","world:exithouse_01"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
interior_02 {"yaw":1.5707963267948963,"status":200,"bytes":821576,"mount":"spawn","distance":0,"boxes":17,"prints":2}
Fire 02 [ 1.0628938724867583, 1.2539354310599986 ]
Back 02 {"restored":true,"events":["world:enterhouse_02","world:exithouse_02"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
interior_03 {"yaw":1.5707963267948963,"status":200,"bytes":715364,"mount":"spawn","distance":0,"boxes":11,"prints":2}
Fire 03 [ 1.202612415200977, 1.3571192845245927 ]
Back 03 {"restored":true,"events":["world:enterhouse_03","world:exithouse_03"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
interior_04 {"yaw":1.5707963267948963,"status":200,"bytes":934568,"mount":"spawn","distance":0,"boxes":14,"prints":2}
Fire 04 [ 1.2020012771089446, 1.2268583878191994 ]
Back 04 {"restored":true,"events":["world:enterhouse_04","world:exithouse_04"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
interior_05 {"yaw":3.141592653589793,"status":200,"bytes":837208,"mount":"spawn","distance":0,"boxes":10,"prints":2}
Fire 05 [ 1.0689959849284605, 1.2239508014589866 ]
Back 05 {"restored":true,"events":["world:enterhouse_05","world:exithouse_05"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
interior_06 {"yaw":3.141592653589793,"status":200,"bytes":700440,"mount":"spawn","distance":0,"boxes":11,"prints":5}
Fire 06 [ 1.2382310829658265, 1.2780570497116492 ]
Back 06 {"restored":true,"events":["world:enterhouse_06","world:exithouse_06"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
interior_07 {"yaw":3.141592653589793,"status":200,"bytes":818336,"mount":"spawn","distance":0,"boxes":13,"prints":2}
Fire 07 [ 1.2708518503688477, 1.3934473128986535 ]
Back 07 {"restored":true,"events":["world:enterhouse_07","world:exithouse_07"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
interior_08 {"yaw":-3.141592653589793,"status":200,"bytes":921200,"mount":"spawn","distance":0,"boxes":22,"prints":2}
Fire 08 [ 1.3088476139897502, 1.4223339398891777 ]
Back 08 {"restored":true,"events":["world:enterhouse_08","world:exithouse_08"],"visible":true,"terrainReset":true,"before":355,"after":355,"firstMismatch":-1}
Verified 8 rooms
~~~

## Not verified / risks

- Chưa đo FPS hay bộ nhớ trên điện thoại thật, mạng chậm, hai người đồng thời, đi bộ từ tâm quảng trường. Ảnh Blender có đèn hỗ trợ. Hộp nhạc và thú là đồ trang trí tĩnh, không thêm âm thanh hoặc thao tác mới. PNG tái sinh có thể khác. Blender báo use_nodes sẽ đổi ở phiên bản 6.
- Ở lần thử, hộp thoại toàn màn che nút đi bộ; bài kiểm đã chạm bỏ qua. Một lượt thử build sớm còn chứa bản 05 cũ, assertion byte đã bắt được. Một lượt có GL_INVALID_VALUE lúc khởi động trước cửa đầu tiên; không tái hiện trong lượt cuối, không coi là đã sửa lỗi chung. Đo quá sớm có 343 collider, khi ra 355; bài kiểm cuối đợi đủ 355 ở fixture tier 1 trước khi lấy mốc, không nới so sánh. Không chứng minh trường hợp vào ngay trong khi tài nguyên ngoài trời còn tải.

## Requests to coordinator

Không cần đổi contract. Nếu bố cục ngoài trời đổi, cập nhật mốc fixture và tọa độ tiếp cận trong verify6.cjs. Nên kiểm tải lần đầu trên máy thật ở lane thiết bị.
