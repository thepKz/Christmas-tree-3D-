# S10: Trang phục của Anh và chuyển động khi dạo làng

## Done

Nhánh `lane/s-char-body`, nền `2ec3edb`. Đọc brief, các kết quả S trước và quy ước chung. Đã mở bảng thu nhỏ toàn bộ ảnh `lanes/review/` và xem riêng `r19-s8-him.jpg`, `r25-s9-her.jpg`, `r25-s9-game-her.jpg`, `r22-ingame-667.jpg`, `r24-ingame-667.jpg`, cùng `blender-him.jpg` và `game-him.jpg` của S9.

1. `tools/blender/wardrobe/couture.py:70`, `:254`, `:304`, `:406`, `:458`: chỉnh tỷ lệ cổ ba áo lễ hội theo vai nam. Đông ấm có đinh tán, chỉ trên đế khuy sừng và đai lưng có khóa. Tuyết Tinh có hoa tuyết nổi trên nền men, Đèn Lồng có nút quả trám và hai dây võng. Đêm Sao có dây đính hạt theo nếp cape, sao treo và đá giữa tách khỏi nền vàng. Dạ đêm có khóa bạc trên đai sau. Xuất lại năm GLB và năm ảnh nhỏ. Không thay mesh thân, tóc, mặt, xương, shader hoặc clip của nhân vật.
2. `tools/blender/wardrobe/textures.py:17`, `atelier.py:101`: đã mở PNG astra-local và atlas thành phẩm. Vải Đông ấm cũ ở trên, len jacquard có viền hoa tuyết ở dưới. UV khăn choàng quanh cổ và dải sau lấy hai vùng khác nhau. `duffle.webp` 704 × 704, 110.570 byte, thay ảnh dùng cho một áo, không thêm sampler. Giữ nguyên atlas S9 của Em.
3. `src/wardrobe/rig.ts:197`, `src/wardrobe/winterMotion.ts:12`, `:27`, `:53`, `:130`: mở rộng điểm nối lò xo S9 sau mixer. Tách đáp ứng gấu, khăn, tua và lọn tóc, tóc ngắn có lò xo cứng hơn. Bước con tối đa 1/90 s. Dùng `uTime`, `uWind` và quãng di chuyển. Hoàn nguyên khi thay áo, giảm chuyển động, bước thời gian quá dài hoặc dịch chuyển đột ngột. Không sửa `src/character/animation.ts` và `blender.ts` đang được K xử lý.
4. Ngẫu nhiên trong nhóm cử chỉ hợp lệ chưa dùng: chỉnh khăn, ngắm cây, hà hơi ấm tay, nhìn người bên cạnh. Tay theo độ dài xương từng vai. Chuyển vào/ra bằng `smoothstep` 0,30 s, giữ trạng thái mạng `idle`. Không khởi động khi đang thử đồ, bay, bận tương tác hoặc clip đã nâng tay. `Idle_Cold` cũ vẫn thuộc mixer K. Không thêm hiệu ứng hạt hơi thở.

## Evidence

### Ảnh đã mở và kiểm trực tiếp

| Bảng | Đã kiểm |
|---|---|
| [15 góc Cycles](renders/round10/blender-him.jpg) | Năm bộ, hàng trước, 45°, sau. Cổ lông đã ra ngoài thân áo, chốt cánh còn nguyên. |
| [10 vùng cận 1:1](renders/round10/details.jpg) | Đường chỉ, khuy, viền len, đá men và khóa. Dây Đêm Sao đầu tiên bị vuông, đã thay bằng đường võng và xem lại riêng ảnh 768 px phía sau. |
| [15 góc trong làng](renders/round10/game-him.jpg) | Đổi áo qua tủ đồ, đối chiếu ánh sáng và mặt sau. Ở hai cột cuối clip cũ đang giơ tay, xem thêm mặt trước không bị che trong bảng Cycles. |
| [Anh nghỉ](renders/round10/game-idle-him.jpg) và [Em nghỉ](renders/round10/game-idle-her.jpg) | Mỗi vai 4 hàng, mỗi hàng 3 thời điểm. Lần đầu cả hai nhìn sang trái, ngược chỗ đứng của bạn. Đã đổi đích từ vị trí tạm ở quảng trường sang ma trận thân sau lượt hiển thị, chụp lại thấy hai vai quay về phía nhau. Giảm độ văng tóc trước khi ngẩng mặt. |
| [Từ đứng sang đi rồi dừng](renders/round10/game-walk.jpg) | Cả hai vai ở góc sau 131°, thấy rõ đầu khăn, tóc và gấu. Dùng phím W, ghi được `idle, walk, walk, idle` cho từng vai. |
| [Góc chơi mặc định](renders/round10/game-hud.jpg) | Ảnh trang nguyên HUD sau khi chọn Anh và Em. |

`game9.mjs r10` và `sequences10.mjs` chạy một Chromium headless trên `dist` bằng route nội bộ, không dev server. Cả 49 khung game đều 667 × 375, tier 1. Hai khung HUD là ảnh trang. 47 khung còn lại dùng scene, mesh, shader và renderer thật với camera QA cố định tương đối, không đi qua toàn bộ hậu kỳ; tạm ẩn người thứ hai trừ cảnh nhìn nhau. Không ép chọn cử chỉ trong game. Script theo dõi góc đầu và cao độ cổ tay, lấy thêm hai khung sau khi phát hiện cử chỉ. Ảnh thứ ba có thể đã chuyển sang tư thế khác. Đã kiểm không còn khung cũ trong lượt cuối.

Lượt cuối, thứ tự theo thời điểm phát hiện tính từ lúc bắt đầu quan sát từng vai: Em chỉnh khăn 1.656 ms, ấm tay 6.786 ms, ngắm cây 15.665 ms, nhìn Anh 26.284 ms. Anh ngắm cây 6.276 ms, nhìn Em 12.566 ms, ấm tay 21.116 ms, chỉnh khăn 27.956 ms. Khung giữa khi nhìn nhau: yaw đầu Em +0,645 rad, Anh +0,675 rad ở hai lượt đổi người chơi. Tọa độ Z của xương vạt trái Anh từ −0,11391 m đến −0,12925 m khi đi, rồi −0,11640 m sau dừng.

### Chi phí

| GLB | Tam giác | Byte |
|---|---:|---:|
| him-winter | 6.804 | 151.148 |
| him-snow | 10.424 | 221.884 |
| him-star | 11.206 | 225.500 |
| him-lantern | 11.016 | 231.092 |
| him-wool | 9.096 | 181.172 |

- Tier 0, 1, 2 dùng cùng một primitive và một draw mỗi áo, dưới 12.000 tam giác. Test với áo, cánh vàng, rose và khăn rời: tối đa 18.718 tam giác Anh, 17.688 Em ở cả hai LOD, 5 draw cho phần tủ đồ. Không tính thân và mặt. Không phát sinh draw từ chuyển động.
- WebP toàn tủ đồ kể cả thumbnail: 2.481.582 / 2.500.000 byte. 11 asset thay đổi: 1.040.418 → 1.221.186 byte (+180.768). Đã đối chiếu SHA-256 `public` với `dist`, 11/11 trùng. Tổng JS `dist/assets` 1.966.728 → 1.970.754 byte (+4.026); entry gzip 331,48 → 333,18 kB. Không cài thêm thư viện.
- `motion10.test.mjs` dùng GLTFLoader, MeshoptDecoder và mixer thật trên cả hai LOD. Test điều khiển RNG riêng để kiểm bốn lựa chọn, nửa và cuối khoảng chuyển, ngắt, khoảng cách hai tay, hướng nhìn, trọng số và reset. 24 bước ở 30 Hz, tốc độ 1,88 m/s, gió 0,4: độ lệch xương khăn, tóc, gấu tính bằng mm: Anh 33,56 / 2,90 / 23,68; Em 26,41 / 4,25 / 22,44. Đây là độ lệch local so với bind, không phải chuyển vị đầu sợi trong thế giới.

### Lệnh và đuôi log

Ảnh thô gitignored `assets-src/S-char-body/r10/jacquard.png`, sinh bằng `node tools/gen-image.mjs` với prompt len trắng xám, viền bốn hoa tuyết Fair Isle, `opaque 1024x1024`. Có thể dùng thẳng WebP đã commit. Dùng JSON trung gian S9 của Em không đổi. Nếu không có JSON này, chạy `atelier.py` với năm tên `her-*` cụ thể trước `pack.mjs --outfits`.

~~~powershell
$env:NODE_PATH="$(Resolve-Path ../../christmas-tree/node_modules);$env:NODE_PATH"
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$blender='C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
python -X utf8 tools/blender/wardrobe/textures.py duffle
& $blender -b --factory-startup --threads 6 --python-exit-code 1 -P lanes/S-char-body/plates9.py -- r10 him-winter him-snow him-star him-lantern him-wool
& $blender -b --factory-startup --threads 6 --python-exit-code 1 -P lanes/S-char-body/plates9.py -- r10 him-star
node tools/blender/wardrobe/pack.mjs --outfits
python -X utf8 lanes/S-char-body/sheets9.py r10 blender
node --test src/wardrobe/wardrobe.test.mjs src/wardrobe/flight.test.mjs lanes/S-char-body/motion10.test.mjs
npm run typecheck
node --test
npx vite build
node lanes/S-char-body/game9.mjs r10
python -X utf8 lanes/S-char-body/sheets9.py r10 game
git diff --check
~~~

~~~text
GEOMETRY him True 41 parts, closed and unique per part, 11206 tris
ITEM him-star 11206 tris
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit

Wardrobe + flight + motion exit=0
ℹ tests 30
ℹ suites 0
ℹ pass 30
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1510.8887

npm run typecheck exit=0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test exit=0
ℹ tests 299
ℹ suites 0
ℹ pass 299
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10281.0483

npx vite build exit=0
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-D96QqWWd.js                   873.43 kB │ gzip: 333.18 kB

✓ built in 843ms

158.0.8127.18 [ 667, 375, 1 ]
him-winter OK
him-snow OK
him-star OK
him-lantern OK
him-wool OK
Page errors: 0
~~~

## Not verified / risks

- Đã sửa lỗi đỉnh trùng và trục quét viền đai bị suy biến khi dựng thử. Atlas đầu vượt ngân sách 24.124 byte, đã thu nhỏ và kiểm lại. Lệnh tạo atlas ban đầu đi nhầm nhánh thiếu `wool.png` khi patch chưa áp dụng; lần chạy `duffle` cuối chỉ dùng `winter.webp` và PNG mới.
- Chưa đo FPS điện thoại vật lý hoặc thử hai phiên online. Không chứng minh hết va chạm giữa tóc, cánh và khăn trong mọi clip. Phần mới chạy qua tủ đồ trên rig Blender, không thay VRM hay nhân vật dự phòng. Khăn sau Đông ấm theo xương, khăn rời nghiêng ở cổ; khăn trước Dạ đêm vẫn theo thân. Ảnh không bao gồm thay đổi K10 chưa tích hợp.

## Requests to coordinator

Tích hợp cùng lúc năm áo, thumbnail, `duffle.webp` và hai tệp TS. Kiểm lại góc nhìn khi ghép với K10 nếu K cũng xoay đầu theo camera. Không cần sửa hợp đồng rig hay mạng.
