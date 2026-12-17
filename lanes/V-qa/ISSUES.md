**[Báo cáo mới: Vòng 3](#vòng-3)** | [Cách chạy và số liệu](result3.md)

# QA vòng 2: Giáng sinh của hai ta

**Chưa nên phát hành.** Có 2 lỗi p1, 6 lỗi p2 và 2 lỗi p3. Trên màn hình cảm ứng, người chơi không có nút quay về ngắm cây. Cả 15 mẫu tier 1 và 2 đều vượt giới hạn khung hình. Xử lý V01 và V02 trước khi tăng thêm chi tiết.

## Đọc bằng chứng

- **R2**: nhánh `lane/v-qa` tại `c598fa9`, Chromium 158.0.8127.18, WebGL2 trên RTX 3060, giả lập cảm ứng, DPR thiết bị 2 ở 667×375. **R1**: dùng lại 14 lượt đã hoàn tất, không coi ảnh của HUD cũ là ảnh của bản mới. Các mục R1 cần kiểm lại sau tích hợp. Không có kết quả trên điện thoại vật lý.
- **D** = `http://127.0.0.1:5190/?debug=perf`, Vite dev. **P** = `http://localhost:5191/?debug=perf`, bản build qua Vite preview có proxy `/ws`. **R** = `http://localhost:5191/?r=<phòng>&debug=perf#k=<khóa>` do `tests/e2e/network.mjs` tạo riêng, không dùng phòng thật. Chạy từ gốc repo theo [hướng dẫn](result2.md).
- [Dữ liệu luồng](flows.json), [JSON hiệu năng](perf.json), [console và mạng](console.log), [hành trình món quà](shots/story.webp), [ba cửa](shots/doors.webp). Vòng màu là chú thích QA. Thanh dưới ảnh là số đo hoặc ghi chú, không phải giao diện sản phẩm. Các dòng mã bên dưới là điểm điều tra, không phải bản sửa đã kiểm chứng.

## p1 | Chặn phát hành

### V01 | Không có nút cảm ứng quay từ Dạo làng về ngắm cây

**K-character + G-story** | D, 667×375 R2 và cả sáu cấu hình R1 | [Ảnh sau khi bấm biểu tượng cây](shots/V01-return.webp)

1. Mở phong bì, bỏ qua toàn màn hình, chọn **Dạo làng**. Chỉ dùng cảm ứng, tìm **Về ngắm cây**. Chạm biểu tượng cây bên cạnh hai chân dung.
2. Nhân vật về vị trí ban đầu nhưng joystick vẫn còn. `doors.hud`: `backHidden=false`, `backBoxes=0`, `dockDisplay=none`. `doors.homeStillWalking=true`. Sáu lượt R1 phải dùng `Escape` để tiếp tục, kể cả 390×844 sau xoay ngang. Đây không phải chứng cứ nút cảm ứng hoạt động.

`src/story/index.ts:167` bật nút nhưng `src/character/walk.css:19` ẩn toàn bộ `.gs-explore`, bao gồm cả `.gs-photo` nếu đủ điều kiện. `src/character/input.ts:70` chỉ gọi `respawn()`. `src/story/index.ts:253` còn đường bàn phím. **Nghiệm thu:** một lần chạm đưa về `mode:story`, camera ngắm cây và nút Dạo làng trở lại, không cần tải lại hay bỏ chức năng về gốc cây.

### V02 | Cả hai cấp chất lượng đều vượt ngân sách dựng hình

**Điều phối + M/K và các lane dựng hình** | D, 667×375 R2, ma trận R1 | [Ảnh và số đo](shots/V02-budget.webp)

1. Ở cảnh ngắm cây và Dạo làng, chờ ổn định, mở bảng `Ctrl+Shift+D` nếu đang ẩn rồi bấm **JSON**. Xem `calls`, `triangles` trong `[perf]` hoặc `perf.json`.
2. R2 tier 1: ngắm cây **115 / 582.144**, Dạo làng **125 / 642.996** so với **80 / 450.000**. R1 tier 2, cả 1366×768 và 1920×1080: ngắm cây **127 / 1.179.904** so với **95 / 900.000**. 15/15 mẫu tier 1 và 2 vượt cả hai trần. Hai mẫu tier 0 không dùng trần này.

`src/main.ts:135` đặt lại bộ đếm mỗi khung, `src/core/perf.ts:40` đọc tổng qua các lượt render. `src/village/index.ts:23` chỉ là ngân sách riêng của làng. Không quy toàn bộ phần dư cho một module. **Nghiệm thu:** đo từng nhóm trước khi giảm chi tiết, bảo đảm cả hai trần trong `lanes/ROUND2.md` ở ngắm cây và đi bộ. Không suy 60 fps trên điện thoại từ GPU máy bàn.

## p2 | Chức năng hoặc cảnh nhìn bị ảnh hưởng

### V03 | Phòng đã kết nối nhưng bản mặc định thiếu trò chuyện

**Điều phối + Q-social + O-net** | R, 844×390 và 915×412, R1 | [Mặc định và đối chứng](shots/V03-chat.webp)

1. `node tests/e2e/network.mjs social` mở cùng một lời mời ở hai phiên độc lập. Đợi cả hai báo kết nối, đi vào làng, vẫy tay và ôm, tìm nút Trò chuyện.
2. Đối tác nhận hai cử chỉ nhưng số nút chat là `[0,0]`. `node tests/e2e/network.mjs control` chỉ thêm hai điểm nối trong build thử: `[1,1]`, cả hai bên nhận tin. **Không** dùng đối chứng để kết luận bản mặc định đã có chat.

R2 có `src/social/index.ts:13` và `src/social/channel.ts:17`, nhưng danh sách ở `src/main.ts:86` và cấu hình `src/net/index.ts:44` chưa gọi chúng. **Nghiệm thu:** chạy `social` không plugin thử, mỗi trang có chat, gửi và nhận được hai chiều, vẫn vẫy tay và ôm được.

### V04 | Chọn Vào luôn trên 3G nhưng không đọc được thư

**O-net** | P, 844×390, R1 | [Thông báo lỗi](shots/V04-slow.webp)

1. `node tests/e2e/network.mjs slow`: tắt cache và SW, đặt CDP 400 ms, 50.000 byte/s mỗi chiều. Chạm **Vào luôn** khi hiện. Bỏ giới hạn mạng, chọn Trở lại.
2. Lúc chạm là 30.335 ms từ đầu điều hướng, `progress=0`. Thay vì nội dung thư, hộp thoại báo “Chưa tải được thư”. `console.log:81` có GET `gift/config.json` bị hủy. Sau phục hồi, `scene-ready` ở 41.200 ms kể từ đầu, không phải mất thêm 41 giây.

`src/net/boot.ts:81` đợi 20 giây từ khi gắn bộ tải, `:45` gửi yêu cầu riêng với hạn 5,5 giây, `:63` hiện lỗi. Chưa xác định nguyên nhân hủy ở tầng mạng. **Nghiệm thu:** ưu tiên dữ liệu thư hoặc cho thử lại trực tiếp trong hộp thoại khi vẫn ở 3G, giữ kiểm tra mật mã.

### V05 | Mở lại offline được nhưng mất GLB đã lưu

**O-net + điều phối** | P, 844×390, R1 | [So sánh bệ cây và quà](shots/V05-offline.webp)

1. `node tests/e2e/network.mjs offline`: vào online, chờ SW điều khiển trang và lưu video, mở quà, chuyển offline, tải lại rồi mở quà lần nữa.
2. `offline.fromWorker=true`, cache có 92 mục, gồm 12 GLB. Video vẫn chạy. Tổng instance `house_*/glb` trong nhóm làng từ **9 xuống 0**. Đây là số instance của nhóm, không phải số mặt tiền nhìn được. Bệ tròn cũng biến mất. `console.log:99` ghi HEAD `houses.glb` mất kết nối.

`public/sw.js:105` bỏ qua mọi phương thức ngoài GET, còn `src/core/gltf.ts:11` đợi HEAD trước khi GET. **Nghiệm thu:** khi cache đã ấm, mở lại không cần máy chủ, giữ bệ và số nhà GLB ở cùng camera, video tua được và `/ws` không vào cache.

### V06 | Nhà sau cây chỉ còn tường và cửa sổ phẳng

**M-village + L-village-blender** | D, 667×375 tier 1, R2 | [Mặt tiền](shots/V06-lod.webp)

1. Mở quà, bỏ qua toàn màn hình, giữ nguyên góc ngắm cây. So với mặt tiền khi tới tiệm bánh trong [ảnh cửa](shots/doors.webp).
2. Cả 8 tâm nhà chiếu vào màn hình ở `doors.houses` đều là `/lod`, khoảng cách đo tới điểm cao 3 m từ 36,05 đến 62,55. Đếm các tâm trong khung, không khẳng định cả 8 nhìn thấy trọn vẹn. Hai nhà ngay mép cây thiếu khung gỗ, viền mái và đèn. Không phải lỗi mạng V05.

`src/village/architecture.ts:99` dựng proxy, `:100` giới hạn 34 m ở tier 1, `:117` còn kiểm chi phí. **Nghiệm thu:** giữ đặc điểm nhận diện nhà ở góc mặc định bằng LOD rẻ hoặc atlas, không bật vô điều kiện toàn bộ mesh nặng và làm V02 tệ hơn.

### V07 | Cành thông che người lẫn lối vào nhà 01

**K-character + D-environment + M-village** | D, 667×375, R2 | [Ảnh trước cửa](shots/V07-pine.webp)

1. Từ vị trí Về gốc cây, theo tuyến `01` trong `tests/e2e/doors.mjs:4`: giữ Shift, đi S đến z≈16, D đến x≈6,25, S đến z≈18,3. Giữ góc nhìn ban đầu bằng kéo dọc rất ngắn. Dừng khi hiện **Vào nhà**.
2. Cành cây phủ gần hết màn hình. Nút và chuyển phòng vẫn hoạt động. Phụ thuộc góc máy, không phải kẹt va chạm hay mất cửa.

Điểm điều tra: `src/environment/clearing.ts:25` đặt cây theo vòng, `src/character/camera.ts:36` và `src/character/physics.ts:117` giới hạn khoảng lùi theo collider. **Nghiệm thu:** tại cả ba cửa, xoay camera qua tán cây vẫn nhìn thấy nhân vật và ngưỡng cửa.

### V08 | Tuyết xuyên vào tiệm và phòng khách

**E-particles + M-village** | D, 667×375, R2 | [Bông tuyết trước tay áo và xà nhà](shots/V08-snow.webp)

1. Đi tới **Vào tiệm bánh** theo tuyến `04`, nhấn E. Chờ rèm tan, nhìn trước người chơi, dưới xà gỗ và gần cửa ra. Đối chiếu nhà 01 và 07.
2. Mặt ngoài đã ẩn (`inside.visible=false`), các bông tuyết lớn vẫn phủ lên nhân vật và vật dụng trong phòng kín. Cả ba GLB đều trả 200.

`src/village/doors.ts:115` ẩn nhóm bên ngoài lúc vào. Sau đó `src/particles/index.ts:50` cập nhật lại `group.visible` và `flurry.visible` theo trạng thái ảnh. **Nghiệm thu:** từ `world:enter` đến `world:exit` chỉ thấy tuyết ngoài cửa sổ, giữ lò sưởi; ra quảng trường thì tuyết trở lại.

## p3 | Độ tinh chỉnh và độ tin cậy của log

### V09 | Nút ra cửa che mắt nhân vật ở cự ly gần

**M-village + K-character** | D, 667×375, R2 | [Ảnh cận cửa nhà 07](shots/V09-eyes.webp)

1. Theo tuyến `07`, chọn **Vào nhà mình**, bước S về phía `exit_door` cho tới khi hiện **Ra quảng trường**.
2. Khi camera thu gần vì sát tường, nút nằm ngay ngang hai mắt. Vẫn bấm ra được.

`src/village/doors.css:4` đặt nút cố định ở 15% chiều cao, `src/character/camera.ts:36` thay đổi khoảng cách. **Nghiệm thu:** mắt không bị che khi nhân vật quay lại cửa ở 667×375, nút vẫn dễ chạm và không đè joystick.

### V10 | Cảnh báo hết giờ dù GLB đã hiện đúng

**Điều phối, core** | D, 667×375, R2 | [Phòng đã tải và dòng console](shots/V10-timeout.webp)

1. Vào nhà 01, chờ ít nhất 4,8 giây kể từ khi gọi tải hoặc đi tiếp tới tiệm bánh. Đối chiếu `console.log:135` và `:137` với `doors.visits`.
2. Nhà 01 và 04 có `HTTP 200`, lần lượt 888.176 và 1.023.152 byte, mốc `spawn` và đủ sự kiện vào/ra. Cả hai vẫn báo `[gltf] timeout`.

`src/core/gltf.ts:13` dùng `Promise.race`, nhánh hẹn giờ tại `:15` không được hủy khi tải xong. **Nghiệm thu:** ca thành công không báo hết giờ; ca cố tình chặn tải vẫn báo đúng một lần và dùng phương án dự phòng.

## Vòng 3

**Chưa nên phát hành.** Ưu tiên V11 (nút cửa bị che khi chơi cảm ứng) và V02 (chi phí dựng hình). Các đoạn bên trên chỉ mô tả vòng 2. Dưới đây là kết quả mới trên `main@87edcf8`, với Q và X đã ghép. Không lấy bản đối chứng làm bằng chứng đã sửa sản phẩm.

- **D3** = `http://127.0.0.1:5290/?debug=perf`. **P3** = `http://localhost:5191/?debug=perf` qua Vite preview. **R3** = `http://localhost:5191/?r=<phòng>&debug=perf#k=<khóa>` ở hai phiên độc lập, phòng thử cục bộ. Không đưa khóa vào log.
- [Cách chạy](result3.md) | [Luồng](r3/flows.json) | [Số đo](r3/perf.json) | [Lỗi mạng và console](r3/console.log). Mọi vòng đỏ và dải chú thích nằm trong ảnh QA, không thuộc UI.

### p1 | Chặn phát hành

#### V11 | Mới, còn mở: nút tương tác đôi chặn tâm nút vào nhà

**Q-social + M-village** | D3, 667×375, cảm ứng, tier 1 | [Trước Q7](shots/r3/door-hud.webp) | [Sau khi ghép Q7](shots/r3/q7-doors.webp) | [Dữ liệu kiểm lại](r3/q7.json)

1. Mở quà, chọn Để sau, Dạo làng. Về gốc cây, chạy tuyến 01 của `tests/e2e/doors.mjs:4`. Đứng gần x=6,23 và z=18,27. Khi có bạn đồng hành và các nút tương tác, chạm giữa nút **Vào nhà** phía trên nút nhảy.
2. Nút cửa có `aria-label` đúng và có kích thước nhưng Playwright đợi 6 giây rồi hết hạn: `.qs` chặn sự kiện trỏ. Kiểm độc lập bằng `document.elementFromPoint` ở `tests/e2e/doors.mjs:105`. Không dùng `force`. Tại **cả 01, 04 và 07**, nút từ (585, 223), rộng và cao 50 px. Tâm (610, 248) chạm Ôm nhau. Dùng E để kiểm tiếp nội thất, không tính là chạm vào nhà thành công.
3. Thử lại trên `2849f3c`, địa chỉ `http://127.0.0.1:5292/?debug=perf`. Sau khi gộp nút, cả ba tâm vẫn chạm **Cùng nhau, gợi ý: Ôm nhau**. Lúc đứng trong phòng, cùng tọa độ nhận Ra quảng trường 3/3. Đối chiếu `src/social/social.css:105` trên Q7, nút 54×54 đặt cách đáy 112 px ở màn cao tối đa 430 px. Không suy ra từ đó rằng mọi điểm bên rìa cũng bị che.

`src/social/social.css:3` đặt lớp 96, `:92` và `:102` xếp nút cảm ứng vào góc phải dưới. `src/village/doors.css:3` đặt lớp 10, `:33` đặt cửa 50×50 tại cùng vùng. **Nghiệm thu:** ưu tiên cửa theo ngữ cảnh, không che Ôm nhau bằng cách đảo thứ tự lớp. Tâm và vùng chạm thực sự mở/đóng đúng nhà bằng cảm ứng ở cả ba lối, không cần E. Giữ lời mời và đồng ý khi ôm.

#### V02 | Còn mở: vượt cả trần calls và tam giác

**PF-perf + điều phối** | D3, 6 cấu hình | [Số đo cạnh ảnh](shots/r3/budget.webp)

1. Ở Ngắm cây và Dạo làng, sau 2,5 giây lấy JSON từ bảng hiệu năng. Xem `src/core/perf.ts:32` và giới hạn tại `lanes/ROUND2.md:15`.
2. Trong riêng ma trận 6 kích thước, **12/12** mẫu chơi đều vượt cả hai trần; tính cả 2 mẫu của ca cửa là **14/14**. 667×375: 115 / 602.937 và 134 / 667.672 so với 80 / 450.000. 1920×1080: 126 / 1.038.492 và 145 / 1.129.379 so với 95 / 900.000. Không tính hộp hướng dẫn xoay là cảnh chơi. Đo riêng sau M và Q7 ở 667×375: 111 / 575.529 và 131 / 651.371, vẫn vượt.

**Nghiệm thu:** cả Ngắm cây lẫn Dạo làng đều đạt hai trần theo tier, không đánh đổi bằng mặt tiền phẳng. Đây là số toàn khung, chưa quy cho một nhóm mesh.

### p2 | Mạng và giao diện

#### V05 | Còn mở: cache có nhà nhưng không lên GLB ngoại tuyến

**O-net + điều phối** | P3, 844×390 | [Có mạng và ngoại tuyến](shots/r3/offline.webp)

1. Chờ service worker kiểm soát trang và lưu video, mở quà, ngắt mạng trong context, tải lại, mở quà ở cùng góc máy. Đối chiếu `offline.online` và `offline.offline`.
2. Tài liệu do worker trả về. 129 mục cache, 30 GLB gồm `houses.glb`, không có `/ws`. Từ 6 instance GLB đủ chi tiết + 2 GLB giản lược xuống **0**, thay bằng 8 instance dự phòng. Bệ cây biến mất. Video vẫn tua được từ 0,263 đến 3,647 giây.

`src/core/gltf.ts:11` yêu cầu HEAD trước khi tải. `public/sw.js:111` chỉ xử lý GET. Log cho thấy HEAD `houses.glb` không có kết nối. **Nghiệm thu:** giữ nhà và bệ khi cache ấm, không can thiệp socket hoặc tua video.

#### V12 | Mới, còn mở: nút ảnh và âm thanh thành đĩa trống

**O-net + R-mobile + U** | P3, 844×390, DPR 2 | [Hàng cuối, các vòng đỏ](shots/r3/offline.webp)

1. Sau V05, mở bộ kỷ niệm bằng bàn phím, đến video 04/06. Quan sát góc trên và hai bên bộ đếm.
2. Không còn dấu đóng, mũi tên hay loa. Log có **17** đường dẫn `/ui/` trả 503, gồm `signs@2x.webp`. Lỗi này là GET tài nguyên giao diện, khác HEAD của mô hình. Không kết luận nút mất listener.

`src/net/boot.ts:15` chưa có `ui` trong danh sách làm ấm. `src/ui/winter.css:29` và `:184` dùng atlas làm mặt nạ SVG. `public/sw.js:106` trả 503 khi không có bản lưu. **Nghiệm thu:** sau lượt đầu online, tải lại offline lần đầu vẫn thấy và dùng được các nút ở DPR 1 và 2. Cần thử cả khi atlas không tải được.

### p3 | Độ tin cậy của log

#### V10 | Còn mở: báo hết giờ sau khi đã dựng xong nội thất

**Điều phối, core** | D3, 667×375 | [Ảnh phòng với dòng log tương ứng](shots/r3/timeout.webp) | [Console dòng 179, 181, 183](r3/console.log)

1. Vào lần lượt 01, 04 và 07, quay ra, tiếp tục chơi ít nhất 4,8 giây sau khi bắt đầu mỗi lần tải. Khi V11 chặn nút thì dùng E. Đối chiếu `doors.visits[].model`, `events` và console.
2. Ba GLB đều trả 200, tương ứng **888.176 / 1.023.152 / 881.104 byte** sau 4 / 4 / 5 ms theo Resource Timing. Có mốc `spawn`, nội thất hiện trong ảnh, đủ sáu sự kiện vào/ra. Cả ba URL vẫn có cảnh báo `[gltf] timeout`. Thời gian HTTP không bao gồm giải mã và dựng phòng.

`src/village/rooms.ts:96` gọi `loadGLB(url,4800)`. Trong `src/core/gltf.ts:13`, nhánh hẹn giờ tại `:15` vẫn chạy sau khi thao tác tải thắng `Promise.race`. **Nghiệm thu:** không có cảnh báo trên lượt thành công, vẫn có một cảnh báo và phương án dự phòng khi thực sự bị treo.

### Đối chiếu các lỗi còn lại của vòng 2

| ID, mức cũ và nhóm | Trạng thái | Cách thử và bằng chứng trên 87edcf8 |
|---|---|---|
| V01 p1, R + G | **Đã sửa** | D3, 6/6 kích thước. Bấm nút cây để về gốc vẫn đang đi. Chạm mũi tên riêng thì trở về ngắm cây, `walk → story`, mở thư được, không dùng Escape. [Hai nút và kết quả](shots/r3/return.webp), `src/story/index.ts:215`. |
| V03 p2, Q + O | **Đã sửa** | R3, 844×390 và 915×412. Hai bên mỗi bên 1 chat, 1 mic. Vẫy tay, đồng ý ôm, trả lại điều khiển, gửi hai chiều, nhấn giữ gửi câu nhanh, Enter với bàn phím mô phỏng. Dòng cuối kết thúc ở 87/95 px, form 153/168 px. [Hai phiên](shots/r3/social.webp), `src/main.ts:91` và `src/net/index.ts:47`. Không dùng bản đối chứng để chấm. |
| V04 p2, O | **Đạt lượt thử, chưa tái hiện** | P3, 844×390, không cache hoặc worker, trễ 400 ms, mỗi chiều 50.000 byte/s. Chạm Vào luôn lúc 43.610 ms, đọc được thư trước khi bỏ giới hạn mạng; đối chiếu từng đoạn sau phục hồi, `matched`, sẵn sàng ở 51.304 ms từ điều hướng. [Ba thời điểm](shots/r3/slow.webp), `src/net/boot.ts:45`. Một lượt không chứng minh đã hết lỗi chập chờn. |
| V06 p2, M | **Đã sửa ở góc thử** | D3, 667×375 tier 1, ngắm cây. Tâm của 4 instance `/glb` và 2 `/glb-lod` trong khung, từ 36,05 đến 52,18 m; ảnh có ban công, khung gỗ, dây đèn. [Toàn cảnh và cận cảnh](shots/r3/close.webp), `src/village/architecture.ts:115`. Tâm trong khung không đồng nghĩa toàn bộ nhà không bị che. |
| V07 p2, M | **Đã sửa ở góc thử** | D3, 667×375. Đến thềm 01, kéo từ x=630 tới 48 rồi trở lại. [Hai hướng](shots/r3/door-hud.webp) không còn cành cây che kín màn hình. Góc rất sát chuyển sang nhìn từ mắt nhân vật, `src/village/doorView.ts:71`. V11 là lỗi nút riêng. |
| V08 p2, M + Z | **Đã sửa** | D3, 667×375. [Ba phòng](shots/r3/rooms.webp): không có tuyết bay trong phòng. Cả 3 lần vào đều có `snowVisible=false`, ra ngoài trở lại `true`. Lớp cảnh ngoài được ẩn tại `src/village/doorView.ts:103`. |
| V09 p3, M | **Đã sửa phần che mặt** | D3, 667×375. Bước tới lối ra. [Cột cuối](shots/r3/rooms.webp) cho thấy nút Ra quảng trường ở dưới phải, không che mặt, không đè joystick; 3/3 tâm nhận đúng nút, chạm thật 01 và 07, dùng E tại 04. `src/village/doors.css:33`. |

## Vòng 4

**Chưa nên phát hành.** Trong 12 lỗi cũ, 11 đạt ở phạm vi thử và **V11 vẫn chặn lối vào**. Thêm V13 và V14. Chỉ chấm mã tích hợp tại `5fd9fbb` (sau `a63b2b7`), không chấm nhánh riêng đang làm. [Kết quả và cách chạy](result4.md) | [Dữ liệu](r4/flows.json) | [Perf](r4/perf.json) | [Console](r4/console.log).

- **D4** = `http://127.0.0.1:5190/?debug=perf`. **P4** = `http://localhost:5191/?debug=perf`, bản Vite preview có worker đóng dấu. **R4** = `http://localhost:5191/?r=<phòng>&debug=perf#k=<khóa>`, hai phiên riêng trên máy. Ảnh khoanh đỏ là đánh dấu của QA.

### p1 | Chặn phát hành

#### V11 | Còn mở: tim Cùng nhau chặn cả tám lối vào

**Q-social + M-village** | D4 667×375 và P4 offline 844×390, DPR 2 | [Cả tám cửa](shots/r4/doors.webp) | [Cửa 01 hai hướng](shots/r4/porch.webp) | [Thử chạm trước và sau](shots/r4/control.webp)

1. Mở quà, Để sau, Dạo làng. Về gốc cây, đi ra đường phía nam rồi rẽ sang đông, đến bậc cửa 01 gần x=6,22 z=18,05. Xem tám tuyến tại `tests/e2e/doors.mjs:4`. Có bạn đồng hành, vòng đang thu gọn. Chạm tâm **Vào nhà**.
2. Ở 667×375, cửa 50×50 bắt đầu tại (585,223); tim 54×54 ở (581,209). Tâm (610,248) nhận **Cùng nhau, gợi ý: Ôm nhau**. Ở 844×390, tâm (787,263) cũng vậy. Trên hai lượt gốc, 16/16 tâm bị chặn; không tìm được chỗ chạm ở 25% và 75% chiều rộng trên đường ngang qua tâm. Không suy ra mọi pixel đều bị che. Dùng E để kiểm phòng, không tính E là chạm. 16/16 lối ra chạm được.
3. Ca đối chứng riêng chạm màn hình tại tâm cửa 01 **trước khi chèn CSS**: thực sự mở vòng, không vào nhà, cả hai cỡ. `src/social/social.css:3` đặt lớp 96 và `:105` neo tim gần đáy. `src/village/doors.css:3` đặt cửa ở lớp 10, `:33` đặt trùng khu vực.
4. [Đối chứng tách nút](r4/offset.json) tại `tests/e2e/door-control.mjs:6`: chỉ trong tab thử, khi có tim thu gọn, dịch cửa vào sang trái 72 px. Khoảng hở 18 px, qua 16/16 lần vào và 16/16 lần ra bằng chạm. **Đây không phải bản sửa đã ghép.** Nghiệm thu trên sản phẩm: chạm cả hai nút đúng chức năng, thử cả vòng đang mở, ngưỡng cao 400/430 px và vùng khuyết, không chỉ đảo lớp.

### p3 | Lỗi hình ảnh mới trên bản tích hợp

#### V13 | Còn mở: tên mất chữ viết tay khi tải lại offline không dùng cache HTTP

**P-type + O-net + điều phối** | P4 844×390 | [Cột trái, hàng 2 và 3](shots/r4/welcome.webp)

1. Mở quà, vào làng, tải lại khi có mạng. Chọn Vào làng rồi tắt cache HTTP bằng CDP, ngắt mạng, tải lại. Worker đã lưu 228 mục, trang vẫn hoạt động. Không xóa Cache Storage.
2. Cùng cỡ chữ 48,906 px, sau `document.fonts.ready`, Great Vibes từ đã tải thành không tải. Khung tên từ 212,30 lên 234,22 px, chữ nghiêng viết tay thành serif đứng. CSS Google Fonts báo `ERR_INTERNET_DISCONNECTED`. Đối chứng 1366×768 giữ cache HTTP vẫn thấy Great Vibes. Không kết luận do DPR và không thấy mất dấu tiếng Việt.
3. Nghi ngờ phụ thuộc stylesheet ngoài tại `index.html:17`. `src/story/story.css:241` dùng `--script`; danh sách làm ấm tại `src/net/boot.ts:35` và `deploy/stamp-sw.mjs:12` chưa gồm phông này. Nghiệm thu: giữ kiểu chữ khi chỉ còn cache của worker, gồm dấu tiếng Việt; nếu phân phối phông nội bộ làm theo `lanes/TYPE.md`.

#### V14 | Còn mở: tên Anh hiện trên tường khi không thấy người

**G-story + M-village** | D4 667×375 và P4 offline 844×390 | [Bốn vị trí đã khoanh](shots/r4/names.webp)

1. Đi cùng bạn đồng hành tới hiệu sách 02 hoặc tiệm bánh 04, dùng E nếu vướng V11. Không kéo camera, quan sát sau khi rèm tan.
2. Ở 02, tên Anh hiện phía trên đèn đứng dù chỉ thấy tường và sofa; ở 04, nhãn hiện trên khung cửa sau lưng người chơi. Phân biệt với tên bên dưới hai nút chọn nhân vật cố định. Cùng hiện tượng ở hai cỡ màn hình, không chỉ do thay font.
3. `src/story/names.ts:95` chiếu điểm neo đầu và xét khung hình, độ xa. Cần kiểm thêm vật che và thời điểm camera được chỉnh trong `src/village/doorView.ts:103`. Chưa kết luận nguyên nhân duy nhất. Nghiệm thu: ẩn nhãn khi không thấy bạn đồng hành, hiện lại khi nhìn thấy người, không mất tên ở HUD.

### Mười một lỗi cũ còn lại

| ID, mức, lane | Kết luận vòng 4 | Bằng chứng mới |
|---|---|---|
| V01 p1 R + G | Đã sửa | D4 cả 6 cỡ chạm mũi tên, `walk → story` và mở được thư. [Chạm cây khác chạm mũi tên](shots/r4/return.webp). |
| V02 p1 PF | Đã sửa trong ma trận | [12 mẫu chính](shots/r4/budget.webp) và 2 mẫu cửa đạt trần theo tier. Đỉnh tier 1 là 80 calls, 443.366 tris. Tier 2 là 89 calls, 752.975 tris. Không khẳng định 60 fps. |
| V03 p2 Q + O | Đã sửa | R4 844×390 và 915×412, [chat hai chiều](shots/r4/social.webp) trên bản mặc định. Ôm có đồng ý, tin cuối ở 87/95 px sau mô phỏng bàn phím. Thu gọn 3/3, mở 8/8 tâm nhận đúng khi không có cửa tại 667 và 844. |
| V04 p2 O | Đạt lượt thử, không tái hiện | P4 844×390, 400 ms, 50.000 byte/s mỗi chiều, chặn worker, không cache HTTP. [Vào luôn ở 44.038 ms](shots/r4/slow.webp), thư hiện trước khi gỡ giới hạn, so khớp từng đoạn, sẵn sàng ở 53.910 ms. |
| V05 p2 O + PF | Đã sửa trong bản đóng dấu | P4 844×390, [trước và sau](shots/r4/offline.webp): 6 nhà đầy đủ và 2 giản lược giữ nguyên, không nhà dự phòng. 51 GLB trong cache, 8 nội thất vẫn mở khi ngắt mạng. |
| V06 p2 M | Đạt góc thử | D4 667×375, [ngắm và phóng gần](shots/r4/return.webp), tâm 4 nhà GLB và 2 GLB LOD ở 36,05–52,18 m. Thấy mái, ban công, khung và đèn. |
| V07 p2 M | Đạt góc thử | [Hai hướng tại 01](shots/r4/porch.webp), D4 và P4. Không còn cành thông kín khung, kéo ngược thấy cửa và hai người. |
| V08 p2 M + Z | Đã sửa | [Có mạng](shots/r4/rooms.webp) và [offline](shots/r4/offline-rooms.webp). 16/16 vào phòng ẩn tuyết, ra ngoài khôi phục tuyết và 350 collider. |
| V09 p3 M | Đạt góc thử | [Tám lối ra](shots/r4/exits.webp), nút ở dưới phải, không che mắt ở các khung có người. 16/16 lần chạm ra đúng, không dùng E. |
| V10 p3 PF + core | Đã sửa trong lượt thử | 16/16 phòng đúng ID, một mục Resource Timing cho mỗi GLB, 200 và có spawn. [Log](r4/console.log) không có `[gltf] timeout`. `src/core/gltf.ts:35` hủy timer. |
| V12 p2 O + U + R | Đã sửa trong cache ấm | [Video 04 và các nút](shots/r4/offline.webp). P4 1366×768 DPR 1 và 844×390 DPR 2, signs 13.670 và 29.208 byte, HTTP 200. Chạm âm thanh, tiếp theo, đóng đều được; không có 503 từ UI. Chưa ép mất riêng atlas. |

## Vòng 5

**Không phát hành bản `e1a8918` cho điện thoại.** V11 đã qua. V17 mới chặn chiếu video bằng chạm, V15 cản mở ảnh. V13 và V14 còn tái hiện, thêm V16 khi camera chuyển cận cảnh. [Báo cáo và cách chạy](result5.md) | [Tọa độ, sự kiện, lượt vào phòng](r5/flows.json) | [Console](r5/console.log).

J5: `http://localhost:5191/?debug=perf` kèm lời mời phòng tạm do `server/room.mjs` tạo. Không lưu khóa phòng. Mở quà, Dạo làng, qua 01 đến 08, nhận quà Noel, vào lại 06, mở ảnh và chiếu video, tủ đồ, hai người nhắn tin. F5: cùng URL không có lời mời, một hồ sơ riêng cho mỗi cỡ, tải lại có mạng rồi chỉ còn service worker. Chromium cảm ứng 667×375 và 844×390, chuột 1366×768.

### p1 | Chặn phát hành

#### V17 | Mới: một lần chạm vừa mở vừa đóng máy chiếu

**F-memories** | J5, cả hai cỡ cảm ứng | [Khoanh nút phát và hai mốc đối chứng chuột](shots/r5/projector.webp)

1. Tại phòng áp mái, đóng ảnh, chạm vào tam giác phát bên phải piano. Chạm lần nữa khi poster hiện lại. Không chạm nút đóng.
2. Cả **4/4** lần đều có `pointerup` tại canvas, `memory:open` số 3, `click` trên `memories-view`, rồi `memory:close` số 3. Mở đến đóng mất 27 và 20 ms ở 667, 42 và 25 ms ở 844. Kiểm `screen.events` và `retry.events` trong J5. Với chuột trên cùng trang, `click` vẫn vào canvas và có `playing`. Cả ba cỡ đều giải mã được video. Không coi chuột là cách sửa cho điện thoại.
3. `src/memories/index.ts:143` mở ngay ở `pointerup`; `src/memories/lightbox.ts:259` đóng khi `click` trúng nền. Kiểm nguồn của lần nhấn: chỉ đóng bằng nền khi cử chỉ bắt đầu trên nền đang mở. Giữ nút Dừng chiếu, Escape, hết video và thao tác chạm mới để đóng. Nghiệm thu bằng hai lần mở độc lập, không dùng chuột, video phải tăng thời gian và số khung ở mỗi lần.

#### V11 | Đã sửa: tim không chặn cửa

**U-ui-art + M-village + Q-social** | J5 [667](shots/r5/doors-667.webp), [844](shots/r5/doors-844.webp), [1366](shots/r5/doors-1366.webp)

1. Từ gốc cây chạy đến từng ngưỡng. Đo `elementFromPoint`, chạm hoặc nhấp đúng tâm nút, đi đến cửa ra và làm lại. Xác nhận cặp `world:enter` và `world:exit` đúng mã nhà. Không nhấn E, không bấm mép, không thêm CSS.
2. Qua 24/24 lượt vào và 24/24 lượt ra của tám nhà. Thêm ba lượt vào lại áp mái và ra đều đúng. Khe hở ngang nhỏ nhất giữa tim và lối vào là 140,30 px và 228,80 px ở hai cỡ cảm ứng. Desktop là cụm hành động, không gán cho nó số đo tim. Giữ bài kiểm tâm nút khi đổi HUD.

### p2 | Cản thao tác

#### V15 | Mới: vùng cần điều khiển nhận chạm trên ba ảnh trái

**K-character + F-memories + U-ui-art** | J5, 667×375 và 844×390 | [Tâm năm ảnh](shots/r5/attic.webp) | [Đối chứng cao hơn 14 px](shots/r5/upper.webp)

1. Vào lại 06, để nguyên camera, chạm tâm từng ảnh treo từ trái sang phải. Đóng ảnh đã mở trước khi thử tấm kế. Xem `prints[].events` và `prints[].upper`.
2. Tại mỗi cỡ cảm ứng, ba ảnh m1, m2, m3 không mở: `pointerdown` và `pointerup` vào `walk-zone`. Hai ảnh m5, m6 mở đúng. Chạm cao hơn tâm 14 px mở được m1 và m2, không mở m3. Đặc biệt tại 844, m3 có `elementFromPoint` là canvas nhưng sự kiện thực vào `walk-zone`. Desktop mở đúng 5/5.
3. `src/character/walk.css:62` dành 46% chiều rộng và 72% chiều cao cho cần điều khiển. `src/character/input.ts:108` bắt con trỏ, trong khi `src/memories/index.ts:133` đợi chạm canvas. Phân biệt chạm ngắn trúng ảnh với kéo cần. Kiểm đủ 5/5 tâm mỗi cỡ, không làm nhân vật trượt, không mất thao tác kéo và quay camera.

### p3 | Hiển thị

#### V13 | Còn mở: lời chào mất phông viết tay

**P-type + O-net + điều phối** | F5 cả ba cỡ | [Cùng hồ sơ trước và sau khi ngắt mạng](shots/r5/welcome.webp)

1. Sau lượt đầu vào làng, tải lại online. Tắt cache HTTP, ngắt mạng bằng context và CDP, tải lại. Xác nhận tài liệu do worker trả, `navigator.onLine=false`, GET ngoài cache trả `net::ERR_INTERNET_DISCONNECTED`.
2. Tên vẫn là Công Túa, vẫn vào thẳng làng. Great Vibes tải được 3/3 online, 0/3 offline. Bề rộng tên lần lượt từ 204,13 lên 225,20 px, 212,30 lên 234,22 px và 412,53 lên 455,16 px. Không có URL phông trong cache đã đếm.
3. `index.html:17` nạp CSS từ Google. `public/sw.js:9` và `:13` không xử lý nguồn ngoài, cũng chưa liệt kê `fonts/`. Khi duyệt tự lưu phông theo `lanes/TYPE.md`, phải đưa cả stylesheet và WOFF2 tiếng Việt vào phạm vi worker, đóng dấu lại, thử với hồ sơ sạch.

#### V14 | Còn mở: nhãn Anh khi không thấy người

**G-story + M-village + K-character** | J5 cả ba cỡ | [Hiệu sách và tiệm bánh](shots/r5/names.webp)

1. Vào hiệu sách 02, giữ nguyên góc khi rèm tan. Nhãn Anh đứng bên đèn và tranh trên tường ở cả ba cỡ, không thấy người. Tại 04, nhãn nằm cạnh cửa ở 667 và 1366. Khung 844 của 04 có bong bóng thoại nên không dùng để kết luận nhãn. Đây là nhãn trong cảnh, khác với nút chọn vai.
2. `src/story/names.ts:95` xét phép chiếu và khoảng cách; `src/village/doorView.ts:99` còn chỉnh camera trước khi dựng. Kiểm độ che khuất theo camera cuối và vị trí bạn đồng hành khi đổi phòng. Chưa khẳng định nguyên nhân duy nhất. Cần ẩn khi khuất, hiện lại khi thấy người, giữ tên tại HUD.

#### V16 | Mới: nút chat đè lên tên khi nói chuyện với ông già Noel

**U-ui-art + G-story + K-character** | J5 [Các góc cận thoại và nhận quà](shots/r5/santa.webp)

1. Chọn Gặp ông già Noel, để camera vào cận cảnh, đọc cả ba câu. Ở 667, nút chat góc trên phải che chữ trong nhãn Công Túa, hai khung giao nhau tới 46×26 px. 844 không giao. Desktop chỉ giao mép 2 đến 3 px chiều cao, không khẳng định che chữ như 667. Không cản nhận quà.
2. `src/ui/walk-hud.css:208`, `src/story/names.ts:122`, `src/character/moments.ts:93`: kiểm vùng dành cho HUD khi chiếu tên, hoặc ẩn nhãn cảnh trong lúc hộp thoại chiếm tương tác. Sau khi đóng, nhãn và chat phải trở lại đúng trạng thái.

## Vòng 6

[Chi tiết, lệnh chạy và giới hạn](result6.md) | [Trước khi sửa, 667×375](shots/r6/before.webp) | [Trace](r6/before.json) | [Dữ liệu mới](r6/flows.json)

Đã xác nhận lại ở 667×375, 844×390 và 1366×768, theo thứ tự ưu tiên. Không thay đổi các kết luận lịch sử phía trên.

| Mã | Bản main | Thao tác và kết quả |
|---|---|---|
| V17 p1, F | bbaa5917 | [Vào 06, bấm phát, kiểm video, đóng](shots/r6/attic.webp). Hết lỗi tự đóng sau 24 ms. 15/15 lần đúng ngay lần bấm đầu, gồm 10 chạm. |
| V15 p2, F | bbaa5917 | [Năm tâm ảnh, lặp năm lần mỗi cỡ](shots/r6/attic.webp). Đúng 75/75, không bấm lệch vùng cần điều khiển. |
| V13 p3, G | bbaa5917 | [Tải lại khi mất mạng](shots/r6/fonts.webp). Đúng phông 3/3, vào làng trực tiếp. |
| V14 p3, G | bbaa5917 | [Hiệu sách 02 và tiệm bánh 04](shots/r6/labels.webp). 6/6 góc không có tên Anh xuyên tường sau khi hết thoại. |
| V16 p3, G và U | bbaa5917 | [Gặp ông già Noel](shots/r6/labels.webp). Không còn giao giữa chat và nhãn trong 9 khung. Đã xác minh trên bản có cả F4, G8, U5 và F5. |

Không có p1 mới trong đợt này. [Đi bộ](shots/r6/walk.webp) có 854 khung trên 50 ms; p95 cuối lượt kém hơn đầu lượt trên PC chia sẻ GPU. Cần đo riêng trên máy thật trước khi cam kết 60 fps. Không suy ra lỗi quá nhiệt từ kết quả này.

### V18 p3 | Bạn đồng hành che giữa khung tại lối ra gác mái

**M-village và K-character** | `bbaa5917`, preview `http://localhost:5299/?debug=perf` kèm lời mời tạm | [Khoanh tại 667](shots/r6/exit.webp) và [hàng cuối cả ba cỡ](shots/r6/attic.webp)

1. Vào phòng 06, mở năm ảnh và máy chiếu, đóng, lặp đủ năm lần. Đi tới cửa theo `exitKey` trong `r6-attic-667.visits`, dừng ngay khi nút Ra quảng trường xuất hiện. Tại cả ba khung đã chụp, vai và khăn bạn đồng hành án giữa cảnh, đỉnh đầu ngoài khung. Không kết luận thời lượng che. Nút vẫn nhận chạm hoặc chuột và ra ngoài 3/3.
2. Điểm cần đối chiếu: `src/village/doorView.ts:99` chỉnh camera phòng, `src/character/index.ts:170` xét khoảng cách người còn lại với camera. Chưa xác nhận nguyên nhân. Nghiệm thu: giữ rõ tâm cảnh khi sát cửa mà không mất nút hay ẩn người vĩnh viễn.

## Vòng 7

### V18 p3 | Không tái hiện tại cửa phòng 06 sau K10/M9

**M-village và K-character** | Đối chiếu [trước](shots/r6/exit.webp) với [sau, ô dưới phải](shots/r7/exit.webp) và [số đo](r7/exit.json). Bản trích b395c6b4 có K10 cộng thay đổi src/village của 438ea08f, dist 101125a858aa3d46e0f5. Cùng 667×375, năm lượt mở đủ năm ảnh và chiếu video. Dừng ngay lúc Ra quảng trường hiện. Giữa cảnh còn thấy bản nhạc, bàn phím và ghế đàn. Nút nhận chạm, trả đúng ra làng, đi tiếp được. Không suy rộng sang bảy phòng khác.

### V19 p1 | Anh không nhận lời mời lên xe tuần lộc

**O-net, phối hợp Y-santa** | 292c48d, HTTPS loopback, dist đóng dấu c9ac1260df7c11e0f51e, hai Chromium cảm ứng 667×375 | [Hai màn hình](shots/r7/sleigh.webp)

1. Mở cùng lời mời tạm trên hai Chromium. Cả hai đọc thư và Dạo làng. Máy thứ hai chọn Anh. Chờ hai bên thấy nhau, để Anh đứng ở gốc cây, không mở hộp thoại.
2. Công Túa gặp ông già Noel, Tiếp hai lần, Nhận quà, Lên xe. Máy Công Túa bay nhưng máy Anh ở lại quảng trường, không có nút Lên xe. Hai bên vẫn kết nối. Lần đầu chờ nút trên máy Anh 12 giây đã hết hạn. Lượt chốt ghi cả chuyến, không tiêm sự kiện. [Khoanh vị trí ở hàng trên](shots/r7/p1.webp) và [bộ đếm wire](r7/journey.json).
3. Y phát ở `src/santa/visit.ts:112`. `src/net/index.ts:82` không chuyển phase/id của chuyến, `src/net/sync.ts:63` và `src/net/sync.ts:219` không gửi sleigh. `server/room.mjs:13` và `server/room.mjs:196` cũng chưa chuyển tiếp. Việc thấy hai người ngồi trên xe ở máy Công Túa chỉ chứng minh hoạt cảnh cục bộ.
4. Kiểm lại theo [yêu cầu Y4](../Y-santa/O-request.md): đúng phòng, đúng lượt, Anh nhận lời và thấy cùng tuyến, tự xuống, không nhân đôi quà. Chạy lại `node tests/e2e/round7.mjs r7-journey` sau khi build và prepare. Đây là lỗi chặn trải nghiệm hai người, không phải lỗi làm treo chuyến cá nhân.

### V20 p1 | Sau chuyến xe, cả hai người lộn ngược dưới mặt đất trên máy Công Túa

**Y-santa, phối hợp K-character và X-wardrobe** | 292c48d, cùng phòng tạm và thiết bị như V19. [Khoanh lỗi hàng dưới](shots/r7/p1.webp), [tủ đồ và cánh](shots/r7/wings.webp), [ba cặp khung](shots/r7/couple.webp), [posture trong JSON](r7/journey.json).

1. Đi bộ từ gốc cây về bên trái đến khi gặp ông già Noel. Nhận quà, Lên xe, đợi hết tuyến, không xuống sớm. Chọn về gốc, mở Tủ đồ, Đêm Sao, Cánh, Băng ngọc. Khung thử chỉ còn hai chân chĩa lên từ đáy. Khi bay, đầu nằm thấp hơn chân. Hạ xuống thì hai nhãn ở ngay mặt đường nhưng thân người ở dưới đường. Không hết khi về gốc.
2. Vào phòng 06, về chợ, ngắm cây rồi Dạo làng. Đề nghị nắm tay, ôm, khiêu vũ và để Anh đồng ý từng lần. Cả hai có nút dừng nhưng Công Túa chỉ thấy mặt đường trong cả ba cảnh. Anh nhìn rõ cặp đôi. Vẫn nhận sao thứ năm. Lỗi đã có **trước** khi mặc cánh, không chỉ ở camera giao diện xã hội.
3. Mẫu thế giới trên máy Công Túa: tại 08-gift, đầu 1,482 m, bàn chân trái 0,084 m; tại 10-landed, đầu −1,482 m, chân −0,084 m. Hướng lên của cả hai thân (matrixWorld[5]) từ +1 thành −1, Euler X xấp xỉ −π, Z bằng 0. Trên máy Anh hướng lên vẫn +1. Lấy mẫu chỉ đọc ở tests/e2e/round7.mjs:99, mỗi mốc gồm hai máy, mỗi máy gồm her rồi him.
4. Điểm nghi ngờ: src/santa/ride.ts:126 phục hồi sau render qua src/santa/passengers.ts:55. Với Three.js trong repo, thử riêng Group quay XYZ (0, π, 0), lưu và chép lại quaternion: Euler trở thành (−π, ≈0, −π), vẫn thẳng. Ghi lại Y như src/character/index.ts:168 rồi gán Z = 0 như src/wardrobe/index.ts:172 làm matrixWorld[5] từ +1 thành −1. Đây là phép cô lập, không phải bản vá đã kiểm. Đề nghị Y giữ nguyên cả ba góc và thứ tự Euler khi rời ghế, kiểm cả hai vai với yaw quanh ±π. Không sửa riêng góc máy hoặc ép tư thế ở màn thử đồ.
5. Chạy lại cùng tuyến. Đầu phải cao hơn chân, trục đứng dương ở cả hai máy ngay khi hạ, khi về gốc, bay, vào cửa và trong ba động tác đôi. Kiểm ảnh đầy đủ, không chỉ nút dừng hay số sao. Kiểm thêm xuống sớm sau khi sửa.

## Vòng 8

Round 38 `034a16d`, nhánh kiểm `bb58ca1`, release `99c438bda6348123d307`. [Hành trình](r8/journey.json) trên `https://localhost:51201/?r=<đã-ẩn>&debug=qa`, [đo riêng](r8/focus.json) trên `https://localhost:64498/?r=<đã-ẩn>&debug=qa`. Cổng và lời mời được tạo lại cho từng lượt. Mỗi lượt có hai Chromium cảm ứng 667×375, DPR 2, chung phòng. Các bảng đôi đặt Công Túa bên trái, Anh bên phải. [Lệnh chạy và giới hạn kiểm](result8.md).

### V21 p1 | Giữ cần trái nhưng chỉ xoay tại gốc cây khi cả hai cùng về gốc

**CT-control, phối hợp K-character và Q-social.** [Khoanh cần và chân](shots/r8/stuck.webp), [hai máy](shots/r8/shared.webp), [đối chứng chạy](shots/r8/sprint.webp). Lỗi chặn đường đi gặp ông già Noel nếu Anh đứng yên tại điểm xuất phát.

1. Vào Dạo làng ở cả hai máy. Cả hai chọn Về gốc cây. Giữ Anh đứng yên, không xoay camera. Kéo cần của Công Túa sang trái 62 px, giữ trên ba giây. Cảnh quay vòng quanh người, chân vẫn ở gốc. Lượt đầu hết hạn 12 giây khi chờ x tới −3,6 m.
2. `scenes.shared.stats[0]`: từ 34,041 đến 37,475 giây, cần hoạt động 62/63 mẫu. Vị trí đầu và cuối đều (0, 0, 7), tốc độ đỉnh 0 m/s, yaw 3,142 → 23,468 rad. Có `turn90`, không có `start`. Kéo lùi từ cùng gốc vẫn đi được tới z = 15,371. Nếu Anh đi về phía trước trước khi Công Túa kéo trái, cô đi được tới Noel. Khi bật chạy và kéo trái sau khi tách, x tới −3,86 m, tốc độ đỉnh 5,6 m/s.
3. **Giả thuyết:** `src/social/motion.ts:310` đặt người kia cách 0,7 m theo yaw khi trùng tọa độ. `src/character/camera.ts:108` và `:138` né người kia, trong khi `:88` lấy hướng nhìn để tính góc rẽ và `:91` giữ trạng thái xoay. Đối chiếu cập nhật hướng ở `src/character/index.ts:147`. Cần kiểm xem né người có liên tục đổi đích xoay hay không. Chưa cô lập bằng bản vá sản phẩm.
4. Điều kiện đóng: từ cùng gốc, giữ một hướng ngang phải chuyển từ xoay sang bước, không cần máy kia đi trước. Kiểm cả hai vai, trái/phải, đi/chạy và sau khi rời đoạn kết. Không bỏ bài `shared` khi chạy lại hành trình có đường vòng.

### V22 p2 | Camera ôm liên tục đổi phía trên cả hai máy

**K-character, phối hợp AN-anim.** [Sáu cặp khung ôm](shots/r8/hug.webp), [khoanh góc che mặt](shots/r8/detail.webp). Cùng hai máy và URL đo riêng như V21.

1. Từ gốc cây, Công Túa chọn Ôm, Anh chấp nhận. Không chạm màn hình cho đến khi nút dừng biến mất. So các hàng 2 đến 5: nền cây đổi sang đường tuyết, ngược lại rồi lại về đường tuyết ngay khi đôi đang ôm.
2. `scenes.hug.stats`: 7 bước nhảy camera trên 2 m ở mỗi máy trong 4,199 và 4,216 giây. Lớn nhất ở Công Túa là 4,433 m trong 40 ms, từ (0,129; 2,216; 4,854) tới (−0,249; 1,404; 9,196). Ở Anh là 4,410 m trong 22 ms. Cảnh hôn cùng điểm có 0/0 bước như vậy. Đây là khoảng cách giữa các mẫu liên tiếp, không phải phép đo số lần dựng phim chủ ý.
3. `src/social/motion.ts:373` gọi `frame` khi ôm. Kiểm việc chấm điểm và đổi phía theo từng mẫu ở `src/character/framing.ts:146` và `:158`, chuyển góc ở `src/character/moments.ts:123`. Đề nghị giữ phía đã chọn nếu còn thấy người, kiểm lại lúc tiếp xúc và khi nhả. Không suy ra lỗi mạng từ chuyển động camera.

### V23 p2 | Tay thẳng ngang khi hôn, hai gương mặt bị che lúc ôm

**AN-anim, phối hợp K-character.** [Khoanh vùng trên hai máy](shots/r8/detail.webp), [toàn cảnh hôn](shots/r8/kiss.webp). Cùng thiết bị và URL như V22.

1. Xem giữa cảnh ôm rồi chọn Thêm, Hôn má và chấp nhận ở máy Anh. Hàng giữa của ảnh khoanh cho thấy tóc và mũ che hai mặt. Ở hàng cuối tay áo xanh chắn ngang vai như một thanh thẳng, hai máy cùng thấy. Đối chiếu [ảnh ôm gốc](../review/r33-an-cam-hug.jpg) và [ảnh hôn gốc](../review/r33-an-cam-cheek.jpg).
2. `scenes.hug.samples[2..3]` và `scenes.kiss.samples[2..3]` có đủ mặt, mắt, xương và biểu cảm hai bên. Không kết luận mất texture hoặc hai lưới xuyên nhau chỉ từ vùng che. Kiểm `src/social/motion.ts:376` và `lanes/AN-anim/duet.ts:69` trên đúng bản đang tích hợp. Đối chiếu lại độ gập khuỷu, vị trí mũ/cằm và khả năng đọc biểu cảm ở cả hai phía sau AN3. Chưa kiểm round 39.

### Kiểm lại lỗi cũ

- **V19 đóng trên round 38:** [Anh nhận lời mời và cùng bay](shots/r8/sleigh.webp). Hai sự kiện `start`, `exit` có ở bên gửi lẫn bên nhận, không chỉ có người ngồi trên xe.
- **V20 đóng trên round 38:** [sau khi hạ](shots/r8/landing.webp), [thử cánh](shots/r8/wings.webp), [động tác đôi](shots/r8/couple.webp). Trục đứng dương và đầu cao hơn chân ở cả hai vai trên hai máy tại 13 mốc. Chuyến đủ thời lượng, chưa thử xuống sớm.

## Vòng 9

Round 40 `c23aa8f` với brief `c489c01`. Hai Chromium cảm ứng 667×375, DPR 2, `dist/` qua HTTPS, mỗi lượt một phòng thật. URL bên dưới chỉ ghi gốc tạm, bỏ thông tin mời. Chạy lại theo [result9](result9.md). Cột trái là Công Túa, phải là Anh trừ ảnh chợ ghi rõ trước/sau.

### V21 p1 và V22 p2 đã đóng trong lượt kiểm

- **V21, CT/K.** [Giữ trái](shots/r9/shared.webp), [bắt đầu và sau đoạn kết](shots/r9/spawn.webp), [trace](r9/focus.json). Cùng bấm Về gốc cây, giữ Anh đứng yên. Giữ trái 62 px: `turn90` rồi `start`, x từ 0 đến −9,588 m sau 3,419 s. Không cần đưa Anh đi trước. Cả hai vai đều đi/chạy được cả hai hướng. Bản mới tránh trùng gốc bằng khoảng lệch 0,88 m (`src/character/physics.ts:41`, `src/character/index.ts:109`); không coi hai vị trí này là một. Bài CT riêng kiểm trùng tuyệt đối.
- **V22, K/AN.** [Ôm từ vào đến nhả](shots/r9/hug.webp) tại `https://localhost:60697/`. Chọn Ôm, máy kia nhận lời, để cảnh tự kết thúc. 169 và 180 mẫu, không có bước camera trên 2 m, lớn nhất 0,085 và 0,076 m. Nền cây không đảo sang phố ở đoạn tiếp xúc. So [7/7 bước nhảy cũ](shots/r8/hug.webp) và `src/character/framing.ts:95`.

### V23 p2 | Đã sửa dáng tay, còn che nét mặt lúc ôm

**AN-anim, K-character.** Cùng URL và thao tác V22. [Vùng che ở cả hai máy](shots/r9/detail.webp), [đối chứng hôn](shots/r9/kiss.webp). Hàng 1 và 2 là mẫu 2 và 3 khi ôm, hàng 3 là tay khi hôn. `scenes.hug.samples` cho thấy khoảng 1,93 và 3,26 s trên máy Công Túa. Thấy mặt nghiêng Anh và mắt Em, nhưng tay áo xanh cắt qua mũi và miệng Em, vành mũ che phía trên. Không còn mất cả hai gương mặt như vòng 8. Khi chọn Thêm rồi Hôn má, tay không còn duỗi ngang cổ; thấy mắt nhắm và nụ cười Em, Anh nghiêng lưng về máy. Có dữ liệu mắt không có nghĩa là đọc được biểu cảm.

Đề nghị so đường khuỷu phía máy (`src/social/duet.ts:219`) với hướng nhìn khi tiếp xúc (`src/character/framing.ts:98`, `src/social/motion.ts:379`). Đóng khi đọc được mắt và nụ cười trong vùng ôm ở hai màn hình mà không tái hiện V22. Chưa kết luận xuyên lưới.

### V24 p3 | Cảnh trí che nhân vật khi nhặt châu phía tây

**M-village, phối hợp CT/K.** `https://localhost:50136/`, cùng cấu hình. [Trước và sau chạm trên máy Công Túa](shots/r9/obstruction.webp), [hành trình](shots/r9/collect.webp), [trace](r9/market.json). Đi theo `tests/e2e/round9.mjs` tới quả thứ tư, từ z gần −6 đi về nam tới (−8,68; −3,52) theo X/Z, không xoay thêm. Khối phủ tuyết và đèn ở tiền cảnh che đầu và phần lớn thân, châu xanh còn lộ một phần. Nút Nhặt châu vẫn nhận chạm, tiến độ lên 4/5.

Kiểm điểm thứ tư trong `src/village/baubles.ts:7` và tầm nhìn tới châu ở `src/village/marketLights.ts:131`. Đối chiếu lại cùng hướng và chiều ngược trước khi đổi điểm đặt. Không có bằng chứng mất mesh hoặc kẹt điều khiển. Đóng khi nhìn được nhân vật và mục tiêu trước chạm, vẫn nhặt đủ năm và chỉ nhận quà một lần.


## Vòng 10

Round 48 `fa4552f`, nhánh V với brief `54dc8f8`. [Hồ sơ nghiệm thu, lệnh và giới hạn](result10.md). Không có p1 trong các lượt hoàn tất. Máy Công Túa bên trái, máy Anh bên phải.

### V19 đến V24 | Đóng trong phạm vi kiểm

- [Xe](shots/r10/sleigh.webp), [cánh](shots/r10/wings.webp), [sau chuyến](r10/journey.json): hai máy nhận và kết thúc chuyến, trục đứng đúng tại 13 mốc. [V21](shots/r10/spawn.webp) và [V22](shots/r10/hug.webp): đi được khi người kia đứng yên, không có bước camera trên 2 m lúc ôm.
- V23: [Ôm](shots/r10/hug.webp), [hôn](shots/r10/kiss.webp). Khuỷu gập và tay áo không còn chắn phần dưới mặt Em lúc giữ. Hai mắt nhắm, mũi và miệng đọc được khi không có hiệu ứng tiền cảnh. Phân biệt với V25.
- V24: [Trước và sau nhặt](shots/r10/west.webp), [trace](r10/market.json) ở `pick-3` và `basket-3`. Anh đi từ châu thứ ba về tây rồi nam, X/Z (−5,28; −7,28). Thấy rõ người và châu xanh bên trái, hai máy lên 4/5, không còn tảng tuyết chắn giữa.

### V25 p3 | Hạt tim che thoáng qua môi Em khi ôm

**Q-social, phối hợp AN.** [Ảnh khoanh](shots/r10/heart.webp), [ảnh chưa khoanh](shots/r10/couple.webp). URL `https://localhost:<cổng phòng tạm>/?debug=qa` với lời mời do `tests/e2e/production.mjs` sinh; bỏ tham số riêng. Hai Chromium cảm ứng 667×375, DPR 2.

1. Chạy `node tests/e2e/round7.mjs r10-journey`. Sau gác mái, chợ và ảnh cây, về gốc cây trên cả hai máy. Nắm tay, dừng, chọn Ôm và nhận lời. Giữ góc mặc định.
2. Ở `22-hug` (đợi 1.550 ms rồi khoảng 330 ms trước khi chụp), tim đỏ đi qua miệng/cằm Em. Trái che môi rõ hơn phải. Hàng dưới là đối chứng từ lượt `r10-focus` ở khoảng 2,75 s, tay áo vẫn ở dưới và nụ cười hiện rõ. Không phải mặt trống. Mức che phụ thuộc thời điểm và số hạt từng tier.
3. Nghi `src/social/effects.ts:270`: tim khi ôm bay vòng qua tâm đôi; chỉ nhánh hôn tại :277 tách hạt sang hai bên. Đề nghị Q kiểm độ chồng khi chiếu hạt lên vùng mặt; giảm hoặc lệch hạt ở vùng này. Kiểm lại cả hai vai có/không có cánh suốt pha giữ. Không thay hoạt ảnh để chữa hiệu ứng.
