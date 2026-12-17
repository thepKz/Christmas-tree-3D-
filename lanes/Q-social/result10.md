# Q-social vòng 10: V25, tim che môi khi ôm

Nhánh `lane/q-social`, nền `3647c18`. **Khi giữ ôm, số khung có tim chạm mốc mặt giảm từ 32/487 xuống 0/501.** Đã xem cả hai vai, có và không có cánh. Khi tính cả lúc vào và nhả, không phát hiện giao với mốc của hai mặt trong 1.124 khung sau sửa.

## Done

- `src/social/index.ts:83` và `src/social/motion.ts:103`: chỉ gắn mặt nạ khi đã nhận lời Ôm. Đợi `src/character/moments.ts:209` cập nhật góc máy rồi lấy hai xương đầu trước khi renderer nạp dữ liệu instance. Bỏ qua camera phụ. Khi kết thúc, trả hook và độ đục cho Hôn má.
- `src/social/effects.ts:154`: chiếu tâm và nửa đường chéo mỗi viên tim về mặt phẳng ở độ sâu từng khuôn mặt. Tâm mặt theo xương đầu, không dùng vị trí bong bóng ở độ cao cố định. Tính từ mép hạt, alpha bằng 0 trong 12,5 cm quanh tâm mặt và tăng mượt đến 1 ở 22,5 cm. Lấy giá trị thấp hơn của hai mặt. Giữ nguyên quỹ đạo, hoạt ảnh, camera, cánh, ánh sáng và texture [tim đá đỏ](../../public/textures/social/gem.webp) đã có từ astra-local. Không cần sinh texture mới cho lỗi hình chiếu này.
- `src/social/scene.test.mjs:215`: test hồi quy xét mép tim, hạt ở trước và sau mặt, chuyển camera ngay trước khi vẽ, alpha trung gian, camera phụ và thu hồi khi chuyển sang hôn. Có tier 0/1/2, khung dọc/ngang và chế độ giảm chuyển động ở tier 0.

## Evidence

Đã xem 123 ảnh trong `lanes/review/` qua bảng ghép, đối chiếu [góc cũ](../review/r40-an4-hug.jpg), mở riêng [hai vai AN5](../review/r42-an5-hug.jpg), [ảnh khoanh V25](../V-qa/shots/r10/heart.webp) và [cặp ảnh gốc](../V-qa/shots/r10/couple.webp). Mí mắt và tay áo đúng vị trí; viên tim đi qua môi và cằm.

Đã mở lại ba bảng sau khi ghép. Hai bảng đầu giữ nguyên từng khung canvas 667 × 375, trái là trước, phải là sau. Nhãn nằm ngoài ảnh, ghi thời gian thực của khung. Không vẽ đè hay xóa hạt trên ảnh.

| Ảnh | Quan sát |
| --- | --- |
| [Giữ ôm](shots/r10/hold.webp) | 1,960 đến 1,980 s: trước thấy tim ngay dưới môi và trùm cằm Em ở cả bốn ca. Sau thấy trọn nụ cười, tim ở hai bên vẫn sáng. |
| [Buông tay](shots/r10/release.webp) | Khoảng 4,60 s: hai tim sát góc nghiêng của Anh biến mất khỏi vùng mặt. Ở hàng cuối sau sửa có bông tuyết trắng, không phải tim. |
| [Cận cảnh 2×](shots/r10/detail.webp) | Máy Em, cánh Băng ngọc. So thêm mốc 2,15 s khi tim qua vai và mốc đối chứng 2,75 s. Cắt và phóng từ khung gốc, không nội suy. |

### Cách đo

[Chạy lại V25](v25.mjs) trên dist qua Vite preview và phòng WebSocket tạm cục bộ. Một Chromium 158.0.8127.18, hai context cảm ứng 667 × 375, DPR 2, tier 1, góc mặc định. Em và Anh về gốc cây, nắm tay, dừng, Em mời Ôm, Anh đồng ý, đợi nhả tự nhiên. Lặp lại sau khi Em đổi sang bộ Đêm Sao và cánh Băng ngọc. Không khóa thời gian. Chụp canvas sau hậu kỳ, không gồm HUD. Tệp PNG và JSON từng khung ở `assets-src/social/r10/{before,after}/` trên máy chạy, không đưa vào bản phát hành.

Trong `v25.mjs:22`, phép kiểm độc lập chiếu bốn góc từng mặt phẳng tim và năm mốc trên mỗi đầu (hai mí, mũi, miệng, cằm). Dùng đường tròn bao góc xa nhất, tính cả hạt sau người và hạt mờ có alpha khác 0. Đây là phép kiểm bảo thủ, không phải đếm pixel đỏ thực sự đè lên da. Mỗi mẫu là một khung trên một máy. Pha giữ lấy từ 1,60 đến 3,80 s như AN5.

| Vai xem | Cánh Em | Chạm / số mẫu giữ trước | Sau | Chạm / số mẫu toàn cảnh sau | Hở ít nhất khi giữ sau |
| --- | --- | ---: | ---: | ---: | ---: |
| Em | Không | 8/125 | 0/120 | 0/271 | 19,52 px |
| Anh | Không | 10/130 | 0/120 | 0/274 | 19,72 px |
| Em | Băng ngọc | 7/117 | 0/130 | 0/289 | 18,75 px |
| Anh | Băng ngọc | 7/115 | 0/131 | 0/290 | 18,54 px |

Ở tier 1, mỗi khung sau sửa còn 8 đến 11 instance có alpha khác 0, chưa xét cắt khung hoặc che khuất. Đếm riêng geometry tim khi ôm, không tính làng, nhân vật và hậu kỳ: tier 0/1/2 đều **1 draw**, lần lượt **12/22/34 tam giác** cho 6/11/17 mặt phẳng. Thêm 24/44/68 byte thuộc tính RGBA. Không thêm draw hoặc dependency. Tổng 29 JS trong `dist/assets` 2.147.868 → 2.148.747 byte, gzip 702.898 → 703.264 (**+366 byte**). Ba CSS giữ nguyên 163.856 byte, gzip 52.180. Đo bằng tổng `zlib.gzipSync` từng tệp.

### Lệnh và đuôi thực tế

Bản gốc build trước khi sửa source; để tái hiện, dùng script vòng này trên dist của `3647c18` rồi build lại nhánh hiện tại. Các lệnh dưới đây thoát 0. Hai số trong ngoặc vuông là số khung chạm mốc của Em và Anh.

```text
$ npx.cmd --no-install vite build
dist/assets/index-D-VGmaAX.js                   979.87 kB │ gzip: 373.57 kB
✓ built in 4.03s

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$ node lanes/Q-social/v25.mjs before
assets-src/social/r10/before/winter-her frames 270 [ 10, 24 ] hold 125 [ 8, 0 ] shots [ '1.960', '2.140', '2.761', '4.600' ]
assets-src/social/r10/before/winter-him frames 280 [ 13, 22 ] hold 130 [ 10, 0 ] shots [ '1.960', '2.150', '2.751', '4.610' ]
assets-src/social/r10/before/ice-her frames 266 [ 10, 22 ] hold 117 [ 7, 0 ] shots [ '1.970', '2.150', '2.770', '4.600' ]
assets-src/social/r10/before/ice-him frames 260 [ 24, 22 ] hold 115 [ 7, 0 ] shots [ '1.979', '2.149', '2.770', '4.609' ]
errors: 0

$ node --test src/social/scene.test.mjs
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 424.2041

$ npm.cmd run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ node --test
ℹ tests 442
ℹ suites 0
ℹ pass 442
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 14779.4718

$ npx.cmd vite build
dist/assets/index-Tr5yHqeV.js                   980.75 kB │ gzip: 373.96 kB
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 1.54s

$ node lanes/Q-social/v25.mjs after
Chromium 158.0.8127.18
assets-src/social/r10/after/winter-her frames 271 [ 0, 0 ] hold 120 [ 0, 0 ] shots [ '1.969', '2.158', '2.758', '4.619' ]
assets-src/social/r10/after/winter-him frames 274 [ 0, 0 ] hold 120 [ 0, 0 ] shots [ '1.978', '2.159', '2.758', '4.608' ]
assets-src/social/r10/after/ice-her frames 289 [ 0, 0 ] hold 130 [ 0, 0 ] shots [ '1.980', '2.150', '2.750', '4.610' ]
assets-src/social/r10/after/ice-him frames 290 [ 0, 0 ] hold 131 [ 0, 0 ] shots [ '1.979', '2.149', '2.760', '4.609' ]
errors: 0
```

## Not verified / risks

- Đây là đoạn tương tác V25, không phải chạy lại hành trình QA từ đầu. Chưa thử điện thoại thật, mọi góc, các mẫu cánh khác hoặc FPS GPU. Vẫn có tuyết và ánh sáng của cảnh khác đi ngang mặt.
- Vite cảnh báo chunk trên 900 kB ở cả hai bản. Lần dò đầu trong PowerShell bị lỗi wrapper `npx.ps1`, đã chạy bằng `npx.cmd`. Lượt dò mốc 1,87 s thấy `ECONNRESET` khi đóng proxy; hai lượt lấy bằng chứng điều hướng trang ra trước khi đóng, không lặp lại lỗi. Không đổi cấu hình build hay mạng.

## Requests to coordinator

Không cần đổi hợp đồng. Có thể chạy lại `node lanes/Q-social/v25.mjs after` sau build tích hợp.
