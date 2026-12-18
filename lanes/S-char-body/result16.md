# S-char-body, vòng 16: khối tóc và đường chải

Nhánh `lane/s-char-body`, nền S15 `315af73`. [Xem chính diện R44 / S15 / S16](../review/r46-hair-now-new.jpg). Cả ba cột dùng ảnh 755 × 889. Cột giữa là bản dựng lại từ nhánh trước khi sửa mô hình, không lấy ảnh khác góc để thay thế.

## Done

- **Em:** `tools/blender/characters/locks.py:192` tạo một thân tóc hình lưỡi liềm kín, liền từ sau tai xuống lưng, nằm trong nhóm Waves để được kiểm tra và refit cùng lớp ngoài. Tại dòng 225, 12 lọn chính, 10 lọn phủ (4 ở LOD1), ba lọn trước mỗi bên. Xoay bề rộng lọn về phía má thay vì để cạnh mỏng hướng thẳng ra camera. Giữ bề ngang tới phần cuối, thu ngọn lệch nhau. Sáu lọn đi từ thái dương, vào gần cằm rồi mở ra trên ngực. Giữ kẹp hồng, mũ và mái S15.
- **Độ rủ:** `locks.py:386` đổi trọng số qua vùng má, cổ, vai. Dịch đường tâm trước khi bevel để không làm méo bề dày. Lưng tránh đuôi khăn lệch bên ngay trong GLB gốc vì đường nạp game ở `src/character/blender.ts:101` lấy LOD1 trực tiếp. Làm mềm pháp tuyến theo hướng chải ở lọn dài để giảm các vệt sáng gãy khúc khi nhìn nghiêng. Không thêm xương hoặc sửa collider.
- **Anh:** `locks.py:155` nâng chân 9 lọn mái từ 119 lên 135 mm so với mắt (+16 mm), tạo độ phồng dưới trần chiều cao 1,80 m. Ba tầng ngọn, ngôi lệch, hai lọn chải phủ theo ngôi, gáy thu vào cổ ở `locks.py:290`. `tools/blender/characters/build.py:132` giảm trộn pháp tuyến lọn nam với khối đầu từ 0,76 xuống 0,42. Theo nửa ngang đầu 89,17 mm, phần vươn thêm là 11,78 mm và 10,59 mm ở LOD0 và LOD1, dưới giới hạn 12 mm.
- **Hợp đồng K:** cùng một vật liệu thân, UV0 ngang và dọc cung từ 0 tới 1, R là ID/255 (0 cho nền), G nhận diện mái và lọn ôm mặt, B giảm từ 1 xuống 0,09. Dùng lại texture sợi astra-local hiện có; không sinh ảnh mới vì thay đổi nằm ở tiết diện, lớp nền, pháp tuyến và trọng số. Không thay mặt T, shader K, clip, bộ xương hay mã chạy của game.
- **Kiểm thử:** `locks15.test.mjs:47` đo 383 tiết diện ở 75% đầu của các lọn dài trên hai GLB Em và kiểm chân/ngọn mái Anh. `silk13.test.mjs:17` kiểm cả bản gốc và sau fit khi lặng gió, có gió. Mỗi bên lấy 23 hàng từ mắt xuống 220 mm, bước ngang 2 mm, chỉ xét sáu lọn dài ôm mặt. Dải phủ liên tục ít nhất 42 mm ở mỗi hàng, mép trong ở cằm gần tâm hơn tại mắt và ngực. Giữ kiểm mắt và lưng. Không thay test của lane khác.

## Evidence

Đã mở [phản hồi gốc](../review/r44-user-hair-complaint.webp), [Em R44](../review/r44-hair-her-now.jpg), [Anh R44](../review/r44-hair-him-now.jpg), [mẫu Em](../review/ref-her.jpg), [mẫu Anh](../review/ref-him.jpg), [review chính R45](../review/r45-hair-now-new.jpg), hai bảng góc R45, follow, silhouette, motion và [ánh trăng](../review/r45-hairshade-moon.jpg). Ở S15 thấy nền và áo xuyên các dải tách rời. Khi quét GLB LOD1 gốc theo trục Z trên phía +X tại 220 mm dưới mắt, S15 chia thành 82–93, 99–121 và 127–131 mm (bước 1 mm). Đây là lỗi hình học, không phải thiếu màu.

Đã xem lại sáu bảng R46 sau lượt xuất cuối, gồm các PNG cận 30° và 60° trước khi ghép:

- [Ba phiên bản](../review/r46-hair-now-new.jpg): S16 thấy cả hai mắt Em, không thấy các sọc áo chia tách tóc. Mái giữa của Anh kết thúc nhọn, dài hơn hai lọn kế. Tư thế thở, hướng nhìn và ánh sáng không khóa giữa các lượt.
- [Em](../review/r46-hair-her.jpg) và [Anh](../review/r46-hair-him.jpg): S15 trên, S16 dưới. Góc 0°, 30°, 60°, 90°, 180°. Ở 60° lọn gần máy che một phần má Em; khối sau kín ở 180°. Gáy Anh kết thúc bằng nhiều ngọn lệch cao độ, không có mảnh vươn ngang tai. Camera zoom bằng wheel, FOV 43°, khoảng cách ngang 0,82 m. Sai số góc lớn nhất ngay trước ảnh ở 20 khung S16 là 1,18°, S15 là 1,40° nếu làm tròn lên.
- [Theo chân](../review/r46-hair-follow.jpg): 20 ảnh 667 × 375 từ camera game, hai bản và hai vai. Đọc được dáng tổng thể; dùng bảng cận để nhận xét đường chải.
- [Bóng đen](../review/r46-hair-silhouette.jpg): hình chiếu các tam giác tóc trên thân đã skin trong game, bỏ mũ và mặt. Đuôi V có khoảng hở ở ngọn. Trước và sau là hình chiếu đảo nhau, không thay thế ảnh có vật liệu.
- [Chuyển động](../review/r46-hair-motion.jpg): đi, chạy, quay nửa vòng và nhảy bằng phím, dùng camera kiểm tra của S12; ôm và hôn má bằng menu game, HUD thật. Không thấy đuôi khăn xuyên qua khối tóc sau trong ảnh kiểm cuối. Các mốc mắt, mũi, miệng đồng thời thấy đủ 133/133 khung kiểm cảnh ôm ở cả hai vai, có và không có gió.

| Sau giải mã | Em | Anh |
| --- | ---: | ---: |
| Lọn LOD0 / LOD1 | 45 / 34 | 49 / 43 |
| Tam giác tóc LOD0 / LOD1 | 8.346 / 2.500 | 8.916 / 3.476 |
| Thân, mặt, mắt LOD0 / 1 / 2 | 29.266 / 11.532 / 4.868 | 25.828 / 11.868 / 4.946 |
| Khớp tóc có trọng số | 14 | 9 |
| Khớp mô phỏng kể cả vải, tier 0 / 1 / 2 | 16 / 20 / 20 | 11 / 15 / 15 |

Thân một draw; thân + mặt + mắt trước thay đồ 3 draw, 3 vật liệu mỗi LOD. Sau cắt theo trang phục Đông ấm, thân và áo lần lượt 5.088 + 6.472 và 5.848 + 6.804 tam giác. Tính thêm mặt và mắt LOD1: tier 0 không viền 4 draw (13.560 / 14.624 tam giác); tier 1 và 2 có viền thân và áo 6 draw (20.160 / 21.984). Đếm theo index và pass, không tính phụ kiện rời, bóng, hơi thở, hậu kỳ. Tổng bốn GLB giảm 4.352 byte; hai bin MO tăng 2.328 byte. Chunk chính không đổi (962,86 kB, gzip 367,59 kB). Đã so hash bốn GLB đối chứng với Git và so từng byte bốn GLB mới giữa public và dist.

### Lệnh và log

PowerShell từ gốc repo, Blender 5.1.2, Node 24.18.0. Lệnh đối chứng đầu tiên chạy **trước khi thay GLB**, ảnh bằng Chromium headless qua route đọc dist, không khởi động dev server. Các lệnh xuất cần nguồn đã có ở assets-src/characters. Mã ghép và chụp dùng chung với S15, truyền r16 để không ghi đè bằng chứng cũ.

~~~powershell
npx vite build --outDir assets-src/S-char-body/r16/dist-before
$env:QA_TIER='2'
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
node lanes/S-char-body/game9.mjs r16 before
$env:PYTHONDONTWRITEBYTECODE='1'
$env:BLENDER_PATH='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $env:BLENDER_PATH -b --factory-startup --python-exit-code 1 -P tools/blender/characters/build.py -- her him
node tools/blender/characters/pack.mjs
npm run models:refit
node tools/blender/characters/verify.mjs public/characters
node --test lanes/S-char-body/*.test.mjs lanes/MO-model/model.test.mjs
npm run typecheck
node --test
npx vite build
node lanes/S-char-body/game9.mjs r16
node lanes/S-char-body/game9.mjs r16 motion
python -X utf8 lanes/S-char-body/sheets15.py r16
git diff --check
~~~

Tất cả lệnh trên thoát 0 ở lượt nghiệm thu. Trích log cuối; false trong log chuyển động là không dùng mặt nạ alpha cũ.

~~~text
her 24414 triangles, 1252724 bytes, 1066884 buffer, 17 clips
her_lod1 9532 triangles, 871764 bytes, 685972 buffer, 17 clips
him 21176 triangles, 1094472 bytes, 914572 buffer, 17 clips
him_lod1 9896 triangles, 840776 bytes, 660924 buffer, 17 clips
before 574 objects, 65 failed, 4221 contacts
after 574 objects, 0 failed, 0 contacts
her lod1:herBody pass 3 9532 -> 3628 tris, error 0.00569 broken fans 0
her 90464 bytes
him lod1:himBody pass 1 9896 -> 3706 tris, error 0.00731 broken fans 0
him 67524 bytes
her before 47 palette 51 tris/draws/mats/joints/influences 29266/3/3/47/2 11532/3/3/47/2 4868/3/3/47/2
him before 66 palette 60 tris/draws/mats/joints/influences 25828/3/3/60/2 11868/3/3/60/2 4946/3/3/57/2
public/characters/her/her.glb 254 sections 29.36..44.70 x 6.03..9.94 mm
public/characters/her/her.glb 45 locks 17 framing; outer X 157.73 mm
public/characters/her/her_lod1.glb 129 sections 29.37..44.01 x 6.04..9.27 mm
public/characters/her/her_lod1.glb 34 locks 15 framing; outer X 147.78 mm
public/characters/him/him.glb fringe tips -16.12..26.19 mm
public/characters/him/him.glb 49 locks 13 framing; outer X 100.95 mm
public/characters/him/him_lod1.glb fringe tips -16.10..26.19 mm
public/characters/him/him_lod1.glb 43 locks 13 framing; outer X 99.76 mm
tier 0 rays 10041 gust mm 4.96/11.01/14.48/4.96/11.01/14.48
tier 1 rays 10041 gust mm 4.97/10.96/14.48/4.97/10.96/14.48
tier 2 rays 10041 gust mm 4.97/10.96/14.48/4.97/10.96/14.48
ℹ pass 35
ℹ fail 0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
V23 her wind off L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 her wind 0.35 L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 him wind off L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
V23 him wind 0.35 L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
ℹ tests 453
ℹ suites 0
ℹ pass 453
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11561.828
dist/assets/index-B23x2JB6.js                   962.86 kB │ gzip: 367.59 kB
✓ built in 825ms
(!) Some chunks are larger than 900 kB after minification. Consider:
158.0.8127.18 [ 667, 375, 2 ]
her 2 5088 6472 false idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 180.84339294749998
him 2 5848 6804 false idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 180.17746487745592
Page errors: 0
lanes\review\r46-hair-now-new.jpg (2313, 1978) 1579930
lanes\review\r46-hair-her.jpg (2822, 1496) 1540682
lanes\review\r46-hair-him.jpg (2822, 1496) 1549374
lanes\review\r46-hair-follow.jpg (2772, 1528) 2208493
lanes\review\r46-hair-silhouette.jpg (1488, 1448) 151501
lanes\review\r46-hair-motion.jpg (2622, 1117) 1590900
~~~

## Not verified / risks

- Một lần chụp đối chứng đầu lệch góc do nhân vật tự ngoái. Đã chờ và xoay lại, không nới điều kiện. Lần thử quay đầu dùng nhầm phím của preset cũ, đã đưa S16 về preset S15. Cả ba lượt chụp dùng trong báo cáo đều báo Page errors: 0.
- Thử nghiệm đầu từng thấy đuôi khăn lộ sau lưng và bốn ca V23 không đạt do lọn sát má đi theo ngực khi ôm. Đã sửa đường rủ và trọng số ở nguồn. CSV trước fit cuối không còn cặp waves/locks với áo hoặc khăn, nhưng các nhóm khác vẫn có tiếp xúc. Sau fit MO: 574 đối tượng, 0 lỗi, 0 tiếp xúc theo tập tư thế kiểm. Đây không phải cam kết mọi tam giác ở mọi khung hình, mọi tổ hợp phụ kiện đều không giao nhau.
- Chưa đo FPS thiết bị thật hoặc kiểm bản ghép shader nhánh khác. Vite vẫn cảnh báo chunk trên 900 kB như đối chứng. Hai VRM tùy chọn vượt ngân sách, test dự phòng đạt.

## Requests to coordinator

Tích hợp bốn GLB và kết quả refit cùng nhau. Khi ghép K, soi lại độ tách lọn dưới ánh trăng ở góc 30° và 60°. Không cần đổi hợp đồng. Không merge, push hay deploy từ lane này.
