# Điện thoại: hợp đồng tích hợp

R-mobile, 17/12/2026. Đọc cùng [kết quả và giới hạn phép đo](R-mobile/result.md). `createMobile` được nối trước `createStory` ở `src/main.ts`. Không cần gọi thêm một lần nữa.

## Luồng chơi

- Trình duyệt nhúng: đề nghị mở Safari/Chrome, sao chép liên kết hoặc chơi tại chỗ. Nút Chrome trên Android dùng `intent:` do người chơi bấm. Nếu ứng dụng chặn, dùng sao chép. Không gửi phần sau `#` lên máy chủ, không đưa khóa vào manifest, log, phân tích hay URL dự phòng.
- Dọc: hướng dẫn xoay có thể bỏ qua. Cảnh vẫn chạy. Khi đổi sang ngang, hướng dẫn tự đóng. Không lấy `visualViewport.height` để kết luận người chơi vừa xoay máy lúc gõ.
- Mở phong bì đúng mật mã trước. Khi `story:phase` tới `explore`, người chơi chọn toàn màn hình hoặc để sau. Không gọi fullscreen từ bộ hẹn giờ, không chặn cú chạm mở âm thanh. Nếu thoát fullscreen, có nút vào lại ở góc trái trên khi khám phá. Không tự động yêu cầu lại quyền toàn màn hình khi về từ nền.
- Nếu không có API trên iOS, hướng dẫn cài một lần khi lưu trữ cho phép. Mở từ biểu tượng không đảm bảo giữ được phòng riêng hay khóa xoay. Giữ liên kết gốc. Phát hành qua HTTPS, giữ các đường dẫn tương đối khi đặt trong thư mục con.

## Quy tắc cho các lane

| Phần | Cách dùng |
| --- | --- |
| Vùng an toàn | Trên `html[data-mobile]` có `--safe-top`, `--safe-bottom`, `--safe-left`, `--safe-right`. Cộng vào khoảng cách từng cạnh của HUD. Không cộng hai lần khi phần tử cha đã chừa lề. Chừa góc trên trái cho nút vào lại 46 px và góc trên phải cho âm thanh. |
| Input | Đặt `data-game-control` trên vùng joystick/kéo. Dùng Pointer Events, theo dõi từng `pointerId`, capture riêng, xóa khi `pointerup`, `pointercancel`, `lostpointercapture`, chuyển chế độ hoặc mất focus. Không đặt thuộc tính này lên ô nhập, thư hay toàn `#ui`. Không chặn mặc định mọi sự kiện chạm ở `window`. Giữ thao tác liên tục cách mép ngoài ít nhất 18 px. |
| Bàn phím | Gắn `data-mobile-chat` vào **khung** soạn tin không nằm dưới cha có `transform` hay `filter`. Đã có `position: fixed`, lề ngang an toàn, `bottom` tính theo `--keyboard-inset`, giới hạn cao theo `--vv-height`. Không cộng khoảng nhô lên lần nữa. `#ui` khớp `--vv-top` và `--vv-height` khi `html[data-keyboard]`. Không co WebGL theo bàn phím. |
| Khả năng đọc | Nút ít nhất 46 px. Input 16 px trở lên. Dùng biến của `lanes/TYPE.md`. Đảm bảo cuộn dọc thư, chọn chữ, VoiceOver/TalkBack và `prefers-reduced-motion`. Không thêm `user-scalable=no` toàn trang. |
| Vòng đời | Không đăng ký vòng dựng hình thứ hai. Dừng thao tác giữ khi trang ẩn. Không giữ tham chiếu GPU thô qua `webglcontextlost`. Vật liệu lưu trong render target cần chủ sở hữu tạo lại nội dung sau `webglcontextrestored`. |

## Ảnh và vấn đề cần xử lý khi ghép

[844×390](R-mobile/proof/844x390.jpg) | [915×412](R-mobile/proof/915x412.jpg) | [667×375](R-mobile/proof/667x375.jpg) | [390×844](R-mobile/proof/390x844.jpg) | [Hướng dẫn và phục hồi](R-mobile/proof/recovery.jpg)

Ảnh ngang đọc từ trái sang phải từng hàng: mở đầu, mở phong bì, đề nghị toàn màn hình, khám phá, thư, mẫu K, mẫu Q, ảnh bổ sung. Ảnh dọc có hướng dẫn xoay đầu tiên, tiếp theo là bảy trạng thái. Mẫu K/Q được chèn chỉ trong kiểm thử, không phải tính năng đã ghép. Ảnh cuối của hai bảng 844 và 667 là HUD hiệu năng chụp tại 844×390; bảng 915 kết thúc bằng mẫu Zalo chụp tại 667×375.

| Lane | Quan sát và tiêu chí kiểm lại |
| --- | --- |
| K + G | [667, hàng 3 phải](R-mobile/proof/667x375.jpg): Chạy/Nhảy mẫu đè lên “Thư cho em” khi gửi `mode:change` vì checkout này chưa chuyển HUD. G ẩn `.gs-explore` và ngắt orbit khi đi bộ; K giữ joystick trái, cụm hành động phải, không chiếm góc trên. Thử hai ngón chạy + xoay, nhảy, xoay máy rồi nhả cả hai, không trôi. |
| Q | [844, hàng 4 trái](R-mobile/proof/844x390.jpg): mẫu soạn tin cách bàn phím 8 px. Dùng IME tiếng Việt, không gửi khi `isComposing`, tránh nhận phím di chuyển trong khi gõ. Kiểm lại cùng K, thu nút ảo lúc gõ. Chưa có chat thật trong nhánh. |
| G | [667, hàng 3 trái](R-mobile/proof/667x375.jpg): lá thư dài hơn vùng giấy ở chiều cao 375 px; giữ cuộn, nút đóng và “Một điều ước” độc lập. Không ép toàn văn vừa một khung. |
| F | [915, hàng 2 phải](R-mobile/proof/915x412.jpg): kiểm lại khi mở khung ảnh và trả camera. `src/memories/memories.css:20` cho phép `pinch-zoom` trong dialog. Xác nhận ý định phóng riêng ảnh, không phóng cả trang. Chưa nghiệm thu video iPhone và thao tác đóng ở mép tai thỏ. |
| O | [Mẫu iOS/Zalo](R-mobile/proof/recovery.jpg): `start_url` là `./`, không lưu khóa phòng. Kiểm vào đúng phòng từ liên kết gốc sau khi cài, không giả định shortcut sẽ phục hồi `#k`. Nếu cache offline thì thêm manifest và icon theo scope. |
| D / dựng cảnh | [Trước và sau mất WebGL](R-mobile/proof/recovery.jpg): đã có khung hình và không còn lỗi GL. Kiểm riêng phản xạ PMREM sinh từ `src/environment/sky.ts:126` sau khi iOS thu hồi GPU. Không khẳng định giống từng điểm ảnh. |

## Kiểm lại trên máy thật sau ghép

Mở liên kết thử nghiệm trên iPhone Safari, Android Chrome, rồi qua Zalo. Thử cả hai chiều ngang, thoát và vào lại fullscreen, xoay khi đang xem ảnh, mở bàn phím, quay về từ nền và từ biểu tượng. Chạy tối thiểu 10 phút ở chế độ đi bộ, có cả hai người. Đọc `?debug=perf&tier=0` và `?debug=perf&tier=1`, so p95, GPU, DPR, scale, số khung trên 50 ms. Không dùng GPU máy bàn làm kết luận 60 fps trên điện thoại.

Nguồn đối chiếu khi hai báo cáo nghiên cứu chưa sẵn sàng: [Fullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen), [Orientation](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock), [Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API), [Visual Viewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport), [WebKit Home Screen](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [Android Intents](https://developer.chrome.com/docs/android/intents), [WebGL restore](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextrestored_event).

## Coordinator rules after user review (2026-12-17, issue image lanes/review/issue-hud-v1.png, fix lanes/review/hud-v2-667x375.jpg)
- Landscape is mandatory on phones: the rotate guide cannot be dismissed.
- HUD zones (walk mode), never overlap (checked with a bounding-box overlap script = 0):
  top-left corner = full-screen button (lane R); top-left next = character switch + home (lane K);
  top-right corner = mute (sound); top-right next = letter/chat/social icons (lanes G/Q add here, right to left);
  left 46% x lower 72% = floating joystick zone (no labels, rim = run); bottom-right = action arc, icon-only
  (jump 70-78 px, secondary 50-54 px; lane Q adds contextual actions on this arc); everything else = camera drag.
- No text labels on in-game action buttons (aria-label only); text only in dialogs.
- The story dock is hidden while walking (html[data-walking]).
