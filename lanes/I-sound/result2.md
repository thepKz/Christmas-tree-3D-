# Lane I-sound, vòng 2

Nhánh `lane/i-sound`, gốc `87edcf8`. Đã mở 4 ảnh R1 và hai bảng gồm 45 ảnh còn lại của `lanes/review`, gồm cảnh nhà, Santa, huy hiệu và tủ đồ. Không thêm texture vì lane này chỉ phát âm. Gió dùng lại sprite vòng 1 đã dựng với bản đồ astra-local `src/sound/spindrift.webp`. Không tải mẫu, không thêm phụ thuộc, không sửa cảnh hay hợp đồng chung.

## Done

Đối chiếu các lệnh emit trong `src/**/*.ts`, gồm cả tên chuyển tiếp qua hàm `sfx` của story. **11/11 tên có tiếng; 6 tên trước đây bị bỏ qua.**

| Tên sound:sfx | Nơi phát | Xử lý vòng 2 |
|---|---|---|
| step-snow | character/animation.ts:85, social/index.ts:192 | Mới. Luân phiên 3 mẫu tuyết, đổi sang gỗ khi trong nhà; gộp bước VFX và SFX, không cộng bước camera khi đang đi. |
| jump | character/index.ts:140 | Mới. Pizzicato Rê và luồng khí ngắn. |
| fire | village/doors.ts:133 | Mới. Tách tiếng lửa bật lúc vào cửa khỏi vòng lửa liên tục. |
| train | props/railway.ts:199 | Mới. Hai hồi còi hơi Rê và La, bánh gỗ gõ luân phiên. |
| santa | santa/visit.ts:153 | Mới. Ba âm “Hô” tổng hợp bằng nguồn giọng và cộng hưởng, kết thúc thấp dần. |
| firework | sky/fireworks.ts:235 | Mới. Tiếng nổ trầm, không khí và tàn pháo. Sky đã hẹn giờ bằng khoảng cách/343 sau khi pháo nở; không cộng trễ lần hai. |
| tick | story/index.ts:97, memories/lightbox.ts:221, social/index.ts:201, wardrobe/panel.ts:82 | Thêm nét celesta ngắn và chống lặp 65 ms. |
| paper | story/index.ts:97, memories/lightbox.ts:296 | Giữ tiếng mở giấy, cân mức. |
| page | story/index.ts:97 | Giữ lật trang, cân mức. |
| seal | story/index.ts:97 | Giữ tiếng vỡ sáp, tránh trùng với reveal. |
| sparkle | story/index.ts:97, social/index.ts:196, santa/visit.ts:154, wardrobe/index.ts:94 | Giữ luồng khí và chuỗi chuông, chỉnh mức. |

- `src/sound/foley.ts:84` và `src/sound/mixer.ts:94`: tổng hợp 5 bộ đệm mono 22.050 Hz theo nhu cầu, dùng lại trong cùng context. Lớp âm còn lại dùng sprite hiện có.
- `src/sound/index.ts:93` và `src/sound/performance.ts:67`: chuông nhỏ theo độ cao, vị trí và lực chạm khung; ưu tiên cao độ của trái châu khi nhận cả hai tín hiệu. `src/sound/performance.ts:201` phát nhịp đèn 120 BPM theo đồng hồ audio, không phát bù dồn nhịp.
- `src/sound/index.ts:121`, `src/sound/performance.ts:26` và `src/sound/mixer.ts:57`: cửa có chốt, bản lề và gỗ. Phòng trong nhà lọc nhạc 1.550 Hz, giảm gió, đặt nguồn lửa theo cha của `hearth-sparks`, dùng vị trí người đi và hướng camera. Một vòng lửa duy nhất, tắt khi phòng không có neo. Ra ngoài khôi phục hướng cabin theo framing. Khi mở cánh, 2 luồng khí xòe trái phải, gió tăng tốc và dịu lại lúc khép cánh. Không chặn xử lý VFX.
- `src/sound/performance.ts:97` và `src/sound/performance.ts:277`: chuông xe trượt bám vật thể “Chuyến xe qua trăng” trong props, từng cặp cách 180 ms; tiếng ôm F#–A–D bổ sung phần nền của social, không nhân đôi khi cùng nhận net và VFX. Lắng nghe nút HUD, không đọc nội dung chat. Dance và chat không có tên SFX riêng.
- `src/sound/performance.ts:235` và `src/sound/mixer.ts:34`: khi đọc thư nhạc giảm thêm khoảng 4 dB và nền còn 38%; video vẫn giảm 6 dB độc lập. Giữ compressor 20:1 và chặn đỉnh, master tier 0 là 0,72 thay vì 0,82. Giữ trạng thái mute/phòng khi giải mã muộn, gỡ listener và timer khi dispose.

## Evidence

Node v24.18.0. Các lệnh chạy từ gốc, mã thoát 0. Các test Node điều khiển bus thật của module trên EventTarget và mô hình audio ngoại tuyến; không phải E2E trình duyệt. `src/sound/sound.test.mjs:96` duyệt object đo ở tier 0/1/2: mỗi tier **0 draw calls, 0 tam giác**. Đuôi đầu ra:

```text
node --test src/sound/sound.test.mjs src/sky/sky.test.mjs src/village/doors.test.mjs src/vfx/movement.test.mjs
✔ 667x375: keep the ring in Blender geometry on phones and refresh when looking back (796.2403ms)
✔ GLB: spawn, exit, UV2, fireplace and mounted prints (44.9559ms)
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1844.6445

node src/sound/selftest.mjs
35 samples, 939501 bytes, 67s mono
dry medley tier 0: 144s, 1406 notes, max 15 voices, -16.8 LUFS, -0.1 dBTP
dry medley tier 1: 144s, 1544 notes, max 18 voices, -16.6 LUFS, -0.9 dBTP
dry medley tier 2: 144s, 1608 notes, max 18 voices, -16.6 LUFS, -0.2 dBTP
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CFyf18PW.js                   711.68 kB │ gzip: 275.28 kB

✓ built in 557ms
```

Đo tất cả 17 tệp JS ở `dist/assets` bằng tổng byte và tổng `gzipSync` từng tệp, so build `npx --no-install vite build` trước sửa với cuối: 1.745.341 → 1.751.374 byte (+6.033), gzip 547.195 → 549.521 (+2.326). MP3 vẫn 939.501 / 1.500.000 byte. `Get-FileHash public/sound/winter.mp3,dist/sound/winter.mp3` cùng SHA-256 `8F4DC4E99F386E511AF92C7872F046D4D67CD274809AE9C866F79599807A576D`.

### Mẫu nghe và phép đo

`node src/sound/cues.mjs` xuất 26 tệp `lanes/I-sound/cues/<tên>.wav`, tổng 4.510.824 byte **chỉ phục vụ review**, không đưa vào dist. Tier 1, seed 24122026. Mỗi tệp độc lập, không chuẩn hóa riêng, fade 80 ms ở cuối, tính cả đuôi và khoảng lặng. Peak là đỉnh mẫu, RMS tính chung hai kênh, mốc 32.768, không phải true peak. Đầu ra thực: `NodeOfflineContext 22050 Hz stereo PCM16`.

| Tên | Giây | Peak dBFS | RMS dBFS |
|---|---:|---:|---:|
| seal | 0.7 | -18.57 | -42.79 |
| paper | 1.2 | -19.95 | -40.35 |
| page | 0.83 | -20.03 | -41.81 |
| tick | 0.45 | -28.51 | -48.49 |
| tink | 1.94 | -21.05 | -37.32 |
| lights-on | 4.07 | -24.17 | -38.93 |
| sparkle | 2.42 | -19.50 | -38.74 |
| heart | 4.52 | -12.36 | -29.57 |
| heart-finale | 4.52 | -12.36 | -29.57 |
| tree-touch | 1.94 | -22.86 | -40.26 |
| ornament | 1.91 | -18.14 | -35.42 |
| step | 0.94 | -22.45 | -42.30 |
| step-snow | 0.78 | -22.45 | -42.71 |
| step-wood | 0.71 | -23.06 | -44.94 |
| jump | 0.93 | -24.38 | -40.90 |
| santa | 1.82 | -16.25 | -29.82 |
| firework | 2.04 | -17.96 | -39.51 |
| fire | 1.32 | -23.22 | -45.76 |
| door | 1.46 | -21.68 | -39.48 |
| train | 1.37 | -22.66 | -35.33 |
| wing | 1.18 | -17.79 | -36.94 |
| glide | 2.56 | -15.58 | -29.26 |
| hug | 2.68 | -21.39 | -37.60 |
| sleigh | 2.84 | -17.49 | -40.02 |
| night | 3 | -27.28 | -42.09 |
| hearth | 3 | -14.28 | -37.87 |

Đọc độc lập bằng Python `wave` + NumPy: cả 26 tệp khớp bảng đến 0,01 dB; RMS ba đoạn 220 ms từ 0,08/0,46/0,84 giây của Santa là -26,2/-26,2/-26,4 dBFS. Chênh năng lượng L/R của sleigh trước và sau mốc 1 giây đổi từ +11,2 sang -11,1 dB. Đây là hai cặp chuông với góc mẫu, không phải ghi hình đường bay. Hai tên heart và heart-finale cùng một cue theo thiết kế.

## Not verified / risks

- **Khác yêu cầu xác minh:** `node -p 'typeof OfflineAudioContext'` trả `undefined`; không có engine Web Audio Node cài sẵn. Không tải gói và không mở trình duyệt/dev server theo quy định. `src/sound/cues.mjs:48` dùng OfflineAudioContext nếu host có cung cấp; các WAV đã nộp chạy bằng `NodeOfflineContext` ở `src/sound/offline.mjs:77`, không phải bản render native. Bộ thay thế tính PCM trên đồ thị của player, nội suy, envelope, pan, convolution FFT qua NumPy và lọc cố định. Nó kiểm mức dưới vùng nén chứ không mô phỏng đặc tính compressor trình duyệt. Bảng không xác nhận đỉnh toàn bộ mix chạy đồng thời, playback trên loa thật hay độ trễ iOS.
- Test mô phỏng chuyển trạng thái lọc, mute và dispose. Cần nghe trực tiếp chuyển phòng, độ rõ của giọng tổng hợp, tiếng ôm cùng nền social, âm khi mở lại app và chi phí lần đầu tổng hợp trên máy yếu. Nguồn social/voice của lane Q không đi qua master lane I. Không thay đổi lane Q.

## Requests to coordinator

- Kiểm tra native trên thiết bị và nghe khi mở quà, chạm đồ treo, đi qua cửa, đến gần lò, nhận quà Santa, bật cánh, ôm và đọc thư. Nếu có host Node được duyệt cung cấp `globalThis.OfflineAudioContext`, chạy lại `node src/sound/cues.mjs` trong bản kiểm tra riêng để so sánh. Không cần tải thêm mẫu. Giữ tên neo lửa và xe trượt hoặc báo lane I nếu đổi.
