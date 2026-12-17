# Y-santa vòng 5: hai người cùng bay, hạ cánh đúng tư thế

**V20 và V19 đạt trên bản production cục bộ `54b6f8f4ef447d730707`**. Mốc gốc `1bc145f`. Kiểm bằng hai Chromium độc lập qua HTTPS và WebSocket, không bơm sự kiện xe hay đặt vị trí nhân vật. [Số đo](renders/r5/measurements.json) và ảnh bên dưới chỉ thuộc lane Y, không đóng gói vào game.

## Done

### V20: phục hồi đúng ba góc khi trả nhân vật

- `src/santa/passengers.ts:46`, :55 và :72: lưu và chép lại Euler, gồm cả thứ tự trục. Ghế chỉ đặt tư thế lúc render; hai thân vẫn thuộc nhóm character và không đổi matrixAutoUpdate. Chép quaternion có thể biến (0, π, 0) thành (−π, 0, −π) với XYZ. Hai cách biểu diễn cùng hướng cho tới khi Đi bộ ghi riêng Y và cánh đặt Z về 0. X khi đó vẫn là −π. Test trước sửa cho `her up: -1`. Sau sửa thử hai ghế, ±π, ±3,13, XYZ và YXZ, vẽ lại và thoát sớm đều qua.
- Lần V7 đầu sau sửa ghế và mạng, checker báo `V20: inverted actors: 26-back@1, 27-home@1`. Các mốc trước đó đã đúng. Tìm thấy cùng lỗi ở cảnh đôi cuối phim. `src/sky/couple.ts:13` và :16 đổi đúng hai dòng lưu/trả Euler trên nhánh Y theo yêu cầu rà soát V20. Test độc lập trước sửa: `-1 !== 1`; sau sửa qua. Không ép thân về 0 từng khung hay sửa camera để giấu lỗi.
- Đã rà `src/social/motion.ts:146` (cõng, thả), :385 và :419 (động tác đôi), `src/wardrobe/turntable.ts:88` (bản sao mesh dùng ma trận, không chuyển thân gốc), `src/wardrobe/index.ts:172` (nghiêng cánh), `src/village/doors.ts:114` (đổi phòng, dịch chuyển), `src/ui/portrait.ts:67` (đã lưu Euler). Không thấy thêm lần trả quaternion cho thân. `src/santa/visit.ts:179` chỉ chuyển cha của ông Noel; park đặt lại đủ ba góc.

### V19: chuyển đúng lời mời đến người còn lại

- `src/net/index.ts:60`, :86 và `src/net/sync.ts:66`, :181, :227: đường riêng cho sleigh. Chỉ gửi phase và id cùng loại sự kiện; chỉ nhận từ bạn, không chạy sky:sleigh, không phát ngược. Giữ nguyên chế độ đơn và nút tự quyết định lên hoặc xuống của Y4.
- `server/room.mjs:51`, :116, :127, :144, :192, :202 và :209: chỉ nhận start/exit của thành viên đã xác thực. Giới hạn lượt, kiểm tra id và hiện diện, tính elapsed bằng đồng hồ máy chủ, không lấy giờ do máy gửi tự khai. Chỉ chủ chuyến với đúng id mới được rút lời mời. Đồng bộ lại chỉ trong 76 giây. Rời phòng hoặc bị thay phiên sẽ thu hồi lời mời. Không ép người đã lên xe xuống.
- Test: `src/santa/ride.test.mjs:27`, `src/net/net.test.mjs:166`, `server/room.test.mjs:61`. Bao gồm phòng khác, gói sai, lượt lặp, guest không thể rút thay, đồng bộ muộn, hết hạn, và khôi phục sau phim.

## Evidence

### Ảnh đã xem

Đã mở 95 ảnh trong `lanes/review/` qua hai bảng thu nhỏ. Soi riêng [Y4](../review/r22-y4-sleigh.jpg), [cận ông Noel](../review/r19-k9-santa.jpg), [hội thoại](../review/r14-santa-talk-667.jpg), [P1 của V7](../V-qa/shots/r7/p1.webp), [cánh lỗi](../V-qa/shots/r7/wings.webp) và [cảnh đôi lỗi](../V-qa/shots/r7/couple.webp). Đã mở lại cả bảy bảng mới. Ảnh là các khung 667×375 thực ghép theo hàng, không vẽ lại. Trừ bảng đi bộ, cột trái là máy Công Túa, phải là máy Anh (hàng cuối bảng trở lại là hai khung của Công Túa).

| Ảnh sau sửa | Quan sát |
| --- | --- |
| [Mời và bay](renders/r5/sleigh.webp) | Máy Anh ở gốc cây có nút Lên xe. Sau chạm, hai bên cùng có nút Xuống xe và cùng cảnh cây, hồ, trăng ở giây 8, 31, 58. |
| [Hạ cánh và sau phim](renders/r5/return.webp) | Hàng đầu: cả hai đứng thẳng. Hàng hai: trở lại sau 6 sao. Hàng cuối: đi tiếp rồi về gốc, không còn mặt đường trống. |
| [Đi bộ](renders/r5/walk.webp) | Tủ đồ hiện cả người với Đêm Sao và cánh Băng ngọc, bay, đáp, cửa 06, phòng và lối ra. |
| [Cảnh đôi](renders/r5/couple.webp) | Hai máy đều thấy nhân vật khi nắm tay, ôm và khiêu vũ. |
| [Lên muộn](renders/r5/late.webp) | Chờ 3 giây mới nhận. Cùng đường bay, tháp, đôi trượt băng vẫy tay và cận mặt cả hai trên xe. |
| [Mất mạng và xuống sớm](renders/r5/early.webp) | Máy Anh mất mạng vẫn đi tiếp, Anh xuống riêng trước, Công Túa vẫn bay rồi mới xuống. |
| [Đổi vai](renders/r5/reverse.webp) | Anh tự nhận quà, mời lại rồi rút trước khi Công Túa đồng ý. Cõng và thả ở gốc cây đều đúng chiều. |

### Số đo

Chạy lại nguyên `tests/e2e/round7.mjs r7-journey`: Chromium 158.0.8127.18, PID 42652 và 21952, cảm ứng ngang 667×375, DPR 2, tier 1. Cùng link tạm, mở thư, Dạo làng, Anh ở gốc, Công Túa đi sang trái, Tiếp hai lần, Nhận quà rồi Lên xe. Anh chạm nhận trên máy thứ hai. Cả hai kết nối 38/38 mốc trước bài ngoại tuyến. WebSocket xe: Công Túa gửi 2 nhận 0, Anh gửi 0 nhận 2 (start, exit). V7 đo 76,467 s đến khi thấy hai hộp thoại đã đóng. Tọa độ đi bộ giữ nguyên (−3,61; 0; 5,65) và (0; 0; 7).

Tại 10-landed, số đo thế giới theo mét (đầu / bàn chân trái):

| Thiết bị | Công Túa | Anh | Trục đứng của cả hai |
| --- | --- | --- | --- |
| Công Túa | 1,482 / 0,084 | 1,568 / 0,081 | +1 / +1 |
| Anh | 1,481 / 0,084 | 1,568 / 0,090 | +1 / +1 |

12 mốc × 2 máy × 2 người = **48/48** mẫu có world-up +1 theo số đo làm tròn ba chữ số, đầu cao hơn chân ít nhất 1,344 m. Bao gồm thử đồ, bay, cửa, ba cảnh đôi và cả 26-back, 27-home. Không dùng tư thế khi đã trả sau render để suy ra ai ngồi trên ghế: kiểm cảnh bay bằng ảnh, thời gian và sự kiện trên cả hai máy.

Lượt bổ sung `ride5.mjs` dùng W+A đi tới ông và chạm các nút. So thời gian tại tháp 22,351 / 22,289 s, tại hồ 32,360 / 32,289 s, cận cảnh 37,360 / 37,289 s. Khi Anh xuống, xe bên Công Túa vẫn ở 38,373 s. Về bến mỗi máy có 12 collider, trục đứng cả bốn mẫu +1. Số quà là 1 / 0, chỉ thành 1 / 1 sau khi Anh tự đến nhận trong lượt đổi vai.

### Chạy lại và đuôi log

PowerShell, Node 24.18.0, Playwright sẵn trên NODE_PATH. Dùng sharp và glTF Transform của checkout chính. Nếu chưa có server/node_modules, đã dùng `npm install --prefix server --offline --no-audit --no-fund --ignore-scripts --no-save` cho ws đã khóa phiên bản. Không đổi dependency hay lockfile.

~~~powershell
$env:NODE_PATH=(Resolve-Path '../../christmas-tree/node_modules').Path+';'+$env:NODE_PATH
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
node --test src/santa/ride.test.mjs src/santa/santa.test.mjs src/sky/sky.test.mjs src/net/net.test.mjs server/room.test.mjs
npm run typecheck
npm run check:dau
node --test
npx vite build
node deploy/prepare.mjs
node tests/e2e/round7.mjs r7-journey
node --check lanes/Y-santa/ride5.mjs
node lanes/Y-santa/ride5.mjs r7-y5
~~~

Checker V7 ghi ra lanes/V-qa khi dùng --pack. Để không ghi đè bằng chứng V, chạy từ thư mục tạm chứa bản sao assets-src/V-qa/r7 và dùng đường dẫn tuyệt đối tới tests/e2e/check-r7.mjs của nhánh Y. Đã đối chiếu JSON đo với hai log gốc.

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

> giang-sinh-cua-hai-ta@2.0.0 check:dau
> node scripts/check-dau.mjs

check-dau: 0 hits

node --test (5 tệp tập trung)
ℹ tests 64
ℹ suites 0
ℹ pass 64
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1224.9995

node --test
ℹ tests 346
ℹ suites 0
ℹ pass 346
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10765.6795

npx vite build
dist/assets/three.module--x0NlJy7.js            364.58 kB │ gzip:  88.59 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DIjEKu-t.js                   926.96 kB │ gzip: 354.16 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 524ms

node deploy/prepare.mjs
sw 54b6f8f4ef447d730707: index.html + 281 resources
MB (original): assets=2.561 characters=5.695 gift=1.385 icons=0.690 .=0.032 models=16.301 sound=0.940 textures=11.663 ui=1.212 wardrobe=4.723
290 files, 32 pairs | bytes: original=45200527 gzip=727730 br=667678 disk=46595935

r7-journey RECORDED flight, journey 6/6, stayed, offline console groups: 9
38 online checkpoints, 2 browsers, 6 stars, offline OK
Sleigh invitation delivered
r7-y5 RECORDED late join, offline, independent exits, reverse invitation withdrawn, carry and release console groups: 10
~~~

### Chi phí

Bản build Vite write:false so với cùng checkout nạp lại 4 tệp runtime phía client bằng git show 1bc145f. Tổng 24 chunk JS, cộng byte và gzipSync từng chunk: 2.025.654 / 658.394 → 2.026.119 / 658.554 B (**+465 / +160 B**). Chunk lớn nhất trước sửa đã là 926.496 B. Không đổi model hay atlas astra-local, không phát sinh tải hoặc lượt vẽ mới. Không tạo thêm texture vì hai lỗi nằm ở tư thế và giao thức.

Test Node đo lưới Y khi bay, cộng dải lụa một lượt vẽ (240/400/600 tam giác): tier 0 là 6 lượt / 34.008 tam giác, tier 1 là 6 / 34.168, tier 2 là 6 / 57.664. Đây không phải tổng cả làng hay số đo FPS.

## Not verified / risks

Chưa thử điện thoại vật lý, Safari, độ trễ WAN hay VPS. Không có pageerror trong hai lượt cuối. Console còn 404 cho hai VRM tùy chọn, cảnh báo THREE.Clock và glGetProgramiv; không kết luận đã khắc phục các cảnh báo đó. Vite vẫn cảnh báo chunk lớn. Không sửa các hạng mục này.

## Requests to coordinator

Tích hợp cả server/room.mjs và client cùng phiên bản; chỉ cập nhật trang tĩnh thì máy chủ cũ vẫn bỏ lời mời. Giữ hai dòng trả Euler ở src/sky/couple.ts khi ghép lane N. Không triển khai hay push từ Y.
