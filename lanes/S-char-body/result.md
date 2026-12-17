# Lane S-char-body result

## Done (what, where: file:line)

- Nhánh lane/s-char-body, nền c3e0ffb. Hợp đồng xương gửi trước ở c736704. tools/blender/characters/rig.py:12 và public/characters/{her,him}/skeleton.json:1: A-pose 30°, mét, +Y lên, +Z trước, cùng mốc mắt, cằm và cổ với T.
- tools/blender/characters/tailor.py:68, winter.py:31, locks.py:7: các dải quad khép kín, áo dạ hoa chìm, viền chỉ và lông, đai, khuy nổi, bốt buộc dây, bím ba lọn và mũ len; áo xanh có mũ trùm, móc sừng, đai tay, găng tách ngón. Tóc, phụ kiện và áo tách đối tượng trong Blender, gộp một primitive trong GLB. Đầu và cổ giao lane T, không nhân đôi trong thân.
- tools/blender/characters/paint.py:16 và :33: ba ảnh astra-local đã mở xem, chiếu lên atlas sRGB 1024², đệm UV, thêm mask dữ liệu và ramp. build.py:59 bake AO bằng 12 tia/đỉnh, :80 kiểm topology, lưu normal mượt và skin. studio.py:10 nhóm toon Eevee; :155 render.
- tools/blender/characters/motion.py:20 và :38: bốn morph hiệu chỉnh vai/gối, 17 clip có cả động tác ôm, nắm tay đi, khiêu vũ, lạnh, ngồi và ném tuyết. build.py:155 lấy mẫu, pack.mjs:12 ghi GLB Meshopt/WebP. Hợp đồng nạp, tên clip, màu và giới hạn ở public/characters/her/README.md:1 và public/characters/him/README.md:1.
- Nguồn cục bộ không commit: assets-src/characters/{her,him}/ có .blend nghỉ với rig và shape keys, ảnh đã phối, dữ liệu clip. Clip nằm trong GLB, không phải Actions trong .blend. Không thay đổi src, package, hạ tầng hay tệp lane khác.

## Evidence

### Dựng lại từ gốc repo

Chạy Python với Pillow và NumPy; trình nén dùng meshoptimizer có sẵn trong node_modules. Lệnh source gọi tools/gen-image.mjs tối đa ba luồng, bỏ qua các ảnh đã có. Chỉ tái tạo ảnh khi thực sự cần: lần sinh mới có thể khác. Để render kèm mặt, cần face_form.py và ảnh T ở assets-src/T-char-face trong repo hoặc worktree T-char-face bên cạnh. Bỏ đối số render để xuất thân độc lập.

```powershell
python tools/blender/characters/rig.py
python tools/blender/characters/paint.py source
python tools/blender/characters/paint.py
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup -t 5 --python-exit-code 1 -P tools/blender/characters/build.py -- her him render
python -B tools/blender/characters/sheets.py
node tools/blender/characters/pack.mjs
```

Ảnh nguồn ở assets-src/characters, đã xem qua plates.jpg trước khi bake. Trích log thực, Blender 5.1.2, exit 0:

```text
saved C:\Users\Admin\Desktop\JOB\ct-lanes\S-char-body\assets-src\characters\strands.png 1719098 bytes
saved C:\Users\Admin\Desktop\JOB\ct-lanes\S-char-body\assets-src\characters\scarf.png 2899598 bytes
saved C:\Users\Admin\Desktop\JOB\ct-lanes\S-char-body\assets-src\characters\damask.png 3664014 bytes
GEOMETRY her False 58 parts, closed and unique per part, 24122 tris
GEOMETRY her True 50 parts, closed and unique per part, 8474 tris
GEOMETRY him False 48 parts, closed and unique per part, 20200 tris
GEOMETRY him True 43 parts, closed and unique per part, 8324 tris
her 24122 triangles, 1255432 bytes, 1093892 buffer, 17 clips
her_lod1 8474 triangles, 812076 bytes, 650600 buffer, 17 clips
him 20200 triangles, 1094852 bytes, 939528 buffer, 17 clips
him_lod1 8324 triangles, 776384 bytes, 621120 buffer, 17 clips
```

### Ảnh đã xem

Đã xem bản nháp và bản hoàn thiện, cả hai nhân vật. Đầu tiên mũ bị gãy vành, tóc nam nhô ngang, mặt bắt bóng gắt, đùi lộ qua hông khi ngồi. Đã đổi khung tiết diện mũ, hướng ngọn tóc, pha màu mặt nhẹ hơn, sửa điểm bắt đầu quần và chuyển động tà áo, mở khung pose, thêm thêu, lông và khóa tay. Không thấy đùi xuyên mảng hông như bản đầu trong ảnh cuối.

- [Nữ chính diện](renders/her-front.jpg), [3/4](renders/her-quarter.jpg), [nghiêng](renders/her-side.jpg), [sau](renders/her-back.jpg), [cận](renders/her-close.jpg), [pose](renders/her-poses.jpg).
- [Nam chính diện](renders/him-front.jpg), [3/4](renders/him-quarter.jpg), [nghiêng](renders/him-side.jpg), [sau](renders/him-back.jpg), [cận](renders/him-close.jpg), [pose](renders/him-poses.jpg).
- Ảnh 1024 × 1024; mỗi sheet 4190 × 1024, từ trái: giơ tay, squat, chạy, ngồi, ôm. Mặt là tham chiếu T trong Blender, chưa phải shader trang web.

### Kiểm tra Three.js trên byte đã đóng gói

verify.mjs:20 và :45 dùng GLTFLoader + MeshoptDecoder, Pillow thay createImageBitmap trong Node để giải mã WebP thật. Kiểm ma trận nghỉ, hai trọng số, clip, đỉnh biến dạng bằng AnimationMixer tại sáu mốc mỗi clip, lấy cách 41 đỉnh. walk/wave là dịch chuyển lớn nhất trong mẫu so với đầu clip, đơn vị mét. Chạy riêng thân và chạy kèm GLB mặt T. Kiểm khớp vị trí xương, tính lại inverse bind, kiểm đỉnh mặt chuyển động trong Sit. Cả hai lệnh exit 0, đầu ra khi ghép:

```text
node tools/blender/characters/verify.mjs
node tools/blender/characters/verify.mjs ../T-char-face/public/characters
face fitted: 2 meshes, 28986 combined tris
her.glb 1255432 B 24122 tri 1 draw 71 bones 17 moving clips Y=0.000..1.679 walk=0.381 wave=0.882 m
face fitted: 2 meshes, 10490 combined tris
her_lod1.glb 812076 B 8474 tri 1 draw 71 bones 17 moving clips Y=0.000..1.679 walk=0.378 wave=0.831 m
face fitted: 2 meshes, 24928 combined tris
him.glb 1094852 B 20200 tri 1 draw 66 bones 17 moving clips Y=0.000..1.809 walk=0.423 wave=1.087 m
face fitted: 2 meshes, 10340 combined tris
him_lod1.glb 776384 B 8324 tri 1 draw 66 bones 17 moving clips Y=0.000..1.808 walk=0.424 wave=1.074 m
```

| Tier đề xuất | Nữ thân / cả mặt | Nam thân / cả mặt | Draw thân / cả mặt mỗi người |
| --- | ---: | ---: | ---: |
| 0 và 1, LOD1 | 8474 / 10490 | 8324 / 10340 | 1 / 3 |
| 2, chính | 24122 / 28986 | 20200 / 24928 | 1 / 3 |

Đếm primitive hiển thị, chưa tính pass outline hay shadow. Dưới trần 12000 / 30000 cả khi ghép mặt tại thời điểm kiểm. Tổng 4 GLB 3938744 byte. WebP nhúng lặp trên hai LOD và mask/ramp rời cộng 1127788 byte. Đối chiếu byte 12 tệp public mới với dist: +3984514 byte gồm README và skeleton. Entry JS 617261 byte thay vì 616807 byte khi loại characters khỏi glob ở src/net/boot.ts:15 trong Vite write:false, chênh +454 byte, gzip Node +78 byte. Không thêm dependency.

### Lệnh bắt buộc

Chạy qua CMD trong worktree, cả hai exit 0. Lần thử PowerShell npm.ps1 báo LASTEXITCODE chưa khởi tạo nên không dùng làm bằng chứng. Sau khi chuyển sang CMD đã chạy lại. Lỗi thiếu import pi của lượt dựng đầu đã sửa; phiên kiểm tra bị timeout đã chạy lại hoàn chỉnh. Chuẩn hóa LF khi xuất skeleton để git diff --check sạch, giữ nguyên JSON.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-Dd2SY_wW.js                 617.26 kB │ gzip: 238.22 kB

✓ built in 442ms
```

## Not verified / risks

- Tuân thủ cấm browser/dev server: chưa đo FPS điện thoại, HDR, outline hay khung hình runtime. Đây là nhân vật anime nguyên bản theo CHARACTER-SPEC, không phải người chụp thật.
- Kiểm manifold, cạnh và đỉnh trùng theo từng đối tượng nguồn. Các lớp phục trang chồng nhau có chủ ý; UV seam tách đỉnh khi xuất. Kiểm năm dáng không chứng minh hết va chạm mọi frame, đặc biệt bím, khăn, tà, cổ tay và khi crossfade. Không giả lập cloth solver hay hạt hơi thở.
- Mặt T là snapshot tại lúc chạy, không commit tệp T. Test ghép hình học không đo biểu cảm, IK, định vị hai người hay đồng bộ phiên bản sau khi merge.

## Requests to coordinator

- src/character/avatar.ts:7 trên nền lane này vẫn tìm VRM. Lane K cần nạp characters/{who}/{who}[_lod1].glb cùng face[_lod1].glb, đăng ký MeshoptDecoder, dùng bind theo tên khi nghỉ như verify.mjs:20, không thay trực tiếp xương mà giữ inverse bind cũ của mắt/hàm.
- Đọc _surface, _outline, màu đỉnh, baseColorTexture và track morph trước skin. Không chồng pose thủ tục lên clip. Kiểm thật trên điện thoại, đặc biệt tay khi ghép đôi, chuyển Sit sang Sit_Idle và hiệu ứng sao. Worker hiện liệt kê cả hai LOD để warm cache; cân nhắc ưu tiên LOD theo máy.
