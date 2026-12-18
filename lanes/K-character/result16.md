# K16 | Ánh sáng gương mặt

Nền `eadc7bf`, nhánh `lane/k-character`. Xem [bình minh](../review/r48-k16-dawn.jpg) để thấy ranh giới sáng tối và [ánh trăng](../review/r48-k16-moon.jpg) để so mũi, mi mắt và son. Trong từng bảng, so **NOW với NEW trong cùng bộ đầu**: hai cột T9 hiện tại, hai cột T10 của `5b8d849`. K không thay hình học, tư thế, camera hay tài sản của T.

## Done

1. `src/character/toon.ts:259`: màu da không còn nhân bóng nướng sẵn, AO, ánh sáng theo pháp tuyến và lớp bù sáng khi chơi. Chỉ ngưỡng R của SDF theo góc đèn trong hệ đầu, một lần chuyển mềm giữa hai tông. Làm đều ngưỡng ở giữa mặt để thùy bóng hông mũi T9 không tách thành đốm. Bóng nhỏ ở đầu mũi lệch ngược phía nguồn, chấm sáng nằm phía đón sáng. Khi thiếu SDF dùng tông sáng, không đọc texture rỗng.
2. `src/character/toon.ts:273`: da sứ ấm và bóng đào hồng, viền theo góc lướt ở má và hàm. Nét khối giảm còn 74% độ rộng cũ ở mặt, bỏ phần nới hàm riêng của Anh, triệt nét qua sống mũi khi nhìn thẳng (`:121`). Tier 0 vẫn không có lượt vẽ viền.
3. `src/character/toon.ts:453`: áp sàn sáng cho tròng, nâng ánh ở đáy mắt, giữ nét tối và phản chiếu theo góc nhìn. Phản sáng trên lớp mắt có thể vượt 1, tối đa 1,3. Không lấy độ sáng tròng từ nguồn sáng cảnh. `catchlight` vẫn theo chớp mắt và cười.
4. `src/character/blender.ts:15`: đo hai mốc Y một lần khi nạp đầu, từ đỉnh nhô nhất giữa mặt và các đỉnh ở giữa khoang miệng. `src/character/toon.ts:280` và `:294`: má hồng tán ngang, giữ nốt ruồi. Dùng B ở UV gốc cho điểm sáng nhỏ ở môi, giữ nét miệng theo mốc riêng của mỗi đầu khi ảnh chỉ còn vài pixel. Không phủ hình bầu dục cố định lên môi. Không thêm ảnh astra-local: hai bộ có sẵn vân mắt, son và SDF khớp UV, vấn đề chính là bóng vẽ sẵn chồng lên bóng động.
5. `src/character/walk-view.test.mjs:130`: hai bộ mốc khác nhau, có đỉnh ngoài trục nhô hơn để kiểm tra chọn sai mũi. Kiểm thêm giá trị hữu hạn khi thiếu dữ liệu mốc và SDF.

## Evidence

Đã mở các ảnh `lanes/review/` dưới dạng bảng thu nhỏ và xem riêng `r47-face-now.jpg`, `r46-k15-s15.jpg`, `r43-t9-her-close.jpg`. Đã mở atlas sRGB nhúng của cả hai đầu T9, bản đồ SDF, cặp concept T10, các bản thử, bốn bảng cuối và crop PNG trước khi nén. Bản thử có đốm ở sống mũi Anh dưới bình minh. Khi tăng nét miệng, màu môi lại bắt vào hai lỗ mũi T9. Bản cuối giới hạn cả chiều ngang và chiều cao quanh tâm miệng, đã soi lại mũi cả hai vai. Đã chụp lại một cặp T9 bị chớp mắt.

| Bảng đã xem | Nhận xét trên ảnh |
| --- | --- |
| [Trăng](../review/r48-k16-moon.jpg) | T9 mất vệt xám từ hốc mắt xuống mũi, viền dưới mắt không còn quầng. T10 giữ nốt ruồi và ánh trong tròng. |
| [Đèn](../review/r48-k16-lamp.jpg) | Đèn gần trục mặt Em T10, bóng thu về dưới chóp. Miệng không còn dải trắng chạy ngang. |
| [Lửa](../review/r48-k16-fire.jpg) | Mắt vẫn có điểm sáng. Bóng mũi Em T10 dịch về phía trái hình, không đỏ cả sống mũi. |
| [Bình minh](../review/r48-k16-dawn.jpg) | Bóng đổi bên so với lửa. Trên má phải hình có một vùng đào cạnh mềm, rõ nhất ở Em. |

### Cách đo

- Chrome headless 159.0.8154.107, Playwright, ANGLE D3D11 RTX 3060. Mỗi lần một trang, chặn mạng ngoài và service worker, trả file build qua route nội bộ, không mở dev server. Vào làng, mặc đồ mùa đông. Hàng 1 và 2: 755×889, tier 2, FOV 43°, cách ngang 0,82 m. Hàng 3 và 4: 667×375, tier 1, FOV 59,5°, camera bám xoay về phía mặt, cách ngang 3,54 m. DPR 1. Ghép từng ô đúng kích thước, giữ HUD và hậu kỳ.
- Lấy vertex, fragment và defines của Face, ink và eye_over từ hai build. Khóa thời gian, chuyển qua lại các pass trong cùng cảnh. Khi ghép đã kiểm bằng nhau từng cặp về thời gian, ma trận đầu, vị trí camera và vector đèn. `catchlight=1` trong cả 64 ô. Các tư thế T9 và T10 được chụp riêng nên không so chéo tư thế. Hướng X của nguồn trong hệ đầu Em T10 lần lượt +0,32 / +0,02 / +0,67 / −0,68.
- Bốn cấu hình đèn tại quảng trường, không đổi trời: trăng mặc định; đèn #ffce95 cường độ 4,45 tại (0,89; 2,04; 6,28), trăng 0,46; lửa #ff862d cường độ 8,8 tại (−0,53; 0,78; 6,30), trăng 0,09; bình minh #ffbe97 cường độ 6,1 hướng (0,89; 0,27; −0,22).
- Chỉ thay dữ liệu trả về cho `face_lod1.glb` và `face_sdf.webp` khi kiểm T10. Đã đối chiếu Git blob với `5b8d849` và SHA-256 trên cả ba tier. Đầu SHA-256 GLB / SDF: Em `b9b7fe76ff20dbd8` / `414c5df164c0d6e5`, Anh `954b3619b187a90d` / `6c040e932211f419`. Không merge và không thay file trong worktree T. Không kiểm tích hợp những thay đổi khác ngoài bốn tài sản này trên nhánh T.
- 64 khung trong bảng, thêm 32 khung tier 0 hai đầu và 8 khung tier 0 trả 404 cho SDF T9. Không lỗi chạy JS, không lỗi biên dịch, không program bị đánh dấu không chạy được, `gl.getError()=0` ở từng khung. **Lúc khởi động** trước khi mở thư có `1281 GL_INVALID_VALUE: glGetProgramiv: Program object expected` trên cả NOW lẫn NEW. Sau khi vào làng bằng 0. Có cảnh báo `THREE.Clock` cả hai bản; X4000 `f_porcelain` chỉ thấy trên NOW.
- Harness, PNG và JSON cục bộ trong `assets-src/K-character/qa16/` (gitignored). Từ gốc repo: `npx vite build --outDir assets-src/K-character/qa16/base` trước khi sửa; sau build mới chạy `node assets-src/K-character/qa16/game.mjs <tier> <mode>` với `compare` và `t10live` cho 2, 1, 0; `0 missing`; `2 measure`, `1 measure`; `node assets-src/K-character/qa16/final-sheet.mjs` rồi chép bốn JPEG sang `lanes/review/`. `t10live` dùng worktree T tại thời điểm chụp. Không đưa công cụ kiểm thử tạm vào bundle.

### Chi phí

Đếm mesh skinned và hull thật sau khi mặc, cộng một quad hơi thở. Cặp số là draw calls / tam giác mỗi nhân vật, không gồm cảnh và hậu kỳ. NOW và NEW bằng nhau.

| Tier | T9 Em | T9 Anh | T10 Em | T10 Anh |
| --- | ---: | ---: | ---: | ---: |
| 0 | 4 / 7.090 | 4 / 7.822 | 4 / 7.066 | 4 / 7.798 |
| 1 và 2 | 6 / 13.690 | 6 / 15.182 | 6 / 13.642 | 6 / 15.134 |

PerfOverlay với `?debug=perf&tier=2` và `?debug=perf&tier=1`, đầu hiện tại, cả hai nhân vật, camera bám mặc định, không khóa thời gian hay thay shader trong lúc đo. Mở lần lượt NOW, NEW, NEW, NOW. Mỗi lần đọc sau 330, thêm 270, thêm 270 khung rAF. Các cột cuối là trung vị sáu lần đọc, thời gian tính bằng ms. CPU K là cập nhật module; GPU đo toàn cảnh.

| Khung | Bản | FPS từng lần | FPS | p50 | p95 | GPU | CPU K |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 755×889 | NOW | 100 / 100 / 82,8 / 93,2 / 68,7 / 83,3 | 88,25 | 10,1 | 13,4 | 4,825 | 0,1406 |
| 755×889 | NEW | 95,4 / 93 / 65,8 / 89 / 100 / 97,5 | 94,2 | 10,1 | 16,0 | 5,695 | 0,1573 |
| 667×375 | NOW | 100 / 100 / 87 / 100 / 100 / 100 | 100 | 10,0 | 10,2 | 1,46 | 0,1207 |
| 667×375 | NEW | 100 / 100 / 78 / 100 / 98,2 / 100 | 100 | 10,0 | 10,7 | 4,98 | 0,1407 |

FPS trung vị không giảm, p50 không đổi. **p95 và số đo GPU toàn cảnh tăng**. Mẫu ngắn và biến động, không chứng minh tăng tốc hay loại trừ giật khung. Không phát sinh texture hay lượt vẽ. Chunk chính giảm 0,39 kB, gzip giảm 0,06 kB, từ `index-7IGM1fXr.js` (964,73 / 368,16 kB). Vite vẫn cảnh báo chunk trên 900 kB.

### Đầu ra lệnh cuối (đều exit 0)

```text
node --test src/character/*.test.mjs
ℹ tests 47
ℹ suites 0
ℹ pass 47
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 846.7025

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 458
ℹ suites 0
ℹ pass 458
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10476.6182

npx vite build
dist/assets/index-D_LOJ-yC.js                   964.34 kB │ gzip: 368.10 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 746ms
```

## Not verified / risks

667×375 là viewport desktop, không phải điện thoại thật. Ở cỡ này mỗi mắt chỉ còn vài pixel, hai phản sáng có thể nhập lại và tóc vẫn có thể che mắt ở góc nghiêng. Chưa kiểm VRM cá nhân, bản GLB không LOD qua WebGL hay GPU di động. Không suy ra 60 FPS trên điện thoại từ máy đo này.

## Requests to coordinator

Sau khi tích hợp T10, kiểm trên máy di động thật và theo dõi p95. Kiểm riêng cảnh báo GL trước khi mở thư trên nền `eadc7bf`; K không thay boot hoặc vòng render.
