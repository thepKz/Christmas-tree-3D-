# M10: Treo châu

`ctx.bus` dùng snapshot, không phải lệnh tăng đếm. Ví dụ hai quả đã nhặt, một quả đã treo:

```json
{"action":"baubles","picked":5,"hung":1}
```

- M gửi `net:send` với `detail` như trên khi nhặt, treo và khi `net:partner` chuyển từ vắng sang có mặt. O chuyển thành `type: 'event'` trong phòng hiện tại. Ở đầu bên kia phát `net:event` với cùng `detail` và `self: false`. Không cần echo cho người gửi.
- Chỉ nhận số nguyên từ 0 đến 31, `(hung & picked) === hung`. Bit 0 đến 4 là năm vị trí cố định trong `src/village/baubles.ts`. Hai người chung giỏ. Gộp độc lập bằng OR, không gán đè. Không gửi tên, vị trí hay dữ liệu quà.
- Khi tham gia lại, chuyển snapshot mới nhất của phòng nếu có. Không lưu ngoài vòng đời phòng. M cũng gửi lại khi gặp bạn đồng hành, kể cả 0/0. Có thể nhận trùng, lệch thứ tự hoặc đồng thời. Không dùng gói `gift` của story.
- M phát `inventory:add` cục bộ đúng một lần khi `hung === 31`, kể cả nhận qua mạng. Q9 cần chấp nhận thêm `id: 'market-starlight'`, `name: 'Ánh sao chợ Noel'` khi mở Trao quà. Không ghi nhầm mốc gặp Santa.
