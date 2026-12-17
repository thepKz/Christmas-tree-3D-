# Lane I-sound result

## Done

- `src/sound/score.ts:49`: bản phối mới giọng Rê trưởng, 120 BPM, 72 ô nhịp 4/4 (144 giây). Mở bằng mô-típ F# A B A F#, tiếp đến Jingle Bells, Deck the Halls, chủ đề thư tự viết, Joy to the World, reprise và đoạn dẫn trở về đầu. Có piano thường và nỉ, celesta, glockenspiel, dây pizzicato và kéo vĩ, bass đi nốt, trống chổi, lục lạc. Phách lệch 298 ms, thay đổi lực và thời điểm đánh, luân phiên mẫu gõ, voicing theo tier. Không dùng MIDI, bản thu hay âm thanh tải ngoài.
- `src/sound/performance.ts:104`: đặt lịch theo `AudioContext.currentTime` mỗi 40 ms cho 150 ms kế tiếp. Không dừng đuôi âm tại điểm lặp. Thư chuyển ở đầu ô nhịp sang vòng dịu 16 giây. Đoạn kết nhắc hai âm đồ trang trí đã chạm ở hai phía, dâng dây rồi về chủ âm, trở lại Jingle Bells sau 2,2 giây. `story:phase` và `finale:heart` liên tiếp không nhân đôi đoạn kết.
- `src/sound/index.ts:5`: tải trước một sprite theo `ctx.base`, không chặn boot. Mở hoặc tiếp tục AudioContext trong thao tác chạm, bàn phím hoặc reveal. Xử lý ẩn/hiện, tắt tiếng có fade, video giảm riêng nhạc 6 dB và đóng đúng index mới phục hồi. `dispose()` hủy fetch, listener DOM, bộ đặt lịch và đóng context.
- `src/sound/performance.ts:35`: cao độ theo Hz và vị trí chạm. Tự phát seal, paper, lights-on ở reveal, giấy khi mở thư, tiếng bước trên tuyết theo dịch chuyển camera, chuông xa theo khoảng ngẫu nhiên. `sound:sfx` nhận `seal`, `paper`, `page`, `tink`, `lights-on`, `sparkle`, `tick`, `heart`/`heart-finale`, `step`.
- `src/sound/mixer.ts:25`: stereo, convolution dùng chung với xung tự sinh, compressor và đường cong chặn đỉnh sau compressor. `src/sound/mixer.ts:92`: hai lớp gió khác tốc độ, điều chỉnh âm lượng theo `uWind`; lửa qua `PannerNode` tại cabin, cập nhật listener theo camera. Tọa độ khớp `lane/d-environment` ở `91f2a4d` với x = 5,5 hoặc 8,6 tùy aspect, z = -21.
- `src/sound/render.py:169`: đã mở và xem ảnh astra-local. Lấy độ sáng của vân tuyết thành 8 dải điều biến theo thời gian. Bản đồ `src/sound/spindrift.webp` 128 x 8, 594 byte chỉ để dựng lại gió ngoại tuyến. Ảnh gốc nằm trong `assets-src/I-sound/` được gitignore. Lane này chỉ sở hữu âm thanh nên không thêm bản đồ vào cảnh hay `public/textures/`.
- `src/sound/render.py:190`: tái tạo `public/sound/winter.mp3` và `src/sound/samples.json` bằng Python, NumPy, SciPy, Pillow, FFmpeg. Không cần ảnh gốc khi đã có bản đồ. Không thêm phụ thuộc ứng dụng.

## Evidence

Nhánh `lane/i-sound`, gốc `9c69965`. Các lệnh dưới đây chạy từ thư mục dự án trên Node v24.18.0, FFmpeg 8.1.1.

```text
node tools/gen-image.mjs assets-src/I-sound/spindrift.png "Seamless tileable texture, top-down photoreal macro of fine wind-blown spindrift sweeping over dark blue-grey frozen lake ice on a winter night. Thin sinuous layers of powder and irregular broad luminous billows alternate with sheltered patches of bare ice, diagonal turbulent eddies with long feathered snow filaments, minute ice grains in crystal clear focus. Varied density, natural contrast between ivory snow and midnight ice. Flat even lighting, no shadows, no text, no horizon, no objects, no border." opaque 1024x1024
saved assets-src/I-sound/spindrift.png 3776417 bytes

python -X utf8 src/sound/render.py
35 samples, 67.00s mono, 939501 bytes

ffprobe -v error -show_entries stream=codec_name,sample_rate,channels,duration,bit_rate -of default=nw=1 public/sound/winter.mp3
codec_name=mp3
sample_rate=32000
channels=1
duration=67.000000
bit_rate=112000
```

`src/sound/selftest.mjs:28`: đo đỉnh từng vùng bằng ffprobe `astats` theo khung 10 ms, dựng lại hai kênh từ PCM đã giải mã, cùng score, gate, pan và mức nhạc; đo `ebur128=peak=true` bằng FFmpeg. 67 giây là tổng các mẫu trong sprite, không phải thời lượng liên khúc. Mức dưới đây là nhạc khô trước hiệu ứng, không phải thu từ thiết bị. Lần đầu đo tier 1 là -23,5 LUFS; đã cân lại mức, độ ngân và bộ gõ. Đã xử lý ô im lặng `-inf` của ffprobe. Lần chạy cuối trả 0:

```text
node src/sound/selftest.mjs
felt55: 2.35s -2.60 dBFS
piano62: 2.175s -2.59 dBFS
felt62: 2.175s -2.60 dBFS
piano69: 2s -2.59 dBFS
felt69: 2s -2.60 dBFS
piano76: 1.825s -2.61 dBFS
felt76: 1.825s -2.61 dBFS
bass38: 1.1s -2.60 dBFS
bass45: 1.1s -2.61 dBFS
pizz57: 0.72s -2.65 dBFS
pizz64: 0.72s -2.59 dBFS
pizz71: 0.72s -2.56 dBFS
strings60: 3.35s -2.59 dBFS
strings67: 3.35s -2.61 dBFS
celesta: 1.72s -2.65 dBFS
glock: 1.93s -2.61 dBFS
glass: 1.62s -2.63 dBFS
church: 5.4s -2.60 dBFS
sleigh0: 0.44s -2.60 dBFS
brush0: 0.48s -2.51 dBFS
step0: 0.47s -2.63 dBFS
sleigh1: 0.44s -2.61 dBFS
brush1: 0.48s -2.81 dBFS
step1: 0.47s -2.61 dBFS
sleigh2: 0.44s -2.78 dBFS
brush2: 0.48s -2.95 dBFS
step2: 0.47s -2.55 dBFS
kick: 0.36s -2.60 dBFS
seal: 0.19s -2.63 dBFS
paper: 0.84s -2.61 dBFS
page: 0.39s -2.60 dBFS
tick: 0.07s -2.60 dBFS
air: 0.77s -2.52 dBFS
wind: 13.75s -2.61 dBFS
fire: 7.93s -2.60 dBFS
35 samples, 939501 bytes, 67s mono
dry medley tier 0: 144s, 1406 notes, max 15 voices, -16.8 LUFS, -0.1 dBTP
dry medley tier 1: 144s, 1544 notes, max 18 voices, -16.6 LUFS, -0.9 dBTP
dry medley tier 2: 144s, 1608 notes, max 18 voices, -16.6 LUFS, -0.2 dBTP
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP
```

Đo thêm bằng `node --input-type=module -` với harness tạm: gọi `createSound` thật với Three.js, giả lập AudioContext và timer 40 ms. Duyệt `object.traverse()` đếm geometry; so từng thời điểm và tên mẫu nhạc cách nhau 144 giây qua 10 vòng. Kiểm tra mở khóa, tắt tiếng, hạ nhạc video và đóng nhầm index, tần số chạm, SFX, chân, thư, chống phát finale hai lần, hiển thị lại và dispose. Đây là kiểm tra lịch và lệnh điều khiển, không phải phát thử trên loa.

```text
tier 0: 0 calls 0 tris, IR 1.3s, 10 loops 14060 notes, bus + visibility + dispose OK (mock AudioContext)
tier 1: 0 calls 0 tris, IR 1.55s, 10 loops 15440 notes, bus + visibility + dispose OK (mock AudioContext)
tier 2: 0 calls 0 tris, IR 1.78s, 10 loops 16080 notes, bus + visibility + dispose OK (mock AudioContext)
```

`npm run typecheck` và `npx vite build` cùng trả 0. Đuôi đầu ra đã bỏ mã màu:

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
✓ 26 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-6Kxp8DJy.css    0.87 kB │ gzip:   0.51 kB
dist/assets/index-CYEz8tcJ.js   970.28 kB │ gzip: 280.03 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 163ms
```

JS so với build stub: 958.452 lên 970.286 byte, tăng 11.834 byte; gzip theo Vite từ 274,63 lên 280,03 kB, tăng 5,40 kB. Cảnh báo 900 kB đã có từ bản gốc. MP3 ngoài JS 939.501 byte, dưới giới hạn 1.500.000. `Get-FileHash public/sound/winter.mp3` và `Get-FileHash dist/sound/winter.mp3` cùng SHA-256 `8F4DC4E99F386E511AF92C7872F046D4D67CD274809AE9C866F79599807A576D`.

## Not verified / risks

- Không mở trình duyệt hoặc dev server theo `lanes/coord.md`. Chưa nghe trên loa thật, đo đầu ra có reverb/limiter, xác minh độ trễ mở khóa Safari, mức FPS hoặc hao pin. Node không có `OfflineAudioContext`. Bộ đệm mono giải mã 48 kHz ước khoảng 12,27 MiB, chưa tính xung và bộ nhớ trình duyệt.
- Nếu mạng chậm, phát nhạc khi giải mã xong theo pha mới nhất; hiệu ứng ngắn được yêu cầu trước lúc sẵn sàng có thể không nghe thấy. Nếu tải lỗi, thao tác kế tiếp sẽ thử lại. API `ctx.on` không trả hàm gỡ đăng ký; sau dispose callback không còn player để phát.

## Requests to coordinator

- Khi tích hợp, bỏ đường âm thanh riêng `src/story/audio.ts` của G. Nối nút mute với `ctx.emit('sound:mute', { muted })`, cả trạng thái ban đầu trước reveal. Phát `sound:sfx` cho tick, lật trang hoặc sparkle ở đúng thao tác; tránh tự phát lặp hiệu ứng reveal/thư/tim. Nếu vị trí cabin thay đổi, đồng bộ với `src/sound/performance.ts`.
- Kiểm tra trên Safari iOS và desktop: mở quà, chạm hai trái châu, nghe video rồi đóng, mở thư, kết thúc, chơi lại, tắt tiếng và chuyển ứng dụng. Kiểm tra điểm nối 2:24, hướng lò sưởi khi xoay và mức nhạc sau limiter.
