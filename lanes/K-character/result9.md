# K-character, vòng 9: hai mặt trong một khung

## Done

Nhánh `lane/k-character`, mốc `e1a8918`. Đã sửa ôm, nắm tay, nhảy, ngồi và gặp ông Noel. Không thay đổi quyền điều khiển, GLB, Q, Y, làng, dependency hay tài sản tải xuống. Không gọi astra-local: vị trí camera, vai, mái và hướng đầu mới là nguyên nhân, không phải độ phân giải texture.

- `src/character/framing.ts:15` lấy hai mắt trên mỗi đầu sau khi animation chạy. Dùng mốc dự phòng nếu skeleton không có xương mắt. Phân biệt chiều cao mũ ông Noel, mũ Em và tóc Anh. Xoay đầu theo hướng nhìn, trả pose cho mixer ông Noel trước lượt kế tiếp.
- `src/character/framing.ts:70` và `src/character/physics.ts:114` kiểm bốn đoạn từ ống kính đến mắt với hộp/trụ thế giới, đầu và cánh tay trên của người đối diện. Bỏ đúng trụ ông Noel khi quay ông, không bỏ xe hoặc tuần lộc. Giữ phía máy nếu thoáng, ưu tiên Em gần hơn, thử góc khác hoặc nâng máy nếu vướng. Nếu không có góc hoàn hảo, chọn theo số tia thoáng rồi độ dài cần máy. `framing.ts:103` tính khoảng trống theo độ sâu từng mặt, độ nghiêng và biên mũ. Giữ chuyển cảnh 0,6 s, không ép bốn mắt vào khung từ lúc người chơi còn quay lưng trong pha chuyển.
- `src/character/moments.ts:119` nhận pose Q/Y sau update. `:159` chạy hook cửa trước khi dựng cảnh đôi ngoài hiên, lấy góc thực ở hiên làm điểm chuyển. Vẫn nhường hẳn khi vào nhà. `src/character/toon.ts:42` nâng nhẹ phần mái sát mắt trong cảnh đôi, cả màu lẫn viền, không vẽ mắt đè lên tóc. `rig.ts:21`, `blender.ts:172` và `index.ts:65` truyền trọng số theo rig, trả lại mái cũ ngoài cảnh đôi.
- `src/character/moments.test.mjs:126` thêm 7 test. Dùng GLB LOD1, Q thật, layout làng, thân cây đại diện vùng cấm và mesh xe. Kiểm hai mắt mỗi người ở tick 36, 54 và 99, hướng đầu, biên 8% bằng đỉnh đã skin, tia độc lập bằng THREE.Raycaster qua mesh người đối diện, cây và xe. Hai ca riêng: cột lệch tâm cắt tia mắt, camera góc nhìn thứ nhất ở hiên.

## Evidence

### Đối chiếu trực quan

Đã mở bảng 71 ảnh trong `lanes/review/`, soi riêng [r17 K8](../review/r17-k8-closeups.jpg), [r14 ông Noel](../review/r14-santa-talk-667.jpg), [r13 trong làng](../review/r13-ingame-667.jpg), [r8 tương tác](../review/r8-social-arc-667.jpg), [r16 hiên](../review/r16-door-chip-667.jpg). Ở r17, vai và lưng Anh đi trước mặt Em; ông Noel sát mép; mái Em phủ một mắt. Cảnh thật còn lộ việc camera cửa giấu người chơi ở sát nhà. Sau khi sửa, bước lớn nhất của camera trong mẫu sát cửa giảm từ 1,282 m xuống 0,054 m/tick ở 60 Hz.

Đã mở lại cả 5 lưới bên dưới. Mỗi ô là một khung đầy đủ 667×375, tier 1, không cắt hoặc đặt lại vị trí nhân vật khi ghép ảnh. Thứ tự trái sang phải, từ trên xuống. Cột số là **tất cả mẫu đo** của từng hoạt động trên tier 1, không chỉ 24 ô đã chọn.

| Lưới | Tick và bối cảnh | Tia thoáng | Cao độ mắt từ mép trên | Biên nhỏ nhất của đầu |
| --- | --- | ---: | ---: | ---: |
| [Ôm](proof9/hug.webp) | 36, 105, 149, Anh dẫn 44 | 40/40 | 22,34–32,66% | 9,59% |
| [Nắm tay](proof9/hands.webp) | 36, 149, hiên nhà 44, sát cây 44 | 60/60 | 23,49–32,65% | 10,87% |
| [Nhảy](proof9/dance.webp) | 36, 105, 226, 295, Anh dẫn 44 và 149 | 56/56 | 21,95–32,65% | 8,84% |
| [Ngồi](proof9/sit.webp) | 36, 72 (chớp mắt), 105, 149 | 20/20 | 23,52–32,57% | 8,85% |
| [Ông Noel](proof9/santa.webp) | 36, 149, cạnh xe 44 và 149, gặp Anh 44 và 105 | 60/60 | 21,37–32,66% | 9,83% |

### Cách đo và giới hạn

Tuân thủ mục 9 coord, không mở trình duyệt hoặc dev server. Đây là **render ngoại tuyến trong cảnh làng**, không phải ảnh chụp WebGL của trang đang chạy. Node khởi tạo chung `createVillage`, `createTree`, `visit` của Y, `createCharacter`, `motion` của Q, GLB và texture trong repo, cập nhật mixer và hook camera; giả DOM, sự kiện và đồng hồ. Tier 1 có 350 collider. Đặt Em gần nhà (5,67; 17,60), sát cây (0; 4,45), gặp ông Noel phía đông (-4,36; 4,67) và ở góc bị xe chắn (-5,47; 5,76). Đổi vai cả khi ôm, nhảy và gặp ông. 11 tình huống, tick 36, 44, 72, 105, 149, thêm 226 và 295 cho hai lượt nhảy. Chạy riêng cả ba tier.

Với mỗi khung đã chọn, dùng tia Three.js độc lập tới vị trí thế giới leftEye/rightEye của cả hai, chặn ở trước mắt 1 mm. Kiểm với mesh người kia, vật thể ghi độ sâu của làng, cây và đoàn xe. Đo biên bằng đỉnh mesh có xương trội ở nhánh đầu, cao từ gốc đầu trừ 3 cm, trước viền shader. Mỗi tier: 59 khung, 236 tia, 0 giao cắt, X 21,54–81,17%, Y 21,37–32,66%. Tổng 708 tia, 177 khung. Biên nhỏ nhất 8,84% ở tóc Anh khi nhảy tick 295. Tia không đo được tóc của chính chủ hay mí mắt; kiểm lại bằng ảnh. Giữ chớp mắt tự nhiên.

Bộ đo cục bộ kế thừa K8 trong `assets-src/character/r9/` (gitignored). Xuất camera, shader, mesh, texture, pose và ma trận instance sang ModernGL 330 FP16 trên NVIDIA GeForce RTX 3060. Dùng shader K, mặt tiền làng, Y và DOF; mô phỏng vật liệu standard của cây, nền trời và gamma, không chạy composer đầy đủ. Đã xem thêm ôm và ông Noel tier 0, nhảy và góc cạnh xe tier 2. Lệnh trong worktree này:

```powershell
node assets-src/character/r9/capture.mjs 1
python assets-src/character/r9/render.py hug-36 hug-105 hug-149 hug-him-44 hands-36 hands-149 hands-door-44 hands-tree-44 dance-36 dance-105 dance-226 dance-295 dance-him-44 dance-him-149 sit-36 sit-72 sit-105 sit-149 santa-36 santa-149 santa-wagon-44 santa-wagon-149 santa-him-44 santa-him-105
node assets-src/character/r9/capture.mjs 0
python assets-src/character/r9/render.py hug-44 santa-44
node assets-src/character/r9/capture.mjs 2
python assets-src/character/r9/render.py dance-105 santa-wagon-44
```

Đếm index của từng nhân vật, cả bóng và viền, không tính Y. CPU Node gồm update K và hook scene (cả hook cửa), 1.599 mẫu/tier, không tính render GPU hay cập nhật cả làng.

| Tier | Em draw / tris | Anh draw / tris | DOF chung | CPU median / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| 0 | 4 / 11504 | 4 / 11846 | 0 | 0,230 / 0,500 |
| 1 | 6 / 22374 | 6 / 23086 | 1 draw / 1 tri | 0,207 / 0,508 |
| 2 | 6 / 22374 | 6 / 23086 | 1 draw / 1 tri | 0,199 / 0,468 |

JS trong dist/assets so với build gốc: 1.828.439 → 1.831.628 byte (+3.189), cộng gzipSync từng chunk 582.024 → 583.263 (+1.239). Không thêm draw hay texture runtime.

### Kiểm tra cuối

Các lần thử đầu phát hiện góc chuyển ôm và nắm tay quá nhanh, FOV ông Noel rộng, camera cửa ghi đè ở hiên. Đã chỉnh cung chuyển, cự ly và thứ tự hook. Fixture hiên ban đầu thiếu tên nhóm character; đã sửa đúng tên runtime. Không nới ngưỡng K8.

```text
node --test src/character/*.test.mjs
ℹ tests 36
ℹ suites 0
ℹ pass 36
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1041.4628

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck:0

node --test
ℹ tests 180
ℹ suites 0
ℹ pass 180
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8075.4671

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BM2X8YMo.js                   769.15 kB │ gzip: 295.38 kB

✓ built in 477ms
build:0
```

## Not verified / risks

Không suy rộng từ mẫu sang mọi vị trí, đặc biệt khi bị ép giữa nhiều tường. Runtime dùng collider và hình bao đầu/vai thay vì quét mọi tam giác mỗi tick. Ảnh không có HUD/bubble, hậu kỳ WebGL thực hay ánh sáng đầy đủ của cây. Chưa đo GPU điện thoại, mạng hai máy, VRM thay thế hay trang phục khác. Không đánh đồng chuyển vào/ra với lúc giữ cận cảnh.

## Requests to coordinator

Không cần thay hợp đồng. Khi ghép, kiểm thêm bubble, thanh thoại và hậu kỳ thật ở hiên nhà, vị trí cạnh xe và khi nhảy qua vùng sáng của cây ở 667×375.
