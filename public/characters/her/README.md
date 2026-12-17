# Công Túa | her

Thân, trang phục, tóc và phụ kiện. Mặt và cổ riêng của lane T. Đơn vị mét, +Y lên, +Z trước, trái nhân vật là +X, A-pose 30° so với phương thẳng đứng. Chiều cao không mũ 1,70 m, cả mũ 1,753 m. Tỷ lệ 7,5 đầu, đo đế đến đỉnh tóc ở tư thế nghỉ. Không scale riêng đầu.

| Tệp | Tam giác thân | Byte | Kèm tam giác mặt T khi kiểm |
| --- | ---: | ---: | ---: |
| her.glb | 24414 | 1270052 | 29116 |
| her_lod1.glb | 9532 | 852816 | 11502 |

## Rig và nạp

- Dùng GLTFLoader.setMeshoptDecoder(MeshoptDecoder). EXT_meshopt_compression + EXT_texture_webp. Một SkinnedMesh, một material, một draw cho thân trước outline. Ưu tiên LOD1 trên điện thoại. Không nạp cả hai cùng lúc.
- skeleton.json: 75 joint, parent, head/tail và ma trận nghỉ column-major. hips > spine > chest > upperChest > neck > head > leftEye/rightEye/jaw; vai, tay, ngón, chân và bàn chân theo tên VRM. Chuỗi hair_left/right, braid_right, scarf_back, coat_tail_left/right, ahoge. Tối đa hai trọng số mỗi đỉnh.
- Ghép face.glb hoặc face_lod1.glb theo LOD. Trước khi phát clip, ánh xạ xương mặt theo tên và đúng thứ tự skin của mặt. Tạo Skeleton mới từ các xương thân lúc nghỉ để tính lại inverse bind, giữ bindMatrix của mesh mặt. Không sao chép quaternion nghỉ mắt/hàm từ rig Blender. Mẫu chạy: tools/blender/characters/verify.mjs:20.
- Morph thân Shoulder.L, Shoulder.R, Knee.L, Knee.R có track weights. Dùng shader hỗ trợ morph trước skinning. Biểu cảm và SDF thuộc lane T.

## Chuyển động

Idle_01, Idle_Cold, Walk_Forward, Run_Forward, Jump_Start, Jump_Air, Jump_Land, Turn_L, Turn_R, Wave, Hug, Hold_Hands_Walk, Sit, Sit_Idle, Dance_Waltz, Throw_Snowball, Photo_Pose.

Chạy Idle_01 ở trạng thái đứng yên để thả lỏng tay và dồn trọng tâm sang một chân. A-pose chỉ dùng để bind. Clip lấy mẫu 24 fps, tại chỗ. Controller xử lý dịch chuyển, hướng quay, độ cao nhảy, neo ghế và khoảng cách giữa hai người. Chuyển Sit sang Sit_Idle, không loop thao tác một lần. Không chồng animation thủ tục lên cùng khớp. Hơi lạnh là nhịp thở thân và động tác tay, không có hạt sương hay quả cầu tuyết trong GLB.

## Chất liệu

- Base color 1024² WebP sRGB nhúng GLB, nhân COLOR_0 tuyến tính đã có AO. UV glTF, không lật dọc khi dùng map GLTFLoader. _AO tuyến tính để kiểm tra, không nhân lần hai.
- _SURFACE.xy = nhóm và độ dày nét: 0 vải, 1 da thuộc, 2 vàng, 4 tóc, 6 đá và sao, 7 len. _OUTLINE = pháp tuyến mượt không gian model. Three.js trả các thuộc tính phụ bằng chữ thường. Đá và sao dùng nhánh phát sáng của shader, không mặc định sáng HDR trong PBR.
- mask.webp tuyến tính: R = ô atlas (0 dạ, 1/3 len, 2/3 tóc, 1 hạt mịn), G = độ nhám gợi ý. **B = mask phản sáng tóc** từ 0 đến 1 theo UV0 trong ô dưới trái, 0 ngoài ô. Dải quanh V cục bộ 0,32 đã có trong albedo. Không cộng dải lần hai. ramp.webp sRGB: 128 cột tối tới sáng, 8 hàng theo nhóm. Hai tệp rời tùy chọn, không tự động gắn vào PBR.

## Tóc và khớp vòng 8

Tóc đen thẳng, mái lệch và kẹp hồng: 8346 tam giác, LOD1 có 2500. Chuỗi braid_right giữ tên để điều khiển lọn thẳng phía trước, không còn bím. Hai chuỗi hair_side_left và hair_side_right độc lập với tóc sau, có sẵn chuyển động trong cả 17 clip. Thân, mặt và trang phục dùng chung toàn bộ khớp trong skeleton.json. Xuất lại cùng phiên bản để không lệch bind và đường cắt.

Vòng 8 tách sợi theo gió ở mai và đuôi tóc. Giữ nguyên vị trí dải mũ và đường cắt trang phục vòng 7.

Nguồn dựng: tools/blender/characters/. Quy trình và giới hạn: lanes/S-char-body/result8.md.
