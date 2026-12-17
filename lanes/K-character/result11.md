# K-character vòng 11: mắt Anh khi đi trong làng

## Done

**49/49 góc còn thấy vùng mống mắt** khi xoay thân từ -120° đến 120° ở 667×375. Trước khi sửa là 38/49. Xem [dải xoay trước và sau](proof11/yaw.webp). Mốc trước là `45c527f` trên `lane/k-character`.

- `src/character/animation.ts:109`: trước đây chỉ Em ngoảnh đầu ở cự ly chơi. Áp dụng cùng giới hạn cho Anh sau mixer. Không xoay thân, không tích lũy vào pose clip, không ép đầu khi nhìn từ sau hoặc ngắm sát.
- `src/character/toon.ts:48` và `:82`: vén lọn ngắn bên thái dương gần máy, nâng mái nhiều hơn ở hai hốc mắt, giữ lọn giữa. Bù co ngang cho mắt gần theo góc nhìn khi thu nhỏ. Tận dụng lớp `eye_over` sẵn có, vẫn kiểm tra chiều sâu. Mí trên đậm hơn, tròng xám sáng nhẹ ở đáy và đốm sáng nhỏ hơn khi đi (`:328`).
- `src/character/toon.ts:104` và `:281`: tăng độ rộng viền riêng dưới hàm theo pixel ở tier 1/2, giữ nét mảnh ở thái dương. Dải tím xám ngắt theo sợi tóc đen, nổi rõ hơn khi đầu nhỏ. Tier 0 không thêm hull. Atlas gốc đã có vân mắt và tóc, lỗi là góc và độ che chứ không thiếu ảnh. Không cần tạo texture mới bằng astra-local.
- `src/character/moments.test.mjs:83`: kiểm cả hai vai mỗi 5° từ -180° đến 180°, giới hạn góc đầu, không cộng dồn, giữ hướng thân, trả pose khi sát máy. Trước sửa: test mới lỗi riêng Anh tại điều kiện góc mặt dưới 1,23 rad. Sau sửa: cả hai qua. Không sửa GLB, camera, Q, Y, N hay dependency.

## Evidence

Đã mở cả 92 ảnh trong `lanes/review/` theo bảng thu nhỏ. Đối chiếu riêng `ref-him.jpg`, `r27-k10-yaw.jpg`, `r19-s8-him.jpg`, `r20-t5-portrait.jpg`, `r22-ingame-667.jpg`, `r24-ingame-667.jpg`, `r17-k8-closeups.jpg`, `r19-k9-hug.jpg` và `r22-n7-finale.jpg`. Chỉ tham khảo hình dáng, không chép ảnh vào game.

### Ảnh kết quả đã mở và kiểm

Ảnh dựng ngoại tuyến theo mục 9 của coord, **không phải ảnh chụp trình duyệt**. WebP lossless, mỗi ô gốc 667×375. Riêng dải xoay cắt từ ảnh gốc và phóng 5× bằng pixel gần nhất.

| Ảnh | Cách đọc |
| --- | --- |
| [Xoay hai chiều](proof11/yaw.webp) | K10 rồi K11, 0°, 30°, 60°, 90°, 120°; hai hàng dưới là chiều ngược lại. |
| [Quảng trường](proof11/plaza.webp) | Trái trước, phải sau, 5 góc dương từ trên xuống. Nhìn ngang 90° đã phân biệt được mắt gần với mái và gò má. |
| [Cận cảnh](proof11/close.webp) | Trái trước, phải sau: ngắm Anh ở tick 149, nắm tay tick 44, nhìn nhau giây 18,9. Viền hàm liền hơn; vẫn thấy lọn giữa và mắt xám. |
| [Cảnh đôi K8](proof11/moments.webp) | Sau: ôm, nắm tay, nhảy, ngồi, Em và Anh lần lượt gặp ông Noel. |
| [Đoạn kết](proof11/finale.webp) | Sau: 16 s và 18,9 s. Hàng dưới: Anh nhắm mắt ở tick 1019 rồi Em ở 1048, 60 tick/s. |

### Quét góc và kiểm chiều sâu

Node 24.18.0, Three r187, GLB LOD1 ở tier 1; bước 1/60 s. Đặt yaw thân mỗi 5°, camera đi bộ FOV 59,5°, tick 60 (uTime 1,2 s). Cả 49 cặp trùng thời gian, ma trận view, projection và model thân. Biên chiếu phần đầu của mesh thân Anh khoảng 22–23 px, không phải kích thước ô phóng. Không ép hai mắt cùng xuất hiện ở góc nghiêng.

| Yaw thân | -120° | -90° | -60° | -30° | 0° | 30° | 60° | 90° | 120° |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mẫu eye_over trước | 0 | 1 | 11 | 25 | 25 | 23 | 11 | 1 | 0 |
| Mẫu eye_over sau | 16 | 17 | 20 | 28 | 29 | 25 | 17 | 15 | 11 |
| Pixel vùng mống mắt trước | 0 | 1 | 3 | 8 | 9 | 7 | 4 | 1 | 0 |
| Pixel vùng mống mắt sau | 4 | 5 | 4 | 8 | 9 | 7 | 4 | 3 | 2 |

Dòng mẫu là occlusion query của cả lớp, kể cả mi, mày và mẫu chồng. Để không nhầm lông mày với mắt, bộ đo vẽ lại riêng lớp vào buffer phụ, giữ depth đã ghi, so sánh bằng nhau, đếm pixel trong ô UV tròng (0,116 < U < 0,282; 0,671 < V < 0,957). Đây là chỉ báo diện tích trước hậu kỳ, không phải phép đo màu hay tách chính xác đồng tử. Trước: 11 góc không có pixel vùng này. Sau: thấp nhất 2 pixel ở +120°; tại hai góc ±90° có 3 và 5 thay cho 1 mỗi phía. Đã soi toàn bộ 49 crop K11. Tier 0 kiểm 17 góc ở 667×375, tier 2 kiểm 8 góc ở 1366×768, tối thiểu lần lượt 2 và 8 pixel vùng tròng. Đã xem thêm ảnh ngắm, ôm và finale hai tier này.

**Cảnh đôi:** chạy motion của Q, hook máy K, hai lượt thoại ông Noel và stage/couple của N7 trong làng. 19 khung K8 có 76/76 tia từ camera tới xương mắt không vướng vật chắn đã lấy mẫu hay người đối diện; cao độ mắt 21,45–32,66% từ mép trên. 5 khung finale có 20/20 tia thoáng, cao độ 22,47–35,68%. Không dùng raycast này để kết luận tóc của chính mình không che mắt. Kiểm thêm UV của Anh: cả hai vùng tròng hiện ở 13/13 khung hoạt động đôi, 3/3 khung Anh gặp ông Noel và 4/4 khung finale mở mắt; đúng 0 ở tick 1019. Trong 28 cặp ngắm/cảnh đôi/finale, chỉ 3 khung Anh gặp ông Noel có ma trận máy khác nhẹ, lệch mốc mắt tối đa 0,075 px. Không dùng ba khung đó làm cặp so sánh trực tiếp.

### Hiệu năng và lệnh

Số mesh và index của hai GLB gồm viền và một quad bóng mỗi người. CPU đo cập nhật K cùng hook cảnh và mesh; không phải GPU hay thời gian toàn trang. Median / p95 bên dưới tính trên loạt yaw, 884 mẫu ở tier 0/2, 2.548 ở tier 1.

| Tier | Em draw / tris | Anh draw / tris | CPU K11 ms |
| --- | ---: | ---: | ---: |
| 0 | 4 / 11.504 | 4 / 11.846 | 0,083 / 0,219 |
| 1 | 6 / 22.374 | 6 / 23.086 | 0,097 / 0,251 |
| 2 | 6 / 22.374 | 6 / 23.086 | 0,116 / 0,310 |

Không thêm draw hay tam giác runtime. Mốc trước: `npx vite build --outDir assets-src/character/r11/original` (built in 1.09s). Tổng JS ở assets: 1.992.285 lên 1.993.072 byte (+787); gzipSync từng chunk: 644.712 lên 644.967 (+255). Ảnh nghiệm thu không ở public.

Bộ đo cục bộ kế thừa K10, nằm trong assets-src bị gitignore, không có trong checkout sạch. Nhánh before đọc file từ git show 45c527f, không reset checkout. Đã sửa lỗi thụt dòng trong bộ đo rồi chạy lại đủ 8 lượt, exit 0.

~~~text
node assets-src/character/r11/measure.mjs
after2-yaw CPU_K+hook 884 0.11630000000013752 0.30989999999997053
after2-yaw rendered 1366 768
after2-him CPU_K+hook 316 0.2885000000001128 0.9429000000000087
after2-him rendered 1366 768
python -X utf8 assets-src/character/r11/proof.py
lanes\K-character\proof11\yaw.webp (1350, 1016) 111824
lanes\K-character\proof11\plaza.webp (1334, 1875) 1296830
lanes\K-character\proof11\close.webp (1334, 1125) 1211126
lanes\K-character\proof11\moments.webp (1334, 1125) 1658700
lanes\K-character\proof11\finale.webp (1334, 750) 1121418

node --test src/character/*.test.mjs
ℹ tests 40
ℹ suites 0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1535.8581
focused:0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck:0

node --test
ℹ tests 304
ℹ suites 0
ℹ pass 304
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11496.0785
tests:0

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-D1khNce3.js                   894.19 kB │ gzip: 340.47 kB

✓ built in 865ms
build:0
~~~

## Not verified / risks

ModernGL 330 FP16 trên NVIDIA GeForce RTX 3060/PCIe/SSE2, shader nhân vật và dữ liệu mesh từ dự án. Môi trường, vật liệu standard, trời và bloom xấp xỉ; bộ đo không có envMap thực, có cảnh báo của Three. Ảnh nền có thể có viền ở các bóng đèn sáng. Không chứng minh FPS, HUD, tuyết, mạng, VRM ngoài, toàn bộ composer WebGL hoặc chất lượng trên điện thoại. Ở góc dốc, chỉ vài pixel tròng mắt gần còn lại, không thể thấy chi tiết như cận cảnh.

## Requests to coordinator

Không cần đổi hợp đồng. Khi tích hợp, đối chiếu Anh ở 90° và 120° với HUD, bloom và độ phân giải động trên máy thật; kiểm tiếp cú nhìn nhau ở 18,9 s.
