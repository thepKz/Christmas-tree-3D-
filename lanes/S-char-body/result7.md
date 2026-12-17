# Lane S-char-body | Vòng 7

## Done

**Anh 1,80 m, Em 1,70 m, cả hai 7,500 đầu.** Đo trên GLB đã giải mã, từ đế giày đến đỉnh tóc, bỏ mũ. Không scale đồng loạt hoặc can thiệp camera để đạt chiều cao. Cả hai LOD đạt. Đã ghép T4 `5a3fb01` và K7 `1fdc955` vào `lane/s-char-body`.

- `tools/blender/characters/rig.py:12`: tách cao độ gối, hông, vai và cằm, chỉnh tay và trục mắt. Giữ tên và thứ tự xương của GLB S6. Bốn xương tóc mai nay có trong cả hai skeleton.json, mặt, thân và áo; bỏ danh sách ghép riêng trong pack. Cả bộ phải xuất cùng rest pose.
- `tailor.py:98` và `:150`: siết eo nữ, mở vai nam và chuyển trọng số vạt bên. `motion.py:98` và `:143`: tính lại tiếp đất theo đế đã xoay, sửa trục tà áo khi ngồi. Giữ 17 clip, 4 morph vai/gối, lấy mẫu 24 fps. Điều khiển dịch chuyển vẫn ở game.
- `locks.py:68` và `:225`: thu đỉnh tóc theo từng đầu và mức lưới. Thay bím bằng lọn thẳng tách ngọn, vẫn dùng chuỗi braid_right, giữ kẹp hồng. Đã xử lý chân tóc trùng đỉnh bị chặn khi dựng thử. `rig.py:101` và `studio.py:115`: giữ vùng mắt, môi và cằm của T4, điều chỉnh đỉnh sọ và chân cổ cho mọi shape key. Xuất lại bốn GLB mặt bằng atlas look và SDF T4, không lấy GLB theo bind cũ của T. Dùng lại các texture astra-local đã có của S và lớp veil mới từ T4, không tạo thêm bản sao hay sampler.
- `tools/blender/wardrobe/atelier.py` là điểm chạy `couture.py`. Đã xuất lại 8 áo với cuts cho 2 LOD, cả bareCuts khi tháo mũ của Em. Số index thân Em 73242/28596, Anh 63528/29688. `regalia.py:52` và `:105`: kéo gốc cánh về lưng, thu trục, chỉnh vị trí tương đối của khăn, vương miện, hào quang và bịt tai. Đóng gói đủ 16 GLB của X.
- Theo [NOTE-K7](NOTE-K7.md), so `src/character/mtoon.ts:63` với [báo cáo K7](../K-character/result7.md). Tái hiện đúng ba tier dùng FacePaint của Em trả [0.779, 0.626, 0.633] thay cho [0.815, 0.521, 0.646]. Chỉ cập nhật giá trị mong đợi ở `tools/vrm/vrm.test.mjs:170`, giữ deepStrictEqual và toàn bộ kiểm tra texture vẽ riêng. Không nới kiểm tra wardrobe, VRM hay bind.

## Evidence

### Ảnh đã mở và kiểm

Đã xem bảng ảnh trong `lanes/review/`, soi riêng ref-her, ref-him, r8-wardrobe-667, r9-s-look, r9-t3-comparison, r9-q7-wheel-667 và r10-k7-compare trên main. Đối chiếu thêm [ảnh K7 của T4](../T-char-face/renders/round4/close0-667.webp). Ảnh tham chiếu chỉ có chân dung, không có mẫu toàn thân.

- [Thước cao 1 m](renders/round7/height.jpg): chiếu trực giao 2.000 px/2 m cùng mặt đất, mũ ẩn. Biên alpha trên/dưới trước ghép là 249/1951 px và 149/1951 px, lệch mỗi biên 1 px do khử răng cưa. Đo hình học độc lập ở `verify.mjs:108`, không suy số đo từ nhãn.
- [Em](renders/round7/her-compare.jpg) và [Anh](renders/round7/him-compare.jpg): ảnh gốc, chân dung mới, toàn thân trước và nghiêng. [Cận 0°, 30°, 90°](renders/round7/portraits.jpg): xem mái thẳng, nốt ruồi, đường cổ, bóng dưới hàm và tóc nam khi bỏ mũ. Mái che một mắt Em có chủ ý.
- [16 tư thế](renders/round7/motion.jpg): bản nháp từng có bóng viền mặt đứng yên khi ngồi và chạy, vạt áo bị gấp đột ngột ở đùi khi ngồi. Đã gắn hull xem thử vào rig, sửa trục và chuyển tiếp vạt, xem lại. Đây là ảnh nguồn Eevee, không phải postprocessing của game.
- [Đi bộ Em](renders/round7/her-667.jpg), [đổi sang Anh](renders/round7/him-667.jpg): một Chromium headless, viewport 667×375, DPR 2, tier 1. Phục vụ dist bằng route nội bộ, không dev server. Từ màn mở thư vào Dạo làng, giữ W tới trạng thái walk và di chuyển trên 42 cm, chụp theo pixel CSS. [Tủ đồ](renders/round7/wardrobe.jpg) là crop từ tám ảnh giao diện thật. Đã thử cả hai người với Đông ấm, Tuyết Tinh, Đêm Sao, Đèn Lồng, đủ ba loại cánh và năm phụ kiện. Không có pageerror.

### Dựng lại từ thư mục gốc

Blender 5.1.2, Python có Pillow, Node 24.18.0. Dùng lại paint.png, paint.webp và mask/ramp tại assets-src/characters/{her,him}/; atlas T4 lấy từ assets-src/T-char-face/look/{her,him}.png của worktree T cùng SDF đã commit. Nếu thiếu nguồn, xem quy trình tạo lại trong result6.md và T-char-face/result4.md. Dữ liệu trung gian ngoài Git.

~~~powershell
$env:NODE_PATH="$(Resolve-Path ../../christmas-tree/node_modules);$env:NODE_PATH"
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$blender='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$flags=@('-b','--factory-startup','-t','5','--python-exit-code','1','-P')
New-Item -Force -ItemType Directory assets-src/X-wardrobe,assets-src/S-char-body/r7,lanes/S-char-body/renders/round7
python -B tools/blender/characters/rig.py
& $blender @flags tools/blender/characters/build.py -- her him faces
node tools/blender/characters/pack.mjs
& $blender @flags tools/blender/wardrobe/atelier.py
node tools/blender/wardrobe/pack.mjs
& $blender @flags tools/blender/characters/check_motion.py
& $blender @flags lanes/S-char-body/renders7.py
node tools/blender/characters/verify.mjs public/characters
node lanes/T-char-face/verify.mjs public/characters
node --test src/wardrobe/wardrobe.test.mjs tools/vrm/vrm.test.mjs src/character/physics.test.mjs src/character/portrait.test.mjs src/character/walk-view.test.mjs
npm run typecheck
node --test
npx vite build
node lanes/S-char-body/walk6.mjs --round7
python -X utf8 -B lanes/S-char-body/sheets7.py
~~~

Lượt cuối sau khi ghép T4 chỉ lặp riêng phần xuất mặt bằng Blender --python-expr `import sys;sys.path.insert(0,'tools/blender/characters');sys.dont_write_bytecode=True;from build import Tailor,portrait;[portrait(Tailor(who,low),True) for who in ('her','him') for low in (False,True)]`, rồi lặp kiểm chuyển động, ảnh, hai verifier, test, typecheck, build và chụp game. Đối chiếu SHA-256 của cả 32 tệp thay đổi trong public/characters và public/wardrobe với dist: 32 khớp.

### Số đo

| Thân | Tam giác tóc / thân / kèm mặt | Byte thân + mặt | Khớp | Clip |
| --- | ---: | ---: | ---: | ---: |
| Em đầy đủ | 8346 / 24414 / 29116 | 1270512 + 469832 | 75 | 17 |
| Em LOD1 | 2500 / 9532 / 11502 | 851172 + 247320 | 75 | 17 |
| Anh đầy đủ | 8916 / 21176 / 25804 | 1104196 + 453404 | 70 | 17 |
| Anh LOD1 | 3476 / 9896 / 11844 | 827856 + 235992 | 70 | 17 |

Thân 1 draw, mặt 2 trước outline, mọi tier thử LOD1 trước. Tier 0: 11504/11846 tam giác và 4 draw với mặt phẳng hơi thở. Tier 1/2: 22374/23086 và 6 draw khi bật cả hai viền, tính theo index LOD1 cộng viền thân và da mặt. Đây là tổng hình học cơ sở, không tính cả làng. Tách riêng bộ đo fixture VRM nữ và phần cộng X (trước khi trừ áo cũ):

~~~text
her LOD1 max outfit+pair+halo+scarf 13820 triangles, 5 calls
her LOD0 max outfit+pair+halo+scarf 13820 triangles, 5 calls
him LOD1 max outfit+pair+halo+scarf 14484 triangles, 5 calls
him LOD0 max outfit+pair+halo+scarf 14484 triangles, 5 calls
tier 0 { calls: 4, triangles: 11504 }
tier 1 { calls: 5, triangles: 21036 }
tier 2 { calls: 5, triangles: 21036 }
~~~

So với nền S7 `2a3b62e`, 24 GLB thân, mặt và X giảm 30.672 B, bốn GLB LOD1 giảm 24.200 B. Các tệp thay đổi trong public/characters, public/wardrobe và silk.webp của K cộng lại giảm 12.017 B. Không thêm dependency. Riêng phần S sau ghép K/T so với `1b94a03` tăng 11.139 B gồm tài liệu và skeleton.

### Log thực

BVH: 2940 mẫu, 161700 phép so nhóm. GLTFLoader + MeshoptDecoder kiểm hình học, khớp, 4 corrective, 17 clip; kiểm T4 còn đo riêng biểu cảm, màu, tai, cổ và tỷ lệ.

~~~text
her full 17 clips 735 samples x 64 pairs: clear
her LOD1 17 clips 735 samples x 64 pairs: clear
him full 17 clips 735 samples x 46 pairs: clear
him LOD1 17 clips 735 samples x 46 pairs: clear
her.glb sole to hair 1.700000 m, chin 1.473333 m, 7.500 heads
her_lod1.glb sole to hair 1.700000 m, chin 1.473333 m, 7.500 heads
him.glb sole to hair 1.800000 m, chin 1.560000 m, 7.500 heads
him_lod1.glb sole to hair 1.800000 m, chin 1.560000 m, 7.500 heads
him_lod1 height 1.800000 chin 1.560000 heads 7.500
him_lod1: 235992 B, 2 draws, 1948 + 9896 = 11844 tris, 70 joints, 15 keys, 17 clips
OK: 1534338 public bytes including 249582 texture bytes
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

Lần đầu `node --test` còn phát hiện bản đối chứng tạm R6 không được Git quản lý ở assets-src/S-char-body/r6/with-main. Hai bài social trùng trong bản đó thiếu server/social-rules.ts. Đã kiểm không có tệp tracked hoặc reparse point, chuyển nguyên 185 tệp sang `%TEMP%\S-char-body-r6-with-main-20261217`, không xóa hay sửa bài nào. Dùng NODE_PATH cho sharp từ checkout chính, không cài gói. Lượt cuối không dùng bộ lọc khi chạy toàn suite.

~~~text
Focused exit=0
ℹ tests 40
ℹ suites 0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7976.5418

npm run typecheck exit=0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test exit=0
ℹ tests 127
ℹ suites 0
ℹ pass 127
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9076.7683

npx vite build exit=0
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-C5GKHXJj.js                   712.85 kB │ gzip: 275.20 kB

✓ built in 721ms
~~~

## Not verified / risks

Chưa đo FPS hoặc thao tác cảm ứng trên điện thoại thật. Kiểm BVH giới hạn trong các cặp nhóm của check_motion.py, không phải mọi tổ hợp cánh, vải, chuyển clip, IK hai người hoặc môi trường. Cận 90° vẫn có vài cạnh lọn tóc; ở 667 px không đủ để kết luận mọi chi tiết mí. Chỉ kiểm phục hồi hình học của nhân vật dự phòng qua test, không có ảnh bố cục của fallback thủ tục.

## Requests to coordinator

Nhập đồng bộ commit S7 cùng lịch sử K7/T4, không ghi đè riêng face.glb cũ. Nếu phát hành cả fallback thủ tục, nhờ X kiểm lại mốc vai cố định trong src/wardrobe/rig.ts:66 với dáng mới. Không thay runtime X trong lane S.
