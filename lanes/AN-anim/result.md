# Lane AN-anim result

## Done (what, where: file:line)

- `lanes/AN-anim/author.py:20` dựng hai armature theo đúng head, parent và local rest của `skeleton.json` (1,70 m và 1,80 m). `:67` đặt khóa theo nhịp, `:152` giảm khóa theo sai số, `:168` lấy mẫu F-curve Blender, lượng tử hóa thời gian uint8 và giá trị int16, dùng chung các quỹ đạo trùng nhau trong `reel.ts`. Có thể mở `assets-src/AN-anim/winter.blend` cục bộ; chạy lại script để tạo tệp này. Không thay GLB gốc.
- `lanes/AN-anim/perform.ts:54` pha tư thế 0,15 tới 0,26 s; `:121` dùng quãng đường thực, độ cao, vận tốc rơi và góc quay. Hai idle, walk/jog/run/sprint, lên bậc/dốc, lấy đà/dừng, quay 90/180, pivot, nhún nhảy/air/tiếp đất mềm hoặc mạnh, thở, nhìn và vẫy riêng tay phải. `kinematics.ts:8` IK hai đốt; `:33` giữ mốc thế giới và hướng giày trong pha trụ, điều chỉnh hông theo tầm với. Không tự dịch collider của người chơi.
- `src/character/rig.ts:27` thu gọn bảng skin, giữ cây khớp để phụ kiện vẫn truy cập theo tên. Rig nam trước xử lý có 66 khớp mang trọng số, gộp tám đốt cuối không có track riêng vào đốt kế trước. `src/character/animation.ts:41` nạp động khi có rig S, giữ fallback, VRM và ưu tiên clip tùy chỉnh.
- `lanes/AN-anim/duet.ts:37` đồng pha chân và tay; `:65` căn đôi theo mốc cảnh, nâng gót, nhắm mắt, nghiêng đầu và nâng người; `:102` chia cao độ tay ôm; `:137` khóa điểm môi vào má hoặc trán. `src/social/motion.ts:373` nối vào hug, kiss (má), hands và người đồng hành. `src/character/moments.ts:123` giữ hướng đầu khi camera thử các góc; T5 tiếp tục xử lý mắt và nét mặt.
- [25 bảng chuyển động và 4 bảng camera](sheets/), 8 khung/bảng. [Ôm](sheets/cam-hug.webp), [hôn má](sheets/cam-cheek.webp), [quay lại](sheets/cam-turnSmile.webp), [nắm tay đi](sheets/cam-hands.webp). Bản toàn thân tương ứng: [nắm tay](sheets/hands.webp), [quay lại](sheets/turnSmile.webp), [nhấc xoay](sheets/liftSpin.webp). [Ôm sau](sheets/backHug.webp), [hôn trán](sheets/forehead.webp). Dùng chính lưới, atlas, skin và morph của GLB, không dựng hình nhân thay thế.

## Evidence

Tại `lane/an-anim`, nền `122e265`, Node v24.18.0. Chạy từ thư mục gốc. Đo trước khi sửa bằng `npx vite build`: `index-mhOF4wMi.js 918.93 kB │ gzip: 350.23 kB`, `✓ built in 894ms`. Sau sửa: entry tăng 4,71 kB (gzip 2,10); chunk perform nạp khi dùng 55,35 kB (gzip 18,77). Tổng các dòng JS do Vite in: 24 tệp 2017,99 kB / 658,87 gzip thành 26 tệp 2079,59 kB / 680,60 gzip, chênh 61,60 / 21,73 kB. Cảnh báo chunk trên 900 kB có trước và sau.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

Exit 0. `npx vite build` exit 0, cuối stdout:

```text
dist/assets/perform-wRH4hnfG.js                  55.35 kB │ gzip:  18.77 kB
dist/assets/three-vrm.module.min-Bujx-irF.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-wyh7AMaP.js                   923.64 kB │ gzip: 352.33 kB

✓ built in 580ms
```

```text
node --test
✔ optional coordinator VRM 0.x: vulpek (2630.7091ms)
ℹ tests 340
ℹ suites 0
ℹ pass 340
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9597.8314
```

Exit 0. Lượt đầu bộ VFX không resolve được import tĩnh đi hai cấp. Đã đặt hàm thu gọn skin cùng rig, không chỉnh test VFX; `node --test src/vfx/movement.test.mjs` đạt 25/25. `git diff --check` không báo lỗi.

### Dữ liệu và phép đo

```text
node --test lanes/AN-anim/kinematics.test.mjs
Animation bank: 36129 bytes
tier 0 her: 47/59 bones, 4 draws, 11504 tri incl shadow
tier 0 him: 58/60 bones, 4 draws, 11846 tri incl shadow
tier 1 her: 47/59 bones, 6 draws, 22374 tri incl shadow
tier 1 him: 58/60 bones, 6 draws, 23086 tri incl shadow
tier 2 her: 47/59 bones, 6 draws, 22374 tri incl shadow
tier 2 him: 58/60 bones, 6 draws, 23086 tri incl shadow
```

12/12 đạt. `studio.mjs` nạp `blender()` với GLTFLoader, Meshopt, GLB LOD1 mà loader ưu tiên và shader tối giản cho Node. Số trước dấu / là khớp có trọng số, sau là độ dài palette tối đa. Kiểm đủ 4 chỉ số/đỉnh. Cộng index.count/3 từng mesh kể cả viền, cộng bóng 1 draw/2 tri như `src/character/index.ts`; AN không thêm draw, không tính môi trường hay đồ thay thêm. 17 clip cũ mỗi GLB LOD1 chiếm 184392 và 178512 byte theo tổng bufferView riêng của các sampler; cùng bank AN là 399033 byte, chưa tính metadata.

`kinematics.test.mjs` chạy 300 frame/trường hợp ở 60 Hz, cả lúc vẫy. So đỉnh đế giày đã skin trong thế giới với vị trí đầu mỗi pha trụ (bỏ 5 frame khởi động), không so với đích IK. Her: 4600/4664, him: 4631/4695. Mỗi người: đi 14, jog 17, chạy 19, nước rút 20, dốc 14, bậc 13 pha. Lớn nhất `him run: vertices 4631,4695, 19 stance intervals, max drift 1.067e-11 mm` (sai số số học; ngưỡng 20 mm). Dốc 18%, bậc cao 12 cm/sâu 34 cm.

Khoảng hở nhỏ nhất tính giữa các đoạn trục trừ bán kính hai capsule. Coat 132, đầu 92, ống tay 45/36, tóc dài 37/33 mm. Không tính hai cổ tay chủ đích chạm nhau trong hands, đo riêng khoảng cách tâm lòng bàn tay. Quét từng frame kể cả đầu cuối ở 60 Hz, 5 s hoặc 6 s. Đã chỉnh hướng khuỷu, tầng tay, lọn tóc và nhịp thả sau khi thấy giao cắt trong lượt đầu.

| Cảnh | Hở nhỏ nhất (mm) | Sai lệch mốc chạm (mm) |
| --- | ---: | ---: |
| hands | 89,22 | 0,50 sau 0,3 s |
| hug | 4,40 | không đo mốc đơn |
| cheek | 5,05 | <0,01 |
| forehead | 0,31 | <0,01 |
| turnSmile | 125,41 | không có |
| backHug | 6,13 | không đo mốc đơn |
| liftSpin | 13,88 | không đo mốc đơn |

Mốc hôn đo 36% tới 52% thời lượng. Kiểm bổ sung `scene.onBeforeRender`, camera 667x375 và T5: `Post-camera gap (mm) 2.25915683038266e-13`, hai mắt cả hai người đóng trên 0,98 và điểm chạm trong khung ở frame 125..180. Kiểm cả hook quay, bật nhảy, rơi nhẹ/mạnh, trả idle và dispose.

### Tạo lại tài sản

```powershell
node tools/gen-image.mjs assets-src/AN-anim/moon.png "Cinematic background plate for a premium romantic Christmas animated film. Wide low eye level 70mm still shot looking across a pristine empty snowy clearing in the blue hour night. Lower third is level, untouched snow in soft moonlight, faint blue sparkling crystals and feathered shadows. Upper two thirds are distant richly detailed snow laden firs in midnight navy and evergreen, a few amber cabin windows and strings of champagne gold fairy lights at far left and right rendered as soft circles of bokeh. Deep misty blue moonlit negative space in center to silhouette actors placed here later. Subtle pale turquoise aurora overhead, atmospheric depth, photoreal physically based lighting, dreamlike exquisite Japanese animation background, extremely fine detail. Empty set, no people, no characters, no lettering, no borders, no footprints." opaque 1536x1024
python -c 'from PIL import Image; im=Image.open("assets-src/AN-anim/moon.png"); im.thumbnail((1024,1024),Image.Resampling.LANCZOS); im.save("public/textures/AN-anim/moon.webp",quality=84,method=6)'
$blender='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $blender -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/author.py
node lanes/AN-anim/capture.mjs
& $blender -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/playblast.py
python lanes/AN-anim/sheets.py
```

```text
saved assets-src/AN-anim/moon.png 2172035 bytes
Info: Saved as "winter.blend"
actions 50 unique 38 dense samples 142992 bytes 36129 TS 49615
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Plate cam-hands
sheets 29 x 8
```

Đã mở ảnh astra-local trước khi nén. WebP 59386 byte dùng làm phông duyệt, không tải vào game. PIL kiểm 18 bảng 1392x696, 11 bảng 2668x750, 8 ô khác nhau mỗi bảng, 4953930 byte trong `lanes/`, ngoài bundle. Đã xem tổng quan pose và sửa lỗi tràn giữa hai hàng ở cận cảnh.

## Not verified / risks

- Theo `coord.md` không mở browser/dev server. Bốn bảng `cam-*` chạy xương, morph và chiếu đỉnh bằng camera thật của code game rồi raster bằng Blender Cycles, không phải screenshot WebGL. `cam-turnSmile` mượn góc máy hug. Không kiểm shader cuối, postprocessing, FPS hay heap trên điện thoại. Blender 5.1 báo deprecation `Material.use_nodes` cho 6.0, chưa thử 6.0.
- Khóa chân đo các bước thẳng, không chứng minh mọi góc rẽ, root bị mạng kéo, ngắt cảnh, hay đổi địa hình đột ngột. Đo capsule thay cho giao tam giác, chưa bao phủ từng sợi tóc, mũ, phụ kiện và quần áo khác. Biên trán chỉ 0,31 mm nên cần xem cận cảnh khi S/T đổi model. Không thay controller hoặc giao thức social.

## Requests to coordinator

- CT gọi `cueMotion(body, name, direction)` từ `src/character/animation.ts:9` một lần khi phát hiện `turn90`, `turn180`, `pivot`, `start`, `stop`, `jump`, `wave`. Hướng âm phản chiếu. `false` nghĩa là chưa nạp xong hoặc avatar không dùng rig S. Root translation và yaw do CT điều khiển. Trong nhánh nền, `src/character/index.ts:161` hủy yêu cầu vẫy mới lúc chạy; lớp AN giữ vẫy đã bắt đầu, CT có thể gọi hook để bắt đầu ngay khi chạy.
- Ba hành động hiện hữu dùng AN tự động. Các cảnh chưa có loại sự kiện riêng dùng `motion(...).direct(take, leadBody, center, yaw, elapsedSeconds, dt)` sau cập nhật controller, mỗi tick, rồi `release()` khi kết thúc. `forehead` 6 s; `backHug`, `turnSmile`, `liftSpin` 5 s. Đề nghị nối các lựa chọn này ở HUD/network nếu muốn cho người chơi tự chọn. Kiểm lại bộ ảnh WebGL 667x375, đồ thay thêm và 60 fps trên thiết bị thật ở phiên duyệt chung.
