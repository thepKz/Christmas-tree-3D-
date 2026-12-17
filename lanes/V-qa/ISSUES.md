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
