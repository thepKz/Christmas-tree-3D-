# T-char-face 10 | Công Túa và Anh

[Trong làng, nguyên khung](../review/r47-face-full.jpg) | [Biểu cảm](../review/r47-face-expressions.jpg) | [20 thiết kế](../review/r47-face-targets.jpg)

Mốc trước: `eadc7bf` trên `lane/t-char-face`. Cùng bản game, tóc S15, trang phục mùa đông và shader K15, chưa ghép K16. Không sửa thân, xương, camera, mã K, S hay AN.

## Đã làm

- Đã xem `r47-face-now.jpg`, `r46-k15-s15.jpg` và `r46-k15-lamp.jpg` trước khi dựng. Lỗi rõ nhất là mảng tối dọc mũi, viền sáng dưới mí, môi dày và đường hé trắng. Ảnh gốc vẫn giữ trong `lanes/review/`.
- Đã mở từng tờ astra-local, 10 tờ × 2 nhân vật nguyên gốc × 3 góc. Chọn [Em 05](target/her.webp) và [Anh 05](target/him.webp) vì ánh mắt than và xám, đuôi mi, tóc đen kẹp hồng và nụ cười kín. Ảnh không đưa vào game. Tạo atlas từ đầu theo mốc mới, dùng lại tranh tròng sumi, graphite, pearl và mica của lane cho vân. Không sao chép khuôn mặt mẫu.
- `tools/blender/characters/face/winter_face.py:13` thay tỉ lệ, `:150` thu hàm, cổ và đổi các vòng cằm. `:239` dựng lại khẩu hình, chỉnh tiếp tuyến ở hai khóe để không gấp lớp khi cười. `:320` hai chấm sáng, `:372` mí, mi và mày. Xuất đủ hai LOD, giữ 15 morph mặt, 10 morph mắt, năm nguyên âm, chớp riêng, wink và mặt nạ xuyên mái.
- `face/bake.py:10` tách đồng tử, viền tối, vân và cung sáng dưới. `:44` thu ngưỡng bóng về chóp mũi. `:82` thay quầng dưới mắt bằng dải hồng ngang, giữ nốt ruồi bên phải ảnh Em. `:99` môi nét mảnh và điểm sáng nhỏ. G da mặt phẳng, không còn khối má, hàm, sống mũi hay bóng tóc tô sẵn. `face/portraits.py:46` giảm nhiễu pháp tuyến. Đã cập nhật hai `face_sdf.md`, bản đồ rời và bốn GLB.
- `acting.ts:205` ưu tiên ống kính khi chân dung, hướng tới tầm mắt người cạnh bên khi đứng gần, không dõi theo camera xa lúc đứng một mình. Vẫn nhường cho diễn xuất có hướng, chuyển động và lời thoại. `acting.test.mjs:184` thử cả ba trạng thái trong một lượt.

## Các ảnh đã mở và kiểm

| Vai | 755 × 889, trăng | 755 × 889, đèn | 667 × 375, trăng | 667 × 375, đèn |
|---|---|---|---|---|
| Em | [Cận](../review/r47-face-her-moon.jpg) | [Cận](../review/r47-face-her-lamp.jpg) | [Bám](../review/r47-face-follow-her-moon.jpg) | [Bám](../review/r47-face-follow-her-lamp.jpg) |
| Anh | [Cận](../review/r47-face-him-moon.jpg) | [Cận](../review/r47-face-him-lamp.jpg) | [Bám](../review/r47-face-follow-him-moon.jpg) | [Bám](../review/r47-face-follow-him-lamp.jpg) |

- Đã soi các bản thử, cận 0°, 30°, 60°, 90°, camera bám thêm 180°, năm biểu cảm mỗi vai và 16 khung tier 0. Bản thử đầu quá phẳng ở góc 60°, tia ôm không chạm sống mũi. Đã trả khối sống mảnh, không trả mảng xám. Lượt sau thu quầng bạc và di chuyển chấm phản sáng nhỏ vào tròng. Ở góc thẳng môi đã khép, góc ba phần tư không còn viền son đỏ đậm. Khi chớp mắt, vệt phản sáng biến mất. Ở 90° một lọn tóc che một phần má và mi Em.
- Browser theo yêu cầu riêng ROUND10, theo cách S15/K15: Chrome headless 158.0.8127.18 chạy tuần tự, Playwright đọc dist qua route nội bộ, chặn mạng ngoài và service worker, không dev server. Mở thư, đi vào làng, lăn tới gần, xoay bằng pointer; giữ HUD và hậu kỳ. Trăng 1,28; đèn thử #ffce95 công suất 4,45 kèm trăng 0,46. Chỉ ép morph khi chụp dải biểu cảm. Hai lượt độc lập, thời gian idle, tóc, tuyết và người đứng cạnh không đồng bộ.
- 36 khung trước và 62 sau, gồm 26 khung tier 2 (10 biểu cảm), 20 tier 1 và 16 tier 0 cho bản mới. Góc ghi trước chụp sai số dưới 5° khi cận, dưới 0,03° khi bám. Khung cận 43°, 0,82 m, bám 59,5°, khoảng 3,54 m ngang. Các ô cận cắt 442 × 442 từ ảnh trình duyệt, không phóng, không vẽ đè lên mặt. Ảnh mẫu xoay ngang cho cùng hướng nhìn, hai hàng 30° và 60° cùng đối chiếu bản vẽ 3/4. Ảnh bám nguyên khung.

## Đo trên tệp xuất

`landmarks.test.mjs` cắt lưới theo chiều ngang, loại đảo UV tai và cổ. Đường mắt từ đỉnh tóc không tính mũ tới cằm, mũi và miệng từ cằm tới đường mắt. Cột tròng là ước lượng phần màu trong viền tối từ cung sáng của atlas, không tính toàn bộ viền đen. Khe giữa hai mép ở tâm lúc nghỉ là 0,016 mm, tránh đỉnh trùng, không thấy răng.

| Bản | Đường mắt | Cao mắt / ngang mặt | Tròng / cao mắt | Mũi | Miệng | Ngang miệng / mắt | Hàm / má |
|---|---:|---:|---:|---:|---:|---:|---:|
| Em | 51,97% | 12,48% | 74,68% | 36,74% | 22,91% | 0,922 | 0,503 |
| Em LOD1 | 51,97% | 12,84% | 74,68% | 36,74% | 22,91% | 0,922 | 0,510 |
| Anh | 51,98% | 10,16% | 75,46% | 36,44% | 22,94% | 0,929 | 0,561 |
| Anh LOD1 | 51,98% | 10,42% | 75,46% | 36,44% | 22,94% | 0,929 | 0,567 |

Mặt riêng: tier 0 gồm Face và eye_over, 2 draw, Em 1.976 / Anh 1.948 tam giác. Tier 1 và 2 thêm viền Face (1.488 tam giác), 3 draw, Em 3.464 / Anh 3.436. Đây là tổng hình học LOD1 theo pass, không phải số draw toàn cảnh. Số tam giác tính bằng chỉ mục GLB, chưa cộng viền, bóng hay đồ mặc rời. Game tải LOD1 cho cả ba tier trong bộ chụp (thân 9.532 / 9.896 tam giác khi đo tệp; hình học runtime có thể được tối giản). Sáu tệp mặt 1.736.810 → 1.598.428 B, giảm 138.382 B. Texture tổng 97.428 B. SHA-256 sáu tệp ở dist/characters đều khớp public/characters. Fit MO tăng tổng 4 B, hai CSV chỉ đổi bốn hàng Face mỗi tệp. Index 964,73 → 964,78 kB, gzip 368,16 → 368,17 kB.

## Lệnh và kết quả thật

Từ thư mục gốc, Node 24.18.0, Blender 5.1.2. Trước khi sửa chạy `node node_modules/vite/bin/vite.js build --outDir assets-src/T-char-face/t10/dist-now`. Nguồn Astra trong `assets-src/T-char-face/t10/pair1.png` tới `pair10.png`. Lệnh cho cặp đã chọn (10 yêu cầu thành công, tối đa ba đồng thời):

~~~powershell
node tools/gen-image.mjs assets-src/T-char-face/t10/pair5.png "Original design for an adult Vietnamese couple, high-end anime game character model sheet. EXACTLY 6 HEADS, 2 rows x 3 equal columns on warm ivory. Top row same 24 year old woman in FRONT, 3/4 and true PROFILE view. Bottom row: same 26 year old man in FRONT, 3/4, PROFILE. Head and slender neck only, each face same scale. True 2D cel anime line drawing, no realism or 3D, two tone porcelain skin, very clean. She: long straight jet black hair with airy bangs, spotted pink clip, very dark graphite luminous large almond eyes, tiny beauty spot under outer eye, curled thin wing lashes, diffuse peach haze across cheekbones, one closed delicate smile with tiny glint. He: swept messy short black hair, hooded smoke-grey eyes, tapered jaw, straight brows and subtle closed smile. Both look directly at viewer in front, detailed irises with two reflections, elegant pointed V chins, short lower face, tiny refined tip nose, no lips only line, no teeth. No hats, no text, no branding, no existing characters, no likeness to real people. Lyrical and dreamy moonlight highlights on hair, luminous star bokeh in eyes" opaque 1536x1024
saved assets-src/T-char-face/t10/pair5.png 1975956 bytes
python -B tools/blender/characters/face/bake.py
$env:BLENDER_PATH='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $env:BLENDER_PATH -b --factory-startup --python-exit-code 1 --python-expr "import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'tools/blender/characters');from build import Tailor,portrait;[portrait(Tailor(who,low),True) for who in ('her','him') for low in (False,True)]"
GLB him face_lod1.glb 253620
npm run models:refit
before 574 objects, 65 failed, 9040 contacts
after 574 objects, 0 failed, 0 contacts
him lod1:Face pass 1 1488 -> 840 tris, error 0.00300 broken fans 0
him 67212 bytes
her 1024 1024 294944 bytes
him 1024 1024 287050 bytes
node lanes/T-char-face/verify.mjs
her: 536144 B, 2 draws, 4840 + 24414 = 29254 tris, 75 joints, 15 keys, 17 clips
her_lod1: 258484 B, 2 draws, 1976 + 9532 = 11508 tris, 75 joints, 15 keys, 17 clips
him: 513552 B, 2 draws, 4640 + 21176 = 25816 tris, 70 joints, 15 keys, 17 clips
him_lod1: 253620 B, 2 draws, 1948 + 9896 = 11844 tris, 70 joints, 15 keys, 17 clips
OK: 1598428 public bytes including 97428 texture bytes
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
ℹ duration_ms 9801.8673
npx vite build
dist/assets/index-QAdfdlAk.js                   964.78 kB │ gzip: 368.17 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 653ms
~~~

Cả bốn ca V23 (hai vai × có/không gió) cuối cùng đều 133/133 khung thấy hai mí, mốc mũi và miệng, mí 1,000, cười tối thiểu 0,373. Không sửa bài kiểm tra AN/MO. Lượt toàn bộ đầu 458/459: test reconnect ở `src/net/net.test.mjs:82` chưa nhận gói join đúng lúc. Chạy riêng `node --test src/net/net.test.mjs` đạt 11/11, sau đó chạy lại toàn bộ đạt 459/459. Không chỉnh mạng.

Chụp lại với Playwright 1.65.1 có sẵn trên NODE_PATH, QA_CHROME trỏ tới chromium-1254/chrome-win64/chrome.exe. Không cài dependency. Lưu log UTF-8 để lấy tâm đầu khi cắt:

~~~powershell
$raw='assets-src/T-char-face/t10'
2,1 | ForEach-Object { node lanes/T-char-face/capture10.mjs now $_ } | Set-Content -Encoding utf8 $raw/now.log
2,1,0 | ForEach-Object { node lanes/T-char-face/capture10.mjs new $_ } | Set-Content -Encoding utf8 $raw/new.log
python -B lanes/T-char-face/proof10.py
~~~

## Giới hạn và bàn giao

- Cảnh báo Vite về chunk trên 900 kB vẫn còn. Trong cả hai bản, một số phiên báo GL 1281 khi vừa vào làng, trước thao tác đặt camera. Không kết luận nguyên nhân. Cả 98 lần kiểm tại điểm chụp trả 0, không có page error hay lỗi biên dịch shader. Ở lần thử có hướng vướng vật cản và có lần timeout chờ góc; đã đổi phía quay và bắt lại đủ loạt. Không dùng ảnh từ các lượt dở dang.
- Chưa đo FPS điện thoại hay chạy trên thiết bị thật. Ở 667 × 375 mỗi mắt chỉ vài pixel, không kết luận nhìn rõ cả hai phản sáng. Cảm giác độ dài giữa mắt và môi phụ thuộc góc cúi, vẫn khác tranh. Bản này ưu tiên số đo ROUND10. RAW và log cục bộ không vào Git.
- Khi nhập K16, đối chiếu lại ngưỡng R và vùng B theo hai tệp face_sdf.md. Nếu thân hoặc phục trang thay đổi, chạy lại `npm run models:refit` trên tổ hợp cuối.
