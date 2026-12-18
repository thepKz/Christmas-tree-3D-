# Lane CT-control / Round 3

## Done

- Đã đọc `lanes/coord.md`, `lanes/ART-DIRECTION.md`, `lanes/ROUND3.md`, `lanes/TYPE.md`, `lanes/CT-control/ROUND3.md`, `lanes/r58-PHONE-ISSUES.md`, `lanes/CT-control/BRIEF.md`, `lanes/CT-control/ROUND2.md`, `lanes/CT-control/result.md` và `lanes/CT-control/result2.md`.
- Đã mở và đối chiếu đủ bảy ảnh review: `lanes/review/r58/phone-closing-tpose.jpg`, `phone-overview-pixelated.jpg`, `video-00-12s.jpg`, `video-13-24s.jpg`, `video-25-36s.jpg`, `video-37-48s.jpg`, `video-problems.jpg`.
- P1-C camera tại `src/character/camera.ts:7`: khóa pitch trong `[-10, 35]` độ, giữ khoảng đi bộ 3,55 m, zoom portrait 1,65 m, tránh player và partner, dùng `boomLimit`, tự đổi góc tránh vật cản và sửa xuyên hình học nhỏ bằng `world.resolve`.
- P1-D joystick tại `src/character/input.ts:202`: neo điểm xuất hiện trong vùng trái, giữ origin cảm ứng riêng, không cho ring trôi sang giữa màn hình và vẫn chạy được với bounding box mock thiếu `width` hoặc `height`. `src/character/walk.css:62` thu vùng joystick dọc còn 58%, để nửa phải dành cho camera drag.
- P2-F guide tại `src/story/footprints.ts:79`: dấu chân nhỏ hơn, đặt sát ground, fade theo khoảng cách camera hoặc player, ẩn trong corridor giữa camera và player và không vẽ trước người chơi. `src/story/guide.css:8` giảm glow và khai báo opacity trong `will-change`.
- Spawn tại `src/village/people.ts:135`: loại NPC nằm trong corridor camera-player ở khoảng gần, tránh chắn nhân vật lúc bắt đầu đi bộ.
- `lanes/CT-control/control.test.mjs:438` ghi nhận khoảng cách camera thực tế, số frame xuyên collider và hai envelope pitch phone 844x390, 932x430.
- Giữ nguyên hai file nghiên cứu untracked đã có từ lượt trước: `lanes/CT-control/NOTE-research.md` và `lanes/CT-control/RESEARCH-controller-feel.md`.

## Evidence

- Regression tập trung: `node --test src/character/moments.test.mjs` đạt 19/19; attic touch replay đạt 2/2; M11 floating bauble đạt 1/1.
- Controller regression: `node --test --test-name-pattern "boom|camera pitch" lanes/CT-control/control.test.mjs` đạt 3/3. Tail thực: `boom m: wall/next/partner/min partner/player/inside 1.402 1.606 1.405 1.329 1.537 1.917 0.000`.
- `npm run typecheck` exit 0 với output `tsc --noEmit`.
- `node --test` exit 0: 490 tests, 490 pass, 0 fail, duration 14665.9405 ms.
- `npx vite build` exit 0: `index-BNQSlLej.js` 982.22 kB, gzip 374.42 kB, `✓ built in 716ms`. Vite vẫn cảnh báo chunk lớn hơn 900 kB, không thêm dependency trong lane.
- So với số đo `result2.md` của main chunk 947.62 kB, gzip 361.99 kB, main chunk hiện tại tăng 34.60 kB và 12.43 kB gzip. Tổng `dist` không dùng để kết luận delta vì Vite giữ các file hash cũ trong worktree.
- `git diff --check` không báo lỗi. Không tạo texture mới vì các vấn đề round này đều nằm ở camera, input, guide và spawn; texture hiện hữu đã đủ cho phạm vi lane.

## Not verified / risks

- Theo quy định lane, không mở browser hoặc dev server. Chưa thay thế kiểm thử scripted 844x390 và 932x430 bằng điện thoại thật, WebGL thật hoặc đo FPS trên máy tầm trung.
- Chưa kiểm tra hai socket thật, đồng thời hai người chơi hoặc toàn bộ tổ hợp collider ngoài các ca test hiện có.
- Các cảnh quan và asset của lane khác không bị chỉnh sửa; cần coordinator chạy lại luồng browser tích hợp sau khi merge các lane.

## Requests to coordinator

- Chạy lại journey trên browser thật ở portrait phone và desktop, đặc biệt đoạn đi qua Santa, reindeer, houses, porch two-shot và lúc kéo camera sát player.
- So frame strip mới với bảy ảnh review ở trên, xác nhận joystick luôn ở vùng trái, dấu chân không nằm giữa camera và player, không có NPC chắn corridor và không có close-up xuyên hình học.
