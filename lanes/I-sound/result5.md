# I-sound, vòng 5: âm thanh không gian trong làng

Nhánh `lane/i-sound`, nền `30814c3`. Chỉ sửa `src/sound/` và báo cáo này. Không thêm gói, không tải mẫu, không sửa UI, cảnh hoặc các lane khác.

## Done

- `src/sound/village.ts:29`: ưu tiên `villageSoundAnchors(ctx.scene)` của M9 (`438ea08`) khi có. Lúc kiểm tra, main ở b395c6b, chưa chứa 438ea08. Đọc lại chân người trượt và tâm xe từ vector sống, không ghi vào vector của M. Bỏ các mô hình không được đăng ký trong danh sách M9. Không nhân đôi ống khói nhà 01 khi lấy các mái còn lại từ lớp khói đầu của từng nhà. Theo chim giữa đàn bằng ma trận cơ thể trên mái nhà thờ. Bản I hiện có M8 nên còn đường dự phòng dựa vào layout, vị trí bậu cửa, quỹ đạo sân băng và sledPose. Thay lửa luôn phát ở z = -21 bằng nguồn theo vị trí cabin phía tây.
- `src/sound/foley.ts:119`: mèo rừ theo hơi thở, lưỡi trượt miết theo nhịp chân, hai tiếng cười đáp nhau trên tiếng ván lướt tuyết, hai câu chim hót cách nhau một khoảng lặng, gió cộng hưởng trong từng ống khói và nền gỗ trong phòng. Đổi tốc độ và lệch pha theo vị trí ống khói. Gió theo uWind. Lửa trại dùng mẫu lửa tự tạo cũ với tốc độ riêng. Không cần texture hình ảnh mới cho âm thanh, giữ nền gió đã dựng từ vân tuyết astra-local vòng 1.
- `src/sound/spatial.ts:10`: trộn trước bè hát tám phách theo hòa âm đang chơi vào một nguồn mono, vào phách kế, không nhân đôi khi M phát carol. `src/sound/spatial.ts:116`: lọc theo bán kính từng loại, lấy tối đa sáu nguồn gần tai nhất, tính cả nguồn đang tắt dần trong 95 ms trước khi tái sử dụng kênh. Suy giảm theo khoảng cách và vuốt về 0 ở rìa. Tier 0 dùng StereoPanner theo trục phải camera, không tạo PannerNode. Tier 1 và 2 dùng HRTF. Hạn mức này dành cho giọng không gian, không phải tổng số nốt nhạc, SFX giao diện hoặc lớp nền không định vị.
- `src/sound/mixer.ts:124` và `src/sound/mixer.ts:171`: khi vào nhà, hạ phố và gió về 18%, lọc thấp 780 Hz, nhạc 1.550 Hz, tăng dần nền phòng. Lửa trong nhà theo cha của hearth-sparks, không đi qua bộ lọc phố. Không có điểm lửa thì bỏ cả tiếng bật lửa khi vào. Ra ngoài khôi phục đường phố, giảm nền phòng. `src/sound/performance.ts:42` giữ đường master, mute, âm lượng đã lưu và nhường chỗ cho video.

## Evidence

### Ảnh đã xem

Mở đủ 91 ảnh trong `lanes/review/` bằng hai bảng thu nhỏ. Xem riêng [M8](../review/r26-m8-village.jpg) để đối chiếu sáu hàng trước/sau: khói trên các mái, mèo ngồi sát cửa sổ, chim bay khỏi nóc, hai trẻ chung xe, lửa cạnh sân băng và ba người hát. [Cửa 667×375](../review/r16-door-chip-667.jpg) cho thấy hai người vẫn ở ngoài khi có nút “Vào nhà mình”; chuyển âm ở sự kiện vào/ra, không chuyển khi mới đến gần. [Nội thất](../review/r11-l5-rooms.jpg) có lò lệch vị trí giữa các phòng, không đặt nguồn ở giữa camera. Đây là ảnh review có sẵn, không phải bằng chứng phát âm.

### Mức âm

`node src/sound/villageProbe.mjs` trả 0. Mỗi điểm 8 giây stereo 24 kHz với cùng seed, tier 1, âm lượng lưu 1, uWind 0,5. Dùng festival M8, các điểm khói từ houses.glb, spawn và fire_hearth từ interior_01.glb. Giữ hình học tại mốc uTime trong bảng, cho âm chạy, dựng qua mixer thật với NodeOfflineContext và đo EBU R128 bằng FFmpeg. Có gió và nền phòng nếu ở trong nhà, không cộng nhạc hoặc âm thao tác. Đếm nguồn không gian trên đồ thị, kiểm tra lại tên nguồn bằng tọa độ. Mức đỉnh là dBTP.

| Điểm | Chân x, y, z (m) | uTime (s) | Số giọng | Nguồn | LUFS-I | dBTP |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Sân băng | 30.90, 0.04, -16.70 | 8.6 | 4 | Lửa trại, trượt băng, 2 ống khói | -34.0 | -16.4 |
| Nhà thờ | -2.10, 0.00, -28.80 | 0 | 5 | Hát, chim, 3 ống khói | -33.0 | -20.1 |
| Bậu cửa | 4.51, 0.02, 18.98 | 0 | 4 | Mèo, 3 ống khói | -37.8 | -22.5 |
| Dốc | 26.20, 2.21, 33.10 | 2.5 | 1 | Xe và trẻ | -38.1 | -21.1 |
| Mái | 8.46, 7.33, 23.86 | 0 | 4 | 4 ống khói | -38.6 | -25.4 |
| Trong nhà 01 | 7.55, 0.00, 21.08 | 0 | 6 | Lò, mèo, 4 ống khói sau tường | -38.7 | -22.6 |

### Kiểm tra

`node --test --test-reporter=spec src/sound/sound.test.mjs`: 25/25. `src/sound/sound.test.mjs:284` chạy module với camera/canvas 667×375, thay khoảng cách, quay đầu, tới các điểm, vào ra ba lần, thử phòng thiếu lò và mute. `src/sound/sound.test.mjs:357` kiểm hợp đồng M9. `src/sound/sound.test.mjs:379` tạo hai cụm chín nguồn, nhận đúng x = 1 đến 6, giữ sáu đuôi fade rồi đổi sang x = 61 đến 66, về 0 khi ngừng đi. Duyệt object của sound trên mỗi tier: 0 draw call, 0 tam giác.

Kiểm chéo M9 một lần bằng `node --input-type=module -e` với registerHooks đọc TypeScript của worktree lane/m-village ở 438ea08 thay cho src/village trong bộ nhớ, dùng fixture GLB của doors.test.mjs, createVillage và performanceFor. Không merge hoặc ghi sang lane M. Camera 667×375, mốc 0, 5,5 và 13,6 giây. Tier 0 có ba tên và không tạo panner HRTF. Tier 1 và 2 có sáu tên; mỗi tier khớp 15/15 phép so năm nguồn liên tục với vị trí đang phát, không đếm carolers vì có khoảng nghỉ. Đã kiểm danh sách rỗng sau dispose. 1/1 đạt, có cảnh báo Node về API stripTypeScriptTypes thử nghiệm, không phải lỗi audio.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

$env:NODE_PATH='C:\Users\Admin\Desktop\JOB\christmas-tree\node_modules'
node --test
ℹ 667x375, tier 0: 0 HRTF slots, 3 door cycles, 0 warnings/errors
ℹ 667x375, tier 1: 6 HRTF slots, 3 door cycles, 0 warnings/errors
ℹ 667x375, tier 2: 6 HRTF slots, 3 door cycles, 0 warnings/errors
✔ M9: follow live vectors without mutating them or doubling smoke, respect missing models (38.0712ms)
✔ six nearest sources including releases, no overlapping replacements on teleport (19.0412ms)
...
ℹ tests 301
ℹ suites 0
ℹ pass 301
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11906.4849
node --test exit 0
Remove-Item Env:NODE_PATH

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-2xw45r4e.js                   894.02 kB │ gzip: 341.73 kB

✓ built in 637ms
build exit 0
```

NODE_PATH chỉ cấp sharp đã cài ở checkout chính cho test toàn dự án. Test VRM ngoài lane có cảnh báo vượt ngân sách và dùng mẫu dự phòng, vẫn đạt. Trong lúc phát triển đã sửa ngoặc thừa sau khi chuyển phần hát, cập nhật kỳ vọng từ 16 nguồn sang tám phách trong một nguồn, tách kiểm tra lọc nhạc/phố, lọc đúng node gốc GLB và bổ sung mặc định loopStart = 0 trong bộ dựng Node để không sinh NaN khi lặp nền phòng.

`node src/sound/selftest.mjs` trả 0, 35 mẫu, 939.501 byte, 67 giây mono. Nhạc khô tier 0/1/2: -16,8 / -16,6 / -16,6 LUFS. Tổng 24 JS dist/assets, cộng dung lượng và gzipSync từng tệp: 1.986.648 → 1.992.560 byte (+5.912), gzip 642.941 → 646.115 byte (+3.174). Không đổi winter.mp3. Không thêm tài nguyên công khai.

## Not verified / risks

Theo mục 9 của lanes/coord.md, không mở browser hoặc dev server. Bộ dựng Node dùng panning công suất đều thay cho đáp ứng tai HRTF, kiểm tín hiệu dưới ngưỡng nén, không mô phỏng loa, độ trễ máy thật hay FPS. Luồng ghép M9 được kiểm riêng ở Node, không phải bản deploy. Ảnh và số đo không thay thế nghe thử.

## Requests to coordinator

Sau ghép, nghe ở 667×375 với tai nghe và loa điện thoại: quay lưng cạnh sân băng, đi từ nhóm hát vào nhà thờ, thử mèo qua cửa nhà 01, bật tắt âm và quay lại từ video. Kiểm console Web Audio, độ lớn tương đối với nhạc và khựng lúc tổng hợp lần đầu.
