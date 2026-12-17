# Q-social vòng 9: Cùng nhau

Nhánh `lane/q-social`, nền `e30ca13`. Đã kiểm bốn hoạt động với bạn đồng hành và hai trang vào cùng phòng. Không đổi gói phụ thuộc, điểm khởi động, kiểu chung hay tệp của K, N, T và U.

## Done

- `src/social/hud.ts:10`, `src/social/hud.ts:283` và `src/social/social.css:220`: chạm tim rồi nút ba chấm giữa vòng. Bảy lựa chọn vừa một bảng, giữ nguyên sáu ô chính trên vòng. Không thêm nút lúc đi bộ. Tách Dừng và lời tặng khỏi mặt nhân vật. Chat vẫn đọc được trong nhật ký.
- `server/social-rules.ts:3`: thêm bốn loại vào danh sách được phép. Dùng luồng mời trong 1,5 m, hết hạn 10 giây, Đồng ý, Dừng, mất kết nối của phòng. Trao quà tự kết thúc sau 8 giây, Hôn má sau 6 giây. Cõng và Ngắm sao tiếp tục tới khi dừng.
- `src/social/motion.ts:163`: Anh luôn cõng Em. Khi online, chỉ máy điều khiển vai Anh lái dù Em mời. Khi solo, người chơi lái ở cả hai vai. Dùng bước đã xử lý va chạm của K, giới hạn ngang 1,48 m/s, đặt bàn tay và gối theo lưng, chặn nhảy, trả tư thế và bóng sau khi dừng.
- `src/social/index.ts:31`, `src/social/keepsake.ts:9`: chờ vật phẩm `santa-moonlight` hoặc mốc Noel đã lưu của phòng. Không trừ vật phẩm kỷ niệm. Cả hai máy chọn cùng lời theo ID cặp, từ `config.gifts[]` dạng chuỗi hoặc trường `line`, `text`, tối đa 60 ký tự. Không có lời hợp lệ thì dùng lời về ánh trăng. `src/social/keepsake.ts:16`: hộp rỗng, nắp bật, ruy băng, nơ nổi, ngôi sao và tia sáng. Dùng astra-local qua `node tools/gen-image.mjs assets-src/social/q9-wrap.png ... opaque 1024x1024`; đã mở ảnh gốc và bản WebP 512². `public/textures/social/wrap.webp` 101.906 byte, tổng texture Q 318.234 byte.
- `src/social/motion.ts:222`, `src/social/effects.ts:108`, `src/social/keepsake.ts:102`: cảnh nằm nhìn lên trời ở bán kính 6,2 m, camera trên cao, tuyết phủ đá, bóng mềm. Dùng riêng một lớp `starSigns` của N, không đổi lịch trời chung. Chu kỳ 4,6 / 3,8 / 3,25 giây theo tier, tắt khi giảm chuyển động.
- `src/social/motion.ts:100`: dùng tín hiệu cận cảnh ôm của K8 cho Hôn má, giữ trục máy trong khoảng trống, điều chỉnh đầu, nhắm mắt theo nhịp trên diễn xuất T5 và tái dùng tim ngọc. Gỡ callback lúc dừng. Loại hành động trên mạng vẫn là `kiss`.

## Evidence

Đã xem 79 ảnh trong `lanes/review/` qua hai bảng ghép. Mở riêng [vòng Q7](../review/r9-q7-wheel-667.jpg), xem lớn [cận K8](../review/r17-k8-closeups.jpg), [ôm K9](../review/r19-k9-hug.jpg), [biểu cảm T5](../review/r20-t5-pair.jpg). Trong lần chạy đầu, bóng thoại che mặt ở cảnh trao quà, nền đá lộ dưới người nằm, K8 đôi khi quay ra sau đầu và máy cõng cắt giày. Đã chỉnh và mở lại cả 25 ảnh dưới đây, gồm bốn ảnh kiểm tra 1:1.

[HUD gần nhau](shots/r9/q9-near.jpg), [bảng sau nút giữa](shots/r9/q9-menu.jpg), [nhận quà từ ông già Noel](shots/r9/q9-inventory.jpg), [lời mời](shots/r9/q9-invite.jpg).

| Hành động | Chuỗi solo 667×375 | Online 667×375 | Online 667×375 |
|---|---|---|---|
| Cõng | [1](shots/r9/q9-carry-1.jpg) [2](shots/r9/q9-carry-2.jpg) [3](shots/r9/q9-carry-3.jpg) | [Em](shots/r9/q9-carry-her.jpg) | [Anh](shots/r9/q9-carry-him.jpg) |
| Trao quà | [1](shots/r9/q9-gift-1.jpg) [2](shots/r9/q9-gift-2.jpg) [3](shots/r9/q9-gift-3.jpg) | [Em](shots/r9/q9-gift-her.jpg) | [Anh](shots/r9/q9-gift-him.jpg) |
| Ngắm sao | [1](shots/r9/q9-stars-1.jpg) [2](shots/r9/q9-stars-2.jpg) [3](shots/r9/q9-stars-3.jpg) [4](shots/r9/q9-stars-4.jpg) | [Em](shots/r9/q9-stars-her.jpg) | [Anh](shots/r9/q9-stars-him.jpg) |
| Hôn má | [1](shots/r9/q9-kiss-1.jpg) [2](shots/r9/q9-kiss-2.jpg) [3](shots/r9/q9-kiss-3.jpg) | [Em](shots/r9/q9-kiss-her.jpg) | [Anh](shots/r9/q9-kiss-him.jpg) |

- [Solo](shots/r9/solo.json), `src/social/together.mjs:68`: Chromium 158.0.8127.18, bản dist. Chạm Trao quà trước khi có túi thấy hướng dẫn. Đặt vị trí gần Noel, chạm hội thoại thật ba lần, đợi sự kiện nhận quà, sau đó dùng lời dự phòng. Đo Cõng 1,480 m/s từ vị trí lấy mẫu làm tròn mm. Thấy sao băng lần nữa ở giây 6,06. Kiểm số nút góc phải không quá ba, bảng không cuộn, nút cao ít nhất 46 px, Dừng trả tim.
- [Hai trang](shots/r9/online.json), `src/social/together.mjs:115`: hai context của một Chromium, WebSocket thật tới phòng tạm qua Vite preview. Đổi vai qua menu, đặt hai người gần nhau. Dùng fixture `inventory:add` và một dòng `gifts` trong bộ nhớ hai trang cho ca cấu hình. Cả hai đều hiện “Bên nhau qua bao mùa tuyết nhé!”. Cả bốn ca mời, nhận lời và hủy đồng bộ; bên mời dừng Cõng, Ngắm sao, bên nhận dừng hai ca còn lại. Độ lệch gốc lớn nhất giữa hai bản lấy mẫu khi di chuyển là 0,144 m, ba cảnh còn lại 0 m ở độ chính xác 1 mm. Khi hôn, hai trang ở giây 1,970 và 2,036 cho `blinkLeft` bằng 1 ở cả hai mặt, `blush` xấp xỉ 1 ở Em, 0,52 ở Anh.
- `src/social/scene.test.mjs:131` và `src/social/scene.test.mjs:166`: kiểm lái và đổi vai, lời tặng, sao băng lặp, thu hồi mesh. Ca đối xứng cũ ban đầu sai vì dùng cùng vị trí cục bộ khi đổi vai; đã đảo pose theo người chơi, giữ phép so cả hai vị trí. Sửa cả kiểu mảng geometry nơ. Hai lần chạy thử online đầu chờ sai nút đổi vai và mic ẩn; đã dùng menu thật và chỉ báo kết nối của phòng.

### Lệnh và đuôi thực tế

```text
$ node --test src/social/hud.test.mjs src/social/scene.test.mjs server/room.test.mjs
ℹ tests 42
ℹ suites 0
ℹ pass 42
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1148.032

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ node --test
ℹ tests 227
ℹ suites 0
ℹ pass 227
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11065.5786

$ npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CZ0SGFqf.js                   816.22 kB │ gzip: 313.46 kB

✓ built in 430ms

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node src/social/together.mjs
solo RECORDED santa, carry, gift, stars, kiss console groups: 2
online RECORDED carry, gift, stars, kiss console groups: 2
```

Tất cả lệnh trên exit 0. Harness ghi vào `assets-src/V-qa/r4/`, lưu riêng các ảnh `q9-*.jpg` và hai JSON thành công trong `shots/r9/`. Đếm theo geometry và số instance hiển thị trong fixture riêng Q, không gồm hai nhân vật, hậu kỳ và phần còn lại của làng:

```text
Q9 tier 0 gift [ 6, 3092 ] stars [2, 4] kiss [ 1, 12 ]
Q9 tier 1 gift [ 6, 3852 ] stars [2, 4] kiss [ 1, 22 ]
Q9 tier 2 gift [ 6, 8716 ] stars [2, 4] kiss [ 1, 34 ]
```

Đơn vị [draw calls, tam giác]. Cõng không tạo mesh. Tổng JS 18 tệp 1.869.392 → 1.880.390 byte, gzip 597.759 → 601.885. CSS 2 tệp 124.119 → 124.649 byte, gzip 43.095 → 43.232. Tổng **+4.263 byte gzip** với `zlib.gzipSync` từng tệp trong `dist/assets`, chưa tính WebP.

## Not verified / risks

- Không có lỗi trang, HTTP hoặc console error trong hai log cuối. Còn cảnh báo `THREE.Clock` và 12 lần `GL_INVALID_VALUE: glGetProgramiv` trong một nhóm ở solo như Q8. Không sửa renderer.
- Ảnh kiểm bộ trang phục mặc định với chiều cao Anh 1,80 m và Em 1,70 m. Không thấy xuyên thân lớn ở khung đã xem. Chưa kiểm mọi góc, phụ kiện, mọi khung chuyển thế, thiết bị thật, FPS GPU hoặc đường truyền WAN. Sao băng và tuyết có thể đi qua trước khuôn mặt. Tồn kho là mốc ở máy gửi, không phải sổ vật phẩm phía server.

## Requests to coordinator

Không cần đổi hợp đồng. Ghép cả `server/social-rules.ts` cùng client. Sau tích hợp, chạy lại ca trên build chung và kiểm điện thoại thật với phụ kiện lớn.
