# CT-control / Vòng 2

## Done

- **V21 P1**: khi hai người cùng ở (0,0,7), Q đặt hình bạn theo góc của người đang xoay. Cần camera phải né hình này; góc sau né lại là cơ sở tính đích xoay. Trong lúc quay tại chỗ, lệnh đi bằng 0 khiến cơ sở bị xóa. Đích cứ chạy theo người. Không phải lỗi gia tốc hoặc clip AN.
- `src/character/camera.ts:88` giữ hệ trục lúc bắt đầu lệnh, kể cả khung đang xoay. Thả cần, đổi hướng đáng kể, kéo camera hoặc reset sẽ lấy lại hệ trục. Vẫn né tường, né người, tự căn và phát turn90 trước start. `src/social/motion.ts:318` không dùng yaw của mình để tách hai hình trùng nhau nữa.
- `src/character/index.ts:108` dùng vị trí từ net:partner, không sửa gói mạng. `src/character/physics.ts:41` ưu tiên chỗ trống tại gốc, thử lệch 0,88 m rồi phía kia, sau đó tìm theo vòng và loại chỗ cách bạn dưới 0,70 m. Khi hai gói đến muộn và cả hai đứng yên chính giữa, Anh nhường chỗ. Không dịch người đang đứng khi người kia chỉ đi ngang.
- **V22 P2**: `src/character/framing.ts:95` giữ phía trong cảnh ôm. Chỉ chấm lại lúc vào cảnh, chạm và tách (ngưỡng 0,48 / 0,56 m); ưu tiên giữ nếu còn góc nhìn tới cả hai mặt. Vẫn cập nhật điểm ngắm, khoảng trống và tư thế. `src/character/moments.ts:101` và `:125` chuyển góc theo cung ngắn, làm dịu thay đổi và giới hạn tiến độ theo độ dài cần cả lúc vào và ra.
- `src/social/motion.ts:107` và `src/character/moments.ts:68` giao trọn cảnh hôn má cho một camera. Trước đây callback hôn ghi đè góc ôm sau khi render hook chạy, rồi nhả về phía ngược lại trong một khung. Giữ hành vi cũ khi director không nhận, kể cả giảm chuyển động. Không thay xương, clip hay thời điểm AN3. Đã sửa hồi quy biểu cảm ngượng sau nụ hôn bằng cách không áp biểu cảm ôm lên clip này.

## Evidence

Node v24.18.0, nhánh `lane/ct-control` từ `af7638b` gồm AN3 vòng 39. Khi kiểm, `main` ở `c21307c` chỉ thêm 3 brief và 5 ảnh. `git diff --exit-code HEAD main -- src server public tests tools '*.test.mjs' lanes/AN-anim` trả 0 trước commit. Không merge hay sửa main.

### V21: trước và sau

`lanes/CT-control/control.test.mjs:121` ghi từng khung. Chạy `$env:CT_TRACE='1'; node --test --test-name-pattern=V21 lanes/CT-control/control.test.mjs` trước sửa trả 1. Test cô lập truyền -4,35 m/s, còn test tích hợp dùng pointer. Khung 2, hình bạn vốn đứng yên đã di chuyển. Khung 4, đích lần đầu trôi. Khóa hệ trục riêng đã làm test hướng qua trong khi test chỗ đứng còn đỏ.

~~~text
AssertionError [ERR_ASSERTION]: held target drifted
AssertionError [ERR_ASSERTION]: her home -1 walk: first=Infinity, yaw=21.99114857512857, x=0

frame yaw otherX otherZ target moveX moveZ
1 3.1416 -0.7 7 4.7124 0 0
2 3.2987 -0.6914 7.1095 4.7124 0 0
4 3.6128 -0.6237 7.3178 4.7369 0 0
10 4.5553 -0.1095 7.6914 5.6784 0 0
~~~

Sau sửa, thêm `$env:CT_SEQUENCE='1'` để xuất [chuỗi giữ trái 62 px](shared-667.webp). Bốn ô 667×375, dựng CPU bằng proof của CT, rig dự phòng và HUD giả lập. Khung 65 đạt x = -2,97 m.

~~~text
frame yaw otherX otherZ target moveX moveZ
1 3.1416 0.7 7 4.7124 0 0
4 3.6128 0.7 7 4.7124 0 0
9 4.3431 0.7 7 4.7124 0 0
10 4.4293 0.7 7 4.7124 -4.35 0
V21 cases, first step min/max ms 24 150 166.66666666666666
~~~

`control.test.mjs:152` dùng hai instance createCharacter, vị trí của mỗi phiên gửi sang phiên kia. 2 vai × 2 hướng × đi 24 px / chạy 62 px / nước rút × về gốc / trở lại sau chuỗi mode và phase finale. 24/24 có turn90 rồi start, dịch đúng chiều hơn 1 mm sau 150 đến 166,67 ms ở 60 Hz, trên 1 m sau 1,5 s, không đẩy bạn đứng yên. Test riêng dùng Track.read với gói đến trễ, chặn một bên, rời phòng và ép camera né ngay khi đang quay.

### V22: đường camera

`$env:CT_TRACE='1'; node --test lanes/CT-control/pair.test.mjs`. Tọa độ camera thế giới (m) sau onBeforeRender, máy Công Túa, AN3, góc đôi π, 60 Hz, vị trí hai người x = 0 và 0,88 m, z = 7 m. Lấy mẫu từ mỗi khung; ôm nhả lúc 5 s, hôn nhả lúc 6 s.

| s | Ôm (x, y, z) | Hôn má (x, y, z) |
|---:|---|---|
| 0 | 0.012, 1.512, 10.535 | 0.095, 1.511, 10.540 |
| 0.5 | 0.967, 1.559, 9.140 | 1.652, 1.404, 5.156 |
| 1 | 1.050, 1.562, 9.043 | 0.907, 1.402, 4.913 |
| 2.5 | 1.050, 1.562, 9.043 | 0.907, 1.402, 4.913 |
| 4 | 1.050, 1.562, 9.043 | 0.898, 1.402, 4.913 |
| 5 | 1.043, 1.562, 9.048 | 0.896, 1.402, 4.913 |
| 5.5 | 0.168, 1.514, 10.471 | 0.899, 1.402, 4.913 |
| 6 | 0, 1.511, 10.537 | 0.963, 1.402, 4.923 |
| 6.5 | 0, 1.511, 10.537 | 1.265, 1.502, 10.327 |
| 7 | đã trở về | 0, 1.511, 10.537 |

`pair.test.mjs:11` dùng GLB qua studio của AN, bật/tắt đường diễn AN3. Nhánh GLB không director diễn được thử che mắt bằng tay áo ngắt quãng từ 1,5 đến 3 s. Đối chứng trên mã gốc bằng registerHooks/load đọc `git show af7638b:<path>` cho đúng 6 tệp runtime CT, không checkout: cả 4 test V21 và 8 test V22 mới đều đỏ. Kích thích che mắt gây 42 lần đảo phía, đỉnh 4,4283 m ở mỗi vai, không phải tái hiện đúng 7 lần của video V8. AN3 gốc không lật trong đoạn giữ ở 60 Hz, nhưng bước vào ôm tới 0,7020 m ở dt 40 ms và nhả hôn nhảy 4,6513 m tại 6 s.

| Đỉnh m/khung sau sửa, lấy max cả hai vai | dt 16,67 ms, π | dt 22 ms, π/2 | dt 40 ms, 0 |
|---|---:|---:|---:|
| Ôm GLB | 0,3118 | 0,2242 | 0,0737 |
| Ôm AN3 | 0,0694 | 0,1726 | 0,3571 |
| Hôn GLB | 0,3086 | 0,1823 | 0,0830 |
| Hôn AN3 | 0,3086 | 0,1824 | 0,0832 |

24 đường: 0 bước trên 0,5 m, 0 đảo phía và 0 mắt ra ngoài khung trong đoạn giữ (từ 1,4 s tới trước khi nhả), sai số vị trí cuối dưới 1 mm. Test AN đo `Post-camera gap (mm) 2.2592900294942764e-13`. Đây là điểm trên rig, không phải phép đo khoảng hở bề mặt.

[Ôm](hug-667.webp) và [Hôn má](kiss-667.webp): mỗi bảng 8 ô 667×375. Dùng studio AN3 riêng ở tâm sân khấu, yaw = 0, tier 1, khung 0, 12, 24, 48, 102, 156, 232 và cuối clip trừ 1. Chuyển đỉnh đã skin qua camera game, dựng trong Blender Cycles, ghép nền moon của AN bằng Sharp. Bản chạy cục bộ của capture.mjs và playblast.py từ AN dùng thư mục CT dưới assets-src, bỏ mesh viền không tên. Đã mở cả 3 bảng. Đây không phải hình chụp trình duyệt.

~~~text
node assets-src/CT-control/pair.mjs cam-hug cam-cheek
2 takes x 8 poses, meshes: herherBody,hereye_over,herFace,himhimBody,himeye_over,himFace
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup -t 6 --python-exit-code 1 -P assets-src/CT-control/playblast.py
Plate cam-hug
Plate cam-cheek
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit
~~~

### Kiểm tra chung

~~~text
node --test
ℹ tests 399
ℹ suites 0
ℹ pass 399
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11273.6287

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

npx vite build
dist/assets/index-BuG00UYR.js                   947.62 kB │ gzip: 361.99 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 781ms
build exit 0
~~~

`Get-ChildItem dist/assets -File | Group-Object Extension | ForEach-Object { $_.Name; ($_.Group | Measure-Object Length -Sum).Sum }`: JS 2.108.037 → 2.109.109 byte (+1.072), CSS 161.498 và WebP 382.082 không đổi. Chunk index trước sửa 946,78 kB, gzip 361,69 kB đã có cảnh báo 900 kB. Không thêm shader, mesh, dependency hay texture runtime: hai lỗi nằm ở phép điều khiển, giữ lại huy hiệu astra-local của CT vòng 1. Đếm geometry controller trên scene trống: thêm 0 draw call / 0 tam giác cho từng tier 0, 1, 2. Mỗi tier đi plaza 200 đoạn, 322,13 m, 0 kẹt, 0 chồng lấn. `git diff --check` không báo lỗi.

## Not verified / risks

Theo mục 9 của coord, lane không mở browser/dev server. Chưa xác minh WebGL, thiết bị thật, hai socket thật hay FPS. Phép chiếu mắt trong khung không chứng minh cả hai mắt nhìn thấy qua tóc và mũ: khi tựa vào vai, mũ đỏ che một phần mặt Em. Không thay diễn xuất V23. Chưa thử đồng thời hai máy cùng chọn một vai, mọi điểm va chạm hoặc mọi tổ hợp góc và dt. Hai tệp nghiên cứu có trước vẫn để ngoài commit.

## Requests to coordinator

Trên bản tích hợp chạy lại luồng V8 với phòng thử cục bộ: `node tests/e2e/round7.mjs r8-focus` và `node tests/e2e/round7.mjs r8-journey` theo cấu hình của V-qa/result8.md. Giữ ca shared, đổi vai, kéo hai phía sau finale. Ghi cả 1,5 s sau khi nhả ôm và hôn, kiểm ngưỡng 0,5 m từng khung thay vì chỉ đếm bước trên 2 m. So ảnh [shared](../V-qa/shots/r8/shared.webp), [hug](../V-qa/shots/r8/hug.webp), [kiss](../V-qa/shots/r8/kiss.webp) của V8 với lượt trình duyệt mới.
