# Y-santa vòng 2: gặp ông già Noel ở đầu phố chợ

## Done

Từ điểm xuất phát Đi bộ (0, 0, 7), giữ **W + A** về dải sao bên trái cây, thả khi ông già Noel vẫy tay. Không cần chỉnh camera, nhảy hay đi qua tường. Đã rebase lên main 5fe3f0c. Bản tích hợp 86624ff chỉ thêm import và factory vào src/main.ts:21 và src/main.ts:89, ngay sau createCharacter, trước createVfx.

- src/santa/visit.ts:53: xe ở (-7.05, 0, 4.54), Santa ở (-5.47, 0, 3.30), trên mặt phẳng đầu đường chéo dẫn tới quầy chợ, phía trong ghế và tường quảng trường. Cả đoàn nằm trong bán kính 12 m, trước vành thông. Đã kiểm tra layout, hàng quầy, đèn, hang đá, người tuyết và điểm đứng người chơi. Xe quay dọc theo mé tây, ông quay ra quảng trường và dõi theo khách.
- src/santa/visit.ts:94: 3 vòng chặn thân và ray xe, 1 cho ông, 2 mỗi tuần lộc. Đăng ký vào world, gỡ khi bay, khôi phục khi hạ cánh, không đụng collider khác. src/santa/finish.ts:91 dùng lại lượt vẽ hạt cho đường sao dẫn khách, rồi đổi sang lấp lánh lúc trao quà và vệt đuôi xe.
- src/santa/visit.ts:12 và :129: hộp 25 cm từ găng phải của Santa tới phía ngoài găng trái của nhân vật, ổn định theo hướng người nhận thay vì xoay xuyên áo. src/santa/formation.ts:51 và src/santa/route.ts:21: tách độ cao và độ vươn của hai hàng khi bay; đổi vòng cất cánh theo hướng đỗ mới, giữ giao điểm với trăng giây 13,7 và về sau 18 giây.
- src/santa/index.ts:11 và src/santa/visit.ts:47: không nạp chunk visit, GLB hay atlas lúc intro/reveal. Chỉ tải một lần khi vào Đi bộ; nếu người chơi bỏ qua Đi bộ, tải khi có yêu cầu bay để không mất finale. Chặn nạp trùng, hủy chuyến đang chờ nếu replay, dọn tài nguyên khi dispose. Tier 0 và 1 đều dùng LOD1 cho ba model chính.
- tools/blender/santa/sources.py, atlas.py, form.py và carriage.py: giấy đỏ in sao tám cánh, lá nhựa ruồi và tim vàng, chiếu từng mặt nắp/thân hộp. Dùng ô 160 px ở phần gỗ ngoài dải phù điêu, không thêm sampler, request hay tam giác. Xuất lại present, sleigh và sleigh_lod1; GLB Santa và tuần lộc không đổi.

## Evidence

### Ảnh trong game

| Màn hình | Tới gần | Vẫy chào | Đưa quà | Đã nhận | Vòng cây | Qua trăng |
| --- | --- | --- | --- | --- | --- | --- |
| 844×390, tier 1 | [Đường sao](renders/844-approach.jpg) | [Vẫy](renders/844-wave.jpg) | [Đưa](renders/844-give.jpg) | [Nhận](renders/844-gift.jpg) | [Bay](renders/844-orbit.jpg) | [Trăng](renders/844-moon.jpg) |
| 1366×768, tier 2 | [Đường sao](renders/1366-approach.jpg) | [Vẫy](renders/1366-wave.jpg) | [Đưa](renders/1366-give.jpg) | [Nhận](renders/1366-gift.jpg) | [Bay](renders/1366-orbit.jpg) | [Trăng](renders/1366-moon.jpg) |

Lượt cận cảnh riêng, vẫn W + A từ điểm xuất phát, kéo chuột ngang -130 px rồi cuộn -590: [râu, kính, nhung](renders/1366-close-wave.jpg), [giấy gói](renders/1366-close-give.jpg), [tựa vào găng tay](renders/1366-close-gift.jpg). Đã mở xem ảnh chứ không chỉ kiểm tra tồn tại file. Lượt đầu cho thấy thân người chơi che mặt ông và đuôi xe che tuần lộc; đã xoay lại xe và chỉnh điểm nhận trước khi chụp bộ này.

Một Chromium headless 158.0.8127.18, ANGLE D3D11 RTX 3060, Playwright, Vite preview bản dist ở 127.0.0.1:48927. Mỗi lượt một context, 844 có touch và isMobile. Gọi capture trong [walk.mjs](walk.mjs) trên cùng browser cho tier 1, 2 và 0 (ảnh tier 0 chỉ lưu nháp). Chỉ đọc __ctx với ?debug&tier=N. Bấm Mở quà, Để sau nếu có, Đi bộ, giữ W+A, thả phím, bấm Đọc thư, bỏ qua phần gõ chữ rồi bấm điều ước. Không dịch chuyển player/camera qua JS, không phát giả sự kiện. Có thể chạy lại cặp 1/2 sau build bằng Node 24, Playwright đã có trên máy, không thêm dependency:

~~~powershell
$env:CHROMIUM_PATH = "$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
node lanes/Y-santa/walk.mjs
~~~

| Tier | Giây từ nhấn phím đến chào | X, Z khi dừng | Sai lệch tâm trăng lúc lấy mẫu | Lỗi console / page / HTTP |
| --- | ---: | --- | ---: | ---: |
| 0 | 2.631 | -3.374, 3.626 | 0.275° | 0 |
| 1 | 2.210 | -3.377, 3.623 | 0.110° | 0 |
| 2 | 2.362 | -3.389, 3.611 | 0.056° | 0 |

Đây là lúc bắt đầu vẫy, không phải lúc nhận quà. Ở ảnh nhận tier 2, tâm hộp (-3.772, 0.828, 3.890), xương leftHand (-3.648, 0.768, 3.808), cách khoảng 0,16 m, sát mặt ngoài găng. Xe ở (4.704, 5.174, 5.557) lúc vòng cây và (-9.899, 17.765, -48.415) lúc qua trăng. Cả ba lượt kiểm tra collider 12 → 0 → 12 và xe về đúng chỗ. Kiểm tra chính xác ở giây 13,7 trong test Node có ngưỡng 0,001 radian; mẫu trình duyệt lấy gần thời điểm này theo khung hình.

### Dung lượng và hình học

Không có request của Y trước khi đi. Sau khi vào đi bộ, đúng 6 request mỗi lượt: 4 GLB, 1 WebP, 1 chunk. Số byte thân phản hồi từ Resource Timing (không tính header), không suy từ kích thước thư mục. GLB và WebP không nén thêm trên preview, JS visit là 13.558 byte gốc, 5.880 byte trên mạng.

| Tier | Santa | Deer tải 1 lần | Sleigh | Present | Atlas | Tổng asset | Cả JS tải muộn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0, 1 | 643888 | 320204 | 347644 | 24016 | 364630 | 1700382 | 1706262 |
| 2 | 1057960 | 450096 | 485548 | 24016 | 364630 | 2382250 | 2388130 |

Hai lần vite.build với write:false, copyPublicDir:false, một lần thay riêng entry trong bộ nhớ bằng git show 5fe3f0c:src/main.ts. Tổng ByteLength JS / tổng gzipSync từng chunk: 1647630 / 507597 không có Y, 1662176 / 513795 có Y, chênh **14546 / 6198 byte**, gồm cả chunk tải muộn.

Đếm riêng Y bằng traverseVisible, tính đủ 4 instance và bóng. Mỗi ô trạng thái là lượt vẽ / tam giác tối đa trong khung. Lúc có đường sao cộng 1 lượt điểm vào đỗ, không thêm tam giác.

| Tier | Santa | Mỗi tuần lộc | Xe | Đỗ | Trao quà | Bay |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0, 1 | 10000 | 4350 | 6368 | 5 / 33780 | 7 / 34080 | 5 / 33768 |
| 2 | 19340 | 7142 | 9156 | 5 / 57076 | 7 / 57376 | 5 / 57064 |

### Lệnh và kết quả

Đã chạy node tools/gen-image.mjs với prompt paper trong tools/blender/santa/sources.py, opaque 1024x1024. Mở PNG trước khi chạy python tools/blender/santa/atlas.py và xuất Blender:

~~~powershell
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b -t 5 --factory-startup --python-exit-code 1 -P tools/blender/santa/build.py
~~~

~~~text
saved assets-src/Y-santa/paper.png 2721333 bytes
FORM sleigh 4860 verts 9156 triangles
FORM sleigh_lod1 3466 verts 6368 triangles
FORM present 164 verts 300 triangles
~~~

node --check lanes/Y-santa/walk.mjs và node --test src/santa/santa.test.mjs: exit 0. Test dùng World, layout kèm tường, resolve khi đi cắt thân xe và từng tuần lộc, GLB thật, texture thay bằng đối tượng thử, kiểm tải khi đổi chế độ nhanh, trao quà, hạ cánh, dispose và đi thẳng tới finale.

~~~text
✔ tier 0: village, handoff, moon and teardown (228.8171ms)
✔ tier 1: village, handoff, moon and teardown (99.229ms)
✔ tier 2: village, handoff, moon and teardown (152.7974ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 788.02
~~~

npm run typecheck (exit 0):

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
~~~

npx vite build (exit 0):

~~~text
dist/assets/GLTFLoader-BYS_08L1.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js    147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-EHUbp6U8.js                   648.22 kB │ gzip: 251.44 kB

✓ built in 518ms
~~~

## Not verified / risks

- **Console chưa hoàn toàn sạch ở cấp game.** Không có lỗi hoặc warning mới của Y ở hai màn hình. Đối chứng bằng entry gốc 5fe3f0c, chạy lại cùng trình duyệt và so từng chuỗi kèm số lần: cả hai bản đều có 13 warning tier 1 và 14 tier 2. Một THREE.Clock deprecated, còn lại là [gltf] timeout của loader chung (kể cả ./models/sleigh.glb của props, không phải ./models/santa/sleigh.glb). Bộ hẹn giờ ở src/core/gltf.ts:15 vẫn cảnh báo sau 12 giây dù promise khác đã thắng. Không lọc log. Lượt thăm dò trước rebase có thêm glGetProgramiv lúc intro; không xuất hiện trong lần đo cuối. Lỗi raycast của công cụ thăm dò riêng đã được loại khỏi quy trình bằng cách chỉ dò mesh làng, không phải sửa game.
- **Tổng cảnh vượt trần ROUND2 trước khi thêm Y.** renderer.info.render tại spawn cho bản đối chứng → bản Y: tier 1 từ 126 / 645336 lên 132 / 679120, tier 2 từ 136 / 1082011 lên 142 / 1139083. Lấy ở hai khung thời gian khác nhau nên chênh tam giác toàn cảnh có dao động nhỏ. Không tự giảm chất lượng lane khác. Không đo FPS trên điện thoại vật lý, chưa kiểm nghe loa thật. Lane N/props có chuyến xe riêng theo giờ; chưa kiểm mọi tổ hợp thời điểm trùng nhau.
- Lúc đồng bộ main thay đổi xuống dòng và thêm createVfx, bản build tạm gặp marker xung đột. Đã giải quyết bằng cách giữ nguyên entry mới và chỉ chèn hai thay đổi được phép. Các lần chạy thử test ảnh đầu đã sửa thao tác đóng dialog mobile và so sánh mảng giữa hai môi trường JS. Các kết quả trên là lượt cuối sau khi sửa.

## Requests to coordinator

Giữ createSanta ngay sau createCharacter khi tích hợp. Đề nghị lane hiệu năng xử lý timeout giả, deprecation và ngân sách tổng; không sửa core hay lược bỏ mô hình các lane khác trong nhánh này.
