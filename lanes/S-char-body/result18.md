# S18 | Tóc ôm má, từ thái dương xuống ngực

Nhánh `lane/s-char-body`, nền `426d87a`. Tiếp tục phần S17 chưa commit, không reset. [Em: TARGET / r49 / S18](renders/round18/s18-hair-her.jpg) và [Anh: TARGET / r49 / S18](renders/round18/s18-hair-him.jpg).

## Done

- `tools/blender/characters/locks.py:241`: mỗi bên có lọn ngắn 16 mm ôm má và lọn ngoài 21 mm đi qua hàm, rủ trước khăn đến ngực. Lọn ngoài của S17 đi vòng về lưng và thuộc `Waves`, nên refit còn kéo nó ra sau. Cả hai nay dùng `Sideburns`, chung đường chuyển trọng số ở má. Đưa hai sợi mảnh rời mặt về lớp ngoài. Sửa đường cong qua cổ và đầu lọn bên phải nhân vật để tránh cả đuôi khăn len.
- `locks.py:137`, `:182`, `:204`: nới chân tóc ngay thái dương, cuộn hai mép lớp lót liên tục về trước tai, chồng ba lọn rộng 30 mm mỗi bên theo các trục khác nhau. Chừa độ phủ khi K vén tóc ở góc ba phần tư. Giữ 5 lọn mái chính và 3 lọn phụ; dịch ngọn mái ngoài phía +X thêm 2 mm ngang, nâng 2 mm để không chạm tia ở đuôi mắt. Không đổi mũ, kẹp, các lọn chính sau lưng hay shader.
- `locks.py:19`, `:324`: giữ hệ tiết diện kín và taper theo chiều dài cung của S17, kể cả mái chải lệch và gáy thu của Anh. Hai GLB Anh xuất lại **trùng SHA-256 với S17 trước khi sửa**: `FBCA5C9D9D84457D313AC422A0DB7C25FAE5B99569F85967945AB353F5A1E30E` và `C68E845ED1FDEE408786F782E0685316151CBA3D1A4DE66E9F2B806063C0BCB4` (LOD0, LOD1).
- `tools/blender/characters/build.py:80` và `:179`, `pack.mjs:64`: pháp tuyến ánh sáng riêng với `_OUTLINE`, UV0 ngang lọn và dọc cung gốc 0 tới ngọn 1, UV1 theo dải sáng chung. RGB = ID/255, cờ lọn ôm mặt, độ rộng viền. `verify.mjs:13` giải mã WebP và kiểm mặt 2048/1024, thân vẫn 1024. Không thêm ảnh astra-local vì khe hở và sợi chéo là hình học, không phải lỗi bề mặt. Không thay mặt T, mã game, rig, clip, dependency hoặc chỉ mục cắt tủ đồ.
- `lanes/S-char-body/locks15.test.mjs:35`, `silk13.test.mjs:51`, `clearance17.py:16`: kiểm kênh dữ liệu, tiết diện, khe mái, tia hướng ra từ hai mắt ở 30°/60°, độ kín hai bên ở 60°/90°, lọn qua ngực và tiếp xúc tam giác. Trong quá trình chỉnh, test bắt được tia đuôi mắt +50/+5 mm ở 60° và khe +30/-40 mm khi có gió. Đã sửa mô hình, không bỏ hai mẫu kiểm.

## Evidence

Đã mở [phản hồi R44](../review/r44-user-hair-complaint.webp), [R46 Em](../review/r46-hair-her.jpg), [r49 trong game](../review/r49-faces-ingame.jpg), tranh đích trong `lanes/T-char-face/target/`, hai bảng `renders/round17/s17-hair-her.jpg`, `renders/round17/s17-hair-him.jpg` và ảnh cận PNG. Hai ảnh S17 là đầu vào cục bộ. S17 lộ da giữa các dải sát tai và lọn ngắn dừng trước cổ. Đã xem lại bản cuối của cả năm bảng sau:

1. [Em](renders/round18/s18-hair-her.jpg): mái trước có khoảng sáng, mắt đọc được ở 0°, 30° và 60°. Không còn sợi chéo rời trên má hoặc các sọc da xuyên qua tóc thái dương ở góc 60°/90°. Lọn gần máy đi trước khăn. Ở 90° tóc che tai và một phần má nhiều hơn tranh; còn khoảng cổ tự nhiên dưới chỗ tách lọn. Lưng giữ đuôi lệch.
2. [Anh](renders/round18/s18-hair-him.jpg): mái rẽ lệch, các ngọn tách, lọn mai thu nhọn và gáy còn tầng. Không thay mẫu đã duyệt.
3. [Camera đi bộ](renders/round18/s18-hair-follow.jpg): cả hai vai, mỗi bản 5 góc, nguồn 667 × 375. Góc đi bộ theo thân, góc cận theo hướng đầu.
4. [Bóng tóc](renders/round18/s18-hair-silhouette.jpg): chiếu tam giác đã skin trong game, không có mũ và mặt. Trước và sau là hình chiếu đảo nhau, không thay cho ảnh vật liệu.
5. [Chuyển động](renders/round18/s18-hair-motion.jpg): đi, chạy, quay, nhảy qua phím và camera kiểm của S12, ôm và hôn má qua menu. Không thấy sợi vắt qua mắt hay đuôi khăn xuyên tóc trong các khung đã xem. Hai lượt chụp cuối đều báo 0 lỗi trang.

Ảnh cận thật 755 × 889, tier 2, FOV 43°, khoảng cách ngang 0,82 m. Góc đo ngay trước chụp Em: 0,08° / -29,85° / -60,81° / -90,93° / -178,94°. Sai số lớn nhất cả 10 khung cận dưới 1,35°. Cột TARGET dùng tranh ba phần tư lật ngang cho cả 30° và 60°, không có tranh sau lưng. Cột r49 dùng lại PNG gốc `assets-src/S-char-body/r17/before` của lượt chụp trước khi đổi mô hình. Đã so git hash-object: cả 8 GLB thân và mặt trong `r17/dist-before` khớp nền `426d87a`; cả 8 GLB trong `dist` cuối khớp `public`. Chuyển động thở, ánh sáng, HUD và hướng cúi không đồng bộ giữa hai lượt.

| Phép đo | Em | Anh |
| --- | ---: | ---: |
| Lọn LOD0 / LOD1 | 40 / 32 | 49 / 34 |
| Tóc, tam giác LOD0 / LOD1 | 8.346 / 2.500 | 8.916 / 3.476 |
| Thân + mặt + mắt, tam giác LOD0 / LOD1 / LOD2 | 29.030 / 11.476 / 4.874 | 25.624 / 11.828 / 4.940 |
| GLB thân, byte LOD0 / LOD1 | 1.265.792 / 877.204 | 1.108.284 / 844.764 |
| Xương tóc có trọng số | 14 | 9 |
| Khớp mô phỏng gồm vải, tier 0 / 1 / 2 | 16 / 20 / 20 | 11 / 15 / 15 |

Thân 1 draw, 3 draw với mặt và mắt cho từng LOD cơ sở. Trong game Đông ấm, thân cắt + áo là 5.088 + 6.472 / 5.848 + 6.804 tam giác. Cộng mặt và mắt LOD1: tier 0 không viền 4 draw (13.504 / 14.584 tam giác), tier 1 và 2 với viền thân và mặt 6 draw (20.048 / 21.888). Tính theo chỉ mục và pass, không tính phụ kiện, bóng hoặc hậu kỳ. Bốn GLB tăng 36.308 byte so với r49, hai bin refit giảm 2.148 byte. Chunk `index-D4zdulkG.js` giữ 964.390 byte như đối chứng.

### Lệnh đã chạy và trích log

PowerShell từ gốc repo, Blender 5.1.2, Node 24.18.0. Dùng nguồn sẵn có trong `assets-src/characters`, Chromium headless đọc build qua route cục bộ, không mở dev server.

```powershell
$env:BLENDER_PATH='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$env:PYTHONDONTWRITEBYTECODE='1'
& $env:BLENDER_PATH -b --factory-startup --python-exit-code 1 -P lanes/S-char-body/clearance17.py
& $env:BLENDER_PATH -b --factory-startup --python-exit-code 1 -P tools/blender/characters/build.py -- her him
node tools/blender/characters/pack.mjs
npm run models:refit
node tools/blender/characters/verify.mjs public/characters
node --test lanes/S-char-body/*.test.mjs lanes/MO-model/model.test.mjs
npm run typecheck
node --test
npx vite build
$env:QA_TIER='2'
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
Copy-Item -LiteralPath assets-src/S-char-body/r17/before -Destination assets-src/S-char-body/r18/before -Recurse
node lanes/S-char-body/game9.mjs r18
node lanes/S-char-body/game9.mjs r18 motion
python -X utf8 lanes/S-char-body/sheets15.py r18
git diff --check
```

Mỗi lệnh nghiệm thu cuối thoát 0. Bốn GLB chạy đủ 17 clip. 33 mẫu tư thế × 2 vai × 2 LOD × trước/sau fit: 264 lượt, không có nhóm giao trong các vùng kiểm. V23 kiểm đồng thời hai mắt, mũi và miệng đạt 133/133 ở cả hai vai, gió tắt và 0,35. Các dòng `false` khi chụp chuyển động là không dùng mặt nạ alpha cũ.

```text
before 576 objects, 65 failed, 4221 contacts
after 576 objects, 0 failed, 0 contacts
her lod1:herBody pass 2 9532 -> 3634 tris, error 0.00544 broken fans 0
her 88356 bytes
him lod1:himBody pass 3 9896 -> 3700 tris, error 0.00516 broken fans 0
him 67488 bytes
public/characters/her/her.glb open fringe % 31.6 gaps at +35 mm [ 4, 7, 8, 2, 2 ]
public/characters/her/her_lod1.glb open fringe % 31.8 gaps at +35 mm [ 4, 7, 8, 2, 2 ]
tier 0 rays 14979 gust mm 4.96/11.01/14.48/4.96/11.01/14.48
tier 1 rays 15028 gust mm 4.97/10.96/14.48/4.97/10.96/14.48
tier 2 rays 14986 gust mm 4.97/10.96/14.48/4.97/10.96/14.48
ℹ pass 35
ℹ fail 0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
ℹ tests 462
ℹ suites 0
ℹ pass 462
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11264.4678
dist/assets/index-D4zdulkG.js                   964.39 kB │ gzip: 368.11 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 710ms
158.0.8127.18 [ 667, 375, 2 ]
her 2 5088 6472 false idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 180.19551836942608
him 2 5848 6804 false idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 179.41944171357562
Page errors: 0
```

## Not verified / risks

- Kiểm tam giác xét khăn, đuôi khăn, áo, lông và các lọn gần mặt dưới mốc mắt +41 mm; không xét phần chân tóc cố ý cắm vào đầu. Tia trên GLB thô và sau fit (lặng gió, có gió) không mô phỏng phép vén tóc riêng của shader. Ảnh game kiểm bổ sung cho các góc đã nêu, không đảm bảo mọi tổ hợp trang phục, ánh sáng và từng khung hình.
- Đã sửa các tiếp xúc tạm với đầu, khăn và bộ len trong quá trình chỉnh. Một lượt ghép JPG gặp `OSError 22`; đã tắt cache đọc ảnh, ghép lại thành công và xem đủ 5 tệp cuối. Cảnh báo chunk trên 900 kB và VRM tùy chọn vượt ngân sách vẫn có. Chưa đo FPS điện thoại thật hoặc kiểm bản tích hợp shader nhánh khác.

## Requests to coordinator

Ghép đồng thời bốn GLB, hai bin và hai CSV do `models:refit` sinh. Không sửa mã MO. Khi tích hợp K, đối chiếu lại góc 60° dưới trăng và 90° với bảng Em để kiểm độ vén tóc. Không merge, push hay deploy từ lane này.
