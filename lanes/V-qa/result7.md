# V-qa | Nghiệm thu bản production | 17/12/2026

## Vòng 7

**Chưa phát hành.** Công Túa vẫn thắp đủ sáu sao nhưng Anh không nhận lời mời lên xe (V19). Sau chuyến, cả hai người bị lật xuống dưới đất trên máy Công Túa (V20). [Hai lỗi đã khoanh](shots/r7/p1.webp) | [Cách tái hiện và vị trí mã](ISSUES.md#vòng-7) | [Dữ liệu hai máy và console](r7/journey.json).

### Điều kiện kiểm

- Bản V7 `292c48d94c7b2dfad0663227a23192bdd2dba309`, release `c9ac1260df7c11e0f51e`. Phục vụ tệp tĩnh từ dist sau build và prepare. HTTPS loopback, phòng thật của `server/room.mjs`, /ws và xác thực /gift/. Dùng cùng lời mời tạm với debug=qa để đọc trạng thái. Không lưu khóa, không phát giả sự kiện, không dịch chuyển nhân vật bằng mã.
- Hai Chromium 158.0.8127.18 độc lập, PID 28600 và 56168. Cảm ứng ngang 667×375, DPR 2, tier 1. Công Túa sẵn sàng sau 4.445 ms. Mở hai socket, không đóng socket nào trước bước ngoại tuyến. Cả hai báo connected tại **38/38** mốc, gồm cả lúc mở ảnh và xem phim. Công Túa gửi/nhận 2.125/3.351 khung, Anh 3.336/2.137. Server xác thực 38 lượt tài nguyên quà, trả 66 phản hồi Brotli.
- Đã mở 91 ảnh trong lanes/review của checkout V7, gồm r22-y4-sleigh, r24-f5-u5, r25-s9-game-her và r26-m8-village. Xem thêm r27-k10-yaw, r28-l6-u6-d7, r29-s10-him trên checkout tích hợp. Bằng chứng nghiệm thu dưới đây là ảnh chụp trong lúc chạy, không dùng ảnh dựng thay thế. Đã mở xem cả 14 bảng ảnh V7.

### Hành trình của Công Túa

Đọc các ô từ trái sang phải, từ trên xuống. Ở bảng so đôi, cột trái là Công Túa, cột phải là Anh. Cột kết quả tách thao tác thành công khỏi cảnh hiển thị sai.

| Bước và ảnh | Kết quả | Quan sát |
|---|---|---|
| [01–02 Link, phong bì](shots/r7/welcome.webp) | Đạt | Cùng link vào đúng phòng. Cả hai mở được phong bì cá nhân hóa. |
| [03–05 Cây, thư, Dạo làng](shots/r7/welcome.webp) | Đạt | Qua màn giới thiệu toàn màn hình, mở thư, sao 1. Công Túa và Anh nhìn thấy đúng vai của nhau. |
| [06–08 Ông già Noel](shots/r7/santa.webp) | Đạt | Tiếp hai lần, Nhận quà. Có xác nhận cất vào túi và một sự kiện santa-moonlight, sao 2. |
| [09 Xe tuần lộc](shots/r7/sleigh.webp) | **Trượt V19** | Chuyến cá nhân dài 76,081 giây theo đồng hồ cảnh. Khi chờ lời mời và ở giây 8, 31, 58, Anh vẫn ở gốc cây. Không có nút Lên xe. |
| [10 Xuống xe](shots/r7/santa.webp) | **Trượt V20** | Ô cuối: điều khiển đã trở lại nhưng cả hai thân bị đảo trục ở máy đi xe. Máy Anh không lỗi. |
| [11 Tủ đồ](shots/r7/wings.webp) | **Trượt V20** | Chọn Đêm Sao và Băng ngọc được, nhưng chỉ còn chân chĩa lên từ đáy ô xem thử. Mặc ngay vẫn ghi sao 3. |
| [12–13 Bay và tiếp đất](shots/r7/wings.webp) | **Trượt V20** | Giữ nút bay đạt Y = 4,41 m, máy Anh nhận độ cao trên 2 m. Trên máy Công Túa đầu thấp hơn chân 1,4 m. Thả nút về Y = 0 nhưng không thấy thân. |
| [14–17 Phòng áp mái](shots/r7/attic.webp) | Đạt tương tác | Vào đúng 06, chạm (456,108) mở m6.jpg, sao 4. Tại (594,188) máy chiếu chạy v1.mp4 720×720 từ 0,1763 đến 1,0881 giây, 9 lên 36 khung. Đóng rồi ra đúng quảng trường. V20 vẫn có tại cửa vào. |
| [18 Chợ](shots/r7/attic.webp) và [19 ảnh chợ](shots/r7/prints.webp) | Đạt tương tác | Chạm market-print-2 ở (163,148), giải mã m3.jpg và đóng đúng về chợ. |
| [20–21 Polaroid trên cây](shots/r7/prints.webp) | Đạt tương tác | Ngắm cây, chạm memory-0 ở (411,253) mở m1.jpg, trở về cây rồi vào làng. |
| [22 Nắm tay, ôm, khiêu vũ](shots/r7/couple.webp) | **Trượt V20 cả 3** | Máy Anh đồng ý từng lần, thấy đủ hai người. Máy Công Túa nhìn vào mặt đường, camera Y = 0,24 m thay vì 1,42–1,44 m bên Anh. Nút dừng hoạt động. Khiêu vũ ghi sao 5. |
| [23 Bản đồ](shots/r7/prints.webp) và [24 đoạn kết](shots/r7/finale.webp) | Đạt trên máy Công Túa | Chọn Ngắm trời sao. Sao 6 sáng, có trái tim, cận cảnh đôi và trăng ở giây 10, 19, 38. Anh vẫn ở chế độ khám phá. Không kết luận hai máy cùng xem phim. |
| [25–27 Ở lại làng](shots/r7/return.webp) và [đi tiếp](shots/r7/movement.webp) | Đạt lượt đo | Không tua phim. Bấm Ở lại làng, cả hai đứng thẳng lại. Đi sang phải 2,50 m rồi về gốc. Giữ đủ 6/6 sao. Có một lượt trước đó khác hình, xem đối chứng dưới. |
| [28–30 Trở lại offline](shots/r7/offline.webp) | Đạt | Đóng tab Công Túa, ngắt mạng context, mở lại cùng link ở tab mới. Có lời chào, vào làng, đi được 1,74 m và bản đồ vẫn đủ sáu sao. |

Sáu sao là tiến độ của từng người theo `src/story/journey.ts:5`, không phải sáu vật cần nhặt trước khi gặp Noel. Thư, quà, mặc đồ, mở kỷ niệm trên gác, khiêu vũ và đoạn kết lần lượt thắp các sao. Máy Anh tham gia thư và khiêu vũ nên có hai sao.

### Kiểm độc lập

- **V19.** Sự kiện nội bộ của Công Túa có start và exit. Không có khung sleigh gửi hoặc nhận ở cả hai máy, máy Anh không có net:event tương ứng. Lần đầu chờ 12 giây hết hạn. Lượt chốt kiểm nút sau tối đa 4,5 giây rồi theo dõi bus và kết nối đến hết chuyến. Không suy ra đã đồng bộ từ số người ngồi trên xe.
- **V20.** Trước khi lên xe đầu Công Túa cao 1,482 m. Ngay khi xuống còn −1,482 m, chân ở −0,084 m, góc X là −3,142 rad. Máy đi xe có cả hai người bị lật ở 8 mốc từ khi hạ đến khi khiêu vũ. Trên máy Anh không có mốc nào bị lật. Đối chiếu `posture`, không chỉ dựa trên cờ visible. [ISSUES](ISSUES.md#vòng-7) có phép thử riêng với Euler và quaternion.
- **Ngoại tuyến.** /sw.js kiểm soát điều hướng. Cache đã có 280 mục, 151 đường dẫn khác nhau trả thành công qua worker trong lượt trở lại, gồm /gift/config.json. navigator.onLine là false, yêu cầu không cache trả lỗi mạng (mã đo 0), cấu hình có sáu kỷ niệm và không có pageerror. Không coi đây là kiểm phát lại toàn bộ media offline.
- **V18, đạt sau K/M.** [Trước](shots/r6/exit.webp), [sau](shots/r7/exit.webp), [25 chạm và 5 lần chiếu](r7/exit.json). Kiểm riêng bản trích `b395c6b48a0a49125023292d31f2a3407f08ad11` có K10 (`13f2fb3`), thay đúng bảy tệp src/village bằng bản M9 `438ea08feeb43205c3765b385cee63faa549c861`. Kiểm hash từng tệp, không trộn vào nhánh V. Release `101125a858aa3d46e0f5`. Điều hướng bằng phím của bài kiểm cửa cũ, chạm thật trong trình duyệt giả lập cho nút cửa, ảnh và máy chiếu. GLB 06 trả 200, 700.440 byte. Số khung phim 17→45, 19→47, 20→49, 20→49, 21→49. Ô cuối vẫn thấy bản nhạc, phím và ghế đàn. Nút Ra quảng trường 199,52×46 px nhận chạm, ra ngoài đi được với 355 collider. Không suy rộng sang phòng khác.

### Chạy lại và đầu ra

`tests/e2e/production.mjs:15` mở HTTPS và phòng cục bộ, chứng chỉ tạm chỉ dùng trong Chromium thử nghiệm. `tests/e2e/harness.mjs:12` truyền tham số khởi chạy. `tests/e2e/round7.mjs:82` điều khiển hai máy, dòng 99 đo tư thế, 301 kiểm media, 378 thử offline, 433 tái dùng bài cửa V5. `tests/e2e/check-r7.mjs` tách việc ghi bằng chứng khỏi kết luận phát hành. RECORDED không có nghĩa là đạt.

~~~powershell
$env:NODE_PATH=(Resolve-Path '../../christmas-tree/node_modules').Path
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
$env:VERIFY_DIST='1'
npm run typecheck
npm run check:dau
npx vite build
npm run build
node deploy/prepare.mjs
node deploy/local.mjs
$files = git ls-files '*.test.mjs'
node --test $files
node tests/e2e/round7.mjs r7-journey
node tests/e2e/check-r7.mjs --pack
~~~

Với bản đã tích hợp K10/M9, chạy build, prepare và smoke tại bản đó rồi chạy riêng `node tests/e2e/round7.mjs r7-exit` và `node tests/e2e/check-r7.mjs --pack-exit`. Không chạy song song hai hành trình dùng cùng thư mục ảnh. Chạy `node tests/e2e/check-r7.mjs` không tham số để kiểm lại JSON đã lưu, không cần Chromium. Dưới đây là các dòng trích từ lần chạy thật:

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits

dist/assets/index-C2fmVKvZ.js                   888.14 kB │ gzip: 338.57 kB
✓ built in 931ms
✓ built in 1.40s
sw c9ac1260df7c11e0f51e: index.html + 279 resources
OK / /index.html /sw.js 200 no-cache, release c9ac1260df7c11e0f51e
OK /assets/index-C2fmVKvZ.js immutable, br = gzip = identity (888140 bytes)
OK /gift/config.json private, no-cache: anonymous 403, invited 200 JSON
OK /models/cabin.glb glTF 2 (362824 bytes), WebP SHA-256, max-age=604800
OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404
ℹ offline 280/280, c9ac1260df7c11e0f51e
ℹ tests 297
ℹ suites 0
ℹ pass 297
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12917.9561
r7-journey RECORDED flight, journey 6/6, stayed, offline console groups: 9

dist/assets/index-DPum86WU.js                   913.94 kB │ gzip: 348.16 kB
✓ built in 707ms
sw 101125a858aa3d46e0f5: index.html + 280 resources
ℹ tests 128
ℹ suites 0
ℹ pass 128
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5059.45
r7-exit RECORDED interior_06 in and out: tap / tap, 5 visits to projector, 25 taps on prints console groups: 5

V18: 25 photo taps, 5 films, exit reachable. Check the centre of the exit shot visually.
38 online checkpoints, 2 browsers, 6 stars, offline OK
V19: no shared sleigh invitation. Check O-net and Y-santa.
V20: inverted actors: 10-landed@1, 11-wardrobe@1, 12-flight@1, 13-landing@1, 14-door@1, 22-hands@1, 22-hug@1, 22-dance@1
~~~

Typecheck, check:dau, hai lượt build V7 và 39 tệp test đều trả 0. Kiểm cú pháp bằng `node --check` đạt 20/20 tệp E2E. Bản K/M kiểm 17 tệp test của server, character, mobile, story và village. Build K/M cảnh báo chunk lớn hơn 900 kB. Cả hai lệnh kiểm hành trình có `--pack` và không tham số đều trả 1 vì V19 và V20. Không đổi dependency hay mã sản phẩm: +0 byte, +0 draw call và +0 tam giác ở cả ba tier.

### Giới hạn và lần chạy không đạt

- Lần test đầu thiếu sharp tại worktree (286 đạt, 1 lỗi). Dùng NODE_PATH của checkout chính với sharp 0.35.6 và glTF Transform 4.5.1 khớp lockfile rồi chạy lại. Không cài mới. Lượt V18 trước cập nhật từng hết hạn 12 giây ở doors.mjs:172 khi chờ nội thất. Không tăng timeout.
- [Các lượt phụ](r7/retries.json): lần đầu 36 mốc liền mạch. Hai lần chạy chồng nhau trên V7 và K/M có ba lần mở socket, một lần đóng bên Công Túa dù các mốc đều báo connected. Cả hai trượt điều kiện liên tục nên không dùng để xác nhận offline. Không kết luận nguyên nhân. [Đối chứng](shots/r7/contrast.webp): ô trái trên là một lần không thấy người ngay sau Ở lại làng trên V7. Ba ô còn lại là K/M khi trở lại, đi 2,31 m và về gốc. Lượt chốt V7 cũng hiện đủ hai người sau phim. Không khẳng định sự phục hồi luôn xảy ra.
- Không có pageerror trong lượt chốt. Mỗi máy báo 404 cho her.vrm và him.vrm tùy chọn, có cảnh báo THREE.Clock. Máy Anh ghi 12 lần glGetProgramiv: Program object expected. Không khẳng định 60 fps, chưa kiểm điện thoại hay VPS thật. Không tạo texture vì lane V chỉ kiểm tra và giữ bằng chứng màn hình thật.

### Đề nghị điều phối

O-net và Y-santa nối sự kiện theo [yêu cầu chuyến xe](../Y-santa/O-request.md). Y-santa cùng K-character và X-wardrobe kiểm phục hồi tư thế khi rời ghế. Chạy lại cùng phòng với cả hai người lên xe, cả lúc xuống sớm, kiểm ảnh và hướng xương từng máy. Giữ điều kiện không phát hành đến khi không còn cả hai lỗi.

P1: V19 Anh không nhận lời mời lên xe; V20 cả hai nhân vật bị lật trên máy Công Túa sau chuyến xe.
