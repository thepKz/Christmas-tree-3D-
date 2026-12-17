# L-village-blender | Vòng 5 | 17/12/2026

## Done

Năm GLB mới trong public/models/village, mỗi phòng ba ảnh Cycles và một ảnh Chromium. **Nhánh L không sửa src.** Tại 87edcf8, src/village/rooms.ts:89 đã đổi tên house_XX thành interior_XX nhưng doors.ts:10 chỉ đăng ký 01/04/07 và rooms.ts:121 thiếu offset ảnh. [M-doors.patch](M-doors.patch) bổ sung phần còn thiếu cho M, kiểm trong bản sao riêng. Các vị trí mã dưới đây tính từ tools/blender/village/.

- winter_rooms.py:78, hiệu sách 02: sáu khoang sách, gáy nhũ, thang, ghế cửa sổ có sách mở, đèn đọc, sofa, bàn cacao và lò sưởi.
- winter_rooms.py:240, xưởng 03: bàn thợ, búa, cọ, hộp màu, tàu gỗ, búp bê. Ngựa còn một bên chưa sơn, chân rời và chốt chờ lắp.
- winter_rooms.py:340, bếp 05: hai lò vòm, kệ gia vị, nhà bánh gừng lợp dở, kẹo xoắn, túi bắt kem, bánh sao, cây cán và bột rơi cạnh bát.
- winter_rooms.py:491, phòng 06: trần dốc, ô kính trăng, dây đèn, piano 61 phím và bản nhạc. Bốn ảnh kẹp trên dây photo_ribbon_01 đến 04 (0,613 × 0,410 m) cùng photo_mantel. Khung có sẵn tranh khi chưa tải ảnh thật.
- chapel.py:161, nhà thờ 08: cửa đôi, tám băng ghế, sách, sáu ô kính nhọn và hoa hồng 12 cánh phát sáng, giá nến, bát lửa, gác hát có lan can và 22 ống đàn. Dùng thân nhà thờ 7,34 × 11,2 m, không dùng nhà gỗ 08.
- rooms.py:695, bake_rooms.py:116, pack_rooms.py:17. Hệ +Y lên, cửa +Z, sàn Y=0; spawn_in cách exit_door 1,62 m, fire_hearth, photo_* và col_*. Mỗi tệp có hai WebP: atlas 1024 và diffuse Cycles 2048 trên TEXCOORD_1 của room_gi. Kính 06/08 dùng chung atlas UV0.
- room_art.py:28. Đã sinh và mở xem bindings.png, nocturne.png và rose.png từ astra-local trước khi ghép. Dùng lại vải, vữa, sồi và tranh vòng trước. Vùng vải/gỗ 416 × 416, vùng minh họa riêng 224, 288 hoặc 304 px, WebP q12 cho năm phòng mới. PNG thô trong assets-src/L-village-blender, không commit.

## Evidence

| Phòng | Byte GLB | Byte ảnh | Tris hiện | Draw | Hộp ẩn | Ảnh gắn | Z vào / ra (m) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 02 | 651040 | 58656 | 36468 | 6 | 17 | 2 | 1,3079 / 2,9279 |
| 03 | 520868 | 55540 | 27894 | 6 | 11 | 2 | 1,2079 / 2,8279 |
| 05 | 637492 | 57356 | 35237 | 6 | 10 | 2 | 1,0561 / 2,6761 |
| 06 | 500036 | 58918 | 28786 | 7 | 11 | 5 | 0,9079 / 2,5279 |
| 08 | 666552 | 74854 | 36670 | 7 | 22 | 2 | 3,9800 / 5,6000 |

Đếm primitive và index/3 của GLB tĩnh, giống nhau ở tier 0/1/2, không cộng hộp đã ẩn, ảnh runtime, lửa động và nhân vật. Tính cả 12 tam giác/hộp vẫn dưới 60.000. Mỗi tệp dưới 1.200.000 byte. Tổng **+2.975.988 byte** tải theo phòng, public và dist khớp nhị phân 5/5. Ảnh nhúng trong 12 GLB của L tổng **2.460.180 byte** kể cả ảnh trùng. Không thêm JS vào bundle nhánh L, không thêm dependency.

### Ảnh đã xem

Đã xem bảng thu nhỏ 49 ảnh trong lanes/review, gồm [nội thất cũ](../review/r4-st-l-sheet.jpg), [làng Blender](../review/r3-village-blender.jpg), [nhà tier 1](../review/r5-tier1-houses-667.jpg) và [đi bộ](../review/r5b-walk-667.jpg). Đã duyệt 20 ảnh mới:

| Phòng | Cycles 1280 × 810, cao 1,6 m, nhập lại sau Meshopt | Chromium 1280 × 720 |
|---|---|---|
| 02 | [Kệ](renders/02-library.jpg), [ghế cửa sổ](renders/02-nook.jpg), [gáy sách](renders/02-bindings.jpg) | [Hiệu sách](renders/02-web.jpg) |
| 03 | [Xưởng](renders/03-atelier.jpg), [ngựa](renders/03-pony.jpg), [tàu](renders/03-engine.jpg) | [Xưởng](renders/03-web.jpg) |
| 05 | [Bếp](renders/05-kitchen.jpg), [nhà bánh](renders/05-icing.jpg), [hai lò](renders/05-ovens.jpg) | [Bàn bột](renders/05-web.jpg) |
| 06 | [Cửa trăng](renders/06-moon.jpg), [đàn](renders/06-score.jpg), [dây ảnh](renders/06-memories.jpg) | [Áp mái](renders/06-web.jpg) |
| 08 | [Gian giữa](renders/08-nave.jpg), [kính màu](renders/08-rose.jpg), [gác hát](renders/08-choir.jpg) | [Nhà thờ](renders/08-web.jpg) |

Sau lượt đầu: hạ chân bàn xuyên mặt 03/05, tách mắt ngựa khỏi dây cương, lấy rộng góc mái bánh. Crop vuông để trăng không bị kéo dọc, thêm điểm treo dây và tách khuông nhạc. Đổi cửa 08 thành cửa đôi, thêm xà treo đèn, cờ hai bên ô hoa hồng. Đã bake, nén và xem lại.

### Dựng và đo

Blender 5.1.2, Node 24.18.0, Python với PIL. Dùng lại nguồn vòng trước. Nếu thiếu, chạy sources.py, kiểm ảnh, textures.py và room_art.py trước. Các lệnh tương đương các lượt chạy lần lượt 02, 03, 05, 06, 08; đã chạy lại 03 05 06 và 08 sau sửa. Tái sinh ảnh có thể đổi số byte.

~~~powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
python -X utf8 -B tools/blender/village/room_art.py --miniatures
python -X utf8 -B tools/blender/village/room_art.py --atlas --miniatures
& $blender -b --factory-startup -t 8 --python-exit-code 1 -P tools/blender/village/bake_rooms.py -- 02 03 05 06 08
$env:npm_config_offline='true'
python -X utf8 -B tools/blender/village/pack_rooms.py 02 03 05 06 08
& $blender -b --factory-startup -t 8 --python-exit-code 1 -P tools/blender/village/see_rooms.py -- 02 03 05 06 08
~~~

Trích log thực. glTF Transform validate cả năm bản giải nén không lỗi hay cảnh báo. Một lượt pack 08 gặp lỗi thụt dòng lúc đổi kiểm tổng ảnh; đã sửa, kiểm cú pháp và chạy lại.

~~~text
PACKED interior_02 651040 bytes 58656 texture bytes 36468 triangles 6 draws
PACKED interior_03 520868 bytes 55540 texture bytes 27894 triangles 6 draws
PACKED interior_05 637492 bytes 57356 texture bytes 35237 triangles 6 draws
PACKED interior_06 500036 bytes 58918 texture bytes 28786 triangles 7 draws
PACKED interior_08 666552 bytes 74854 texture bytes 36670 triangles 7 draws
TEXTURES 2460180
RELOAD interior_08 36670 tris 22 boxes [(1024, 1024), (2048, 2048)] spawn -> exit clear
~~~

### Kiểm nhánh L không áp patch

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test tools/blender/village/rooms.test.mjs src/village/doors.test.mjs
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0

$env:NODE_PATH="$env:LOCALAPPDATA\npm-cache\_npx\425967af1abfabd4\node_modules;$env:NODE_PATH"
node --test $(git ls-files '*.test.mjs')
ℹ tests 126
ℹ suites 0
ℹ pass 126
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7649.0299

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DM4SGZii.js                   705.87 kB │ gzip: 272.93 kB

✓ built in 615ms
~~~

Tất cả lệnh kiểm cuối exit 0. Lượt đầu thiếu sharp ở tools/vrm/codec.mjs; dùng NODE_PATH tạm trỏ cache CLI có sharp 0.35.6 rồi chạy lại 19 tệp, không cài lên node_modules. rooms.test.mjs:12 kiểm tám GLB bằng Three và Meshopt thật, thay giải mã pixel bằng Texture trong Node, kiểm hình riêng ở Blender và Chromium.

### Kiểm tích hợp với M

Điểm tiếp cận 03 bị collider đẩy 0,084 m khi thử cách ngưỡng 1,35 m với bán kính 0,32 m. Đã dời ngưỡng riêng từ +0,09 thành +0,22 m trong patch, giữ nguyên collider. Với 08 dùng ID house_08 trên site church ở Z=-38, lệch X=-1,4444 m do tháp chuông. Bổ sung offset ảnh cho năm phòng mới, giữ nguyên ba phòng cũ.

Đã kiểm git apply --check trên nhánh L và git apply --reverse --check trên bản sao. Bản sao thử đầu thiếu server/social-rules.ts, đã bổ sung từ HEAD trước khi kiểm lại. Cách tái hiện ở thư mục tạm mới, không cần dev server:

~~~powershell
git apply --check lanes/L-village-blender/M-doors.patch
$copy='assets-src/L-village-blender/check'
New-Item -ItemType Directory -Path $copy
git archive --format=tar -o assets-src/L-village-blender/check.tar 87edcf8 src server/social-rules.ts tsconfig.json package.json index.html vite.config.ts
tar -xf assets-src/L-village-blender/check.tar -C $copy
git apply --directory=$copy lanes/L-village-blender/M-doors.patch
node node_modules/typescript/bin/tsc -p $copy --noEmit
node --test "$copy/src/village/doors.test.mjs"
node --input-type=module -e "import {build} from 'vite';import path from 'node:path'; await build({root:'$copy/',publicDir:path.resolve('public'),build:{copyPublicDir:false}})"
$env:PW_EXE="$env:LOCALAPPDATA\ms-playwright\chromium_headless_shell-1254\chrome-headless-shell-win64\chrome-headless-shell.exe"
node lanes/L-village-blender/verify5.cjs "$copy/dist"
~~~

Typecheck bản sao exit 0, test cửa 9/9 (tier 0, 1, 2), Vite built in 7.56s. Một Chromium headless, chặn mạng ngoài và service worker, phục vụ bản build cách ly và public cục bộ. Dùng ?debug=1&tier=2 đặt chân ngoài ngưỡng, E vào, xoay chuột, W tới cửa, E ra. Riêng góc trăng lùi 0,58 m về phía cửa rồi đặt lại spawn trước khi đi ra. Đợt đầu so trạng thái quá sớm khi vừa vào chế độ đi bộ, kiểm phục hồi không đạt. Đã lấy mốc ngay tại mỗi cửa trước E, so từng tham chiếu và groundHeight. Kiểm 5 GET HTTP 200 đúng byte, khoảng cách spawn 0 m, 13 memory-print, đúng cặp sự kiện và 350 collider trả về đúng thứ tự.

~~~text
Chromium 158.0.8127.18 1280 720
Porch 02
interior_02 {"yaw":1.5707963267948963,"status":200,"bytes":651040,"mount":"spawn","distance":0,"boxes":17,"prints":2}
Back 02 {"restored":true,"events":["world:enterhouse_02","world:exithouse_02"],"visible":true,"terrainReset":true,"before":350,"after":350,"firstMismatch":-1}
Porch 03
interior_03 {"yaw":1.5707963267948963,"status":200,"bytes":520868,"mount":"spawn","distance":0,"boxes":11,"prints":2}
Back 03 {"restored":true,"events":["world:enterhouse_03","world:exithouse_03"],"visible":true,"terrainReset":true,"before":350,"after":350,"firstMismatch":-1}
Porch 05
interior_05 {"yaw":3.141592653589793,"status":200,"bytes":637492,"mount":"spawn","distance":0,"boxes":10,"prints":2}
Back 05 {"restored":true,"events":["world:enterhouse_05","world:exithouse_05"],"visible":true,"terrainReset":true,"before":350,"after":350,"firstMismatch":-1}
Porch 06
interior_06 {"yaw":3.141592653589793,"status":200,"bytes":500036,"mount":"spawn","distance":0,"boxes":11,"prints":5}
Back 06 {"restored":true,"events":["world:enterhouse_06","world:exithouse_06"],"visible":true,"terrainReset":true,"before":350,"after":350,"firstMismatch":-1}
Porch 08
interior_08 {"yaw":-3.141592653589793,"status":200,"bytes":666552,"mount":"spawn","distance":0,"boxes":22,"prints":2}
Back 08 {"restored":true,"events":["world:enterhouse_08","world:exithouse_08"],"visible":true,"terrainReset":true,"before":350,"after":350,"firstMismatch":-1}
~~~

## Not verified / risks

Một lượt đủ năm phòng nhưng assertion console thất bại do 12 cảnh báo GL_INVALID_VALUE: glGetProgramiv: Program object expected. Hiện tượng tương tự trong lanes/Y-santa/result2.md:109. Đã đánh dấu giai đoạn, đợi uReveal > 0,99 rồi kiểm lại, không lọc cảnh báo. Lượt cuối exit 0; chưa kết luận nguyên nhân hay coi lỗi này là đã sửa.

Chưa kiểm điện thoại thật, FPS, mạng chậm, đồng bộ hai người hoặc đi bộ liên tục từ quảng trường. Cycles dùng đèn hỗ trợ; ảnh game không chỉnh pixel. Blender cảnh báo API use_nodes sẽ đổi ở Blender 6. Build chưa áp patch vẫn chỉ cho vào ba cửa cũ.

## Requests to coordinator

Lane M hoặc điều phối viên áp [bản vá](M-doors.patch) trong phạm vi sở hữu của M. Nếu HEAD đích đã thay đổi, đối chiếu dịch tâm nhà thờ, ngưỡng 03 và offset ảnh. Chạy lại verify5.cjs trên dist sau khi ghép.
