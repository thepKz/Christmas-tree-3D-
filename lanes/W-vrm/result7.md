# Lane W-vrm result | Vòng 7 | 18/12/2026

## Done

- Đã xử lý lỗi ưu tiên cao trong ảnh review `lanes/review/r53-w6-hug-issue.jpg`: hug của VRM không còn T-pose, hai thân áp sát, tay Anh đi vào vùng eo hoặc lưng và tay Công Túa đặt lên vai hoặc lưng. Điểm retarget được sửa ở `src/character/vrm/body.ts:11-32` và `src/character/vrm/body.ts:124-165`: đồng bộ control node với normalized VRM theo vai trò, copy đủ x, y, z cho hips theo `facing`, truyền pose bổ sung cho chest, upperChest và neck, rồi mới chạy embrace clearance trước spring update.
- `src/character/vrm/index.ts:194` truyền role `her` hoặc `him` vào `VrmBody`; `src/character/vrm/studio.ts:60-75` và `src/character/vrm/studioLight.ts:56-79` dùng nhánh ánh sáng riêng cho Anh. Dải fringe trên trán và tint da nam được hạ để loại vệt cam hoặc nâu dưới mái, không đổi texture VRM gốc.
- `src/social/duet.ts:87-156` thêm pose head, spine và shoulder theo VRM cho hug và cheek; `src/social/duet.ts:186-239` tách mục tiêu IK của VRM cho hug, back hug và lift spin. Lift spin dùng điểm nắm hẹp hơn ở vai Công Túa và eo Anh, pole riêng cho rig VRM, tránh tay duỗi ngang.
- `src/character/animation.ts:44-54` cho phép actor VRM đi qua performer khi không có baked clip và chỉ đăng ký locomotion listener khi `ctx.bus` tồn tại. Không sửa contract `createX`, không sửa dependency, không tạo texture mới vì lỗi vòng này là retarget, IK và shader; texture len W6 trong `public/textures/W-vrm/knit.webp` được giữ nguyên.
- Đã tạo bằng chứng phát hành tại `lanes/W-vrm/r7/contact-her.webp`, `lanes/W-vrm/r7/contact-him.webp`, `lanes/W-vrm/r7/him-forehead-close.webp` và `lanes/W-vrm/r7/him-face-close.webp`. Mỗi contact sheet có 9 action, 3 phase start, peak, end, 2 góc camera, cho cả hai lead.

## Evidence

### Ảnh đã mở

- Ảnh lỗi gốc: `lanes/review/r53-w6-hug-issue.jpg`, `lanes/review/r53-w6-her.jpg`, `lanes/review/r53-w6-him.jpg`.
- Ảnh sau sửa đã mở trực tiếp: `assets-src/W-vrm/w7/hug-her-a0-peak.png`, `hug-him-a0-peak.png`, `backHug-her-a0-peak.png`, `backHug-him-a0-peak.png`, `cheek-her-a0-peak.png`, `forehead-her-a0-peak.png`, `hands-her-a0-peak.png`, `dance-her-a0-peak.png`, `sit-her-a0-peak.png`, `turnSmile-him-a0-peak.png`, `liftSpin-her-a0-peak.png`, `liftSpin-him-a0-peak.png`, `liftSpin-her-a1-peak.png`.
- Đã mở lại cả hai contact sheet và hai ảnh close-up của Anh. Ở `him-forehead-close.webp` không còn dải cam hoặc nâu ngang trán dưới mái. Ở `liftSpin-her-a0-peak.png`, tay Công Túa chạm hai vai Anh và tay Anh cong vào vùng eo thay vì hai tay bay ngang.
- Harness headless dùng EGL trên NVIDIA GeForce RTX 3060, render 755 x 889, tạo đủ 108 PNG từ `python assets-src/W-vrm/w7/capture.py`. Mỗi frame ghi `calls: 6, triangles: 39061` cho cả hai rig và sàn, `renderer.info` ghi `calls: 7, triangles: 39125`; đây là tổng scene của harness, không dùng làm số budget riêng từng rig.

### Gates

- `npm run typecheck`
  - Kết quả thật: `> tsc --noEmit`, exit code 0.
- `node --test tools/vrm/vrm.test.mjs`
  - Kết quả thật: `tests 15`, `pass 15`, `fail 0`, `duration_ms 8459.8598`.
- `node --test @(git ls-files '*.test.mjs')`
  - Kết quả thật: `test_files=65`, `tests 477`, `pass 477`, `fail 0`, `duration_ms 28935.5468`.
- `npx vite build`
  - Kết quả thật: `258 modules transformed`, `✓ built in 1.51s`.
  - Chunk hiện tại: `dist/assets/vrm-CE_FOCpb.js 26.96 kB`, gzip `11.27 kB`; `dist/assets/index-CBVWS-is.js 976.65 kB`, gzip `372.25 kB`.
  - Tổng JS và CSS hiện tại là `2,349,891` byte. So với baseline vòng 6 ghi trong `lanes/W-vrm/result6.md` là `2,348,382` byte, thay đổi `+1,509` byte. Cảnh báo chunk lớn hơn 900 kB vẫn xuất hiện như baseline.

### Budget

- Test VRM báo tier 0 `4 calls, 11478 triangles`; tier 1 và tier 2 `5 calls, 21010 triangles`.
- Test wardrobe worst case báo Công Túa tối đa `24746 triangles`, Anh tối đa `22472 triangles`, đều dưới giới hạn `<=5 calls` và `<=24998 triangles` của contract VRM.

## Not verified / risks

- Theo `lanes/coord.md`, không mở browser hoặc dev server trong lane. Vì vậy chưa có ảnh browser production ở vòng này; bằng chứng visual dùng cùng `parseVrm`, `perform`, `company` và `motion` trong EGL harness, không phải mock mesh.
- Capture sit dùng tọa độ bench mô phỏng `(8.2, 8.2)` để kích hoạt nhánh bench của production motion; harness không dựng mesh bench. Tư thế ngồi, góc gối và không xuyên thân đã nhìn được, nhưng coordinator vẫn cần xem lại trong toàn cảnh có bench thật.
- Góc camera thứ hai của harness có khoảng cách xa hơn góc chính. Nó xác nhận không có tay tách khỏi thân ở silhouette, nhưng không thay thế kiểm tra close-up ở browser.
- Các fixture VRM 0.x tùy chọn vẫn vượt budget và rơi về fallback theo test hiện có. Không sửa vì ngoài brief và không liên quan hai VRoid S7 đang phát hành.

## Requests to coordinator

- Cherry-pick commit của lane `lane/w-vrm` sau khi commit này hoàn tất.
- Khi kiểm browser, ưu tiên xem hug, cheek, forehead, back hug, hands, dance, sit và lift spin ở close-up; đối chiếu với `lanes/W-vrm/r7/contact-her.webp` và `contact-him.webp`.
- Giữ lại `lanes/W-vrm/NOTE-T-face.md` ngoài Git theo bàn giao vòng trước. Không add `assets-src/W-vrm/w7`, `.env`, `dist` hoặc file lane khác.