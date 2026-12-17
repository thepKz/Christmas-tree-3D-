# Lane L-village-blender, vòng 4: ba nội thất Giáng sinh

## Done

Ba GLB riêng ở `public/models/village/`, không thay các mẫu ngoài trời hoặc mã chạy web. Vị trí cửa tính theo tâm hộp bao của mẫu trong `houses.py`, không lấy mép mái hiên làm cửa. Các tham chiếu mã dưới đây tương đối với `tools/blender/village/`.

- `rooms.py:150` và `rooms.py:212`: cửa rộng 1,24 m có vòm, vòng lá và hai đèn tường, cửa sổ có lỗ nhìn ra ngoài, ghế bọc đệm, sàn ván so le, phào, tường, xà và khoảng cầu thang. `rooms.py:487` chặn cầu thang bằng vòng lá, ruy băng, hộp quà và collider cao.
- `rooms.py:264`, `rooms.py:312` và `rooms.py:400`: cành thông nhiều lớp, dây đèn, quả châu, ngôi sao, lò sưởi có củi, vỉ, tất, nến; sofa đính nút, gối thêu sao, tủ sách, đèn xếp nếp, thảm tua, bánh quy, thìa và hai cốc cacao.
- `rooms.py:535`, `rooms.py:573`, `rooms.py:625`, `rooms.py:670`: bố trí riêng theo nhà. Nhà 01 có sofa đỏ bên trái, tủ sách cạnh lò. Tiệm 04 có hai lò nướng, củi dự trữ và quầy hai tầng bày bánh kem, bánh cuộn, tart. Nhà 07 có sofa xanh đối diện cửa, lò bên trái và cửa sổ nhô ra. Hai nhà có bếp gia đình với ấm, lọ, bát đĩa, quả và móc treo muỗng.
- `room_art.py:28`: đã xem từng ảnh trước khi ghép atlas. Dùng astra-local cho tranh đôi đi trong tuyết, tàu đêm, thảm tuần lộc, giấy tường hoa, dùng lại sồi, đá và vữa từ vòng 3. Ảnh nguồn cục bộ, atlas WebP 1024 nhúng trong GLB.
- `bake_rooms.py:72` và `bake_rooms.py:111`: UV2 riêng không chồng, chừa 6 px mỗi cạnh, Cycles 12 mẫu bake diffuse trực tiếp và gián tiếp có màu cho kiến trúc, sàn và thảm, lọc trong lề rồi đóng gói 2048 x 2048. Đồ rời dùng AO và ánh hắt trong COLOR_0, 16 tia mỗi góc mặt, không phải lightmap trên từng phụ kiện.

## Evidence

### Ảnh đã mở và những gì đã sửa

Đã xem 12 ảnh trong [review](../review/): issue-typo-intro, r1-closeup, r1-intro, r1-mobile, r1-wide, r2-wide, r2a-wide, r3-intro, [r3-village-blender](../review/r3-village-blender.jpg), [r3-village](../review/r3-village.jpg), [r3-walk-back](../review/r3-walk-back.jpg), [r3-walk-front](../review/r3-walk-front.jpg) và [bảng nhà vòng 3](preview-houses.png). Đối chiếu cửa vòm, màu khung gỗ và tương phản ánh vàng với đêm xanh; những ảnh này không phải ảnh nội thất.

Đã mở hai lượt render từ GLB giải nén. Bản đầu quá sáng, lặp tranh trên hai tường, cầu thang chạm trần và toàn quầy cùng một dáng bánh. Đã chỉnh mức sáng, bảng màu từng phòng, trời đêm sau cửa, tranh thứ hai, ô thang, vỉ lửa, chi tiết chén đĩa và dáng bánh. Dưới đây là 8 ảnh cuối đã xem, Cycles 1280 x 810, camera cao **1,6 m**, có đèn bổ trợ và glow. Không phải ảnh màn hình trình duyệt.

| Nhà | Tổng thể | Chi tiết |
|---|---|---|
| 01 | [Phòng khách](renders/01-home.jpg) | [Bánh quy, cacao](renders/01-cocoa.jpg), [cửa và ghế](renders/01-door.jpg) |
| 04 | [Quầy và lò](renders/04-cafe.jpg) | [Ba loại bánh](renders/04-pastry.jpg) |
| 07 | [Góc của hai người](renders/07-couple.jpg) | [Vỉ lửa và tất](renders/07-fire.jpg), [bếp](renders/07-kitchen.jpg) |

### Kích thước và hình học

Đếm primitive hiện một lần ở cả tier 0, 1, 2, không gồm pass bóng, ảnh runtime, hiệu ứng hoặc nhân vật. Ẩn các mesh col_* sau đăng ký. Cột cuối tính cả mọi bản sao hộp 12 tam giác.

| Tệp | Byte GLB | Byte WebP | Draw | Tris hiện | Hộp | Tris cả hộp |
|---|---:|---:|---:|---:|---:|---:|
| interior_01.glb | 888176 | 320158 | 6 | 34530 | 13 | 34686 |
| interior_04.glb | 1023152 | 316760 | 6 | 44680 | 14 | 44848 |
| interior_07.glb | 881104 | 307122 | 6 | 35332 | 13 | 35488 |

Tăng **2.792.432 byte** tài sản public, không thêm mã ứng dụng, dependency hay ảnh rời. Tổng WebP của cả 7 tệp trong lane kể cả lặp là 2.154.856/2.500.000 byte. Lần nén thử vượt tổng texture nếu cộng vòng 3, đã lọc nhiễu lightmap và đổi chất lượng WebP, giữ nguyên độ phân giải. SHA-256 của từng GLB public khớp dist sau build:

~~~text
01 4393F37163F61C452EB34471BBEDF01D114518DD4198228F3459F9AC6BD7A521
04 93832B88FC1E0B5B7D80B11915FBED36CC564A099D626BD378AF0F9E4B0802F7
07 C834D5294965C5EA19EE82C6979C2D8BAB7F7496AC53D628506A5E7745C8A1EC
~~~

### Lệnh và kết quả

Từ gốc repo, Blender 5.1.2, glTF Transform 4.5.1 trong cache npm, Node 24.18.0. Đã có ảnh nguồn và atlas ngoại thất trong assets-src/L-village-blender; nếu dựng từ đầu cần chạy sources.py, kiểm ảnh rồi textures.py của vòng 3 trước. Lệnh tạo ảnh chỉ sinh tệp còn thiếu; tái sinh ảnh có thể đổi byte. Đã chạy lại toàn bộ bake sau khi lượt đầu bị gián đoạn.

~~~powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
python -X utf8 -B tools/blender/village/room_art.py
python -X utf8 -B tools/blender/village/room_art.py --atlas
& $blender -b --factory-startup -t 8 --python-exit-code 1 -P tools/blender/village/bake_rooms.py --
$env:npm_config_offline='true'
python -X utf8 -B tools/blender/village/pack_rooms.py
& $blender -b --factory-startup -t 9 --python-exit-code 1 -P tools/blender/village/see_rooms.py -- 01 04 07
~~~

Trích log cuối. `pack_rooms.py:17` nén Meshopt và kiểm định bản giải nén, không lỗi, không cảnh báo; một thông tin UNUSED_OBJECT cho UV của cube collider mỗi tệp. `see_rooms.py:27` nhập lại, kiểm tâm, kích thước hộp, hướng khung, số tam giác, UV2 và lối ra. Danh sách kích thước ở log nhập có cả ảnh từ mẫu ngoại thất dùng đối chiếu tâm nhà; trong từng GLB chỉ có hai WebP.

~~~text
EXPORTED interior_07 13 colliders
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit
PACKED interior_01 888176 bytes 320158 texture bytes 34530 triangles 6 draws
PACKED interior_04 1023152 bytes 316760 texture bytes 44680 triangles 6 draws
PACKED interior_07 881104 bytes 307122 texture bytes 35332 triangles 6 draws
TEXTURES 2154856
RELOAD interior_07 35332 tris 13 boxes [(768, 768), (512, 512), (2048, 2048), (512, 512), (64, 64), (1024, 1024)] spawn -> exit clear
~~~

`npm run typecheck` (exit 0):

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
~~~

`node --test tools/blender/village/rooms.test.mjs src/character/physics.test.mjs src/net/net.test.mjs server/room.test.mjs server/sw.test.mjs` (exit 0):

~~~text
✔ Packed interior 01: lighting, mounts and walkable doorway (24.6131ms)
✔ Packed interior 04: lighting, mounts and walkable doorway (6.2486ms)
✔ Packed interior 07: lighting, mounts and walkable doorway (6.1014ms)
ℹ tests 30
ℹ suites 0
ℹ pass 30
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1097.5812
~~~

`node src/sound/selftest.mjs` (exit 0):

~~~text
35 samples, 939501 bytes, 67s mono
dry medley tier 0: 144s, 1406 notes, max 15 voices, -16.8 LUFS, -0.1 dBTP
dry medley tier 1: 144s, 1544 notes, max 18 voices, -16.6 LUFS, -0.9 dBTP
dry medley tier 2: 144s, 1608 notes, max 18 voices, -16.6 LUFS, -0.2 dBTP
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP
~~~

`npx vite build` (exit 0):

~~~text
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-DhuMZ9_3.js                 616.93 kB │ gzip: 238.17 kB

✓ built in 391ms
~~~

## Not verified / risks

- Theo coord.md không chạy trình duyệt hay dev server. Chưa đo FPS, kiểm người chơi, camera bám, tải động, ảnh kỷ niệm thật, âm thanh khi vào/ra hay nhìn xuyên cửa trong cảnh ghép. Màu cuối phụ thuộc đèn, tone mapping và bloom của scene web. Blender báo API use_nodes sẽ đổi ở phiên bản 6.
- Test Node đầu báo self is not defined do giải mã WebP cần DOM. `rooms.test.mjs:9` thay bộ đọc ảnh WebP bằng Texture rỗng trong test, không thay loader của ứng dụng. GLTFLoader và Meshopt thật đọc hình học, biến đổi, kênh ánh sáng và điểm neo. World.resolve kiểm nhân vật bán kính 0,276 m theo ba đường đi thẳng từ spawn tới gần ngưỡng rồi kiểm chặn xuyên tường. Việc đọc pixel thật được kiểm riêng bằng Blender.

## Requests to coordinator

Không cần đổi contract. Lane M dùng hệ +Y lên, +Z hướng ra đường. Trục X cửa = 0, sàn Y = 0, hướng nhìn vào nhà là -Z. Z của spawn_in / exit_door lần lượt: 01 = 0,8579 / 2,4779; 04 = 0,6079 / 2,2279; 07 = 1,6079 / 3,2279. Đặt root ở cao độ sàn; nếu ghép trùng nhà ngoài thì sàn cao hơn chân nhà 0,23 m.

- Dùng MeshoptDecoder, giữ transform con, COLOR_0, UV gốc và uv1. `room_gi.emissiveMap` đã chứa diffuse RGB Cycles, TEXCOORD_1 để glTF tiêu chuẩn đọc thẳng. Không gán lại làm lightMap lần hai. Tên hai vật liệu sáng là lamp_emissive và ember_emissive.
- Với col_* dùng Box3.setFromObject sau updateMatrixWorld, không lấy scale làm chiều dài, rồi ẩn mesh. exit_door là điểm tương tác, không phải lỗ vật lý cho nhân vật đi xuyên. fire_hearth là điểm phát hiệu ứng.
- Hai photo_* mỗi nhà: photo_mantel và photo_family, photo_cafe hoặc photo_couple. Gắn PlaneGeometry theo userData.width và userData.height (m), trục +Z cục bộ quay vào phòng, khung đã có tranh nền nếu chưa có ảnh. Ô cửa sổ để thông cho cảnh xa của lane M.
