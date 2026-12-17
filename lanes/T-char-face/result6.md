# T-char-face 6: chân dung Anh và Em

[Em](renders/round6/her.jpg) | [Anh](renders/round6/him.jpg) | [Em 667×375](renders/round6/her-667.webp) | [Anh 667×375](renders/round6/him-667.webp) | [Tier 0 và 2](renders/round6/tiers.jpg) | [Thử tóc riêng, chưa ghép](renders/round6/fit.jpg)

## Done

Mốc trước là 2decead trên lane/t-char-face. Bốn GLB mặt và hai SDF đã thay trên nhánh. Phần tóc vật lý thuộc S: chỉ áp [locks-r6.patch](locks-r6.patch) trong bản dựng cách ly, không ghi đè tóc, xương hay tệp K/S. Không gộp nhánh, không đẩy remote.

- `tools/blender/characters/face/winter_face.py:13`: giữ tâm điều khiển mắt của rig, sửa độ mở, khoảng cách và độ cong hai mí. Thu hàm Em, thu cổ Em và nới cổ Anh. Đặt lại hai tai theo cùng hệ tọa độ đối xứng thay vì co cả hai quanh +109 mm. Giữ nốt ruồi bên +X. Chỉnh sống mũi và môi theo từng vai. Mi trên, đuôi mi và mày có tập đỉnh riêng, không bao gồm mí dưới, tròng hay đốm sáng.
- `face/bake.py:10` và `:85`: vân graphite, pupil, vành, lưỡi sáng, hai phản chiếu; bóng mí trên và nét hồng dưới mi. Bóng mái, môi, cổ và phân ngưỡng SDF được hiệu chỉnh theo mặt. `face/portraits.py:19` chuyển normal từ khối bầu dục dẹt theo chiều sâu, liên tục qua mũi, giảm dần ở cằm; viền vẫn dùng vector hình học riêng. Xuất `_FRINGE_INK` trên eye_over ở cả hai LOD.
- `acting.ts:77`: lớp nét dùng hai bit stencil riêng nếu context có stencil. `src/main.ts:53` thực tế đặt stencil false. Trong cấu hình này chỉ các nét có cờ được nâng thêm độ sâu theo hướng nhìn, giới hạn 43 mm, không tắt depth test. Không thêm lượt vẽ. Tách mái nhẹ khi vào chân dung qua relight của K, Em 0,045 và Anh 0,38 theo trọng số; không sửa shader nguồn của K. `acting.test.mjs` kiểm cả hai nhánh và đổi rig. `verify.mjs` kiểm mốc mí, khép mắt, tai, mặt nạ, phản chiếu, màu và xương.

## Evidence

### Đo trước và sau

Mẫu là tranh 736×736, không có trắc diện hay dữ liệu 3D. Mốc Em: mắt nhìn được x≈433..508, tâm y≈347, mũi y≈436, môi x≈364..437 y≈479, cằm y≈537. Anh: mắt x≈212..317 và 433..539, y≈357, mũi y≈435, môi x≈358..424 y≈510, cằm y≈619. Ước lượng bề ngang mặt dưới tóc W≈305±20 / 415±15 px; tỷ lệ theo W vì thế cũng có sai số. E là bề ngang một mắt, D là chiều cao tâm mắt tới cằm. Không suy chiều cao người, chiều sâu 3D hay vị trí tai khuất từ tranh. Đo GLB trung tính, đơn vị mm, không phải pixel sau bloom. D lần lượt 108,84 / 116,07; W 175,93 / 178,34. Dấu → chỉ T5 sang T6.

| Mốc | Mẫu Em | Em | Mẫu Anh | Anh |
|---|---:|---:|---:|---:|
| E/W | ≈24,6% | 23,78 → 24,38% | ≈25,4% | 23,18 → 25,47% |
| Cao / E | ≈30% | 30,23 → 29,73% | ≈33% | 27,83 → 32,43% |
| E × cao (mm) | | 41,83 × 12,65 → 42,88 × 12,75 | | 41,33 × 11,50 → 45,43 × 14,73 |
| Khe hai mắt / E | khuất | 0,94 → 0,85 | ≈1,1 | 1,00 → 0,96 |
| Tâm mắt tính từ đỉnh / cao đầu | 63% khi cúi, tính cả tóc | 52,0 → 52,0% | bị cắt đỉnh | 51,6 → 51,6% |
| Góc khóe ngoài sau bỏ nghiêng đầu | hơi rủ | −2,6 → −2,6° | gần ngang | 2,0 → 0,9° |
| Iris / E, UV thiết kế | ≈62% | 56,5 → 60,9% | ≈45% | 45,5 → 45,4% |
| Mi trên / dưới ở giữa, bề dày thiết kế | ≈4:1 | 4,42 / 1,36 → 4,76 / 1,04 | ≈5:1 | 3,50 / 1,36 → 4,30 / 1,04 |
| Bề dày mày gần tâm / E | ≈6% | 4,4 → 5,2% | ≈4% | 2,6 → 3,8% |
| Đỉnh mày trên tâm mắt / E | ≈0,55 | 0,60 → 0,54 | ≈0,76 | 0,66 → 0,69 |
| Chóp mũi dưới mắt / D | ≈47% | 36,6 → 43,9% | ≈30% | 39,7 → 31,3% |
| Z mặt xa nhất ở dải mũi | không đo được | 118,63 → 119,85 | không đo được | 121,18 → 120,59 |
| Môi dưới mắt / D | ≈69% | 65,1 → 67,8% | ≈58% | 63,0 → 57,8% |
| Ngang miệng / W ở contour | ≈24% | 19,5 → 22,8% | ≈16% | 14,8 → 16,0% |
| Góc mở cằm xấp xỉ | ≈105° | 117,65 → 111,73° | ≈116° | 117,79 → 119,94° |
| Ngang giữa cổ / W | khuất bởi vòng cổ | 39,9 → 36,2% | ≈56% | 37,1 → 44,9% |
| Cao tai / D | khuất | 40,4 → 35,6% | ≈38% | 33,4 → 38,7% |
| Đỉnh tai dưới mắt (mm) | khuất | −5,05 → 2,64 | thấp hơn ≈0,06 D | 0,64 → 4,56 |
| Phản chiếu / mắt | 1 điểm rõ + ánh ướt | 2 → 2 | 1 điểm rõ + ánh ướt | 2 → 2 |

Đọc POSITION theo TEXCOORD_0: mắt u<416/1024, cao tại u=208/1024; tai v=727/1024; vòng cổ v≈846/1024; cằm lấy góc lớn nhất từ đỉnh cằm tới các đỉnh phía trước ở cao độ +30±4 mm, Z>5 mm. Tranh chỉ ước góc bằng hai cạnh dưới hàm. Độ mở theo mốc T5 không giảm một nửa lần nữa: bản trước đã giảm từ 64/49% về khoảng 30/28% từ các vòng cũ. Giữ 7,5 đầu, 1,70/1,80 m. Cổ Anh vẫn hẹp hơn tranh vì chân cổ tiếp giáp khăn.

### Ảnh đã xem

Đã mở bảng thu nhỏ 95 ảnh ở `lanes/review`, mở riêng `ref-her.jpg`, `ref-him.jpg`, `r20-t5-portrait.jpg`, `r27-k10-yaw.jpg`, `r30-k11-him-yaw.jpg`. T5 có vệt tóc đen rời dưới hai mí Anh; mái Em chặn một mắt. Bản thử đầu tai Em nhô nhọn ra khỏi má và mày khuất. Đã thu, lùi tai và tách lớp mi/mày. Đã xem lại cả sáu bảng liên kết đầu báo cáo. Hai bảng JPEG dùng khung 1280² thu về 640², cùng tỉ lệ mắt tới cằm với tranh. Ảnh gốc chỉ có một góc mỗi người, không tổng hợp góc giả. T5 ở trên, T6 ở dưới. Hai WebP giữ nguyên từng ô 667×375: trái T5, phải T6. Dòng 1 máy chơi thực trong mô phỏng, frame 149. Ba dòng còn lại đặt máy 0/30/60° trong cùng cảnh, đưa morph về trung tính. `proof6.py` so byte RGB sau lưu lossless.

- 0°: Anh thấy rõ vân bên dưới, không còn hai đầu tóc rời dưới mí ở chân dung. Tín hiệu vùng iris theo probe K lúc 667×375 từ 83/78 mẫu lên 119/115. Em còn nốt ruồi và đốm sáng, nét mày qua vùng mái tối. Mái vẫn giữ một mắt khuất theo mẫu.
- 30°: tròng xa Anh còn 65 mẫu thay vì 31, miệng không tách khỏi má. 60°: tròng gần Anh 48 → 112 mẫu, tròng xa 4 → 0, không vẽ xuyên thái dương. Đã kiểm thêm −60°: mắt trái khung của Em bị mái che nhiều. Probe chỉ đếm Anh; không dùng số 0 khi Anh ngoài khung để kết luận về Em.
- Tóc: ảnh chính là tóc trên nhánh. Mẫu Em có đường rẽ cách tâm khoảng 0,2 W và đuôi mái qua mi khoảng 0,10 D. Bản thử S giảm tọa độ đầu lọn mở từ 21 xuống 17 mm so với gốc, hạ độ nhọn bằng nâng đầu lọn 4 mm ở LOD1. Hai chóp phủ mắt Anh từ 3/8 lên 14/16 mm tính từ pivot, mở tóc mai cho thấy tai. Bề ngang chỏm lớn nhất theo guide giữ ±135 mm. Bảng fit là thử riêng có patch, không phải tóc đã nhập. Tóc 3D và mũ vẫn khác tranh, nhất là các khối tóc bên và cắt bằng của Em.

### Lệnh và số thực

Chạy từ gốc. Nguồn astra-local: `assets-src/T-char-face/look/graphite.png`, SHA-256 `ff4ea2a724d6abad1e7e4d5fa40945501f52ee3e712b0b2ba63c1de827f847fd`. Prompt đầy đủ là `PAINTINGS['graphite']` theo phép nối trong `face/sources.py` (không lặp tiền tố); 1024² opaque. Đã mở ảnh trước bake. Dùng lại sumi, veil và rouge đã có ở T. Vân mới nằm trong GLB, không thêm request.

```powershell
python -B tools/blender/characters/face/sources.py
python -B tools/blender/characters/face/bake.py
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup --python-exit-code 1 --python-expr "import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'tools/blender/characters');from build import Tailor,portrait;[portrait(Tailor(who,low),True) for who in ('her','him') for low in (False,True)]"
node lanes/T-char-face/verify.mjs
node --test lanes/T-char-face/acting.test.mjs
npm run typecheck
node --test
npx vite build
```

```text
her height 1.700000 chin 1.473333 heads 7.500
her: 474532 B, 2 draws, 4702 + 24414 = 29116 tris, 75 joints, 15 keys, 17 clips
her_lod1 height 1.700000 chin 1.473333 heads 7.500
her_lod1: 250020 B, 2 draws, 1970 + 9532 = 11502 tris, 75 joints, 15 keys, 17 clips
him height 1.800000 chin 1.560000 heads 7.500
him: 461380 B, 2 draws, 4628 + 21176 = 25804 tris, 70 joints, 15 keys, 17 clips
him_lod1 height 1.800000 chin 1.560000 heads 7.500
him_lod1: 240856 B, 2 draws, 1948 + 9896 = 11844 tris, 70 joints, 15 keys, 17 clips
OK: 1557030 public bytes including 258090 texture bytes
node --test lanes/T-char-face/acting.test.mjs
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0
node --test
ℹ tests 342
ℹ suites 0
ℹ pass 342
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11079.9182
tests exit=0
npx vite build
dist/assets/index-DgNLNJHG.css                  147.49 kB │ gzip:  47.72 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-O0Myh7Os.js                   927.48 kB │ gzip: 354.29 kB
✓ built in 1.25s
build exit=0
```

- Tier 0: 4 draws, 11.504 / 11.846 triangles (Em / Anh). Tier 1 và 2: 6 draws, 22.374 / 23.086 gồm viền và bóng. Runtime K11 nạp LOD1 trước ở mọi tier. Chỉ bản chụp HD dùng mặt đầy đủ với thân LOD1, 5 draws, 17.446 / 17.742. Không suy ngân sách runtime từ tổng GLB đầy đủ.
- Public +22.692 B so với 1.534.338 B, sáu tệp nhị phân trùng SHA-256 trong dist. Đo JS riêng trên cùng bản sao tối thiểu không public, chỉ đổi acting.ts: index 917.091 → 918.079 B (+988 B, gzip Node +313 B). Build gốc có cảnh báo chunk trên 900 kB, cả fixture trước cũng có. Không thêm dependency.
- Trong lượt phát triển, SDF Em hết vùng sáng trước nấc cuối và sai góc khóe Anh ở 99,9% khẩu độ. Đã sửa bias chỉ ở ngưỡng cao và giảm lệch tại khóe, không bỏ test. Lượt suite đầu đếm cả test bản sao đo bundle thiếu fixture, PATH tiến trình phụ thiếu ffmpeg. Chỉ đổi hậu tố các bản sao tạm, dùng PowerShell chuẩn để chạy lại toàn bộ. Fixture build riêng được bổ sung PF-perf và server. Lỗi cục bộ khi thử đường nạp tóc, thụt lề bản nháp và tìm phông được sửa trước khi xuất bảng cuối.

### Chụp GPU ngoại tuyến

Bản sao công cụ K11 gitignored ở `assets-src/T-char-face/t6/`, từ `../K-character/assets-src/character/r11`. Đổi đường dẫn, giữ nguyên shader runtime lấy từ nhánh, cố định pose/máy cho các góc đo; biến thể HD dùng camera dài ở 1,55 m. T5 chụp trước khi thay GLB và acting. Dựng bằng ModernGL trên NVIDIA GeForce RTX 3060, không mở browser/dev server theo coord mục 9. Dòng BLOCKED kèm danh sách rỗng từ harness là viền hoặc nhân vật ngoài khung, không dùng như phép kiểm clipping tự động. Có cảnh báo envMap undefined và 404 VRM tùy chọn; đã kiểm đúng GLB eye_over + Face.

```text
node assets-src/T-char-face/t6/capture.mjs 1 T6 portrait him
python -B assets-src/T-char-face/t6/render.py portrait-0 portrait-30 portrait-60 portrait--60 portrait-live portrait-105 him-0 him-30 him-60 him--60 him-live him-105
rendered 667 375
node assets-src/T-char-face/t6/capture.mjs 1 T6HD portrait him
python -B assets-src/T-char-face/t6/render.py portrait-0 portrait-30 portrait-60 portrait--60 portrait-live portrait-105 him-0 him-30 him-60 him--60 him-live him-105
rendered 1280 1280
node assets-src/T-char-face/t6/capture.mjs 0 tier portrait him hug
python -B assets-src/T-char-face/t6/render.py portrait-live him-live hug-105
node assets-src/T-char-face/t6/capture.mjs 2 tier portrait him hug
python -B assets-src/T-char-face/t6/render.py portrait-live him-live hug-105
python -B lanes/T-char-face/proof6.py
her six portraits, eight full village frames
him six portraits, eight full village frames
```

## Not verified / risks

Không có frame trình duyệt, compositor đầy đủ, phép đo FPS điện thoại hay stencil phần cứng thực. Hai nhánh stencil đã kiểm cấu hình bằng Node, đường dự phòng mới là đường được dựng GPU. Công cụ chụp và PNG nguồn nằm ngoài Git; có thể kiểm GLB đã commit bằng verify.mjs mà không cần các nguồn đó. Không coi hai mẫu 2D là chuẩn chính xác cho các góc bị khuất.

## Requests to coordinator

Nhờ S kiểm và ghép `git apply --check lanes/T-char-face/locks-r6.patch` rồi áp trên locks.py, build cả hai vai, pack lại thân và kiểm trang phục. Đã kiểm patch thuận trên cây hiện hành và đảo trên bản sao dựng thành công; giữ 24.414/9.532 và 21.176/9.896 tam giác thân. Không lấy file thân thử thay vào public. Kiểm lại K12 với camera gần trên điện thoại, nhất là −60° Em, hai đầu chồng nhau và bóng viền cằm.
