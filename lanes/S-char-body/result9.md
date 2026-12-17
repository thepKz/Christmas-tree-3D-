# S-char-body | Vòng 9: trang phục Anh và Em

Nhánh `lane/s-char-body`, nền `5ad5ae8`. Đủ 5 bộ mỗi người, giữ nguyên thân 1,70 m và 1,80 m, mặt T, tóc S8, rig và 17 clip. Không đổi giao diện, hợp đồng phòng hoặc tệp nhân vật gốc.

## Done

- `tools/blender/wardrobe/couture.py:70`: Đêm Sao có hai lớp viền theo điểm trên tà, hai mặt cùng pha gấp, cạnh nối bằng dải quad thay vì mặt lớn bắc ngang gấu, ngôi sao đính theo nếp. Trộn trọng số hai xương đuôi ở giữa. Tại :168 gắn khóa cánh hình lông vũ trên lưng, :191 đi đường may theo từng vòng áo, :216 khuy tráng men, sườn đèn và nút tua. Đông ấm có khuy sao và đường chần. Dạ đêm có lỗ cúc sừng, viền gấu theo chân. Đèn Lồng có đinh tán và quai nối thân đèn với đai.
- `tools/blender/wardrobe/textures.py:17` và `atelier.py:103`: đã mở hai ảnh astra-local mới (nhung xám, lông trắng), kiểm ba atlas sau ghép. Nền họa tiết X, dải nhung may chỉ đôi và lông dùng chung một WebP 1024² mỗi kiểu lễ hội, không thêm sampler. Tuyết Tinh và Đèn Lồng có cổ lông nổi. Giữ sợi len và dạ xương cá cũ, chỉnh tỉ lệ UV Đông ấm. Xuất lại 10 thumbnail từ Cycles.
- `atelier.py:135`, `pack.mjs:46`: bake lại cuts cho 73.242 / 28.596 index Em, 63.528 / 29.688 Anh, có cả bareCuts Em. Cờ `--outfits` chỉ đóng gói 10 áo. Mỗi GLB có wingDepth theo độ dày áo, mũ trùm hoặc cape.
- `src/wardrobe/rig.ts:86` và :228: lò xo tịnh tiến hai ngọn coat_tail theo tốc độ và uWind, giữ nguyên kênh xoay của clip. Trả vị trí nghỉ khi tháo, giảm chuyển động, nhảy vị trí hoặc frame quá dài. Dùng mốc cũ nếu thiếu dữ liệu hoặc dùng fallback. `src/wardrobe/wardrobe.test.mjs:140` kiểm trọng số, hồi vị và hai chốt với đủ 10 áo × 3 loại cánh × 60 frame, gồm mở/gập, nghiêng và vỗ. Cập nhật giá trị mong đợi riêng Dạ đêm từ −95 sang −161 mm, giữ sai số 1e-6 m.

## Evidence

### Các ảnh đã mở

Đã xem toàn bộ ảnh trong `lanes/review/` qua bảng thu nhỏ, mở lớn [tủ đồ](../review/r8-wardrobe-667.jpg), [các bộ cũ](../review/r8-x-wardrobe.jpg), [khoảng chơi](../review/r22-ingame-667.jpg), [bay và cõng](../review/r22-x4-q9.jpg); đối chiếu thêm [rập X](../X-wardrobe/renders/outfits.jpg).

| Nguồn | Em | Anh |
|---|---|---|
| Blender 5.1.2, Cycles, áo tách khỏi tóc và thân | [15 góc](renders/round9/blender-her.jpg) | [15 góc](renders/round9/blender-him.jpg) |
| Game, ngang 667×375, tier 1 | [15 góc](renders/round9/game-her.jpg) | [15 góc](renders/round9/game-him.jpg) |

Mỗi bảng có 5 cột, Đông ấm bên trái. Hàng trước, 45°, lưng. Đã xem từng bảng và kiểm lại:

- [Cận gốc 1:1](renders/round9/details.jpg): rõ khuy, lông, chỉ và vân dạ. Ảnh đầu có dây đèn nam hở khỏi đai ở 45°, đã đặt lại chân, thêm đinh và xem lại cả hai bộ. Đã bỏ đường thẳng cắt qua đáy cape và thay hai khoen tròn rời bằng một khóa sao.
- [10 ảnh mở cánh](renders/round9/game-wing.jpg): Lông vũ, Băng ngọc và Dải sáng. Tóc dài Em che một phần khóa, cánh đi ra hai phía. Đã nới khung riêng để giữ đầu cánh. [10 ảnh UI](renders/round9/game-ui.jpg): thấy thẻ đang chọn, mẫu mặc và nút Mặc ngay.
- `game9.mjs` chạy một Chromium headless trên bản dist, phục vụ qua route nội bộ, không dev server. Vào Dạo làng, mở menu di động, chạm chọn trang phục và cánh. UI là ảnh chụp trang. Các góc trong làng và cánh dùng scene, renderer, mesh và shader đang chạy với camera QA cố định, tạm ẩn người thứ hai lúc render vì che góc 45°, rồi khôi phục. Không phải ảnh camera chơi mặc định hay kết quả full postprocessing. `sheets9.py:17` kiểm từng khung game đúng 667×375 trước ghép.

### Chi phí và chỉ mục

| public/wardrobe | Tam giác | Byte | Z chốt so với upperChest (mm) |
|---|---:|---:|---:|
| her-winter.glb | 6472 | 143804 | -159 |
| her-snow.glb | 9212 | 189324 | -154 |
| her-star.glb | 10176 | 200496 | -194 |
| her-lantern.glb | 10040 | 207500 | -145 |
| her-wool.glb | 8448 | 167216 | -161 |
| him-winter.glb | 5704 | 126492 | -213 |
| him-snow.glb | 9728 | 202744 | -154 |
| him-star.glb | 10692 | 213848 | -194 |
| him-lantern.glb | 10556 | 220404 | -145 |
| him-wool.glb | 8912 | 177364 | -161 |

- 10 GLB: 1.849.192 B (+358.436 B). Mỗi áo một primitive, một draw, dưới 12.000 tam giác ở cả ba tier. Khi thay khăn, cắt phần khăn tích hợp. Tổ hợp test áo + đôi cánh vàng + rose + khăn rời: tối đa 17.688 tam giác Em, 18.204 Anh ở cả hai LOD, 5 draw cho phần tủ đồ, chưa tính thân và mặt. Đây là phép cộng hình học, không phải FPS.
- Toàn bộ WebP tủ đồ kể cả thumbnail: 2.370.758 / 2.500.000 B. Tổng 23 asset thay đổi 2.770.714 → 3.166.992 B (+396.278 B), đối chiếu từng byte với dist: 23/23 khớp. Vite build trong bộ nhớ, chỉ thay nội dung rig.ts bằng bản nền để so: JS 1.921.122 → 1.921.823 B (+701 B); entry nén bằng Node gzipSync tăng 274 B. Không thêm dependency.

### Lệnh và đuôi log thực

Hai nguồn gốc `assets-src/S-char-body/r9/{velvet,ermine}.png` sinh qua `node tools/gen-image.mjs`, opaque 1024x1024. Khi thiếu PNG gốc của X, dùng bản WebP của snow, star, lantern từ nền 5ad5ae8 trong cùng thư mục r9, không dùng atlas S9 làm đầu vào lần hai. Ảnh thô và JSON trung gian được gitignore. Với asset WebP đã commit có thể bỏ bước trim và dựng thẳng bằng plates9.

~~~powershell
$env:NODE_PATH="$(Resolve-Path ../../christmas-tree/node_modules);$env:NODE_PATH"
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$blender='C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
python -X utf8 tools/blender/wardrobe/textures.py trim
& $blender -b --factory-startup --threads 6 --python-exit-code 1 -P lanes/S-char-body/plates9.py
& $blender -b --factory-startup --threads 6 --python-exit-code 1 -P lanes/S-char-body/plates9.py -- her-lantern him-lantern
node tools/blender/wardrobe/pack.mjs --outfits
python -X utf8 lanes/S-char-body/sheets9.py blender
node --test src/wardrobe/wardrobe.test.mjs src/wardrobe/flight.test.mjs
npm run typecheck
node --test
npx vite build
node lanes/S-char-body/game9.mjs
python -X utf8 lanes/S-char-body/sheets9.py game
git diff --check
~~~

~~~text
Blender exit=0
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)

Blender quit

Wardrobe + flight exit=0
ℹ tests 22
ℹ suites 0
ℹ pass 22
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1473.6205

npm run typecheck exit=0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test exit=0
ℹ tests 254
ℹ suites 0
ℹ pass 254
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11527.8931

npx vite build exit=0
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BCRWr_1_.js                   824.49 kB │ gzip: 315.16 kB

✓ built in 574ms

Chromium exit=0
158.0.8127.18 [ 667, 375, 1 ]
her-winter gold OK
her-snow ice OK
her-star gold OK
her-lantern silk OK
her-wool ice OK
him-winter gold OK
him-snow ice OK
him-star gold OK
him-lantern silk OK
him-wool ice OK
Page errors: 0
~~~

## Not verified / risks

- Suite đầu thiếu sharp trong node_modules của lane. Dùng NODE_PATH của checkout chính có đúng sharp 0.35.6 và glTF Transform 4.5.1, không sửa lockfile, node_modules hoặc test VRM. Đã sửa trục quét viền và weight trên phần piping dạ sau lỗi Blender và test. Lượt QA cũ chạm nút bị menu che, nay mở menu trước.
- Chưa đo FPS trên điện thoại vật lý, chưa xác nhận mọi va chạm tóc, phụ kiện hoặc vạt áo giữa các khung chuyển clip. Test chốt không thay cho mô phỏng va chạm toàn bộ vải.

## Requests to coordinator

Tích hợp GLB, ba atlas lễ hội, thumbnail và rig.ts cùng phiên bản. Không cần thay thân, tóc hay mặt. Không merge hoặc push từ lane này.
