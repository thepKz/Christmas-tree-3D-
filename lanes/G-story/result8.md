# G-story vòng 8: lời chào và nhãn nhân vật

Nhánh `lane/g-story`, nền `1d51a18`. Đạt V13 và V14 trên Chrome ở hai cỡ yêu cầu. Đã kiểm thêm V16 vì dùng cùng nhãn nổi. [Kịch bản](proof8.cjs) và [log Chrome](proof8/trace.txt).

## Done

- **V13.** `index.html:17` nạp CSS ngoài nguồn; worker không lưu URL đó. `src/story/lettering.css:1` khai báo lại đúng 5 kiểu chữ của TYPE, hai bộ Latin và tiếng Việt mỗi kiểu. `src/story/index.ts:9` nhập CSS vào bundle, nạp Great Vibes sớm với “Gửi” (có ký tự của cả hai bộ), không đợi phông mới cho mở quà. Tên, đề tặng và chữ ký vẫn dùng `--script`. Không sửa HTML hay worker.
- Đã chạy `node assets-src/G-story/r8/tools/fetch-fonts.mjs --download` trên bản sao tạm của `tools/fetch-fonts.mjs` và `index.html`. Đóng gói 10 WOFF2 và ba OFL trong `public/textures/story/fonts/`, thuộc nhóm `textures/` mà cả boot và worker đóng dấu đã lưu; CSS dùng URL cùng nguồn. So nguồn và dist: 10/10 WOFF2 trùng từng byte, 3/3 OFL trùng nội dung sau chuẩn hóa khoảng trắng cuối dòng. FontTools kiểm bảng ký tự ghép Latin + tiếng Việt của từng kiểu, có U+1EA0 đến U+1EF9 và ĐđĂăÂâÊêÔôƠơƯưĨĩŨũ. Không thêm họ chữ hay dependency. Không tạo texture mới vì lỗi ở font và phép chiếu, không phải tranh nền hay vật liệu.
- **V14.** `src/story/names.ts:49` dùng tia hữu hạn từ camera cuối đến đầu, qua `boomLimit` của K trên các collider của cảnh hiện hành. Khi vào nhà, lấy phạm vi phòng theo tường đã đổi sang tọa độ thế giới, xóa khi ra. Phép chiếu cũ chỉ kiểm tra tọa độ màn hình và khoảng cách. Giữ `queueMicrotask` ở `src/story/index.ts:395` sau cập nhật và render đồng bộ của `src/main.ts`, dùng ma trận sau `doorView`, không thay đổi camera hay vị trí người chơi. Bỏ qua cả rig hoặc đầu bị ẩn. `src/story/names.test.mjs:27` và `:44` thử tường, vật thấp, cây, vật sau đầu, đổi camera, khác phòng và ra ngoài.
- **Cùng mẫu lỗi.** Ảnh thử 02 ban đầu còn bong bóng “Anh” trên đèn. `src/story/names.ts:144` và `src/story/story.css:784` dùng cùng kết quả nhìn thấy cho bong bóng của bạn đồng hành, không xóa lịch sử hoặc tên HUD. V16: `src/story/names.ts:125` đọc trạng thái hộp thoại hiện tại thay vì lưu phần tử lúc boot (Noel nạp muộn); khi thoại, chụp ảnh hoặc mở bảng xã hội thì ẩn nhãn nổi.

## Evidence

Đã mở 80 ảnh trong `lanes/review/` theo bảng ảnh, soi riêng [chào lại](../review/r12-welcome-back-667.jpg) và [tên, HUD, bong bóng](../review/r12-names-667.jpg). So với ảnh khoanh của V5: [V13](../V-qa/shots/r5/welcome.webp), [V14](../V-qa/shots/r5/names.webp), [V16](../V-qa/shots/r5/santa.webp). Đã mở cả 24 ảnh cuối bên dưới, soi riêng [đèn 02 offline 844](proof8/844-offline-02.jpg).

| Cỡ và mạng | Chào lại | Hiệu sách | Tiệm bánh | Cùng phòng | Trở về | Thoại |
|---|---|---|---|---|---|---|
| 667×375 online | [204,125 px](proof8/667-online-welcome.jpg) | [02](proof8/667-online-02.jpg) | [04](proof8/667-online-04.jpg) | [04](proof8/667-online-same-room.jpg) | [Cây](proof8/667-online-return.jpg) | [Noel](proof8/667-online-talk.jpg) |
| 667×375 offline | [204,125 px](proof8/667-offline-welcome.jpg) | [02](proof8/667-offline-02.jpg) | [04](proof8/667-offline-04.jpg) | [04](proof8/667-offline-same-room.jpg) | [Cây](proof8/667-offline-return.jpg) | [Noel](proof8/667-offline-talk.jpg) |
| 844×390 online | [212,296875 px](proof8/844-online-welcome.jpg) | [02](proof8/844-online-02.jpg) | [04](proof8/844-online-04.jpg) | [04](proof8/844-online-same-room.jpg) | [Cây](proof8/844-online-return.jpg) | [Noel](proof8/844-online-talk.jpg) |
| 844×390 offline | [212,296875 px](proof8/844-offline-welcome.jpg) | [02](proof8/844-offline-02.jpg) | [04](proof8/844-offline-04.jpg) | [04](proof8/844-offline-same-room.jpg) | [Cây](proof8/844-offline-return.jpg) | [Noel](proof8/844-offline-talk.jpg) |

Một Chrome headless 159.0.8154.107, localhost tĩnh phục vụ `dist` đã đóng dấu, không dev server. Hai context sạch tuần tự, touch DPR 2, tier 1. Mỗi context mở quà lần đầu, vào làng, chờ worker kiểm soát, tải lại online, rồi tắt cache HTTP qua CDP, `context.setOffline(true)` và `Network.emulateNetworkConditions`, tải lại cùng hồ sơ. Không giả phản hồi. Cả hai lượt offline có `navigator.onLine=false`, tài liệu và hai WOFF2 Great Vibes từ worker, thử ngoài cache trả `net::ERR_INTERNET_DISCONNECTED`.

- Cả bốn lượt, CDP `CSS.getPlatformFontsForNode` xác nhận 8 glyph của “Công Túa” chỉ do GreatVibes-Regular vẽ. Chênh rộng bằng 0 ở từng cỡ. Bản thử chỉ có Great Vibes đã viết tay đúng nhưng khung 667 vẫn nở từ 204,125 lên 225,203125 px vì dòng chào cha dùng serif dự phòng. Đóng gói cả bộ TYPE xử lý luôn tiêu đề, hai nút và nhãn HUD.
- Chạy phím theo hai tuyến `tests/e2e/doors.mjs`, chạm nút vào, không kéo camera, chờ rèm tắt. **8/8** lần đầu Anh nằm trong khung và đối tượng vẫn `visible` nhưng không có nhãn Anh trên tường/đèn/cửa. Ở 02 không thấy nhãn nào, ở 04 chỉ còn Công Túa đúng trên nhân vật. Ví dụ 844 offline tại 02: mắt `[14.67,1.53,15.98]`, đầu `[14.92,1.61,11.65]`, NDC `[0.06,0.25,0.98]`. Ba trong bốn lần chụp 02 vẫn có một tin trong stack, không có bong bóng hiện trên tường, lịch sử vẫn một dòng.
- Sau ảnh gốc 04, đưa một pose thử `net:partner` vào giữa tiệm rồi gỡ, không đổi camera: **4/4** thấy Anh và đúng hai nhãn. Qua debug chỉ đặt chân tại cửa ra và gần Noel, dùng thao tác về gốc cây để đối chiếu. Về cây **4/4** có lại cả hai nhãn. HUD giữ cả hai tên trong DOM, huy hiệu đang chơi vẫn có tên. **12/12** câu thoại không có nhãn cảnh, khi đóng thấy lại nút chat và nhãn.

### PowerShell, đuôi stdout thực tế (exit 0)

```text
node --test src/story/*.test.mjs
ℹ tests 19
ℹ suites 0
ℹ pass 19
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 522.0787

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npm run check:dau
check-dau: 0 hits

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-4P0Hk9fK.js                   814.51 kB │ gzip: 312.39 kB
✓ built in 672ms

node deploy/stamp-sw.mjs
sw dadd6bbd9e672c5ccab8: index.html + 261 resources

$env:NODE_PATH="$PWD\assets-src\G-story\r6-deps\node_modules;$env:NODE_PATH"
node --test
ℹ tests 233
ℹ suites 0
ℹ pass 233
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11846.9193

node lanes/G-story/proof8.cjs
844 offline page errors []
844 offline network exceptions ["404 /characters/vrm/her.vrm","404 /characters/vrm/him.vrm","GET /css2","503 /characters/vrm/her.vrm","503 /characters/vrm/him.vrm","GET /qa-outside-cache"]
```

Node 24.18.0, Playwright và Chrome sẵn có. Dùng lại thư mục kiểm thử VRM riêng từ G6. Không cài vào node_modules dự án. So sánh trước/sau Vite: entry JS gzip 311,86 → 312,39 kB; CSS gzip 42,36 → 42,81 kB, tổng +0,98 kB. Ngoài bundle thêm 182.068 byte WOFF2, 195.250 byte kể cả OFL. G8 thêm **0 draw call, 0 tam giác** trên từng tier 0/1/2: kiểm cấu trúc `src/story/index.ts:383` là Group rỗng, không thêm mesh, phép dò tia chỉ dùng collider CPU. Không phải đo FPS toàn cảnh.

Sau lượt Chrome, `git diff --cached --check` phát hiện khoảng trắng ở dòng 21 của hai OFL. Đã chuẩn hóa khoảng trắng, chạy lại `npx vite build` (✓ built in 611ms) và `node deploy/stamp-sw.mjs` (sw b71812990e58b09ec590: index.html + 261 resources). So SHA-256 của 270 tệp trong dist, chỉ hai tệp văn bản OFL và `sw.js` đổi. Ảnh và log ứng với mã đóng dấu dadd6bbd9e672c5ccab8, không chạy lại Chrome sau sửa định dạng giấy phép.

## Not verified / risks

- Không thử điện thoại thật, WebKit, mạng hai máy hoặc lần mở đầu hoàn toàn mất mạng. Đối chứng cùng phòng là pose giả lập qua bus. Pose mạng hiện không gửi mã nhà; suy phòng theo tọa độ và collider. Không kiểm độ sâu từng pixel hay vật trang trí không có collider.
- Không có `pageerror`. Hai VRM tùy chọn 404 online, 503 offline, dùng nhân vật dự phòng. CSS Google bên ngoài vẫn báo mất mạng, không ảnh hưởng glyph đã kiểm. URL `qa-outside-cache` cố tình thất bại để xác nhận ngắt mạng.

## Requests to coordinator

Khi tích hợp, đóng dấu worker sau build và giữ thư mục font kèm OFL. Có thể bỏ liên kết Google dư ở `index.html` sau khi kiểm toàn trang. Không cần chỉnh danh sách worker để chạy bản này.
