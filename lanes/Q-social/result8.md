# Q-social vòng 8: bong bóng trò chuyện

**Đã sửa P2 trên `lane/q-social`, nền `72d4e7d`.** Câu “Đi thêm một vòng nhé?” hiện đủ ngay khi khung xuất hiện. Tin thử 60 ký tự vừa hai dòng trên cả hai máy. Không đổi giao thức, giới hạn 200 ký tự hay nội dung nhật ký.

## Done

- Đã xem 57 ảnh `lanes/review/` qua ba bảng ghép, mở riêng [ảnh lỗi](../review/issue-bubble-clip-667.jpg) và [ảnh mới hiện “Đi”](../review/r8-social-arc-667.jpg), đối chiếu [vòng 5](../review/r5-q-social.jpg) và [vòng 7](../review/r9-q7-wheel-667.jpg).
- **Trước sửa:** trên bản build gốc, đọc `textContent`, `offsetWidth`, `clientWidth`, `scrollWidth` theo `requestAnimationFrame` khi bạn đồng hành nói. Lần lượt thấy “Đi thêm một vòng nh” (179/177/177 px), “Đi thêm một vòng nhé” (188/186/186) rồi [đủ dấu hỏi](shots/r8/q8-base-667.jpg) (196/194/194). `overflow: visible`: đây là khung hình dở chữ, không phải mất gói hay CSS giấu phần cuối. Riêng [844 trước sửa](shots/r8/q8-base-844.jpg), lề 232 px mỗi bên ép bóng còn 184 px kể cả khi chỉ một người nói. Tin thử ban đầu 61 ký tự cao 98 px, bốn dòng, che nút phía trên.
- `src/social/hud.ts:103` và `:442`: giữ đủ câu từ đầu, chuyển dần từ mực nhạt sang đậm theo cụm chữ bằng `textContent`. Giữ nhịp, chế độ giảm chuyển động, mờ sau 6 giây. Chiếu hai vị trí đầu lên màn hình, chỉ chia khoảng trống tại trung điểm khi cả hai cùng hiện. Không đo DOM trong vòng cập nhật.
- `src/social/social.css:240`: khung tự co theo chữ, tối đa 42vw và 360 px, trừ vùng khuyết, mép viewport, chỗ nút quay lại và người nói kế bên. Nếu chật chiều cao, ưu tiên câu mới, giữ tin trước trong nhật ký. `:292` giới hạn hai dòng ở phần chữ, không cắt khung hay đuôi. `:302` dịch chân tam giác theo mép giấy, đỉnh theo đầu người nói.
- Đã rà `qs-speech|qs-stack|qs-toast|qs-wheel|white-space|text-overflow|overflow` trong `src`. Chỉ có một bộ vẽ bóng, dùng chung cho mình, người kia và bạn đồng hành. Trong Q đã sửa cả thông báo có chiều rộng theo chữ, nhãn tên và nút câu nhanh (`social.css:185`, `:227`, `:238`). Không thay nút chỉ có biểu tượng, nhãn trợ năng ẩn hay CSS lane khác. Dùng lại khung giấy `--winter-speech` của U và tài nguyên Q sẵn có. Lỗi thuộc bố cục và chữ, không cần thêm texture astra-local hay dependency.

## Evidence

Node 24.18.0, Chromium headless 158.0.8127.18, một trình duyệt với hai context cảm ứng DPR 2, WebSocket phòng tạm, Vite preview trên `dist`. `src/social/bubbles.mjs:79` đặt vị trí Anh tại (-0,98; 0; 6,24) trong cảnh để so với ảnh lỗi, gửi từ giao diện 844 trước, nhận ở 667, sau đó trả lời ngược lại. Không giả lập gói tin. Ảnh toàn màn hình theo pixel CSS, ảnh cận chụp trực tiếp DPR 2. Đã mở và xem tất cả ảnh liên kết dưới đây.

| Tình huống | 667×375, bên nhận | 844×390, bên gửi |
| --- | --- | --- |
| Đi thêm một vòng nhé? | [196,14 × 33,19 px](shots/r8/q8-short-667.jpg) | [196,14 × 33,19 px](shots/r8/q8-short-844.jpg) |
| Đêm nay mình cùng đón tuyết rơi dưới ánh đèn Giáng sinh nhé! (60 ký tự) | [280,13 × 58,38 px](shots/r8/q8-long-667.jpg), [cận](shots/r8/q8-long-detail-667.png) | [354,47 × 58,38 px](shots/r8/q8-long-844.jpg), [cận](shots/r8/q8-long-detail-844.png) |
| Ước gì mùa đông nào mình cũng được ở bên nhau. | [Hai dòng](shots/r8/q8-accents-667.jpg) | [Hai dòng](shots/r8/q8-accents-844.jpg) |
| 200 chữ Ễ liền nhau | [Hai dòng với dấu …](shots/r8/q8-limit-667.jpg), [cận](shots/r8/q8-limit-detail-667.png) | [Hai dòng với dấu …](shots/r8/q8-limit-844.jpg), [cận](shots/r8/q8-limit-detail-844.png) |

- [JSON E2E](shots/r8/bubbles.json): kiểm `Range.getClientRects()`, chiều cao dòng, khung, vị trí đuôi theo phép chiếu của nhân vật và nội dung đầy đủ trong lịch sử. Câu đầu đọc được ở kích thước 196 × 33 px, không đổi khi tô hết mực. Cả sáu ca thông thường `fits: true`; đúng hai ca 200 ký tự `fits: false` vì có phần vượt giới hạn hai dòng. Không khung nào giao các nút được đo. Độ lệch ngang đỉnh đuôi so với đầu lần lượt 0,13 và 0,36 px.
- Ở lần kiểm đầu tiên, dấu ngã của dòng ba còn hở dưới dòng hai mặc dù số dòng đo được là 2. Đã đo riêng chữ Ễ trong Be Vietnam Pro 14 px, đổi giãn dòng của riêng bóng từ 1,5 lên 1,8 và giảm đệm dọc. Cả hai ảnh cận cuối đều rõ dấu đầu dòng, không còn nét dòng ba.
- `src/social/bubbles.mjs:56`: 6 phép thử bổ sung trên bản sao DOM của bóng thật, mô phỏng lề trái/phải/trên/dưới 44/34/20/21 px và viewport lệch trái/phải 7/5 px. Mép trái dừng ở 61 px, phải ở 618 hoặc 795 px. Cả đuôi nằm trong vùng an toàn. Đây là phép thử CSS, không phải thiết bị tai thỏ thật.
- [Hai người cùng nói, 667](shots/r8/q8-pair-667.jpg): hai khung cách 20,18 px, “Ừ!” chỉ rộng 52,64 px. Đối chiếu thêm từ bài mạng: [chat hai chiều](shots/r8/social-bubbles.jpg), [câu nhanh](shots/r8/social-phrase-received.jpg), [bàn phím mô phỏng](shots/r8/social-keyboard-sim.jpg).

### Lệnh và đuôi kết quả thật

```text
$ node --test src/social/hud.test.mjs src/social/scene.test.mjs src/net/net.test.mjs server/room.test.mjs
ℹ tests 42
ℹ suites 0
ℹ pass 42
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2039.0174

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ node --test
ℹ tests 141
ℹ suites 0
ℹ pass 141
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9200.4549

$ npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DBeAxLw1.js                   721.74 kB │ gzip: 278.05 kB

✓ built in 597ms

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node src/social/bubbles.mjs
bubbles RECORDED short, long, accents, limit, safe edges, two speakers console groups: 25
node tests/e2e/network.mjs social
social RECORDED chat and mic on both pages, compact arc 844x390, compact arc 667x375, two players, wave, hug accepted and controls restored, chat in both directions, touch hold and quick phrase delivered, latest message visible and Enter delivered above simulated keyboard, bench suggestion, sit invite declined, controls restored, 430 compact, 431 direct, 375 collapsed console groups: 25
```

Tất cả lệnh trên exit 0. Cần Playwright trên máy, cổng 5238 và 5191. Hai script ghi vào `assets-src/V-qa/`. `impeccable.cmd detect --json src/social/hud.ts src/social/social.css` trả `[]`. `git diff --check` sạch.

Tổng `dist/assets`, byte gốc / gzip (nén riêng từng tệp bằng `node:zlib.gzipSync`): 17 JS từ 1.761.653 / 552.449 xuống 1.761.490 / 552.325; 2 CSS từ 84.839 / 21.138 lên 86.547 / 21.648. Tổng **+386 byte gzip**. Ảnh thử không vào build.

Bóng là DOM, thêm 0 draw call và 0 tam giác ở mọi tier. `scene.test.mjs` đo riêng hiệu ứng Q khi có tuyết vỡ, hai vòng mic, người tuyết J và năm lời khắc, không phải cả cảnh:

```text
tier 0: splat+rings 2/964, J 1/4348, fallback 4348, total 8/5392, CPU median 0.0170 ms
tier 1: splat+rings 2/3964, J 3/11540, fallback 6582, total 10/15584, CPU median 0.0177 ms
tier 2: splat+rings 2/11524, J 3/11540, fallback 11036, total 10/23144, CPU median 0.0159 ms
```

## Not verified / risks

- Hai bài E2E cuối mỗi bài có 25 nhóm cảnh báo: `THREE.Clock`, timeout GLB và 12 lần `GL_INVALID_VALUE: glGetProgramiv` trong một nhóm. Cùng loại với `result7.md`. Không có `pageerror`, console error, HTTP lỗi hay request thất bại trong log. Không sửa loader hoặc renderer.
- Chưa thử Safari/iOS, Android thật hoặc đo FPS điện thoại. Nội dung quá dài được rút gọn trên đầu nhân vật, không đảm bảo mọi chuỗi 60 ký tự bất kỳ đều vừa hai dòng. Mở Trò chuyện để đọc nguyên văn.

## Requests to coordinator

Không cần đổi hợp đồng. Sau ghép, chạy lại hai E2E trên build chung và kiểm lề cùng dấu tiếng Việt trên điện thoại ngang có vùng khuyết thật.
