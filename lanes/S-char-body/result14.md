# S14 | Tóc đen ánh tím và chân dung T8

`lane/s-char-body`, nền `d53a95e` (brief trên vòng 44 `2e58064`). [So sánh S13 / S14](renders/round14/compare.jpg) | [Ánh sáng cận](renders/round14/lights.jpg) | [Tầm chơi](renders/round14/play.jpg) | [Trong làng](renders/round14/game.jpg)

## Done

1. `src/wardrobe/rig.ts:32` giữ hướng sợi và hai thùy S13. Ở Anh, màu đỉnh và atlas nay cung cấp độ sáng thay vì nhân thêm sắc ấm của ramp vào nền tóc. Giảm bề rộng vùng bóng, tăng số mũ hai thùy từ 34/11 lên 58/22, chuyển ánh phụ sang tím lam. Dải sáng lệch nhẹ theo lọn, trượt theo hướng sáng và rộng hơn một chút khi ở xa. `:163` giảm ánh viền và chuyển phần hắt ấm tăng theo `play` thành ánh lạnh riêng cho tóc Anh. Không đổi màu da hay áo.
2. `src/wardrobe/rig.ts:67` mở rộng động tác vén tóc mai hiện có sang góc nghiêng của Em, không cộng hai lần độ vén ở tầm chơi. Chỉnh kẹp hồng và các chấm cùng 3 mm theo X, 8 mm theo Z vào sát tóc, cả lượt màu lẫn viền. `:173` giới hạn độ nổi lớp mắt khi nhìn gần. K nâng mắt tới 38 mm và T còn nâng riêng nét mi, mày tới 43 mm. Chỉ sửa lớp thứ nhất vẫn thấy mi trên mái. Ghép khi biên dịch để xử lý được cả hai thứ tự mặc áo và gắn biểu cảm. Ở cận giữ 5,5% độ nâng, ở `play=1` giữ nguyên. Tháo áo khôi phục hook và shader. Không sửa tệp của K/T.
3. `lanes/S-char-body/silk14.test.mjs:24` nạp thân, mặt, áo Đông ấm thật, kiểm cả hai thứ tự ghép, bỏ lớp ghép và hoàn nguyên, tier 0/1/2. `game9.mjs`, `sequences12.mjs`, `lights14.mjs` và `sheets14.py` chụp, đo và ghép ảnh S14. Dùng lại atlas sợi astra-local của S13 vì lỗi ở phản sáng và độ sâu, không ở vân sợi. Không thêm texture, sampler, dependency, lượt vẽ game hay sửa GLB. Không có lần xuất model nên không chạy `models:refit`; dùng fit của vòng 44, kiểm lại bằng `model.test.mjs`.

## Evidence

### Ảnh đã mở

- Xem bảng thu nhỏ 118 ảnh trong `lanes/review/`. Mở riêng `r39-s13-compare.jpg`, `r39-s13-game.jpg`, `r38-t8-her.jpg`, `r38-t8-her-667.jpg`, `r38-t8-him.jpg`, `ref-him.jpg` và `ref-her.jpg`. Chụp lại S13 với mặt T8 ngay tại nền vòng 44, không dùng hàng mặt T7 ở ảnh review để đo trước/sau.
- Đã mở cả 9 bảng cuối. [Studio](renders/round14/studio.jpg) 0°, 45°, 90°, 180° dùng chính shader game, không phải mô phỏng trong Blender. [Trước/sau](renders/round14/compare.jpg) cho thấy mi, mày không còn nổi trên mảng mái đặc ở chính diện; ở 90° thấy mắt, sống mũi và môi Em. Kẹp không còn cách mái như ở −45° trước sửa. [Ba tier](renders/round14/tiers.jpg) đối chiếu thêm góc 60°. Đã soi cả hai phía, mũ, gáy và cổ áo, không thấy tóc xuyên mũ hoặc cổ áo trong các khung đã xem.
- [Ánh sáng 60°](renders/round14/lights.jpg) và [tầm chơi 0°/60°/150°](renders/round14/play.jpg) dùng nhân vật thật trên nền trơn. Cùng một pose trong từng lượt chụp, không khóa chung biểu cảm giữa hai lượt. FOV 40°, bán kính 0,55 m cận, 4,76 m xa. Ảnh xa cắt 86×70 và phóng ×4 theo pixel. Tách nguồn bằng uniform như phép thử K13: trăng 1,28; đèn #ffce95 công suất 4,45 + trăng 0,46; lửa #ff862d công suất 1,2 + trăng 0,09. Đây là điều kiện đèn kiểm soát, không phải ba địa điểm trong làng.
- [Dạo làng với HUD](renders/round14/hud.jpg) là screenshot trang thật. [Góc game 0°/30°/60°/90°](renders/round14/game.jpg), [Em](renders/round14/her.jpg) và [Anh](renders/round14/him.jpg) là từng khung 667×375 của cảnh thật, camera QA bám nhân vật, ẩn người kia, vẽ trực tiếp không qua chuỗi hậu kỳ. Chromium headless từng phiên một như S13, route đọc `dist`, không mở server, chặn tải ngoài. W đi, Shift chạy, Q quay tại chỗ, Space nhảy. Góc quay đo được Em 182,14°, Anh 181,77°. Sau khi về gốc cây, ép `uWind` 0 → 1 → 0 rồi hoàn nguyên; X cục bộ `hair_left_2` (mm) Em −0,3 → −16 → −3,4; Anh −0,3 → −9,3 → 0.

### Đo màu và chi phí

Trung vị R/G/B từng kênh ở tier 1 trên ảnh 667×375 trước nén. Lượt màu gốc được đọc trước, một lượt đánh dấu riêng `kind == 4` chỉ trong QA để chọn pixel tóc có độ phủ gần trọn, không tính nền, mắt, áo. Chính diện xa 275 → 284 pixel; 60° cận 36.599 → 36.712 pixel. Đã kiểm cả 36 mẫu S14 (3 tier × 3 đèn × 4 khung): trung vị R,G < 40, B < 55 và hơn R,G trên 3 mức; phân vị 95 của B cao hơn R trên 5 mức.

| Nguồn | Xa 0° S13 | Xa 0° S14 | Cận 60° S13 | Cận 60° S14 |
| --- | --- | --- | --- | --- |
| Trăng | 74/71/91 | 30/29/42 | 52/46/61 | 20/19/27 |
| Đèn | 89/78/91 | 32/31/45 | 68/60/72 | 27/26/36 |
| Lửa | 74/60/73 | 28/27/38 | 61/52/67 | 26/24/34 |

`renderer.info.render` đo riêng root LOD1 sau khi mặc Đông ấm, không tính bóng rời, hơi thở, làng và hậu kỳ. Tier 0: Em 4 draw / 13.560 tam giác, Anh 4 / 14.624. Tier 1 và 2: Em 6 / 20.160, Anh 6 / 21.984. Không đổi topology. `model.test.mjs`: thân + mặt T8 trước thay đồ, 3 draw ở mỗi LOD; LOD0/1/2 Em 29.266/11.532/4.918, Anh 25.828/11.868/4.854. `silk13.test.mjs` đạt 884 tia mỗi tier. `drape12.test.mjs` không phát hiện lần xuyên nào trong 300.600 cặp điểm dò/collider.

Tổng 29 JS trong `dist/assets`, cộng kích thước file và `gzipSync` từng file: 2.144.593 → 2.146.146 B (+1.553), gzip 701.663 → 702.238 B (+575). Chín bảng JPG là bằng chứng trong lane, không nằm trong bundle.

### Lệnh từ gốc lane và đuôi log thật

Node 24.18.0. Bản trước dùng bản build từ `d53a95e` với script chụp của lane, trước sửa runtime. Ảnh nguồn, JSON và log tại `assets-src/S-char-body/r14/` (gitignored). Chạy `before` trên nền, không chạy trên dist S14 để thay ảnh gốc.

~~~powershell
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
npx vite build
node lanes/S-char-body/game9.mjs r14 before
node --test lanes/S-char-body/silk14.test.mjs lanes/S-char-body/silk13.test.mjs lanes/S-char-body/drape12.test.mjs lanes/T-char-face/acting.test.mjs lanes/MO-model/model.test.mjs src/character/portrait.test.mjs src/wardrobe/wardrobe.test.mjs
npm run typecheck
node --test
npx vite build
foreach ($tier in 0,2,1) { $env:QA_TIER="$tier"; node lanes/S-char-body/game9.mjs r14 }
python -X utf8 -B lanes/S-char-body/sheets14.py
git diff --check
~~~

Lượt chốt từng lệnh exit 0. Lượt thử đầu bắt nhầm nhánh ảnh R9 trước khi áp dụng xong cờ r14; loại khỏi bằng chứng. Mock tải GLB ban đầu chặn luôn `blob:`, đã giới hạn vào `file:`. Dùng S để đảo hướng sau W không luôn đủ 3,131 rad vì hướng camera thay đổi, nên ở S14 dùng phím Q thật và giữ nguyên ngưỡng kiểm. Đã loại dải gió bị cành cây che, chụp lại qua nút về gốc cây. Khi ghi đè JPG đã mở bị khóa, đã giải phóng cache ảnh rồi chạy lại thành công.

~~~text
ℹ tests 55
ℹ suites 0
ℹ pass 55
ℹ fail 0

158.0.8127.18 [ 667, 375, 1 ]
her studio draws 6 triangles 20160
her 1 5088 6472 true idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 182.14213715742062
him studio draws 6 triangles 21984
lamp0 284 32/31/45 73/67/105 0.65 9b7c58
him 1 5848 6804 true idle idle idle idle walk walk walk run run run run turn turn start air land idle idle idle turn 181.7708605052538
Page errors: 0

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

ℹ tests 430
ℹ suites 0
ℹ pass 430
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10032.1364

dist/assets/index-ClNm_gK5.js                   978.81 kB │ gzip: 373.14 kB
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 842ms
~~~

## Not verified / risks

Chưa đo FPS trên điện thoại thật. Chỉ chụp bộ Đông ấm, không thể kết luận mọi tam giác ở mọi tư thế. Mái Em cố ý che một mắt, ở −45° có thể chỉ thấy mép mắt sau tóc. Các thay đổi gắn vào shader khi mặc áo S, không thay shader dự phòng nếu tủ đồ không tải được, không áp dụng cho VRM. Hai VRM tùy chọn vẫn vượt ngân sách và test đường dự phòng đạt. Vite còn cảnh báo chunk chính > 900 kB.

## Requests to coordinator

Không cần đổi hợp đồng. Khi K hoặc T đổi GLSL, chạy lại `node --test lanes/S-char-body/silk14.test.mjs` để phát hiện lệch các điểm ghép shader, sau đó đối chiếu bảng ánh sáng và mi dưới mái.
