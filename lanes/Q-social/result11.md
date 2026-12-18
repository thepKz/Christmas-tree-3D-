# Q-social vòng 11 / r58 P2-E: Bạn đồng hành khi chơi đơn

## Done

Đã sửa P2-E trên nhánh `lane/q-social` từ `49497b5`. **1.344/1.344 khung trong 1,2–2 m** ở lượt kiểm cuối. Không sửa camera, VRM, bộ điều khiển người chơi, server hoặc dữ liệu chung.

- `src/social/companion.ts:100` và `:158`: thay đích cũ nằm trước người chơi bằng các vị trí bên vai hoặc sau lưng. Dùng hướng di chuyển thực tế, không xoay vị trí khi người chơi chỉ quay tại chỗ. Ưu tiên khoảng 1,39 m để vẫn mời được trong bán kính 1,5 m. Loại bước dưới 0,72 m, nhường bước nếu đường chật, giới hạn xoay và vận tốc đuổi. Khi đứng yên, hướng thân về phía người chơi rồi liếc theo nhịp.
- `src/social/companion.ts:38` và `:127`: xét trước đường đi, thử hướng rẽ và khoảng hở vật cản. Dùng collider hiện hành của làng, cộng đệm cho xe, Santa và tuần lộc. Đọc thêm người tuyết, biển, đèn, hang đá và vị trí NPC từ hai lô instance thật. Không thêm collider vào World.
- `src/social/companion.ts:12`: bắn tia dọc xuống đúng hai tam giác của ô tuyết sau mỗi bước, kể cả khi đứng yên. Dùng sàn World nếu không có lưới, đổi vùng hoặc có mặt sàn cao hơn. Không lấy độ cao nhảy của người chơi.
- `src/social/motion.ts:77` và `:364`: giữ bộ diễn có sẵn nếu có. Nhánh còn lại, gồm VRM trong lượt đo, điều khiển nhịp chân bằng quãng đường, bù độ nâng chân trụ vào hông và đưa hướng liếc lên đầu. Đẩy pose mới khi đang bước để tránh giữ hình đứng yên ở tier 0. Không dùng AI cho người chơi từ xa. Khi vào hành động đôi chuyển quyền cho tư thế đôi; lúc nắm tay lưu vị trí và hướng để buông ra không nhảy chỗ. Khi đổi bên vào tư thế, đi vòng phía trước thay vì cắt thẳng qua giữa.
- `src/social/companion.test.mjs:14` và `src/social/scene.test.mjs:48`: 20/60/120 Hz, đi, chạy, nhảy, dừng, NPC cắt ngang, ghế, tuần lộc, đối chiếu Raycaster, kiểm chân trụ, góc nhìn, cả hai vai khi buông tay, kết nối lại. Đổi kỳ vọng chào ở phía trước thành bên vai phía sau theo brief.

## Evidence

Đã mở 7 ảnh gốc trong [review/r58](../review/r58/), gồm [tổng hợp](../review/r58/video-problems.jpg), dải [1–12](../review/r58/video-00-12s.jpg), [13–24](../review/r58/video-13-24s.jpg), [25–36](../review/r58/video-25-36s.jpg), [37–48](../review/r58/video-37-48s.jpg) và hai ảnh phone. Chú ý nhất vị trí sát tuần lộc ở giây 20, hai nhân vật sát mặt ở giây 28, chân ở giây 40. Cũng xem 178 ảnh ngay dưới review qua ba bảng thu nhỏ và phóng riêng nhóm Q/VRM, gồm [vào làng](../review/r50-vroid-ingame.jpg).

**Bằng chứng đã xem ở bản cuối**: kiểm tra 120 khung lấy mẫu cách nhau 0,5 giây qua ba bảng ảnh, rồi xem các dải dưới đây. Ảnh là canvas sau hậu kỳ, không có lớp HUD. Mốc giây tính từ lúc bắt đầu đo, không phải giây trong video điện thoại.

| Tệp | Nội dung |
|---|---|
| [Vệt nhìn từ trên và biểu đồ](shots/r11/trace.png) | XZ theo mét, vàng là Em, xanh là Anh. Đoạn chấm nối cặp mỗi 5 giây. Tám hình tròn nâu là collider của bốn tuần lộc. Đồ thị dưới so hai lượt đo độc lập. |
| [Tọa độ](shots/r11/positions.json) | 1.344 bộ thời gian, XZ của hai người và khoảng cách. Tọa độ làm tròn 4 chữ số. Tính lại từ tọa độ được 1,218–1,679 m. |
| [Xe và tuần lộc](shots/r11/walk.webp) | 9,00–10,00 s Anh đi ngoài đàn, tránh người tuyết. 12,53 và 20,00 s nhìn ngang, tách rõ hai người. |
| [Dừng, đổi hướng và qua NPC](shots/r11/turn.webp) | 30,02–30,51 s qua đèn, 39,51–40,53 s giảm tốc và dừng, 50,53–51,53 s tránh nhóm đắp tuyết, 56,53–59,53 s trở về. |
| [Vấn đề riêng của CT](shots/r11/camera.webp) | 11,00–11,53 s máy lọt vào người tuyết. 25,03 và 31,53 s máy sát tóc dù hai gốc cách nhau trên 1,3 m. |

### Thống kê 60 giây

[walk11.mjs](walk11.mjs) chạy Vite preview của dist, Chromium 158.0.8127.18, một trang cảm ứng 844 × 390 DPR 2 tier 0, hai VRM nạp thật. Phát PointerEvent vào joystick, không đặt tọa độ hoặc sửa camera. Đọc sau mỗi lần render camera chính, bỏ khung trùng thời gian. AI là Anh, người chơi là Em. Giữ input tối đa 6 giây mỗi chặng nên tọa độ thực, tốc độ khung và thời điểm dừng có thể khác giữa các lượt. Bản cuối ghi 60,0003 s, 11 lần nhả cần; không khẳng định đi qua đủ 14 đích.

| Đo trên toàn lượt | Gốc | Bản cuối |
|---|---:|---:|
| Số khung trong 1,2–2 m | 394/1.531 | 1.344/1.344 |
| Dưới 0,7 m | 47 | 0 |
| Nhỏ nhất / lớn nhất | 0,380 / 1,254 m | 1,218 / 1,679 m |
| Từ gốc AI đến mép collider tuần lộc gần nhất | 0,276 m | 0,710 m |
| Đến tâm NPC có instance gần nhất | 0,108 m | 0,751 m |
| Độ đẩy tối đa khi kiểm lại bằng World.resolve bán kính 0,32 m | 0,0784 m | 0 m |
| Sai số Y cực đại so với nội suy lưới độc lập | 0,346 mm | < 0,001 mm |
| Độ cao cực đại của mắt cá thấp hơn so với sàn | 0,317 m | 0,128 m |

Trong bản cuối, mắt cá thấp hơn giữ ở 0,1282 m trên mặt lưới. Đây là khớp chân, không phải đế giày. Góc xoay đầu cục bộ từ -0,407 tới +0,407 rad. Trung vị vận tốc AI 2,186 và 4,350 m/s khi vận tốc người chơi trong ±0,02 m/s quanh 2,186 và 4,35. Tốc độ đỉnh 6,014 m/s khi né, xoay tối đa 8 rad/s. Tính vận tốc với dt giới hạn 0,05 s như vòng lặp chính. Kiểm 11 cửa sổ từ 0,35 đến 0,56 s sau khi nhả cần: độ trôi ngang 0 m. Không có lỗi trang hoặc console error. Một lượt khác cùng build khi chạy test song song: 1.210/1.210 khung trong 1,306–1,812 m.

### Lệnh và đuôi log

Chạy trước trên dist gốc và sau khi build lại. Cần Playwright ngoài repo như vòng 10, không cài thêm dependency. Dữ liệu thô và ảnh mỗi lượt nằm ở `assets-src/social/r11/{before,after}` trên máy, không đưa vào dist.

~~~powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node lanes/Q-social/walk11.mjs before
node lanes/Q-social/walk11.mjs after
~~~

~~~text
$ node --test src/social/companion.test.mjs src/social/scene.test.mjs
ℹ tests 18
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2747.2175

$ npm.cmd run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ node --test
ℹ tests 497
ℹ suites 0
ℹ pass 497
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 22480.6709

$ npm.cmd run check:dau
check-dau: 0 hits

$ npx.cmd vite build
dist/assets/index-D81AzklO.js                   986.22 kB │ gzip: 376.24 kB
(!) Some chunks are larger than 900 kB after minification.
✓ built in 923ms
~~~

Tất cả lệnh cuối exit 0. Lượt chạy toàn bộ đầu tiên phát hiện 3 fixture VRM/chụp ảnh không có scene và 2 lỗi FOV khi đứng gần Santa hoặc vào tư thế ném. Đã sửa phía Q, kiểm lại 40 ca liên quan rồi chạy lại toàn bộ. Không sửa test camera. Vite đã cảnh báo chunk lớn ở nền. Entry gốc 981,31 kB, gzip 373,99 kB; tăng 4,91 kB, gzip 2,25 kB. Không thêm hình học hoặc vật liệu nên tăng **0 draw, 0 tam giác** mọi tier. Test hình học Q hiện có (bụi, vòng mic, năm dòng chữ và người tuyết) đếm 8/5.392, 10/15.584, 10/23.144 draw/tam giác tier 0/1/2. Không có đối tượng mới cần tạo texture với astra-local.

## Not verified / risks

Không phải iPhone thật, không đo FPS/GPU trên điện thoại, không kiểm lại hai máy thật. Kết quả collision là khoảng cách tới collider và instance có trong cảnh, không phải phép giao mọi tam giác quần áo, sừng hay NPC bị cắt ngoài tầm nhìn. Kịch bản không kiểm mọi phòng, địa hình hoặc tình huống bị vây kín. Khi đổi vùng hoặc không còn lối hợp lệ ngay tại chỗ, AI tìm lại chỗ đứng quanh người chơi.

## Requests to coordinator

Chuyển [dải góc máy](shots/r11/camera.webp) cho CT đối chiếu P1-C. Kiểm lại bằng iPhone sau khi ghép CT và W, nhất là đoạn sát xe, NPC đắp tuyết và khi xoay tại chỗ. Không có thay đổi hợp đồng chung.
