# Lane I-sound, vòng 4

## Done

Nền `5ad5ae8`, nhánh `lane/i-sound`. Chỉ sửa âm thanh, test và báo cáo. Không đổi hợp đồng bus, UI, mô hình hay camera.

- `src/sound/finale.ts:5`, `src/sound/score.ts:36`, `src/sound/performance.ts:304`: bản phối riêng cho phim 54 giây và bản giảm chuyển động 14 giây. Tái dùng voicing Rê trưởng và mô-típ của bản chính. Piano nỉ nhường cho dây và piano sáng khi tim hiện và lúc viết lời chúc. Hai nốt đồ trang trí đã chạm trở lại từ hai phía. Không còn nhảy về Jingle Bells sau 2,2 giây.
- `src/sound/index.ts:128`, `src/sound/performance.ts:313`: chốt mốc `uTime`, lên lịch trước 150 ms mỗi 40 ms trên đồng hồ âm thanh. Không phát bù cả đoạn đã qua khi giải mã trễ. Lần phát cũ giảm về 0 khi bỏ qua, phát lại hay rời cảnh. Về làng nối lại nhạc chính từ ô nhịp 4.
- `src/sound/moments.ts:40`, `src/sound/foley.ts:107`: nhịp bốn vó tổng hợp, dùng lại một buffer. Chuông luân phiên ba mẫu có khoảng nghỉ. Gió thay đổi theo lúc nhấc xe, cao độ camera và lúc về bến. Cảnh cận ghế giảm tiếng vó và chuông.
- `src/sound/index.ts:199`, `src/sound/moments.ts:73`: loại cánh lấy từ mesh đang gắn, không đoán theo màu. Băng ngọc có tiếng kính, Lông vũ có hai lần xào xạc lệch bên, Dải sáng lướt trên nền dây. Hạ mái có tuyết nén, tiếng gỗ và tuyết rơi nhẹ.
- `src/sound/index.ts:252`, `src/sound/moments.ts:100`: theo dõi hoạt động đã bắt đầu, không phát khi đang mời. Cõng dùng quãng đường của người chơi, kể cả khi người được cõng không có vận tốc riêng. Không phát đè bước đi thông thường. Trao quà thay tiếng sparkle chung bằng câu năm nốt, khác tiếng quà Santa vào túi.
- `src/sound/index.ts:7`, `src/sound/mixer.ts:26`: giữ một master, limiter và trần cũ. Đọc mute theo phòng, nhận thêm `volume` số 0..1 nếu đã có, không ghi lại dữ liệu phòng. `src/story/visit.ts:11` hiện chỉ lưu `muted`, không có thanh âm lượng. Hệ số nền khi đi xe 0,78, bay 0,84, cõng 0,91, quà/hôn 0,69, ngắm sao 0,38. Tách khỏi giảm 6 dB của video. Nền phục hồi độc lập khi rời tương tác.

## Evidence

### Ảnh thực sự đã mở

Đã mở riêng bốn ảnh JPEG trong `lanes/review/` và xem 80 ảnh còn lại dưới dạng bảng thu nhỏ. Đây là ảnh đầu vào của điều phối viên, không phải ảnh chụp sau sửa và không chứng minh âm thanh phát ra loa.

| Ảnh | Quan sát dùng cho âm thanh |
| --- | --- |
| `r22-n7-finale.jpg` | Tim ghép từng sao trên cây, chuyển sang cận hai người, xe cắt ngang trăng, nét vàng chạy dưới trăng, thẻ “Xem lại” và “Ở lại làng”. Góc trái có nút loa tắt. |
| `r22-y4-sleigh.jpg` | Cận hai ghế, thấy cả đoàn tuần lộc khi qua cây và mái làng, lướt qua hồ và trăng rồi về. Nút “Xuống xe” tồn tại cả lúc cận ghế. |
| `r22-x4-q9.jpg` | Cánh xanh trên mái, cánh vàng ở sân, tư thế cõng, bảng “Cùng nhau” có Trao quà, Ngắm sao, Hôn má. |
| `r22-ingame-667.jpg` | Sân có xe và Santa bên trái ngay khi người chơi đứng yên. Không dùng riêng sự tồn tại của xe để bật tiếng hành trình. |

### Mốc theo tín hiệu thực trong mã

| Cảnh | Mốc giây, tính từ đầu cảnh | Tín hiệu và đáp ứng |
| --- | --- | --- |
| N7 mở / xem lại | 0 | `src/sky/finale.ts:34` phát `sound:cue {name:'finale'}` cả khi xem lại. Gộp `story:phase`, `finale:heart` và sparkle mở phim, không nhân ba nhạc. |
| Tim sao | 8,20 tới 12,40 | `src/sky/finale.ts:10`, `src/sky/stars.ts:54`: 4,2 s đánh sáng sao. Kính vọng ở 8,20 và 8,52 nếu đã chạm hai món. Glock đầu và cuối nét. |
| Cận đôi / pháo / xe qua trăng | 15 tới 22,50 / 22,80 / 30,30 | `src/sky/stage.ts:60`, `src/sky/finale.ts:8`: giảm về piano nỉ, chuyển pizzicato dưới pháo, thưa nốt trước lời chúc. Giữ cue pháo và chuông xe trên trời. |
| Lời dưới trăng | 34 / 35,50 tới 40,10 | `src/sky/closing.ts:28`: gió đón nét, tám nốt đi trái sang phải trong 4,6 s, về Rê khi viết xong. |
| Thẻ kết | 51 tới 54 / 54,024 / 54,39 / 54,97 | Lấp lánh lúc nền mờ, sau đó celesta và hai chuông nhỏ. Bỏ qua theo thẻ `.noel-card` hết `inert`, kể cả Escape. Không lặp khi đứng ở thẻ. |
| Giảm chuyển động | 0 / 5 / 9 / 14 | Ba khung của `src/sky/finale.ts` có bản phối ngắn; chuông cuối ở 14,39 và 14,97. |
| Y4 | Lên xe tới 76 hoặc xuống sớm | `src/santa/visit.ts:174` mở `.noel-ride` trước `sleigh-bells`; theo cả `net:send` action `sleigh` của chủ chuyến. Không nhận lời thì vẫn dùng tiếng Santa cất cánh cũ. Cụm vó đầu ở 0,21 / 0,374 / 0,569 / 0,694, chu kỳ 0,99 s. |
| X4 | `wings:open` tới `wings:close` | `src/wardrobe/flight.ts:59` gửi character, không gửi loại cánh. Đã kiểm tên node `ice`, `gold`, `silk` trong ba GLB và tiền tố `wardrobe:`. Chỉ thêm tiếng mái khi `anim === 'land'` và chân cao hơn nền trên 2 m. |
| Q9 cõng | Mỗi π/4,6 m | `src/social/motion.ts:182`: nửa chu kỳ chân, trái phải luân phiên. Đứng yên im, bỏ nhảy vị trí xa. |
| Q9 trao quà | 2,50 / 2,84 / 3,56 | `src/social/keepsake.ts:72` mở nắp, `src/social/index.ts:213` phát `sparkle`, nốt cuối khi nắp mở hết ở chế độ thường. |
| Q9 ngắm sao / hôn má | 0,86 / 1,80 | Hạ nền ngay khi nằm, tiếng gió và dây sát mốc sao 0,90 ở `src/social/keepsake.ts:113`. Chuông đôi khi chạm má gần đỉnh 1,85 ở `src/social/motion.ts:227`. |

### Mẫu nghe và đo âm lượng

`node src/sound/cues.mjs --round4` tạo lại 12 WAV trong `assets-src/I-sound/round4/` (9.226.248 byte, gitignored, không mang vào dist). Chạy hai lần cho cùng bảng. `src/sound/offline.mjs` chỉ giữ đoạn PCM tương ứng từng tiếng ngắn thay vì cấp 57 giây cho mỗi nguồn. `src/sound/cues.mjs:121` dùng FFmpeg `ebur128=peak=true:framelog=verbose`. Tier 1, seed 24122026, stereo PCM16 22.050 Hz, fade 80 ms cuối, không chuẩn hóa. Finale gồm bản phối, nền và 3 s thẻ kết, không trộn pháo từ sky hay nốt đã chạm. Các mẫu khác giữ nền môi trường, tách nhạc chính để đo hiệu ứng; cắt khoảng chờ trước quà, hôn và sao. Không phải độ lớn tổng của phiên chơi.

| Mẫu | s | Peak dBFS | RMS dBFS | LUFS-I | dBTP |
| --- | ---: | ---: | ---: | ---: | ---: |
| finale | 57 | -5.45 | -24.17 | -21.7 | -5.4 |
| finale-reduced | 17 | -6.68 | -25.21 | -22.5 | -6.7 |
| ride | 9 | -14.87 | -30.00 | -27.6 | -14.7 |
| wing-ice | 1.8 | -15.62 | -29.95 | -27.1 | -15.6 |
| wing-gold | 1.8 | -15.41 | -30.71 | -27.8 | -15.2 |
| wing-silk | 1.8 | -16.15 | -29.62 | -26.7 | -16.2 |
| glide-wind | 3.2 | -15.17 | -29.00 | -26.6 | -15.2 |
| roof | 1.2 | -19.51 | -37.61 | -34.1 | -19.5 |
| carry | 3.4 | -18.01 | -34.71 | -30.1 | -18 |
| gift-box | 2.8 | -17.97 | -34.59 | -31.5 | -17.7 |
| stars | 3.5 | -23.66 | -39.04 | -36.1 | -23.7 |
| kiss | 2.1 | -20.67 | -34.92 | -32.8 | -20.6 |

Đo riêng trên cùng tệp finale, theo thứ tự bắt đầu, kết thúc, LUFS-I, dBTP:

```text
heart 8.2 12.4 -20.5 -5.6
couple 15 22.5 -23.4 -8.8
moon 35.5 40.1 -20.6 -5.4
card 54 57 -30.1 -13.2
```

### Lệnh và kết quả

Chạy tại gốc worktree, Node v24.18.0. Test 667×375 trong `src/sound/sound.test.mjs:372` dùng `createSky`, `createSound`, camera Three với aspect 667/375, canvas EventTarget, texture giả và `NodeOfflineContext`. Chạy đồng hồ 40 ms/bước, bắt `console.warn` và `console.error`, so mốc glock, nốt hồi tưởng, beat, xử lý xem lại và bỏ qua. Đây là test tích hợp Node, không phải kiểm tra trình duyệt.

```text
node --test --test-timeout=10000 src/sound/sound.test.mjs
✔ 667x375: real N7 sky through closing card, reduced=false (31.7898ms)
ℹ 54s + 2s: 287 voices, 108 beats, glock 8.2,12.4,35.5,40.1,51,54.39,54.97, 0 warnings/errors
✔ 667x375: real N7 sky through closing card, reduced=true (8.0628ms)
ℹ 14s + 2s: 75 voices, 28 beats, glock 0,4.2,9,11,14.39,14.97, 0 warnings/errors
✔ N7 skip, replay and late decode follow scene time, leaving restores the theme (4.6475ms)
✔ Y4: riding host, joining guest, four hooves, wind and no stranded duck (7.5616ms)
ℹ 76s: 308 hoof impacts sharing one buffer, 77 bell strikes
✔ X4: mounted wings, wind rates, roof contact only when landed (7.3251ms)
✔ Q9: live duet classes and pose, step by distance, gift sparkle only once, kiss and hush (5.8801ms)
✔ room volume is read before first gesture and survives mute, duck and replay (5.1807ms)
ℹ tests 20
ℹ suites 0
ℹ pass 20
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 723.1365

node src/sound/selftest.mjs
35 samples, 939501 bytes, 67s mono
dry medley tier 0: 144s, 1406 notes, max 15 voices, -16.8 LUFS, -0.1 dBTP
dry medley tier 1: 144s, 1544 notes, max 18 voices, -16.6 LUFS, -0.9 dBTP
dry medley tier 2: 144s, 1608 notes, max 18 voices, -16.6 LUFS, -0.2 dBTP
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP

$env:NODE_PATH=(Resolve-Path ../../christmas-tree/node_modules).Path
node --test
ℹ tests 260
ℹ suites 0
ℹ pass 260
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 18534.4503
test exit 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DujEoZAz.js                   831.93 kB │ gzip: 318.27 kB

✓ built in 640ms
build exit 0
```

`require.resolve('sharp')` thiếu ở worktree. Dùng `NODE_PATH` chỉ cho lần test toàn dự án để đọc bản 0.35.6 có sẵn trong checkout chính, không sửa node_modules. Typecheck và build chạy ở shell mới. Trong lúc phát triển, đã thay kỳ vọng 18 nguồn của đoạn mở cũ bằng kiểm tra nhạc cụ và mốc phim mới. Test decode đã chỉnh điểm lấy mẫu để không đếm nhầm nốt sát biên cửa sổ 150 ms; kiểm nhạc quay lại ngay lúc chuyển pha thay vì trong khoảng nghỉ.

Test duyệt cây âm thanh từng tier 0/1/2: đều 0 draw call, 0 tam giác. Trước sửa `npx --no-install vite build` và sau sửa `npx vite build`, tổng 24 JS `dist/assets` theo byte và cộng từng `zlib.gzipSync`: 1.921.122 → 1.929.263 (+8.141), gzip 618.843 → 622.205 (+3.362). Chỉ `winter.mp3` 939.501 byte, SHA-256 nguồn và dist đều `8F4DC4E99F386E511AF92C7872F046D4D67CD274809AE9C866F79599807A576D`. Dùng ngân hàng tổng hợp có sẵn và vó tự tạo. Không tải mẫu, không cần DOWNLOADS.md hay texture mới.

## Not verified / risks

- Theo `lanes/coord.md` mục 9 không chạy browser hay dev server. Node không có `OfflineAudioContext` native; bộ dựng kiểm ngưỡng trước nén, không mô phỏng compressor trình duyệt. Chưa nghe trên loa máy thật, đo độ trễ Bluetooth, FPS, kiểm DOM thật hoặc chạy hai máy nối mạng. Số tiếng là tổng đã lập lịch, không phải số tiếng đồng thời.
- `social:pair` hiện chỉ được Q phát cho ôm. Bốn hoạt động mới dựa vào trạng thái `.qs-duet`, `.qs-gift`, `.qs-ride`, tư thế nằm và sự kiện `sparkle`. Khách đi xe dựa vào dialog `.noel-ride` mở/đóng, nhịp tính từ lúc khách lên xe. Thay đổi HUD, tên mesh hay ngưỡng mái cần kiểm lại. Test dùng trạng thái mô phỏng cho các phần này.

## Requests to coordinator

Nghe trên trình duyệt 667×375 sau ghép: chạm hai món rồi xem phim, bỏ qua bằng Escape, xem lại, đổi mute và về làng. Thử xuống xe sớm ở cả hai vai, đáp mái và đáp sân, dừng cõng rồi đổi nhanh sang ngắm sao và hôn má. Kiểm trên loa nhỏ xem tiếng tuyết và tiếng hôn có bị nhạc che, và console không có lỗi Web Audio.
