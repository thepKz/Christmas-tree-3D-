# Lane S-char-body, vòng 5

[So sánh vòng 4 bên trái, vòng 5 bên phải](renders/round5-comparison.jpg). Hàng trên là nữ, hàng dưới là nam. Ảnh cũ lấy trước khi xuất lại trên nền 2096f31. Ảnh mới là Eevee, không phải ảnh web.

## Done

- `locks.py:7`, `:95`, `:129`, `:148` trong `tools/blender/characters/`: nội suy các tiết diện dọc lọn, tách mái chính với lọn nhỏ, thu ngọn, tạo gáy hai lớp, chỉnh chân bím và vành mũ. `tailor.py:69` ánh xạ dải phản quang theo độ cao. `paint.py:13` và `:34` dùng plate indigo riêng cho nam và chestnut cho nữ trong atlas 1024². Không tăng draw.
- `face_form.py:73`, `:86`, `:226`, `:291`: mặt nam gọn hàm, bớt bầu má, chỉnh mí, mống mắt, dáng mày và khóe môi cả khi chớp mắt. `:165` giữ UV cổ cả hai trong vùng da, tránh sọc trắng sau gáy từ ramp. Đã xuất lại 4 GLB mặt, không đổi SDF hay tên biểu cảm.
- `motion.py:38` và `studio.py:176`: Idle_01 chuyển trọng tâm trái/phải theo người, hông và vai nghiêng ngược nhau, gối thả lỏng, bàn tay xoay nhẹ. Điều chỉnh khoảng cách tay với vạt áo và tóc khi chuyển động. Ảnh đứng dùng Idle_01 tại 12% chu kỳ, vẫn giữ A-pose 30° để bind. Hai skeleton.json không có diff.
- `winter.py:9`, `:31`, `:154`: nhiều vòng gấu và lông, giảm biên độ nếp, thêm khối lòng bàn tay, ngón cái bo tròn có trọng số ba đốt, các ngón găng da cong dần. Cập nhật README cả hai bản.

## Evidence

### Đã mở và đối chiếu

Đã xem contact sheet ảnh trong `lanes/review/`, mở riêng [r4-st-l-sheet](../review/r4-st-l-sheet.jpg) và xem lớn hơn [wip-k-faces](../review/wip-k-faces.jpg), [wip-k-expressions](../review/wip-k-expressions.jpg), [r3-walk-front](../review/r3-walk-front.jpg), [r4-walk-667](../review/r4-walk-667.jpg). Hai ảnh K là tham khảo nhân vật khác bản Blender. Mái nam cũ vỡ thành mảng nhọn, che mày. Bản mới hở hai mày, có dải sáng cong; tay không còn dang chữ A. Vòng nháp đầu trùng đỉnh tóc mai, bản kế tiếp tóc gáy vểnh ngang. Đã sửa cả hai, xem lại chính diện và phía sau. Góc nghiêng còn giúp phát hiện lỗi UV cổ và một lọn nhô khỏi mũ, đã chỉnh và render lại.

- Nữ: [trước](renders/her-front.jpg), [3/4](renders/her-quarter.jpg), [nghiêng](renders/her-side.jpg), [sau](renders/her-back.jpg), [cận](renders/her-close.jpg), [động tác](renders/her-poses.jpg).
- Nam: [trước](renders/him-front.jpg), [3/4](renders/him-quarter.jpg), [nghiêng](renders/him-side.jpg), [sau](renders/him-back.jpg), [cận](renders/him-close.jpg), [động tác](renders/him-poses.jpg).
- Đã xem cả 10 ảnh 1024 × 1024 và hai sheet 4190 × 1024 (giơ tay, squat, chạy, ngồi, ôm). Cũng xem 24 khung thử chuyển động và bốn ảnh thử LOD1 ở cận mặt, góc 3/4 trong assets-src, không đưa file nháp vào Git. Dải sáng còn đọc được ở LOD1, đường bao thưa hơn khi phóng sát.

### Dựng lại

Blender 5.1.2 headless, Pillow, NumPy, Node. Đã mở plate mới trước khi bake: `saved assets-src/characters/indigo.png 1400106 bytes` từ `node tools/gen-image.mjs assets-src/characters/indigo.png "<prompt indigo trong paint.py>" opaque 1024x1024`. Tái dùng damask, scarf và strands sau khi xem plates.jpg. Khi thiếu plate, chạy `python -B tools/blender/characters/paint.py source` rồi duyệt ảnh; sinh lại có thể khác. Nguồn .blend, atlas và JSON trung gian ở assets-src cục bộ. Cần hai PNG atlas gốc của T tại assets-src/T-char-face (đã sao chép từ worktree T).

~~~powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
python -B tools/blender/characters/paint.py
& $blender -b --factory-startup -t 5 --python-exit-code 1 -P tools/blender/characters/face_build.py -- export her him
& $blender -b --factory-startup -t 5 --python-exit-code 1 -P tools/blender/characters/build.py -- her him render
# Lượt cuối chỉ thay lọn tóc nữ: cùng lệnh với -- her render
python -B tools/blender/characters/sheets.py
node tools/blender/characters/pack.mjs
~~~

~~~text
her 25054 triangles, 1238924 bytes, 1076532 buffer, 17 clips
her_lod1 9846 triangles, 838348 bytes, 676008 buffer, 17 clips
him 24942 triangles, 1154064 bytes, 997612 buffer, 17 clips
him_lod1 9792 triangles, 787156 bytes, 630752 buffer, 17 clips
~~~

### Kiểm chuyển động và GLB, exit 0

~~~text
& $blender -b --factory-startup -t 5 --python-exit-code 1 -P tools/blender/characters/check_motion.py
her full 17 clips 735 samples x 64 pairs: clear
her LOD1 17 clips 735 samples x 64 pairs: clear
him full 17 clips 735 samples x 46 pairs: clear
him LOD1 17 clips 735 samples x 46 pairs: clear

node tools/blender/characters/verify.mjs public/characters
face fitted: 2 meshes, 29918 combined tris
her.glb 1238924 B 25054 tri 1 draw 71 bones 17 moving clips Y=0.000..1.679 walk=0.380 wave=0.982 m
face fitted: 2 meshes, 11862 combined tris
her_lod1.glb 838348 B 9846 tri 1 draw 71 bones 17 moving clips Y=0.000..1.679 walk=0.379 wave=0.979 m
face fitted: 2 meshes, 29670 combined tris
him.glb 1154064 B 24942 tri 1 draw 66 bones 17 moving clips Y=0.000..1.802 walk=0.425 wave=1.096 m
face fitted: 2 meshes, 11808 combined tris
him_lod1.glb 787156 B 9792 tri 1 draw 66 bones 17 moving clips Y=0.000..1.802 walk=0.425 wave=1.095 m

node lanes/T-char-face/verify.mjs
her: 439244 B, 2 draws, 4864 + 25054 = 29918 tris, 71 joints, 13 keys, 17 clips
her_lod1: 231936 B, 2 draws, 2016 + 9846 = 11862 tris, 71 joints, 13 keys, 17 clips
him: 427040 B, 2 draws, 4728 + 24942 = 29670 tris, 66 joints, 13 keys, 17 clips
him_lod1: 232584 B, 2 draws, 2016 + 9792 = 11808 tris, 66 joints, 13 keys, 17 clips
OK: 1392158 public bytes including 245986 texture bytes
~~~

`check_motion.py:75` kiểm BVH lưới nguồn sau morph và skin. Lượt trước thấy cổ tay xuyên vạt khi ngồi, tay áo chạm bím ở Idle_Cold và tóc khi chạy/nhảy. Sau chỉnh: 161700 phép so cặp nhóm ở 2940 mẫu, không phát hiện giao cắt trong tập kiểm. GLTFLoader + MeshoptDecoder và AnimationMixer kiểm chính byte GLB riêng ở 6 mốc mỗi clip; không phải phép đo va chạm runtime.

Tier 2 dùng bản đầy đủ, tier 0/1 dùng LOD1. Từng người 1 draw thân + 2 mặt trước outline/shadow. Kể cả mặt đều dưới 30000/12000. 8 GLB từ 5267764 lên 5349296 byte (+81532); kể cả 2 README, tổng tăng 81816 byte trong public. Không đổi mã chạy web hoặc dependency.

### Kiểm dự án, exit 0

~~~text
npm.cmd run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$tests = git ls-files '*.test.mjs'; node --test @tests
ℹ tests 65
ℹ suites 0
ℹ pass 65
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1785.8976

npx.cmd vite build
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-BFYtTO4n.js                 619.26 kB │ gzip: 240.78 kB

✓ built in 725ms
Public vs dist SHA256 matched 8 GLBs
~~~

Đối chiếu từng cặp public/dist bằng Get-FileHash. git diff --check sạch.

## Not verified / risks

- Không dùng browser/dev server theo coord. Không kết luận về FPS, shader runtime, crossfade, IK hai người hay thiết bị thật. Ảnh Eevee dùng mặt dựng từ cùng source, nữ smile và nam rest, không phải ảnh GLB trong trình duyệt.
- BVH kiểm bàn tay, cổ tay, đoạn tay áo từ khuỷu xuống với áo, chân, đầu, khăn và tóc; thêm các cặp trái/phải của bàn tay, cổ tay, chân và bốt. Không bao phủ mọi cặp bề mặt, thời điểm giữa frame, các lớp quần áo chủ ý chồng nhau hay vật thể môi trường.

## Requests to coordinator

Khi tích hợp fallback hãy ghép mặt đúng LOD, chạy Idle_01 lúc đứng, kiểm trong ánh sáng làng cả hai góc và khi chuyển Sit sang Sit_Idle. Không đổi hợp đồng xương. Nhánh này không sửa loader VRM.
