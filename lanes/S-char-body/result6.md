# S-char-body, vòng 6: tóc đen dưới ánh trăng

## Done

Nền `5fe3f0c`, nhánh `lane/s-char-body`. Đã ghép mặt T `52f7aab` nguyên trạng ở `f7f80b2` theo `ROUND6.md`. Áp dụng cả cập nhật 18:12 trong `NOTE-LOOK.md` và `lanes/CHARACTER-LOOK.md` từ main `d236add`. Không đưa bản sao tài liệu hoặc ảnh gốc của điều phối vào commit S.

- `tools/blender/characters/locks.py:20`: tiết diện kín, nội suy dọc lọn, UV dải phản sáng trên từng đỉnh theo độ cao nghỉ, bù độ cong trán. `:71` mái lệch nặng, tóc con, mái nam rối có lọn giữa hai mắt. `:118` tóc mai riêng, sợi bay mảnh. `:163` gáy nam hai tầng và lớp lót. `:190` tóc thẳng dài qua ngực, `:215` bím ba lọn nhỏ giữ theo brief, `:237` kẹp hồng sáu đốm dưới beret thay ngôi sao tóc. Giữ sao khăn và trang phục.
- `tools/blender/characters/paint.py:33`: lụa astra-local giảm tương phản, gradient và ánh tím xám. `mask.webp` tuyến tính, **B = dải phản sáng** UV0, V cục bộ 0,32 trong ô tóc dưới trái. R vẫn là ô atlas, G độ nhám. Nền có sẵn ánh tĩnh trong WebP sRGB nhúng GLB; không thêm sampler ở runtime. `build.py:80` tách pháp tuyến chiếu sáng khỏi `_OUTLINE`, nhân AO đỉnh và màu chân tóc, sáng dần tới ngọn. `studio.py:44` tiết chế viền Eevee trên tóc đen.
- `rig.py:82`, `tailor.py`, `build.py`, `pack.mjs`: giữ nguyên byte cả hai `skeleton.json`, thứ tự và bind của 71/66 joint chung. Chỉ thân nối thêm `hair_side_left_1/2` và `hair_side_right_1/2` từ head. `hair_left/right_*` dành cho lớp sau, `braid_right_*` riêng, `ahoge` riêng. `motion.py:145` chuyển động mai trong 17 clip. `verify.mjs:60` kiểm tên, thứ tự, parent, bind, trọng số thật và số tam giác tóc giải mã. `check_motion.py:47` dùng đúng mặt WinterFace.

## Evidence

### Ảnh thực sự đã xem

Đã xem 42 ảnh review qua hai bảng cục bộ `assets-src/S-char-body/r6/review0.jpg`, `review24.jpg`, mở riêng [r6-t-faces](../review/r6-t-faces.jpg) và xem cặp `ref-her.jpg`, `ref-him.jpg` khi điều phối bổ sung. Nhìn nghiêng thấy gáy nam cũ cắt ngang, thái dương xếp bậc và mai nữ gãy khúc. Ở bản nháp đã sửa khoảng hở gáy, mái che sai mắt, thu bím, hạ tương phản sợi và chỉnh đường rơi qua vai. Đã xem texture sinh mới trước khi dùng, sau đó kiểm cả atlas và mask.

- [Nữ so với mẫu](renders/look/her-reference.jpg), [nam so với mẫu](renders/look/him-reference.jpg): ảnh mẫu gốc cạnh góc 0° và 30°. Đây là đối chiếu tóc, **mặt T vòng 2** ở cả hai bản, không phải mắt xám và gương mặt dự kiến vòng kế tiếp.
- [Nữ trước và sau](renders/look/her-turns.jpg), [nam trước và sau](renders/look/him-turns.jpg): đã xem cả 60 ô Eevee. Cùng góc 0/30/60/90/180°, mỗi cặp hàng đổi hướng sáng 36/84/132°. Nguồn 1024², ghép thu nhỏ. Lọn mái nam tách khỏi khối đỉnh, gáy không còn đáy ngang; viền tóc đen kín đáo hơn dưới ánh ngược.
- [Dài qua ngực và bím bên phải](renders/look/length.jpg), [hai LOD1](renders/look/lod1.jpg): đã xem cả phía bím, gáy và mặt nghiêng. LOD1 bớt sợi bay, mép mái thưa hơn khi soi gần.
- [Chơi nữ](renders/look/her-667.jpg), [đổi sang nam](renders/look/him-667.jpg): đã xem hai ảnh 667×375 của game thật từ `dist`, một Chromium headless duy nhất theo ngoại lệ ROUND6, không dev server. Đổi nhân vật qua nút HUD; xác nhận joint mới, số tam giác và 2 mesh Face. Cảnh đêm nhuộm tóc nữ hơi ấm, chi tiết kẹp nhỏ không thể đánh giá ở cỡ này.

### Dựng lại

Blender 5.1.2 headless, Python có Pillow và NumPy. Nguồn lớn gitignored. `before` chạy trên `f7f80b2` với script `portraits6.py` của S6 trước khi đổi tóc, giữ cùng hai atlas mặt T trong `assets-src/T-char-face/winter/` lấy từ worktree T. Khi thiếu texture dùng `python -B tools/blender/characters/paint.py source` rồi kiểm ảnh, sinh lại có thể khác. Lượt này giữ damask và scarf, chỉ gọi một lần `node tools/gen-image.mjs assets-src/characters/filigree.png "<tiền tố request và PLATES['filigree'] trong paint.py>" opaque 1024x1024`: `saved assets-src/characters/filigree.png 1708061 bytes`.

```powershell
$blender='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
python -B tools/blender/characters/paint.py
& $blender -b --factory-startup -t 5 --python-exit-code 1 -P tools/blender/characters/build.py -- her him
node tools/blender/characters/pack.mjs
foreach ($stage in 'after','low') {
  & $blender -b --factory-startup -t 5 --python-exit-code 1 -P lanes/S-char-body/portraits6.py -- $stage
}
python -B lanes/S-char-body/sheets6.py
```

```text
her 24962 triangles, 1271096 bytes, 1085304 buffer, 17 clips
her_lod1 9890 triangles, 857392 bytes, 671648 buffer, 17 clips
him 21176 triangles, 1103688 bytes, 923832 buffer, 17 clips
him_lod1 9896 triangles, 827460 bytes, 647648 buffer, 17 clips
```

| Bản | Tóc cũ | Tóc mới | Thân + mặt T | Draw thân + mặt |
| --- | ---: | ---: | ---: | ---: |
| her | 8742 | 8826 | 29690 | 1 + 2 |
| her_lod1 | 2740 | 2820 | 11886 | 1 + 2 |
| him | 12682 | 8916 | 25824 | 1 + 2 |
| him_lod1 | 3372 | 3476 | 11864 | 1 + 2 |

Đếm `_surface.x == 4` từ index GLB. Không thêm draw tóc. Số draw chưa tính outline và bóng. Trên nền lane, `src/character/blender.ts` ưu tiên LOD1 ở mọi tier, không riêng điện thoại. Bản đầy đủ dùng để soi và dựng; loader có ngưỡng 25000 kể cả mặt, vì vậy không trông cậy vào đường dự phòng full khi thiếu LOD1. 4 GLB từ 4018492 lên 4059636 byte (+41144). Hai mask thêm 40348 byte, tổng tài nguyên nhị phân S +81492 byte, không đổi JS trang web.

### Xác minh hình học, chuyển động, trình duyệt (exit 0)

```text
node tools/blender/characters/verify.mjs public/characters
him_lod1.glb 3476 hair tris, 9 weighted spring joints
face fitted: 2 meshes, 11864 combined tris
him_lod1.glb 827460 B 9896 tri 1 draw 70 bones 17 moving clips Y=0.000..1.797 walk=0.425 wave=1.095 m

node lanes/T-char-face/verify.mjs
him_lod1: 249268 B, 2 draws, 1968 + 9896 = 11864 tris, 66 joints, 15 keys, 17 clips
OK: 1515872 public bytes including 225628 texture bytes

& $blender -b --factory-startup -t 5 --python-exit-code 1 -P tools/blender/characters/check_motion.py
HAIR her full 8826
her full 17 clips 735 samples x 64 pairs: clear
HAIR her low 2820
her LOD1 17 clips 735 samples x 64 pairs: clear
HAIR him full 8916
him full 17 clips 735 samples x 46 pairs: clear
HAIR him low 3476
him LOD1 17 clips 735 samples x 46 pairs: clear

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node lanes/S-char-body/walk6.mjs
158.0.8127.18 [ 667, 375, 1 ]
her [ 9890, 75, 2 ]
him [ 9896, 70, 2 ]
```

Blender kiểm cạnh manifold và đỉnh trùng trong từng phần. BVH đã bắt `Idle_01` mẫu 26 tay áo phải chạm lớp sau và `Idle_Cold` mẫu 25 chạm mai. Sau chỉnh đường rơi và thu tóc theo tay: 2940 mẫu, 161700 phép so nhóm không phát hiện giao cắt trong tập kiểm. GLTFLoader + MeshoptDecoder kiểm riêng 14/9 joint tóc có trọng số, animation và morph.

### Kiểm dự án

```text
npm.cmd run typecheck  (exit 0)
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx.cmd vite build  (exit 0)
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BhgQwp83.js                   647.02 kB │ gzip: 251.08 kB
✓ built in 404ms
```

`Get-FileHash` SHA256 khớp 8 GLB từ public sang dist. `git diff --check` sạch. Cả hai skeleton khớp `5fe3f0c`, mặt và nguồn face khớp `52f7aab`.

**Suite nguyên nhánh: 90/91, exit 1.** Worktree thiếu sharp, dùng `NODE_PATH` tới node_modules của checkout chính, không cài mới. Sau khi ghép T và trước lúc sửa tóc đã tái hiện `tools/vrm/fixture.mjs:21` tìm FaceBrows cũ thay vì eye_over. Kết quả sau sửa giống vậy:

```text
$env:NODE_PATH="$(Resolve-Path ../../christmas-tree/node_modules);$env:NODE_PATH"
$tests=git ls-files '*.test.mjs'; node --test @tests
TypeError: Cannot read properties of undefined (reading 'skeleton')
✖ tools\vrm\vrm.test.mjs (533.2967ms)
ℹ tests 91
ℹ pass 90
ℹ fail 1
```

**Đối chứng với fixture main `9c672ac`: 99/99, exit 0.** Chỉ trỏ bài VRM vào bản sao cục bộ có fixture tương thích, không sửa hoặc bỏ bài kiểm nào trong repo. Tám bài VRM chạy được thay vì một lỗi nạp file. Đây không phải kết quả của nguyên nhánh.

```powershell
$dir='assets-src/S-char-body/r6'; $copy="$dir/with-main"
New-Item -Force -ItemType Directory -Path "$copy/public" | Out-Null
git archive --format=tar --output="$dir/lane.tar" HEAD src tools/vrm package.json tsconfig.json
tar -xf "$dir/lane.tar" -C $copy
git archive --format=tar --output="$dir/fixture.tar" 9c672ac tools/vrm/fixture.mjs
tar -xf "$dir/fixture.tar" -C $copy
Copy-Item public/characters "$copy/public/" -Recurse -Force
$combined=$tests -replace '^tools/vrm/',"$copy/tools/vrm/"; node --test @combined
```

```text
ℹ tests 99
ℹ suites 0
ℹ pass 99
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6972.6975
```

## Not verified / risks

Không đo FPS máy thật, không chứng minh mọi bề mặt, khung xen kẽ, solver runtime, chuyển clip hay bộ mặt mới chưa ghép. Bảng cận là source Eevee, không phải shader web. Hai ảnh chơi dùng chính build lane với Playwright chặn mạng và phục vụ tệp dist tại chỗ.

## Requests to coordinator

Giữ fixture tương thích trên main, ghép mặt đúng LOD. Khi nhận mặt mới và shader K, kiểm lại mép mái che mắt, màu phản sáng nữ và tổng tam giác. Không cần sửa bind chung hay thêm xương vào mặt.
