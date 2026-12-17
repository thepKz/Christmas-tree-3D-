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

## Ghép rung (điều phối viên)

Ở entry ứng dụng, nạp một lần `import './ui/feedback';`. Đây là module độc lập, không phải phần của CSS. Chỉ click người dùng có số lần bấm trên nút đang bật mới yêu cầu rung 8 ms nếu trình duyệt hỗ trợ. Phím Enter, click tổng hợp, giảm chuyển động hoặc thiếu API không rung. Không đăng ký lại ở từng panel.
