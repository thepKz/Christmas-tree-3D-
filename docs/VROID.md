# Đưa Anh và Em từ VRoid vào làng Giáng sinh

**Thử trước, chưa cần chép tệp vào dự án.** Mở trang với `?vrm`, chọn **Chọn tệp VRM** hoặc kéo tệp vào. Phòng thử đọc tệp ngay trên máy, không gửi tệp lên máy chủ và không lưu thay đổi vào làng. Nếu đường dẫn đã có dấu `?`, thêm `&vrm` trước phần `#`, giữ nguyên phần còn lại.

| Nhân vật | Tên khi thử | Đường dẫn trong dự án | Chiều cao khi đứng ở tư thế gốc |
| --- | --- | --- | ---: |
| Em | `her.vrm` | `public/characters/vrm/her.vrm` | 1,70 m |
| Anh | `him.vrm` | `public/characters/vrm/him.vrm` | 1,80 m |

Đặt đúng tên ngay khi thử để xem đúng tông da và tóc. Phòng thử mặc định chọn Em. Chiều cao tính từ điểm thấp nhất đến điểm cao nhất của mô hình, **kể cả mũ và phụ kiện**. Mũ quá cao có thể làm người trông nhỏ đi. Không cần tự nhân tỉ lệ.

## 1. Xuất từ VRoid Studio

Giữ bản `.vroid` để chỉnh sửa. Chọn xuất **VRM 1.0** nếu làm mới. Bản **VRM 0.x** có sẵn cũng dùng được, không cần xoay nhân vật thủ công. Mỗi người một tệp `.vrm` với toàn bộ ảnh và dữ liệu đính kèm bên trong, không dùng liên kết ảnh ngoài.

- **Hình thể:** giữ rig humanoid, tư thế nghỉ chữ T, đầu, cột sống, hông, tay và chân đủ khớp. Giữ xương tóc và va chạm nếu có. Bớt lớp áo khuất và chi tiết tóc nhỏ trước khi giảm lưới ở mí mắt, môi, ngón tay hay đầu gối. Nhắm khoảng **12.000 tam giác mỗi người** cho điện thoại.
- **Vật liệu:** ưu tiên MToon, khoảng **2 đến 4 vật liệu**. Khi gộp ảnh vào atlas, giữ riêng tóc, da và phần mắt trong suốt nếu có thể. Giữ tên nhận diện như `Hair`, `Face`, `Skin`, `Eye` để áp đúng ánh tóc đen và sắc da. Gộp vật liệu khác với giảm dung lượng ảnh.
- **Ảnh:** ưu tiên cạnh dài tối đa **1.024 px** trên điện thoại. Nếu chỉ dùng máy tính, mặt và tóc có thể tới **2.048 px**. Giữ ảnh khác ở 1.024 px. Kiểm tra mí mắt, con ngươi và đường tóc khi phóng gần.
- **Biểu cảm:** giữ chớp mắt, cười, ngạc nhiên và ngượng nếu có. Có thể dùng `blink` hoặc cặp `blinkLeft`, `blinkRight` cùng `happy`, `surprised`, `shy` hoặc `blush`. Mẫu không có biểu cảm tương ứng sẽ dùng phương án gần nhất nếu có.

## 2. Duyệt ở phòng thử

1. Mở `?vrm` lần lượt với hai tệp. Đọc số ở góc trên. **Không quá 5 lượt vẽ và 24.998 tam giác mỗi người** trên bộ đếm phòng thử. Bóng chân dùng thêm 1 lượt và 2 tam giác. Viền nổi tự tắt khi cần. Số vật liệu trong VRoid không nhất thiết bằng số lượt vẽ.
2. Thử đi, chạy, nhảy rồi dừng. Kiểm tra cánh tay buông khi đứng, đầu gối hướng về trước, tóc không giật khi chạm đất. Dùng **Cận mặt**, xoay và chớp mắt. Thử ở màn hình ngang 667 × 375 nếu có thể.
3. Nếu hiện **Cần giảm tải**, tệp chỉ xem được trong phòng thử. Thừa lượt vẽ thì giảm số phần mesh và gộp vật liệu tương thích khi xuất. Thừa tam giác thì giảm đa giác. Chỉ nén ảnh không khắc phục hai lỗi này.

Có thể nén bản gốc dung lượng lớn bằng Node.js 24 và công cụ trong dự án. Ví dụ ở thư mục gốc với tệp đầu ra chưa tồn tại:

```sh
node tools/vrm/optimize.mjs her.vrm her-mobile.vrm 1024
```

Chờ `Reload OK`, thử lại và đổi tên bản đạt yêu cầu thành `her.vrm`. Không nén lại tệp đã dùng Meshopt. Công cụ này không tự tạo atlas cho các vật liệu khác nhau.

## 3. Dùng trong làng

Chép một hoặc cả hai tệp đã duyệt vào đúng đường dẫn trong bảng. Chỉ dùng tệp mà cả hai đồng ý chia sẻ vì người có quyền mở trang có thể tải tệp trong `public`. Không đưa bản gốc, tệp thử hay bản sao lưu vào đó.

Chạy `npm run build` để tạo bản mới. Mở trang **không có `?vrm`**, vào làng và chọn lần lượt Anh, Em. Kiểm tra nhãn tên, đi bộ, chạy, nhảy, vẫy tay. Đến gần người kia và thử ôm, khiêu vũ, ngồi. Trong **Tủ đồ**, VRM giữ trang phục gốc. Màu, cánh và phụ kiện tùy vật liệu và xương của tệp.

## Giới hạn và cách quay lại

- Mỗi vai được kiểm tra riêng. Thiếu tệp, trả HTML, tệp lỗi hoặc vượt ngân sách thì trang có thể dùng nhân vật Blender hoặc nhân vật dự phòng. Nếu sau 12 giây vẫn chưa tải xong, nhân vật có sẵn có thể được giữ lại. Xem dòng `[VRM]` trong bảng điều khiển, kiểm tra chữ hoa, chữ thường và đường dẫn. Không đổi tên `.glb` hay `.vroid` thành `.vrm`.
- Chuyển động dùng xương người và lớp tương tác trong làng, không nhập các clip riêng của tệp. Tóc chỉ chuyển động nếu có spring bone. Tóc đặc biệt dài, đuôi, cánh, áo rộng hoặc tỉ lệ khác thường vẫn cần thử để phát hiện xuyên hình hay che mặt.
- Muốn quay lại, chuyển tệp của đúng vai ra khỏi `public` hoặc khôi phục bản đã duyệt, dựng lại rồi tải lại trang. Không cần sửa mã.
