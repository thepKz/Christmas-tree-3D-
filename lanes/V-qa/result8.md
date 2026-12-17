# Lane V-qa

## Vòng 8

**Chặn phát hành round 38 vì V21.** Khi hai người cùng về gốc cây, kéo sang trái để gặp ông già Noel có thể chỉ làm Công Túa xoay tại chỗ. Hành trình đạt 6/6 sao **sau khi cho Anh đi trước**, không phải bằng chứng lỗi đã hết. V19 và V20 không còn tái hiện. [Cách tái hiện, chủ xử lý và điều kiện đóng](ISSUES.md#vòng-8).

### Đã làm

- Đúng bản `034a16d` cộng brief `bb58ca1`, không trộn round 39. `dist/` qua HTTPS localhost, máy chủ phòng thật, Chromium 158.0.8127.18, hai tiến trình riêng, 667×375 ngang, DPR 2, cảm ứng. Release `99c438bda6348123d307` giữ nguyên khi build lại. Không dùng dev server.
- [Hành trình](r8/journey.json): PID 21100 và 56132, máy Công Túa báo tier 1 khi sẵn sàng sau 4.782 ms. 39/39 mốc trực tuyến có hai người kết nối, 2 socket, không đóng trước khi thử offline. Gửi/nhận 2.550/3.489 và 3.473/2.564 khung. Máy chủ ghi 38 yêu cầu quà, 73 phản hồi Brotli.
- [Điều khiển và diễn xuất](r8/focus.json): PID 48172 và 58556, Công Túa báo tier 0 khi sẵn sàng sau 5.839 ms. 2 socket, 9 cảnh, 1.865 mẫu theo thời gian cảnh trên hai máy, 32 cặp ảnh. Hai lượt độc lập, không dùng số mẫu này làm FPS.
- Đã xem 104 ảnh trong `lanes/review/` theo bảng, soi riêng [CT](../review/r32-ct-orbit-667.jpg), [ôm](../review/r33-an-cam-hug.jpg), [hôn](../review/r33-an-cam-cheek.jpg), [quay cười](../review/r33-an-cam-turnSmile.jpg), [T6 cô](../review/r34-t6-her.jpg) và [T6 anh](../review/r34-t6-him.jpg). Đã xem lại ảnh chạy thật và đóng gói 23 bảng WebP bên dưới. Ở bảng đôi, trái là Công Túa, phải là Anh. Hai máy chụp song song, không khóa đúng một khung render.

### Hành trình thực tế

| Mốc và ảnh đã kiểm | Kết quả | Quan sát |
| --- | --- | --- |
| [01 đến 05: link, phong bì, cây, thư, làng](shots/r8/welcome.webp) | Đạt | Thư thắp sao 1. Hai vai nhìn thấy nhau ở chế độ khám phá. |
| [05: cùng ở gốc](shots/r8/stuck.webp), [tách ra và hạ xe](shots/r8/landing.webp) | **V21 p1** | Ba ô đầu bị kẹt, ô cuối là đối chứng chạy khi đã tách. Trong hành trình, Anh đi trước về phía bắc rồi Công Túa mới rẽ trái. |
| [06 đến 08: ông già Noel](shots/r8/santa.webp) | Đạt sau khi tách | Mở trò chuyện, qua ba lượt thoại, nhận quà và sao 2. |
| [09 đến 10: lời mời và chuyến xe](shots/r8/sleigh.webp) | **V19 đóng** | Anh có nút Lên xe. Công Túa gửi `start` và `exit`, Anh nhận đủ hai sự kiện. Cả hai bay ở giây 8, 31, 58. Chuyến 76,6545 giây, không xuống sớm. |
| [11 đến 13: tủ đồ, cánh và hạ cánh](shots/r8/wings.webp) | **V20 đóng** | Đứng thẳng sau khi xuống xe, khi thử đồ, bay và hạ. Sao 3, độ cao bay 4,30 m. Không chỉ kiểm cờ hiển thị. |
| [14 đến 18: cửa 06, gác, ảnh, máy chiếu, ra ngoài](shots/r8/attic.webp) | Đạt | Chạm (456,107) mở `m6.jpg`, sao 4. Chạm (590,188) mở `v1.mp4` 720×720, 0,192 → 1,2531 giây, khung 9 → 41. Ra được quảng trường. |
| [19 đến 21: chợ, ảnh cây và bản đồ](shots/r8/prints.webp) | Đạt | Chạm (163,148) mở `m3.jpg` trên tường và (411,254) mở `m1.jpg` ở cây. |
| [22 đến 23: nắm tay, ôm, khiêu vũ](shots/r8/couple.webp) | Đạt thao tác, lỗi hình | Hai máy vào cảnh, đứng đúng chiều. Khiêu vũ thắp sao 5. Xem V22 và V23 bên dưới. |
| [24: đoạn kết](shots/r8/finale.webp) | Đạt trên máy chọn xem | So ảnh giây 10, 19, 38. Chỉ Công Túa xem phim, Anh vẫn ở làng. Không tính là xem chung. |
| [25 đến 27: Ở lại làng](shots/r8/return.webp), [đi tiếp](shots/r8/movement.webp) | Đạt khi tách | Hai vai hiện lại. Công Túa có 6 sao, Anh có 2. Cho Anh đi trước, Công Túa đi sang phải 2,19 m rồi về gốc. |
| [28 đến 30: mở lại ngoại tuyến](shots/r8/offline.webp) | Đạt | Đóng tab Công Túa, ngắt mạng context, mở lại link. `/sw.js` có 295 mục, 151 đường dẫn qua worker, `navigator.onLine=false`, truy vấn ngoài cache mã đo 0. Vẫn có 6 kỷ niệm, 6 sao và đi được 1,681 m. Chưa thử mọi phim offline. |

**Đối chứng V20:** tại `10-landed` trên máy Công Túa và Anh, đầu cô cao 1,468/1,467 m, đầu anh 1,560/1,561 m, chân 0,084 m. Ở 13 mốc trong `posture`, cả hai người đều có trục đứng dương và đầu trên chân trên cả hai máy. [Lỗi vòng 7 để so sánh](shots/r7/p1.webp).

### Điều khiển và cận cảnh hai người

| Bài và bằng chứng | Kết luận |
| --- | --- |
| [Cùng gốc](shots/r8/shared.webp), [kéo lùi](shots/r8/reverse.webp), [chạy trái khi đã tách](shots/r8/sprint.webp) | **V21 p1, CT/K/Q.** Cần trái 62 px hoạt động 62/63 mẫu trong khoảng 3,434 giây. Vị trí (0, 0, 7) không đổi, tốc độ đỉnh 0, yaw 3,142 → 23,468 rad, chỉ `turn90`. Kéo lùi tới z = 15,371. Khi tách và chạy trái, x = −3,86, tốc độ đỉnh 5,6 m/s. |
| [Ôm](shots/r8/hug.webp), [hôn má](shots/r8/kiss.webp), [chi tiết khoanh](shots/r8/detail.webp) | **V22 p2, K/AN.** Khi ôm, camera đổi phía liên tục với 7 bước trên 2 m mỗi máy, lớn nhất 4,433 m/40 ms và 4,410 m/22 ms. Hôn 0/0. **V23 p2, AN/K.** Có góc ôm không đọc được mặt nào. Tay áo xanh thẳng ngang vai lúc hôn ở cả hai máy. Không dùng ảnh che khuất để kết luận lưới xuyên nhau. |
| [Quay chính diện](shots/r8/turn.webp), [góc chéo](shots/r8/diagonal.webp) | `turn180` rồi `start`, tới z = 9,684 và 9,127. Anh quan sát từ hai góc. Đây là **quay khi di chuyển**, không phải nghiệm thu `turnSmile`. |
| [Nhảy](shots/r8/jump.webp), [ép sát cửa 06](shots/r8/wall.webp) | Nhảy cao 0,754 m rồi trở về mặt đất. Ở cửa, z = −17,975, kéo xoay ba lần bị hạn chế góc nhìn. Kéo ngang đi từ x = 6,207 tới 6,498 rồi về gốc. Không thấy camera lọt tường trong đoạn đo. |

Đối chiếu mẫu 2 và 3 (đếm từ 0) ở cả ôm và hôn: theo tọa độ đã làm tròn đến mm, đầu cùng vai lệch tối đa khoảng 2,45 mm giữa hai máy, bàn tay tối đa 1 mm, hệ số cười lệch dưới 0,003. Hôn có `blinkLeft=1` ở cả hai vai trên hai máy. Xương khớp không bảo đảm khuôn mặt luôn nhìn rõ.

Trong 1.865 mẫu không ghi nhận trục đứng âm, đầu thấp hơn chân, chân sâu quá 6 cm dưới nền, tâm camera trong collider đã kiểm hoặc mất `Face`/ảnh albedo/`eye_over`. Không thấy mặt trắng trống ở các ảnh đã xem. Bài không phân tích từng pixel của mọi khung, không loại trừ chớp trắng ngắn hoặc mặt bị tóc, mũ, tay và thân che. Không suy rộng phép kiểm collider sang mọi mặt lưới.

### Mã kiểm và cách chạy lại

- `tests/e2e/harness.mjs:6` tách dữ liệu r8. `tests/e2e/production.mjs:13` phục vụ `.bin` đúng kiểu ở `deploy/nginx.conf:45` để nạp `heirlooms.bin`. Không đổi nginx hoặc sản phẩm.
- `tests/e2e/round7.mjs:73` lái theo hướng camera, `:97` chạy cặp trình duyệt, `:167` chọn bài riêng, `:380` dùng chung đường tới cửa, `:415` thử offline. `tests/e2e/round8.mjs:4` đọc xương, camera và biểu cảm theo khung, `:76` điều khiển bằng chạm.
- `tests/e2e/check-r7.mjs:5` chọn bộ chứng cứ. `tests/e2e/check-r8.mjs:6` kiểm hai máy, giao tiếp, xương và các bài điều khiển. Bài giữ trái phải đi được ít nhất 0,5 m theo x âm. Từ hai bước nhảy camera trên 2 m trong một cảnh ôm ở một máy là lỗi. V23 chấm bằng mắt.

~~~powershell
$env:NODE_PATH=(Resolve-Path '../../christmas-tree/node_modules').Path
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
$env:VERIFY_DIST='1'
npm run typecheck
npm run check:dau
$files = git ls-files '*.test.mjs'
node --test $files
Get-ChildItem tests/e2e/*.mjs | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
npx vite build
npm run build
node deploy/prepare.mjs
node deploy/local.mjs
node tests/e2e/round7.mjs r8-journey
node tests/e2e/round7.mjs r8-focus
node tests/e2e/check-r7.mjs --r8 --pack
node tests/e2e/check-r7.mjs --r8
~~~

Chạy hai lượt nối tiếp. `--pack` đọc ảnh và JSON gốc tại `assets-src/V-qa/r8/` rồi xuất chứng cứ trước khi trả mã 1 cho V21/V22. Chỉ cần lệnh cuối để chấm lại JSON đã commit, không cần Chromium. Sau khi sửa sản phẩm phải chạy lại cả hai lượt, không chấm lại dữ liệu cũ để kết luận bản mới. Trích đầu ra thật, hai dòng `built in` theo thứ tự Vite và npm:

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits
ℹ tests 376
ℹ suites 0
ℹ pass 376
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11766.6834
dist/assets/index-C4lwTbvz.js                   941.35 kB │ gzip: 359.66 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 667ms
✓ built in 713ms
sw 99c438bda6348123d307: index.html + 294 resources
303 files, 34 pairs | bytes: original=39687929 gzip=756015 br=694032 disk=41137976
OK / /index.html /sw.js 200 no-cache, release 99c438bda6348123d307
OK /assets/index-C4lwTbvz.js immutable, br = gzip = identity (941355 bytes)
OK /gift/config.json private, no-cache: anonymous 403, invited 200 JSON
OK /models/cabin.glb glTF 2 (362824 bytes), WebP SHA-256, max-age=604800
OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404
r8-journey RECORDED flight, journey 6/6, stayed, offline console groups: 10
r8-focus RECORDED couple, controls console groups: 9
39 online checkpoints, 2 browsers, 6 stars, offline OK
Sleigh invitation delivered
V20: upright on both screens at 13 checkpoints
1865 scene samples, 2 peers, contact bones and face assets OK
V21: no lateral escape at shared spawn, peak speed 0
V22: hug camera steps over 2m: 7/7
~~~

Typecheck, 22 kiểm tra cú pháp E2E, 376 test trong 51 tệp, build và smoke đều trả 0. **Kiểm E2E vòng 8 trả 1.** Chỉ thay QA nên phần tăng do lane V trên tier 0/1/2 đều là **0 draw call, 0 tam giác, 0 byte bundle sản phẩm**. Không phải số đo tổng cảnh. Không tạo texture bằng astra-local vì bằng chứng cần phản ánh nguyên bản chạy.

### Chưa kiểm và rủi ro

- `turnSmile` có ở `lanes/AN-anim/duet.ts:7` nhưng không có trong `activities` khi mở Thêm. Đối chiếu `server/social-rules.ts:1`, `src/social/hud.ts:288`, `src/social/motion.ts:376`. Chưa xác minh quay cười trên hai máy bằng UI, không tự phát sự kiện để giả lập đạt.
- Không có `pageerror`. Trong lượt hành trình mỗi máy có 404 với `her.vrm` và `him.vrm` tùy chọn, cảnh báo `THREE.Clock` và 12 cảnh báo `glGetProgramiv`. Xem `console` trong hai JSON. Vẫn có nhân vật và mặt trong ảnh. Có cảnh báo chunk lớn hơn 900 kB. Chưa đo điện thoại vật lý, mạng VPS hoặc mọi góc cửa.
- Lượt đầu hết hạn ở V21, lượt kế gặp thiếu MIME `.bin` của máy chủ thử. Đã sửa máy chủ thử và tách riêng bài giữ trái. Một lượt đo sát tường hết hạn trên đường tiếp cận nên chuyển sang đường cửa 06 đã đi được. Đã chạy lại sau lỗi ghi ảnh và đóng gói lại sau khi giải phóng tệp WebP bị giữ. Chỉ dùng bộ hành trình `j3` và bộ đo `f6` hoàn tất, không ghép số liệu các lượt lỗi.

### Đề nghị điều phối

Ưu tiên CT/K/Q sửa V21 khi người kia không di chuyển. K/AN kiểm V22 và so V23 với bản tích hợp AN3 cả hai góc, xác định đường gọi `turnSmile` nếu cần nghiệm thu riêng. Giữ nguyên ranh giới QA của `BRIEF.md`, chưa sửa mã sản phẩm hoặc kết luận cho round 39.

P1: V21 Công Túa xoay tại chỗ khi giữ cần trái lúc cả hai cùng ở gốc cây.
