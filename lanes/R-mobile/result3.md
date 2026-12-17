# R-mobile 3: chơi ngang trên điện thoại

Nhánh `lane/r-mobile`, gốc `bbaa591`. Typecheck, 274 test và build đạt. Hai ca Android đạt. Ca iPhone hoàn thành các thao tác và đo bố cục, nhưng kiểm tra console cuối phiên gặp lỗi WebGL không ổn định. Không coi đây là chứng nhận máy thật.

## Done

- `src/mobile/mobile.css:22`: căn vùng joystick theo cả hai cạnh, đồng bộ lề phải với cụm nhảy, chừa đáy và bốn góc khung chụp. `:100` giới hạn chiều cao trong vùng an toàn, cho cuộn khi cần, xếp hai nút cài đặt cạnh nhau trên màn ngang thấp. Dùng lại chuông WebP Astra từ vòng 2 thay vì chồng thêm huy hiệu lên chuông. Không thêm texture hoặc đổi cảnh 3D.
- `src/mobile/mobile.css:36`: ảnh ôm Pixel đầu tiên cho thấy lời thoại nằm ngang mắt. Khi nhân vật khóa vào hoạt động đôi, đặt thoại dưới thấp, chừa nút dừng và tách hai người nói. Đã kiểm lại bằng cách gửi tin trước khi ôm trên cả hai Android.
- `src/mobile/pacing.ts:11` và `:23`: chặn khung bù quá sát sau khi lỡ nhịp; giữ trần 60, tùy chọn 30 và nghỉ 15. Đo trung bình thời gian giữa các khung thực sự được gọi trong từng cửa sổ khoảng 1 giây, không lấy một khoảng 22,22 ms của màn 90 Hz làm tín hiệu quá nhiệt. Trên 22 ms liên tục ít nhất 10 giây thì hạ một tier, dưới 18,5 ms liên tục ít nhất 30 giây mới hồi một bậc, không vượt tier ban đầu. Loại thời gian nghỉ, ẩn, tiết kiệm pin và quãng ngắt trên 500 ms. Đây là chỉ báo hiệu năng, không đọc nhiệt độ pin.
- `src/mobile/session.ts:85`: lấy lại DPR theo tier hiện hành khi resize, xóa lịch chờ và mẫu nhiệt khi tạm dừng; xử lý thêm freeze/resume. Dùng tiếp khóa ngang sau fullscreen tại `:54` và vòng đời âm thanh sẵn có ở `src/sound/index.ts:117`, không tự bật tiếng hay thay lựa chọn của người dùng.
- `src/mobile/haptics.ts:3`: rung khi bật nhảy thật, chuyển từ trên không sang đáp, và ôm đã bắt đầu. Lọc trùng, bỏ qua khi ẩn, giảm chuyển động hoặc thiếu API. `src/mobile/back.ts:12` và `src/mobile/index.ts:79`: chỉ Android, dùng một mục lịch sử cùng URL khi có bảng; chuyển Back đến dialog đang nhận focus hoặc nút đóng của lớp tùy biến. Thu hồi mục khi đóng bằng UI. Không thêm mục cho lớp bắt buộc xoay và phục hồi GL.

## Evidence

Đã đọc coord, ART-DIRECTION, ROUND3, TYPE, MOBILE, brief và hai báo cáo R trước. Đã mở 87 tệp ảnh trong `lanes/review/` theo bốn bảng ảnh thu nhỏ. Đã xem riêng [lời mời](../review/r6-dialog-667.jpg), [menu](../review/r14-menu-667.jpg), [hội thoại](../review/r14-santa-talk-667.jpg) và [HUD gần nhất](../review/r24-ingame-667.jpg) ở kích thước gốc. Dùng ảnh thực của dist hiện tại để nghiệm thu, không lấy ảnh review làm kết quả mới.

### Ảnh bản sửa đã mở kiểm

Mỗi bảng theo hàng: vào trò chơi / ngắm cây, đi bộ / đổi bên khuyết, menu / màn hình và pin, vòng tương tác / ôm. Các ô thu về kích thước CSS bằng Lanczos, không vẽ thêm tai thỏ. [Chat, thư, xem ảnh và Back về album](proof3/back.jpg) là bốn ảnh Pixel bổ sung.

| Cấu hình ngang giả lập | DPR thiết bị | Inset trái / phải / đáy (px CSS) | Tier | FPS / p95 ms | GPU ms | Calls / tam giác cảnh ôm |
| --- | ---: | --- | ---: | --- | ---: | --- |
| [iPhone 15, 852×393](proof3/iphone15.jpg) | 3 | 59 / 59 / 21 | 1 | 36,4 / 74,8 | tắt timer | 69 / 377.475 |
| [Pixel 8, 915×412](proof3/pixel8.jpg) | 2,625 | 32 / 0 / 16, rồi 0 / 32 / 16 | 1 | 54,6 / 69,4 | 2,51 | 73 / 381.443 |
| [Galaxy A nhỏ, 800×360](proof3/galaxy.jpg) | 2 | 0 / 28 / 20, rồi 28 / 0 / 20 | 0 | 26,0 / 59,9 | 10,74 | 59 / 204.688 |

Số của HUD `?debug=perf` lúc chụp, bao gồm chuyển nền và các lần chụp, không phải benchmark ổn định. GPU là mẫu cuối. Riêng R: **+0 draw calls, +0 tam giác** mọi tier, Group rỗng ở `src/mobile/index.ts:14`. Không nạp lại mesh, rig hay shader đã tạo khi đổi tier. Thay đổi thực ở tier dùng lúc chạy, DPR và ngân sách pixel.

Chromium 158.0.8127.18 headless, Playwright 1.65.2, một trang mỗi lần, D3D11, route tệp dist, chặn mạng ngoài, không dev server. Script, JSON tọa độ và log thô cục bộ nằm trong `assets-src/R-mobile/` theo cách QA vòng trước, không commit. Dùng `isMobile`, `hasTouch`, CDP `Emulation.setSafeAreaInsetsOverride`, CPU/bộ nhớ giả lập để phát hiện tier, không ép query tier. Galaxy nhỏ dùng cấu hình tùy chỉnh SM-A037F, không dùng kích thước A55. Các inset là ca thử chủ động, không phải số đo máy thật.

- `node assets-src/R-mobile/r3.cjs`: Pixel và Galaxy PASS. 21/21 phép đo ở ba cấu hình báo `spill:[], overlap:[], scroll:0` đối với nhóm nút hiển thị được kiểm và phần cuộn của hướng dẫn. Ví dụ Pixel khi mở menu: 14 vùng. Không suy rộng sang mọi hình chiếu trong thế giới.
- Mỗi Android: 10 lần `page.goBack()` trong khi đi bộ, qua menu, cài đặt, chat, thư, tủ đồ, ảnh trong album, album, vòng tương tác hai lần và dừng ôm. Khi có hai dialog, lần đầu chỉ đóng ảnh, lần hai đóng album. Sau khi đóng thủ công không còn cờ `gift:panel`. Ba yêu cầu lock đều `["landscape",true]` khi đã fullscreen: lần đầu, trở lại từ nền và vào lại. Mô phỏng từ chối lock trên Galaxy, vẫn chơi được. iPhone tắt API, không gọi lock.
- Vibration spy Android nhận `12,18` khi nhảy và đáp, đúng một `[12,55,18]` khi ôm, ngoài xung 8 ms có sẵn của nút. iPhone không có API: mảng rỗng. Giả lập `visibilitychange`, hai lần đọc uTime cách nhau 410 ms bằng nhau, AudioContext thật chuyển suspended rồi running. Pixel: 14,1161 / 14,1161 / 15,1183; Galaxy: 13,1401 / 13,1401 / 14,0998; iPhone lượt riêng: 19,0607 / 19,0607 / 20,8564. Đồng hồ tuyệt đối của main vẫn tính thời gian nền khi trở lại, dt mô phỏng được main chặn ở 50 ms.
- Lượt đầu timeout khi chạm mở quà, đã tăng thời gian chờ trong harness. Hai tệp tùy chọn `characters/vrm/{her,him}.vrm` không có trong Git, trả 404 thật, avatar dự phòng nạp theo `src/character/vrm/index.ts:198`. Harness ghi riêng hai 404 này, không thay nội dung trả về.

### Kiểm tra tự động

Node 24.18.0. Lần đầu `node --test` lỗi thiếu `sharp` ở `tools/vrm/codec.mjs:8`. Dùng thư viện đã khai báo và có sẵn trong checkout chính qua biến môi trường của tiến trình PowerShell, không sửa dependency hay chạy npm ci.

~~~powershell
$env:NODE_PATH="$(Resolve-Path ..\..\christmas-tree\node_modules);$env:NODE_PATH"
node --test src/mobile/*.test.mjs
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 180.6901

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 274
ℹ suites 0
ℹ pass 274
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13561.3736

npm run check:dau
check-dau: 0 hits

npx vite build
✓ 214 modules transformed.
dist/index.html                                   2.28 kB │ gzip:   0.85 kB
dist/assets/index-B3uYGOw4.css                 136.30 kB │ gzip:  45.39 kB
dist/assets/index-vpmLk906.js                  856.46 kB │ gzip: 326.23 kB
✓ built in 941ms
~~~

Các lệnh trên và `git diff --check` exit 0, Vite trích dòng chính và dòng cuối. Gốc index-Cu2LHGSa.css / index-Bcdv-SVk.js: 134,76 / 853,25 kB, gzip 45,08 / 325,21 kB. Chênh lệch CSS +1,54 kB, JS +3,21 kB, tổng gzip Vite +1,33 kB. Test timestamp 60/90/120/144 Hz trong 60 giây, 3.600 khung ở mức 60, 1.800 ở 30, 900 ở 15. Có kiểm tra ngưỡng đúng 22 ms, hạ sau 10 giây ở 25 ms, chặn hồi khi chập chờn, không nâng quá tier máy, và không rung lặp.

## Not verified / risks

- Hai lệnh QA cuối `node assets-src/R-mobile/r3.cjs` và `node assets-src/R-mobile/r3.cjs iphone15` **exit 1** vì assertion console iPhone nhận `GL_INVALID_VALUE: glGetProgramiv: Program object expected.` sau khi hoàn thành các phép thử. Số iPhone trong bảng lấy từ lượt riêng; lượt chung 47,8 FPS / p95 38 ms. Lỗi cùng thông báo từng được ghi trong [vòng 2](result2.md). Đối chứng bằng `node assets-src/R-mobile/r3-base.mjs` đọc nguồn R từ Git bbaa591, sau đó `node assets-src/R-mobile/r3-start.cjs iphone15 assets-src/R-mobile/r3-origin` và `node assets-src/R-mobile/r3-start.cjs iphone15 dist`. Cả hai phép đo riêng lúc khởi động trả `{"afterDelete":0,"gl":0}`, không tái hiện. Chưa kết luận nguyên nhân hay nhận đã sửa lỗi GL.
- Chưa chạy iOS Safari hoặc Android thật, cử chỉ Back của hệ điều hành, rung vật lý, IME thật, đo nhiệt và tiêu thụ pin kéo dài, hoặc màn hình 90/120 Hz vật lý. Không cam kết duy trì 60 FPS.

## Requests to coordinator

Kiểm vòng đời program khi `src/main.ts:113` biên dịch bất đồng bộ và `src/character/index.ts:54` thay rig. Đây là đầu mối cần kiểm, không phải nguyên nhân đã xác nhận. Thử lại Safari, Chrome và Android Back trên thiết bị thật ở cả hai hướng ngang, chuyển nền rồi chơi ít nhất 10 phút. Nếu cần loại cả khoảng ẩn khỏi thời gian tuyệt đối, xử lý tại đồng hồ chung ở `src/main.ts:138` để các module không lệch nhau.
