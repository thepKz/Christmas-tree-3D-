# Bộ giao diện tuyết cho lane X

Skin nạp một lần qua `src/mobile/mobile.css`. Dùng tên lớp trực tiếp, không import lại CSS và không cần tải thêm thư viện.

~~~html
<dialog class="ui-panel" aria-labelledby="wardrobe-title">
  <h2 id="wardrobe-title">Tủ đồ</h2>
  <div role="group" aria-label="Loại trang phục">
    <button type="button" class="ui-tab" aria-pressed="true">Áo ấm</button>
    <button type="button" class="ui-tab" aria-pressed="false">Phụ kiện</button>
  </div>
  <button type="button" class="ui-card" aria-pressed="true">Đỏ rượu</button>
  <button type="button" class="ui-card" aria-pressed="false">Xanh đêm</button>
  <button type="button" class="ui-card" disabled>Màu tuyết</button>
</dialog>
~~~

- `.ui-panel`: khung chín lát, nền men xanh. Đặt tiêu đề h2 đầu tiên nếu muốn hiện chuông và nhành thông. Dùng biến `--edge-size` để điều chỉnh góc (mặc định 34px). Container có cuộn dọc và giới hạn chiều cao. X quản lý vị trí, chiều rộng, đóng/mở, focus, trả focus, khoảng cách và nội dung.
- `.ui-card`: khung ô vật phẩm. Dùng ảnh với alt mô tả hoặc tên hiển thị, không gắn tên vào bitmap. Để cách nhau tối thiểu 8px trong lưới để chừa vòng focus.
- `.ui-tab`: nút lọc. Nhóm nút bật/tắt dùng aria-pressed như trên. Nếu triển khai tab thực, dùng role=tablist, role=tab, aria-controls, aria-selected, tabpanel và điều hướng phím mũi tên do X quản lý. Không ghép cả hai kiểu trạng thái trên một nút.
- Dùng disabled gốc trên button. CSS chỉ vẽ trạng thái, không tự xử lý hành vi. Giữ vùng bấm tối thiểu 46px, không bọc nút bằng overflow:hidden để tránh cắt viền focus và tia sáng. Giảm chuyển động tắt hiệu ứng nhấn, lấp lánh và nhịp sáng.

## Ghép HUD và rung (điều phối viên)

Mỗi nguồn tạo một lần bằng `promptSource(ctx.bus, { id, icon, key, priority, action })` từ `src/ui/prompts.ts`. Gọi hàm trả về với nhãn để hiện hoặc đổi lời mời, không đối số để thu lại (kể cả khi dispose). Không phát lại khi nhãn chưa đổi. Không tạo nút hoặc nghe phím riêng.

- `prompt:show` gửi `{ id, label, icon, key, priority, action }`. Icon dùng tên mask `door`, `bench` hoặc ảnh nội tuyến của Noel. Phím là một chữ in hoa. `prompt:hide` gửi `{ id }`.
- Ưu tiên cao trước: cửa 30 (E), Noel 20 (G), ghế 10 (B). Nếu bằng điểm, nguồn được đưa vào trước thắng. Khi thu lời mời, HUD chọn lại từ những nguồn còn ở gần. Mở menu hoặc hộp thoại thì khóa cả chạm lẫn phím.


Ở `src/main.ts`, dùng `import { createWalkHud } from './ui';` và thêm `createWalkHud` cuối `factories`, sau `createSocial`. Không nạp lại `feedback`: module HUD đã import. Rung 8 ms khi nhấn nút đang bật bằng con trỏ thật, bỏ qua phím, sự kiện tổng hợp, giảm chuyển động và trình duyệt thiếu API. CSS được nạp qua mobile ngay cả khi không có factory. Không sửa `src/social` để áp dụng skin.

`node tests/e2e/walk-hud.mjs --wire` mô phỏng điểm nối trong bộ nhớ trước khi ghép. Dùng `--css` để thử khi chỉ CSS được nạp, `--before` để so với skin trên `5fd9fbb`. Sau khi ghép chạy không cờ. `node tests/e2e/hud-offline.mjs` dùng `dist` sau `npx vite build`, localhost và hai profile Chromium sạch. Hai test dùng Playwright có sẵn như lane V, hỗ trợ `QA_CHROME`.
