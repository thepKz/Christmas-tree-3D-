# G6 sang O: giữ hình ảnh và quần áo khi mất mạng

Trên nền b44fc23, sau một lượt đầu và một reload online, chạy context.setOffline(true) rồi reload 667×375. Trang và cấu hình mở được, nhưng hình ảnh chưa tương đương. Xem [trace](proof6/trace.txt), [online](proof6/walk-return.jpg), [offline](proof6/walk-offline.jpg). Tái hiện bằng npx vite build rồi node lanes/G-story/proof6.cjs (Chrome, Playwright).

1. src/core/gltf.ts:11 gọi HEAD trước GET. public/sw.js chỉ xử lý GET nên offline có 11 lỗi HEAD dù đã làm nóng cache. Đề nghị trả HEAD từ bản GET hợp lệ trong cache (đúng status, Content-Type và Content-Length, không body), gồm models/*.glb và models/village/*.glb. Đừng cache lỗi hoặc HTML thay GLB.
2. Bổ sung wardrobe/ vào bộ lọc và danh sách làm nóng. Số URL wardrobe trong Cache Storage là 0/152 mục trước khi ngắt mạng. GET wardrobe/her-snow.glb và wardrobe/him-winter.glb thất bại, mất áo đã chọn dù X lưu đúng. Nhớ cả texture và thumbs/ để mở được tủ. Tôn trọng saveData.
3. Kiểm tra làm nóng ui/*.webp và assets/*.webp (đèn, khung, phông), module JS tải động và gift/config.json ngay sau lượt đầu. Lượt có mạng thứ hai đã thấy 18 UI trong cache. Tránh chờ mạng khi biết offline. Không mở rộng phạm vi cache nội dung riêng tư. Font Google chưa tải trước có thể thiếu khi đọc thư lần đầu offline, cần phối hợp lane P nếu tự lưu font.

G không chỉnh sw.js hay mã mạng. Đề nghị chạy lại đến khi không có failed HEAD *.glb, failed GET *-snow.glb và so áo thực trên hai ảnh, không chỉ nhìn khóa localStorage.
