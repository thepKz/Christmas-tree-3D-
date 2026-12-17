# K-character vòng 10: nhân vật ở cự ly chơi

## Done

- `src/character/toon.ts:410` và `:420`: tách tóc đen, vai và áo xanh bằng ánh viền theo hướng cây, đèn và trăng. Tăng sắc ấm ở phía da đón đèn, không tô lên mắt. Giảm ánh bù trên len để khăn và mũ giữ màu đỏ.
- `src/character/toon.ts:47`, `:237`: neo dải sáng theo đường mắt từng GLB thay cho cao độ cũ. Tăng độ rộng và tương phản khi đầu nhỏ. Nâng phần mái trước mắt theo góc nhìn từ trên xuống, trả về mái gốc lúc ngắm gần. Không đổi rig, chiều cao hay camera.
- `src/character/toon.ts:77`, `:98`, `:311`, `:588`: điều chỉnh độ mở, lòng trắng, mống mắt xám đen và chấm phản quang. Hệ số play giảm từ 1 về 0 khi hình chiếu đầu 22 cm tăng từ 23 đến 61 px, có xét FOV, zoom, chiều cao buffer và độ sâu. Giữ chớp mắt, viền mảnh theo pixel và độ dày theo đỉnh. Tier 0 không có hull.
- `src/character/blender.ts:137`, `:166`: trước đây lấy sáng khi cập nhật hoạt ảnh, trước lúc Y4 đặt nhân vật vào ghế và X4 điều chỉnh camera. Giờ mesh đầu tiên được vẽ lấy vị trí đầu và máy cuối cùng, các phần khác dùng chung kết quả trong lượt render. Không sửa các module X, Y hay T.
- `src/character/portrait.test.mjs:27`, `:51`: hồi quy độ phân giải/zoom và thử GLB thật khi đổi pose, đảo máy, mắt vẽ trước mặt. Lỗi nằm ở phép chiếu, mốc dải sáng và thời điểm lấy pose nên dùng lại atlas, SDF và silk.webp, không cần tạo texture mới qua astra-local. Không thêm phụ thuộc.

## Evidence

Đã mở ảnh review: r22-ingame-667.jpg, r22-x4-q9.jpg, r22-y4-sleigh.jpg, r20-t5-pair.jpg, r20-t5-portrait.jpg, ref-her.jpg, ref-him.jpg trong `lanes/review/`. R22 là mốc vấn đề, không dùng làm ảnh trước trong so sánh.

### Ảnh đã xem: trái trước, phải sau

Mỗi ô gốc 667×375, tier 1, WebP lossless. Trái = 5ad5ae8, phải = K10. Đây là **render ngoại tuyến** theo mục 9 của coord, không phải ảnh chụp trình duyệt. [Soi 4× không nội suy](proof10/detail.webp): đôi ở quảng trường, Em cạnh đèn, Em bay, Anh bay.

| Ảnh | Hàng trên / dưới | Quan sát |
| --- | --- | --- |
| [Quảng trường](proof10/plaza.webp) | pair-60 / front-60 | Góc nghiêng theo R22 và góc Em quay lại nhìn máy. Dải tím của Anh tách khỏi áo, thấy lòng trắng cạnh mống mắt Em. Vùng đầu cặp nghiêng cao 28,2 / 25,4 px đo từ đỉnh mesh theo xương đầu trước viền. |
| [Đèn đường](proof10/lamp.webp) | lamp-60 / lamp-him-60 | Đổi người gần cùng đèn (-4,037; 2,94; 11,724). Má ấm hơn, viền vàng cùng phía đèn. |
| [Xe Y4](proof10/sleigh.webp) | sleigh-6 / sleigh-2220 | 0,10 s và 37 s. Ở giây 37, glow.r của Em 0,376 → 0,013, eyeView.z -0,998 → 0,989. Hết lấy hướng nhìn phía sau hoặc ánh đèn ở vị trí dưới đất. |
| [Bay X4](proof10/flight.webp) | flight-106 / flight-him-106 | Góc trước cao của Em (đầu 24,7 px), góc sau của Anh. Tóc và vai rõ giữa cánh vàng. Mắt chỉ rộng vài pixel ở góc dốc. |
| [Cận mặt](proof10/close.webp) | portrait-149 / him-149 | Khi ngắm gần, mái Em lại che một mắt, còn kẹp hồng. Anh giữ nét mắt hẹp và sợi phản quang tím. |

Đo trên ô gốc, gốc trái trên. Trung bình 0,2126 R + 0,7152 G + 0,0722 B trên RGB 8 bit sau xử lý, không phải độ chói vật lý:

| Khung, vùng (x, y, rộng, cao) | Trước | Sau |
| --- | ---: | ---: |
| pair-60 tóc Anh (420,133,14,8) | 25,5 | 48,2 |
| pair-60 áo Anh (430,184,12,34) | 40,0 | 58,0 |
| flight-him-106 tóc sau (327,149,12,8) | 28,6 | 56,8 |
| lamp-60 vùng má Em (304,155,7,4) | 180,2 | 180,4 |

RGB trung bình vùng má đổi từ (194,3; 176,7; 173,7) sang (200,6; 175,7; 167,6). Trong hai ô 5×3 quanh mắt Em tại (310,152) và (317,152) của pair-60, cực tiểu/cực đại sau sửa là 34/206 và 27/205. Đã soi thêm lúc chớp mắt front-120, góc bay tiếp theo và cận cảnh tier 0/2 trong quá trình chỉnh. Bản thử đầu làm nhạt khăn đỏ và mái che mắt khi bay; đã giảm ánh bù trên len và bù góc cao.

### P1 R24: không để mặt trống ở góc nghiêng

Đã mở NOTE-r24.md và issue-r24-her-face-667.jpg. [Dải ảnh 4×](proof10/yaw.webp): trên trước, dưới sau, từ trái 0°, 30°, 60°, 90°, 120°. [Năm khung K10, mỗi khung 667×375](proof10/yaw-full.webp) theo thứ tự từ trên xuống. Đây là **yaw thân**. Máy K và vị trí người chơi không đổi. Đã xem thêm 45°, 75°, 105°, -60° và -90°.

Dùng occlusion query quanh eye_over trên GLB Em trước hậu kỳ, ở tick 60. Các giá trị là số mẫu qua depth test, không phải số pixel duy nhất hay số đo riêng của mống mắt:

| Yaw | 0° | 30° | 45° | 60° | 75° | 90° | 105° | 120° |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5ad5ae8 | 24 | 22 | 3 | 0 | 0 | 0 | 0 | 0 |
| 5ad5ae8 bỏ thân/tóc và viền thân, giữ mặt | 24 | 25 | 17 | 8 | 6 | 4 | 3 | 0 |
| K10 | 32 | 28 | 23 | 18 | 13 | 13 | 17 | 13 |

Ở 60° hệ số nâng mắt cũ về 0 khi eyeView.z chỉ còn 0,46. Bỏ tóc cho thấy mắt bên dưới: ánh sáng hay bloom không thể phục hồi các mẫu đã bị loại. Ở 120° ngay cả bỏ tóc cũng không có mẫu mắt do nhìn quá góc nghiêng. `src/character/toon.ts:49` vén lọn thái dương gần, `:111` đỡ riêng mắt gần, không tắt depth test; tách mày khỏi độ giãn mí và nhấn nét môi khi thu nhỏ. `src/character/animation.ts:109` cho Em ngoảnh đầu dần khi nhìn ngang ở cự ly chơi, không vẽ mắt xuyên ra gáy. Khi thân 120°, mặt còn nghiêng khoảng 63°. Trả lại pose gốc khi ngắm gần hoặc nhìn thẳng từ sau. `src/character/moments.test.mjs:83` kiểm hai chiều, thân không đổi, góc đầu không cộng dồn. Mày và môi chỉ còn vài pixel, có thể hòa vào tóc hay đường má ở góc dốc.

~~~powershell
node assets-src/character/r10/capture.mjs 1 before yaw
python assets-src/character/r10/render.py
python assets-src/character/r10/isolate.py full
python assets-src/character/r10/isolate.py bare
node assets-src/character/r10/capture.mjs 1 ysweep yaw
python assets-src/character/r10/render.py
python assets-src/character/r10/isolate.py counts
~~~

### Cách đo

Bộ đo cục bộ kế thừa K9 trong `assets-src/character/r10/` (gitignored, không có trong checkout sạch). Nhánh before nạp animation.ts, toon.ts và blender.ts qua git show 5ad5ae8, không đổi checkout. Node 24, Three r187, GLB LOD1, 1/60 s mỗi tick, máy K FOV 59,5° lúc đi, uReveal=1. Khởi tạo làng, cây, đèn và đoàn xe. Pair đặt người thứ hai lệch (1,12; 0; 0,46), yaw -1,3 để kiểm góc ngang, không chạy mạng. Dùng flight, flightCamera, cánh gold gắn ngực và ride.move với hai ghế, gọi hook cảnh rồi hook mesh. Riêng loạt gốc không quét yaw, **24/24** cặp tier 1 trùng thời điểm, view, projection, tọa độ mắt, biên đầu, model, inverse bind, ma trận xương và trọng số morph.

~~~powershell
node assets-src/character/r10/capture.mjs 1 before
python assets-src/character/r10/render.py
node assets-src/character/r10/capture.mjs 1 after
python assets-src/character/r10/render.py
foreach ($tier in 0,2) {
  node assets-src/character/r10/capture.mjs $tier before
  python assets-src/character/r10/render.py pair-60
  node assets-src/character/r10/capture.mjs $tier after
  python assets-src/character/r10/render.py pair-60 lamp-him-60 flight-106 flight-him-106 sleigh-2220 portrait-149 him-149
}
~~~

ModernGL 330 FP16 trên NVIDIA GeForce RTX 3060/PCIe/SSE2. Dùng shader nhân vật với tiền tố desktop, ma trận, texture, đèn dây, AgX và màu phim của dự án. Kết quả rendered 667 375 ở tier 0/1, rendered 1366 768 ở tier 2. Đếm mesh và index GLB trong Node, cộng một quad bóng mỗi người ở mặt đất, tính cả viền, không tính DOF chung, cánh hoặc xe. Y4 ẩn bóng khi ngồi ở cả hai bản. CPU gồm cập nhật K và hook (cả hook cảnh), 949 mẫu/tier, không phải số đo GPU.

| Tier | Em draw / tris trước = sau | Anh draw / tris trước = sau | CPU K10 median / p95 ms |
| --- | ---: | ---: | ---: |
| 0 | 4 / 11504 | 4 / 11846 | 0,147 / 0,396 |
| 1 | 6 / 22374 | 6 / 23086 | 0,124 / 0,272 |
| 2 | 6 / 22374 | 6 / 23086 | 0,172 / 0,462 |

Build gốc `npx vite build --outDir assets-src/character/r10/original` trước khi sửa. Tổng JS so với dist/assets sau: 1.921.122 → 1.923.549 byte (+2.427), gzipSync từng chunk 618.843 → 619.619 (+776 byte). Không thêm texture runtime.

### Kiểm tra cuối

~~~text
node --test src/character/*.test.mjs
ℹ tests 39
ℹ suites 0
ℹ pass 39
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2706.0606
focused:0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck:0

node --test
ℹ tests 257
ℹ suites 0
ℹ pass 257
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10117.7475
tests:0

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CqJaLkN1.js                   825.83 kB │ gzip: 315.54 kB

✓ built in 699ms
build:0
~~~

## Not verified / risks

Chưa chạy trình duyệt, dev server hay điện thoại thật. Bầu trời, vật liệu standard và bloom được xấp xỉ; không có HUD, toàn bộ composer, tuyết, mạng hai máy hay VRM thay thế. Ảnh GLB không chứng minh 60 fps hoặc số draw toàn trang. Góc nghiêng mạnh và lúc chớp mắt không bảo đảm nhìn thấy cả hai mắt. Bộ đo dùng qa-deps cục bộ; đã sửa lỗi nạp T5 và xung đột tên GLSL của bộ dựng trước khi xuất lại cả hai bộ ảnh.

## Requests to coordinator

Không cần đổi hợp đồng. Khi tích hợp, kiểm lại góc R22 trong trình duyệt 667×375 với HUD và bloom thật, đặc biệt lúc bay và chuyển vào cận cảnh Y4 ở giây 37.
