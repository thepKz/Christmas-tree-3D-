# Y4 → O: chuyến xe tuần lộc

Y dùng bus hiện có, không sửa src/net, server hay định dạng Pose. Nhánh 701cc79 chưa chuyển tiếp hành động sleigh: src/net/index.ts rút sự kiện chung thành action, src/net/sync.ts chỉ cho phép danh sách cũ. Xin chuyển tiếp riêng như wardrobe, không gọi sky:sleigh và không thông báo hai lần.

## Đi từ Y qua net:send

~~~ts
{ action: 'sleigh', phase: 'start' | 'exit', id: string }
~~~

Khởi hành khi nhấn Lên xe, kết thúc lúc hạ cánh, xuống sớm hoặc rời chế độ. Chỉ bên khởi hành phát. id là UUID của một lượt. Giữ nguyên quyền trong phòng, hạn mức và xác thực nguồn của O. Gợi ý: ghi mốc monotonic tại server khi nhận start, chỉ chấp nhận exit khớp người gửi và id. Tự hết hạn sau 76 giây. Không gửi xương, tọa độ bay, tên hay phụ thuộc đồng hồ máy khác.

## Đến Y qua net:event

~~~ts
{ action: 'sleigh', phase: 'start' | 'exit', id: string, self: false, elapsed?: number }
~~~

- elapsed là số **giây** từ lúc khởi hành tới lúc chuyển lời mời, do O tính. Mặc định 0, không phải epoch. Không tin số giây tự khai từ người gửi.
- Y chỉ mời người đang đi bộ và chưa ở giữa tương tác khác. Người kia tự chọn Lên xe hoặc đóng. Lúc đồng ý, cộng thời gian đã chờ theo uTime rồi lấy mẫu cùng tuyến 76 giây. Giữ hai vai ở hai ghế cố định. Không tự cấp quà cho người đi nhờ.
- Bỏ qua self, trùng id, thời gian lỗi hoặc còn tối đa 2 giây. exit thu hồi lời mời chưa nhận. Xuống sớm không ép người kia xuống. Đang bay mà mất mạng thì hoàn thành cục bộ, không phát ngược sự kiện nhận được.
- Kiểm sau ghép: hai trình duyệt cùng phòng, khởi hành ở A, B cân nhắc 3 giây rồi lên, đối chiếu đoạn tháp và hồ, ngắt mạng B, kiểm A hạ cánh và B thoát độc lập. Hiện chỉ kiểm sự kiện bus trong một trang, chưa phải chứng cứ truyền qua WebSocket.
