# O-net vòng 4: hai thiết bị, một phòng riêng

## Done

Nhánh `lane/o-net`, gốc `0ee4fff`. Không thay module nhân vật, tủ đồ, story, social phía client, worker, tài nguyên 3D hoặc các gói phụ thuộc.

- **Trang phục và vị trí.** `server/room.mjs:102` trả pose còn mới và trang phục đúng vai khi vào hoặc xin đồng bộ. `:184` giữ bộ đồ đã lọc kể cả khi bên kia chưa đến. `src/net/sync.ts:206` gửi lại lựa chọn mới nhất khi bắt đầu đi sau gián đoạn. Vị trí khi tải lại dùng `src/story/visit.ts:39` có sẵn, không tạo kho tọa độ thứ hai.
- **Tin nhắn.** `server/social.mjs:29` và `:132` giữ 50 tin được chấp nhận gần nhất trong RAM phòng, chỉ trả từng tin cho ID gửi hoặc nhận, không gửi ID ra trình duyệt. `server/room.mjs:161` giới hạn lượt đọc. `src/net/sync.ts:147` kiểm cấu trúc, độ dài và phiên. `src/net/presence.ts:83` dựng lại log bằng `textContent`, không nhân đôi, không phát lại bong bóng hay âm thanh. Không phát lại WebRTC hoặc lời mời cũ.
- **Đường truyền và thẻ trùng.** `server/room.mjs:169` kết thúc ghép cặp nếu phía kia im 5 giây dù TCP chưa đóng. `src/net/index.ts:46` và `:96` giữ quyền của thẻ đăng nhập mới kể cả khi thẻ cũ bỏ lỡ mã đóng 4409. `src/net/sync.ts:222` ngừng thử khi offline, thử lại khi online, vẫn giữ backoff khi máy chủ không đáp ứng.
- **Chơi một người.** `src/net/presence.ts:110` và `src/net/net.css:100` hiển thị tên người còn lại và “đang trên đường tới” hoặc thông báo thẻ khác đã nhận phòng. Dùng khung có sẵn của HUD, không chắn thao tác. Không dùng `.gs-room` làm nhãn chờ vì `.gs-explore` bị ẩn khi đi bộ.
- `deploy/ROOM.md:1` hướng dẫn systemd, Nginx, kiểm trạng thái, cấp liên kết, vận hành và khôi phục. `src/net/net.test.mjs:130`, `server/room.test.mjs:310` bổ sung 4 test về mất mạng, thay thẻ, tuổi pose, tủ đồ và giới hạn lịch sử.

## Evidence

Windows, Node v24.18.0, npm 11.16.0. Chạy từ gốc worktree có sẵn `ws` ở server và Playwright trong đường tìm module của Node. Không cài lại `node_modules`.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck 0

npm run check:dau
check-dau: 0 hits

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DUywCUfU.js                   784.20 kB │ gzip: 300.98 kB
✓ built in 608ms

node deploy/stamp-sw.mjs
sw ebf53d63280b08658a8a: index.html + 245 resources

$env:VERIFY_DIST='1'; node --test
ℹ offline 246/246, ebf53d63280b08658a8a
ℹ tests 190
ℹ suites 0
ℹ pass 190
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10415.3012
```

**Chi phí.** Đối chiếu hai lần `vite.build({build:{write:false}})` trong bộ nhớ, lần gốc nạp bốn tệp client thay đổi bằng `git show 0ee4fff:<path>`. Đo byte bằng `Buffer.length`, nén cùng `node:zlib.gzipSync` cho cả hai, không lấy hiệu số từ log kB đã làm tròn. JS entry 782.528 → 784.206 byte (+1.678, gzip +466); CSS 121.672 → 122.343 byte (+671, gzip +156). Tier 0/1/2 đều thêm 0 draw call, 0 tam giác: chỉ đổi DOM và giao thức, không tạo mesh, shader hay texture. Không cần gọi astra-local; giữ nguyên khung và vật liệu của trò chơi.

### Hai client Chromium

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node lanes/O-net/room4.mjs
```

`lanes/O-net/room4.mjs:37` chạy bản dist đã đóng dấu trên localhost, chuyển WebSocket qua cầu TCP nội bộ đến `createRoomServer` thật với thư mục mời tạm. Chromium 158.0.8127.18 headless, hai context cảm ứng riêng 667×375. Khởi tạo như lần ghé thứ hai với vai tương ứng, bấm “Vào làng”, điều khiển bằng phím và tủ đồ của game. Không đặt trực tiếp pose. Điểm kiểm `:128` so vai và tọa độ của cả hai qua `net:partner` với sai số dưới 5 cm; kiểm trang phục qua `net:event`, tin nhắn qua log giao diện. Dữ liệu thời gian trong `proof4/results.json`, không dùng kết quả `--quick`.

| Ca | Kết quả | Tổng (ms) | Bằng chứng |
| --- | --- | ---: | --- |
| Công Túa vào trước | PASS | 17.836 | Đi được khi chờ, sau đó thấy nhau hai chiều |
| Anh vào trước | PASS | 9.875 | Đảo vai, kiểm như trên |
| Đồng thời | PASS | 9.321 | Cùng mở, di chuyển, đổi sang wool, nhắn tin |
| Tải lại giữa chuyến đi | PASS | 8.778 | Độ lệch dưới 0,001 m, đúng vai, áo và một tin đúng người gửi |
| Offline 10.014 ms | PASS | 12.397 | Cắt socket và tắt mạng context, đổi sang snow, khớp lại sau 2.228 ms |
| Mất đường truyền 60.003 ms | PASS | 71.949 | Chặn chiều về rồi cả hai chiều, không báo offline. Khớp lại sau 11.820 ms, đúng star và tin bị lỡ |
| Tạm dừng 300.144 ms | PASS | 300.769 | Cắt cả socket, bên còn lại đi và đổi sang lantern. Khớp lại sau 198 ms, đúng áo hai bên và tin cũ |
| Phòng mới, chỉ một người vào | PASS | 4.411 | Hiện trạng thái chờ, di chuyển, mặc wool, trò chuyện solo và nhảy |
| Thẻ trùng cùng hồ sơ | PASS | 9.681 | Thẻ trước nhận replaced, thẻ mới đi tiếp và đồng bộ với Anh |
| Khởi động lại server | PASS | 7.938 | Server mới, cùng kho phòng. Sau khi bật lại 3.729 ms, cả hai đã khớp và gửi được tin mới |

**10/10 PASS**, mảng `errors` trống (bắt `pageerror`). Máy chủ được dừng, đóng các kết nối và tạo lại bằng `createRoomServer` trong cùng tiến trình chạy test, không phải lệnh systemd. Đo lần thử WebSocket từ lúc dừng server tại cầu TCP: Công Túa 1.267, 3.505, 7.758 ms; Anh 1.179, 3.431, 7.680 ms. Khoảng cách tương ứng với backoff 1, 2, 4 giây cộng nhịp kiểm tra 250 ms. Mức trần 30 giây được kiểm riêng với đồng hồ giả.

**Giới hạn mô phỏng nền.** Lần chẩn đoán dùng `Page.setWebLifecycleState` không dừng được timer trong Chromium headless. Không dùng lần đó làm bằng chứng. `room4.mjs:248` phát `pagehide` với `persisted`, dùng CDP `Debugger.pause` và đợi xác nhận `Debugger.paused` trước khi đếm thời gian thực. Đầu còn lại vẫn hoạt động; đóng kết nối của máy tạm dừng. Sau 5 phút, `Debugger.resume` và `pageshow` kích hoạt phục hồi. Đây là mô phỏng luồng sự kiện và treo JavaScript, không phải iOS thật.

Hồi phục tính từ lúc mở lại đường truyền đến khi các điều kiện đạt, không chỉ đến lúc socket mở. Ở ca 60 giây, đối phương gửi một tin khi chiều về đã tắt. Đã kiểm trên máy nhận chưa có tin trước khi kết nối lại, sau đó có đúng một bản. Độ trễ còn phụ thuộc vào nhịp backoff.

### Ảnh đã xem

- Mở hai bảng ảnh thu nhỏ phủ 72 ảnh trong `lanes/review/`. Xem riêng bản gốc `issue-bubble-clip-667.jpg`, `r12-names-667.jpg`, `r13-ingame-667.jpg`, `r14-hud-667.jpg` để đối chiếu vùng tên, chat và nút.
- Ảnh thực trong `proof4/`: `together.jpg` có hai người và bong bóng đủ chữ. `reload.jpg` có một dòng “Có thấy tuyết rơi không?” từ Anh. `missed.jpg` có thêm đúng một dòng “Gặp nhau ở gốc cây nhé!”. `back-10.jpg` và `back-60.jpg` cho thấy trên máy Anh, người kia mặc áo xanh trắng rồi váy đen thêu sao. `waiting.jpg` hiển thị “Công Túa đang trên đường tới” phía trên, không che nút.

- `resumed.jpg` cho thấy áo cam của Anh bên váy sao sau khi trở lại. `solo.jpg` có “Anh đang trên đường tới”; nhân vật đồng hành cục bộ vẫn ở làng. `replaced.jpg` hiện nguyên câu “Bạn đã mở phòng ở thẻ khác. Thẻ này chơi một mình.” `restart.jpg` cho thấy bong bóng “Lại thấy nhau rồi!” từ Công Túa. Đã mở đủ 10 ảnh mới ở kích thước 667×375.

## Not verified / risks

- Không chạy trên iPhone, Android thật, VPS, TLS, Nginx hay systemd. Không phát hành, không push. Chưa kiểm nhà mạng đổi IP hoặc trình duyệt bị hệ điều hành hủy tiến trình. Phiên thử dùng hai hồ sơ Chromium cùng máy, không phải đo mạng di động ngoài thực địa.
- Log phòng không phải hộp thư offline. Chỉ đồng bộ tin đã được server chấp nhận khi hai bên còn ghép cặp. Lời trò chuyện solo với bạn đồng hành không gửi lên phòng. Phòng trống hoặc server restart thì lịch sử trong RAM kết thúc. Kỷ niệm `.snow` vẫn dùng cơ chế riêng.
- Lần chẩn đoán đầu lớp hiệu năng chặn nút vào. Dùng phím tắt của dự án để tắt bảng. Khi chặn SW, áo chưa nạp không thể tải offline. Bản đo thực bật SW và xác nhận `her-snow.glb` đã có trong cache trước khi ngắt mạng. Không bảo đảm tài nguyên chưa tải khi thiếu dung lượng hoặc Save-Data. Lệnh đo build gốc đầu tiên vượt hạn 30 giây; đã đối chiếu lại bằng Vite trong bộ nhớ.

## Requests to coordinator

Giữ cấu trúc `.qs-history` khi ghép lane Q. Nếu đổi markup, đồng bộ bộ dựng lại lịch sử hoặc cho phép Q nhận snapshot trực tiếp. Trước phát hành, kiểm thêm đường truyền thật trên hai điện thoại và các bước dịch vụ trong `deploy/ROOM.md`.
