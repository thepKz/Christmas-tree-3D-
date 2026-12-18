# T-char-face 11 | Mẫu 05

Đối chứng T10 trên `af52bb1`, nhánh `lane/t-char-face`. [Chồng 50%](renders/round11/overlay.jpg) | [Biểu cảm](renders/round11/expressions.jpg) | [Khối mặt](renders/round11/form.jpg) | [Tier 0](renders/round11/low.jpg)

## Kết quả và ảnh đã xem

| Vai | Mẫu 05 | Mẫu, T10, T11 dưới trăng | Mẫu, T10, T11 dưới đèn | Khung 755 × 889 |
|---|---|---|---|---|
| Công Túa | [Gốc](target/her.webp) | [4 góc](renders/round11/her-moon.jpg) | [4 góc](renders/round11/her-lamp.jpg) | [PNG](renders/round11/her-full.png) |
| Anh | [Gốc](target/him.webp) | [4 góc](renders/round11/him-moon.jpg) | [4 góc](renders/round11/him-lamp.jpg) | [PNG](renders/round11/him-full.png) |

Trước khi sửa đã mở hai mẫu, [Em trăng](../review/r47-face-her-moon.jpg), [Anh trăng](../review/r47-face-him-moon.jpg), [Em đèn](../review/r47-face-her-lamp.jpg), [Anh đèn](../review/r47-face-him-lamp.jpg) và [biểu cảm T10](../review/r47-face-expressions.jpg). Mắt tròn, tròng nhỏ, mũi gần môi và nụ cười sát cằm. Không lấy các bản cũ làm mẫu vẽ.

Đã mở cả tám bảng và hai PNG ở trên. T11: tròng tối chạm hai mí, mi trên phủ tròng, bầu mắt Anh hẹp hơn Em. Ở 30° còn thấy phần mắt xa, ở 60° có nét hất đuôi. Má Em có sắc hồng chạy ngang, nốt ruồi bên phải ảnh. Môi khép khi nghỉ; chớp mất hai phản sáng, ngạc nhiên mở miệng. Ảnh chồng: môi và cằm gần mốc, khoảng cách hai tròng vẫn rộng hơn tranh, đặc biệt ở Anh. Ánh da dưới trăng trầm hơn nền ngà của mẫu. Mái che một phần mày và đuôi mi Em; ở 90° tóc dài che cả môi và cằm. Bảng khối tạm ẩn thân và tóc để kiểm riêng đường má, mũi và cằm, không thay ảnh mặc đồ. Mẫu chỉ có một góc ba phần tư nên dùng chung, lật ngang mẫu nghiêng để cùng hướng nhìn.

## Thay đổi

- `tools/blender/characters/face/winter_face.py:13,95,134,320,371`: đặt lại khe mắt, cắt tròng bằng đường mí, dải UV mi, nếp mí và mày, hai lớp phản sáng. Nâng mũi, môi, điều chỉnh vòng má, góc hàm và cằm. Giữ pivot, 15 morph mặt, 10 morph mắt, khớp hàm, nguyên âm, wink, chớp từng mắt và mask tóc.
- `tools/blender/characters/face/bake.py:12,54,111,130`: lấy vùng tròng trực tiếp từ tranh 05 kết hợp vân sumi, graphite, mica và pearl đã tạo bằng astra-local. Không sinh mẫu khác. Sơn quầng khóe, má, nét chóp ngắn, ánh mũi và môi. Không tô khối lên da. `portraits.py` chọn atlas sRGB 2048 cho bản cận và 1024 cho LOD1, SDF lossless 1024 riêng. Cập nhật GLB và `face_sdf.md` hai vai. Không sửa runtime K, tóc S, xương hay test AN.
- `landmarks.test.mjs:31` đo trên dữ liệu thật sau xuất. `verify.mjs` kiểm cả hai độ phân giải, UV, mask, góc cằm, rig và clip. `models:refit` sinh lại đúng hai CSV và hai BIN MO, gồm cả số liệu tóc từ thân đang có trong checkout. Không sửa mã MO.

## Mốc kiểm

Đo pixel ở ô đầu, y=0 tại đỉnh ảnh; tóc chạm mép nên mốc đỉnh là xấp xỉ. Em: má x180..394, mắt 190..258 và 316..384, y mắt/mũi/môi/cằm 226/284/317/378. Anh: má x170..388, mắt 182..252 và 310..380, y 218/287/323/400. Đo khe mắt không cộng đuôi mi, chiều ngang má từ mặt cắt da trước tại eyeLine rig trừ 16 mm. Y chuẩn hóa từ đỉnh tới đáy cằm; trên GLB dùng crown của skeleton, không tính mũ. Kiểm thêm vị trí mũi và miệng trong riêng đoạn mắt tới cằm.

| Vai | Rộng mắt / má | Cao mắt / má | Y mắt | Y mũi | Y môi | Y cằm |
|---|---:|---:|---:|---:|---:|---:|
| Em 05 | .3178 | .1262 | .5979 | .7513 | .8386 | 1 |
| Em LOD0 | .3242 | .1255 | .5554 | .7265 | .8194 | 1 |
| Em LOD1 | .3300 | .1277 | .5554 | .7265 | .8194 | 1 |
| Anh 05 | .3211 | .0688 | .5450 | .7175 | .8075 | 1 |
| Anh LOD0 | .3296 | .0754 | .5442 | .7208 | .8086 | 1 |
| Anh LOD1 | .3346 | .0766 | .5442 | .7208 | .8086 | 1 |

Sai số tương đối chiều ngang tối đa khoảng 4,2% (giới hạn 8%); chênh dọc tối đa 4,25% chiều cao (giới hạn 5%). Ảnh chồng chỉ tịnh tiến và co đều, canh ngang mắt và đáy cằm, không nắn riêng trục X. Điểm ảnh game y mắt 434/420, cằm 590.

## Lệnh và kết quả

~~~powershell
python -B tools/blender/characters/face/bake.py
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup --python-exit-code 1 --python-expr "import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'tools/blender/characters');from build import Tailor,portrait;[portrait(Tailor(who,low),True) for who in ('her','him') for low in (False,True)]"
GLB him face_lod1.glb 258156
npm run models:refit
before 574 objects, 65 failed, 4221 contacts
after 574 objects, 0 failed, 0 contacts
him lod1:Face pass 1 1456 -> 840 tris, error 0.00300 broken fans 0
him 67524 bytes
her 1024 1024 294944 bytes
him 1024 1024 287050 bytes
node lanes/T-char-face/verify.mjs
her: 553920 B, 2 draws, 4616 + 24414 = 29030 tris, 75 joints, 15 keys, 17 clips
her_lod1: 262088 B, 2 draws, 1944 + 9532 = 11476 tris, 75 joints, 15 keys, 17 clips
him: 529868 B, 2 draws, 4448 + 21176 = 25624 tris, 70 joints, 15 keys, 17 clips
him_lod1: 258156 B, 2 draws, 1932 + 9896 = 11828 tris, 70 joints, 15 keys, 17 clips
OK: 1637316 public bytes including 189290 texture bytes
node --test lanes/T-char-face/*.test.mjs lanes/MO-model/model.test.mjs lanes/S-char-body/silk14.test.mjs src/character/moments.test.mjs lanes/AN-anim/kinematics.test.mjs
ℹ tests 69
ℹ pass 69
ℹ fail 0
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
node --test
ℹ tests 459
ℹ suites 0
ℹ pass 459
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 16558.6033
npx vite build
dist/assets/index-QAdfdlAk.js                   964.78 kB │ gzip: 368.17 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 772ms
~~~

Typecheck, test, refit và build đều thoát 0. JS giữ nguyên so với T10. Dung lượng mặt tăng 38.888 byte từ 1.598.428 byte. Hai primitive mỗi mặt trước lượt vẽ viền. LOD xa sau refit: 840 + 400 tam giác mỗi đầu.

## Chụp lại và giới hạn

Chrome headless 158.0.8127.18, Playwright có sẵn, không cài gói, không dev server. `capture10.mjs:97` chạy từng phiên, chỉ đọc dist qua route nội bộ, vào làng, dùng orbit game, đặt trăng/đèn. Riêng chế độ FACE_CAPTURE căn camera theo xương đầu trong lúc render ở 0/30/60/90°, FOV 43°, cách điểm ngắm 0,774 m, trả camera ngay sau khung. Dải biểu cảm áp morph trực tiếp. Cảnh nền, tóc, hướng mắt và tư thế vẫn chuyển động. T10 lấy từ dist trước chỉnh sửa, T11 từ dist sau refit. Các tệp thô và log ở thư mục bỏ qua Git.

~~~powershell
$env:FACE_CAPTURE='assets-src/T-char-face/t11/'
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:NODE_PATH=node -p "require('path').dirname(require('path').dirname(require.resolve('playwright')))"
# Trên af52bb1 trước khi thay GLB: npx vite build --outDir assets-src/T-char-face/t11/dist-now
# Trên T11 sau khi build dist:
node lanes/T-char-face/capture10.mjs now 2 > assets-src/T-char-face/t11/now2.log
node lanes/T-char-face/capture10.mjs new 2 > assets-src/T-char-face/t11/new2.log
node lanes/T-char-face/capture10.mjs new 0 > assets-src/T-char-face/t11/new0.log
python -B lanes/T-char-face/proof11.py
now2 16 OK
new2 26 OK
new0 16 OK
~~~

- V23 ban đầu trượt mí khép sau khi hạ mắt. Đã chỉnh cung mí; cả bốn ca hai vai có/không gió đạt 133/133 khung, mí 1,000, cười ít nhất 0,373. Đã giảm dải phản quang sát mí dưới Anh sau khi LOD1 vượt ngưỡng. Cập nhật vùng đo môi tránh lấy cả mũi, đo hàng gốc mũi ở cả LOD thưa.
- Một số lần chụp dừng vì camera orbit tự do không ở 0,82 m. Chế độ căn khung kiểm đúng khoảng cách máy đang render, không bỏ kiểm tra orbit bình thường. Lượt T11 tier 2 cuối: khoảng orbit 0,713..0,820 m, cả 26 khung chân dung đo 0,774 m. Khi vừa vào làng có GL 1281 ở một số lần, kể cả lượt cuối tier 2. Chưa tìm nguyên nhân; trước khi quay về 0, cả 58 điểm chụp GL 0, không lỗi trang hay shader. Chưa kiểm FPS hoặc máy thật.
- Đề nghị S kiểm thêm lọn tóc trước má Em ở 60/90°. Khi ghép thân hoặc tóc khác cần refit lại. Không thay trang phục hay HUD trong lane này.
