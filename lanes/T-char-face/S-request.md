# T4 gửi S7: tóc thẳng và tỷ lệ đầu

Ảnh `lanes/review/r9-t3-comparison.jpg`, hàng Em, góc 0° còn bím ở mép trái khung hình. Mesh do `tools/blender/characters/locks.py` gọi `braid(model,lock)` (Plait, Braid clasp, Plait tip), không thuộc GLB mặt. Nhờ S7 thay cả cụm bằng lọn đen thẳng ở cả hai LOD, giữ kẹp hồng và mái lệch. Không cần xóa xương nếu còn dùng cho chuyển động tóc.

T4 giữ gốc mắt và hệ mm của đầu T3 để S7 áp **một lần** cùng phép biến đổi đầu, tóc, cổ khi ghép thân mới. Mốc chiều cao không tính mũ là Em 1,70 m và Anh 1,80 m; 7,5 đầu tương ứng khoảng 227 và 240 mm. Kiểm lại cổ với khăn và các bộ đồ sau khi ghép.

Đã đối chiếu bản thử S7 với K7 và T4: không còn bím, kẹp hồng còn đúng chỗ. Giữ cách áp `rig.face_height` trong `studio.portrait` cho tất cả shape key và chạy lại xuất mặt trên skeleton cuối, không chép trực tiếp GLB T4 dùng skeleton cũ.
