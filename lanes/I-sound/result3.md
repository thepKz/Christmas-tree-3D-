# Lane I-sound, vòng 3

Nhánh `lane/i-sound`, gốc `a80ebbc`. Chỉ đổi `src/sound/` và bằng chứng trong `lanes/I-sound/`. Không tải mẫu, không thêm gói, không đổi hợp đồng chung hoặc thêm tài nguyên vào bản phát hành. Lane I không dựng bề mặt. Giữ lớp gió từ bản đồ tuyết astra-local vòng 1, không cần ảnh mới.

## Done

- **M, tốp ca nhà thờ.** `src/sound/performance.ts:117`, `score.ts:81`, `foley.ts:82`, `mixer.ts:150`. Nhận `carol` cùng `position`. Vào phách kế tiếp, hát 8 phách bám giai điệu và hợp âm của bản phối. Giọng tổng hợp có hơi, rung nhẹ, lệch thời điểm và cao độ giữa các bè. Tier 0 dùng hai bè, tier 1 và 2 dùng ba bè. Chung một bộ đệm mono và một PannerNode riêng; lọc nhắc trùng, tắt dần khi vào nhà, mở phim hoặc rời explore. Đây là câu đáp khi đến gần, không phải vòng hát mãi.
- **Y, ông già Noel.** `src/sound/index.ts:146`, `index.ts:198`, `index.ts:208`, `performance.ts:202`. Lời chào có tiếng cười, ba dòng có ba cao độ ngắn. Nhận quà không đánh thêm âm chuyển dòng. Khi túi xuất hiện, hai luồng khí bay về phía phải và khép bằng tiếng giấy. `inventory:add` của `santa-moonlight` là dự phòng, vẫn giữ `sparkle` khi quà tới. `performance.ts:238` xử lý `sleigh-bells`: chuông bước lên xe, gió đón cú nhấc, cặp chuông dồn rồi nhỏ dần. Nhận sự kiện có thể hủy để Y không gọi thêm `sleigh`. Giữ đường phát xe qua trăng.
- **N, sao băng và cực quang.** `performance.ts:222`, `performance.ts:305`, `performance.ts:393`. Bắt đầu đúng một chuỗi glock và hơi gió theo phía của `Chòm sao` khi `meteor` sáng, không nhầm chòm tim. Giữ `sparkle` riêng khi chạm lấy điều ước. Không tạo đồng hồ mới. `sound.test.mjs:371` nối module sound với `createSky` thật và đọc trực tiếp uniform `beatAt` của `Lụa cực quang` trên cả ba tier.
- **K, cảnh đôi.** `performance.ts:135`, `performance.ts:275`, `performance.ts:396`, `index.ts:185`. Dây dâng 0,6 s theo hợp âm trên kênh nhạc. Ôm giữ ba nốt chuông; khiêu vũ thêm piano nỉ đổi phía. Gộp net, VFX và `social:pair` đang hoạt động. Với Q chưa phát trạng thái đôi, dùng đúng dấu hiệu K dùng cho khiêu vũ: hai nhân vật đối diện cách 0,68 m và có nút dừng. Không phát từ lời mời.
- **F, máy chiếu.** `index.ts:119`, `mixer.ts:157`, `foley.ts:95`. Chỉ khung `attic-cinema` và video trong `.memories-view[data-projecting]`. Khi `playing` mới giảm nhạc 6 dB và chạy vòng cơ khí 18 nhịp/giây, chốt kép và mô-tơ. Không nhân vòng khi phát lại sự kiện. Dừng có fade và trả nhạc khi đệm, tua, tạm dừng, hết, lỗi, đóng đúng index hoặc ra khỏi phòng. Nhớ trạng thái nếu giải mã nhạc xong muộn. Video thường trên cây giữ logic cũ. Không đọc đường dẫn cá nhân hoặc gắn cứng tên v1.mp4.

## Evidence

### Ảnh đã mở

Đã mở bằng Pillow cả 68 tệp ảnh ở `lanes/review/` của `a80ebbc` trong ba bảng 24, 24, 20 ảnh. Xem lớn riêng `r14-santa-talk-667.jpg` (nút Tiếp dưới phải), `r7-santa-667.jpg` (xe và Santa bên trái), `r11-l5-rooms.jpg` (nhà thờ, áp mái có cửa kính trăng), `r9-m-village-667.webp` (quảng trường, phố, hồ và cửa nhà). Trong các bảng còn có `r5-q-social.jpg`, `r8-social-arc-667.jpg` và `r6-explore-667.jpg`. Mở thêm từ `main` ở `5c7e06b`: `r15-f3-attic.jpg` (màn cuộn bên phải đàn, ảnh treo phía trên) và `r16-door-chip-667.jpg` (lời mời vào nhà phía dưới). Đây là ảnh review có sẵn để đối chiếu cảnh, không phải ảnh tự chụp hoặc bằng chứng nghe được âm thanh.

### Đối chiếu nguồn phát

```text
foreach ($branch in 'main','lane/m-village','lane/f-memories','lane/k-character') {
  git grep -nE 'sound:sfx|sound:beat|\bcarol\b' $branch -- 'src/*.ts' ':!src/sound'
}
rg -n 'carol|choir|sound:sfx' ../M-village/src/village -g '*.ts'
```

- Main `5c7e06b`, F `39aa099`, K `4775712`. M `37e1c84` chưa có emitter trong commit lúc kiểm; bản làm việc M ở `src/village/people.ts:77` phát `{name:'carol',position:choir.clone()}` khi vào dưới 8 m, đặt lại sau 11 m. Neo `villagerMotion.ts:7` là (-1,58; 1,45; -30,64). Đã đọc cả nhánh Y `fcd535b` và N `dbb5ab4`. Không merge các nhánh vào I.
- Test quét trực tiếp trên checkout I, gồm hàm chuyển tiếp story và CustomEvent: `fire, firework, jump, page, paper, santa, seal, sleigh, sleigh-bells, sparkle, step-snow, tick, train`. Cả 13 tên đều phát trên cả ba tier. Test riêng cho payload M, nút và túi Y, trạng thái F, chuyển cảnh K. F và K không có tên SFX mới dành riêng cho máy chiếu hay camera.

### Kết quả chạy từ gốc dự án, Node v24.18.0

```text
node --test --test-timeout=7000 src/sound/sound.test.mjs
✔ tier 2: sound clock drives real aurora, one meteor shimmer (10.3306ms)
ℹ 15 beats / 7.2 s, aurora 0.12 to 7.12, meteor air at 4.79
ℹ tests 13
ℹ suites 0
ℹ pass 13
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 878.2838

node src/sound/selftest.mjs
35 samples, 939501 bytes, 67s mono
dry medley tier 0: 144s, 1406 notes, max 15 voices, -16.8 LUFS, -0.1 dBTP
dry medley tier 1: 144s, 1544 notes, max 18 voices, -16.6 LUFS, -0.9 dBTP
dry medley tier 2: 144s, 1608 notes, max 18 voices, -16.6 LUFS, -0.2 dBTP
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

$env:NODE_PATH=(Resolve-Path ../../christmas-tree/node_modules).Path
node --test
ℹ tests 165
ℹ suites 0
ℹ pass 165
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9817.7212
test exit 0

$env:NODE_PATH=$null
npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BrkU30Bs.js                   757.39 kB │ gzip: 290.63 kB

✓ built in 852ms
build exit 0
```

Lượt đầu `node --test` đạt 155, lỗi nạp `tools/vrm/codec.mjs` do thiếu `sharp`. Lượt cuối dùng `NODE_PATH` riêng cho test, đọc bản 0.35.6 có sẵn ở checkout chính, đúng lockfile. Không cài đặt hay sửa node_modules. Đã sửa kỳ vọng cũ của test ôm để kiểm cả chuông lẫn dây, dùng mesh xe thật dạng BoxGeometry thay Object3D trong fixture sky để N dùng đúng lịch và đo theo birth thay vì so biên số thực.

Ba tier đều 0 draw call, 0 tam giác cho I (duyệt cây đối tượng trong test). 17 tệp JS trong `dist/assets`, tổng byte và tổng `gzipSync` từng tệp, trước sửa `npx --no-install vite build` so với sau: 1.812.578 → 1.817.674 (+5.096), gzip 575.303 → 577.289 (+1.986). `dist/sound` chỉ có `winter.mp3` 939.501 byte, SHA-256 trùng nguồn `8F4DC4E99F386E511AF92C7872F046D4D67CD274809AE9C866F79599807A576D`.

### Mẫu nghe

`node src/sound/cues.mjs santa carol dialogue gift sleigh-bells shooting-star hug dance projector`. Đầu ra `NodeOfflineContext 22050 Hz stereo PCM16`. 9 tệp ở `lanes/I-sound/cues/`, tổng 2.150.716 byte, không ở dist. Tier 1, seed 24122026, fade 80 ms cuối, không chuẩn hóa từng tệp. Các mẫu carol, hug, dance, shooting-star có nền explore nhưng không chạy bộ hẹn giờ nhạc. Giữ nguyên 24 mẫu khác ở vòng trước.

| WAV | Giây | Peak dBFS | RMS dBFS |
|---|---:|---:|---:|
| santa | 1.82 | -16.25 | -29.73 |
| hug | 2.68 | -16.60 | -31.45 |
| carol | 4.82 | -15.95 | -29.80 |
| dialogue | 0.68 | -27.63 | -42.28 |
| gift | 1.53 | -21.90 | -41.43 |
| sleigh-bells | 3.72 | -16.55 | -38.82 |
| shooting-star | 3.25 | -24.27 | -39.65 |
| dance | 2.88 | -16.07 | -30.28 |
| projector | 3 | -26.50 | -48.12 |

Đọc lại bằng Python wave và NumPy, PCM16 chia 32.768, đo đỉnh và RMS chung hai kênh. Cả 9 khớp bảng đến 0,01 dB. Tốp ca đặt bên trái cách khoảng 2,51 m trong mẫu: RMS trái -27,69 và phải -34,06 dBFS. Quà chuyển từ +2,6 dB chênh trái trừ phải ở 0 đến 0,34 s sang -3,7 dB ở 0,65 đến 1,07 s. Chênh mẫu ngay điểm nối máy chiếu tại 1 và 2 s bằng 0 trên cả hai kênh.

## Not verified / risks

- `node -p "typeof OfflineAudioContext"` trả `undefined`. Dùng bộ dựng Node có sẵn, không phải Web Audio native. Bộ này tính đồ thị offline với kiểm ngưỡng trước compressor; không mô phỏng nén động của trình duyệt. Peak mẫu không phải true peak của toàn cảnh. Chưa đo loa điện thoại, độ trễ hay FPS thực.
- Không mở browser/dev server theo quy định lane. Test dùng bus, DOM và đồng hồ mô phỏng, sky thật với texture giả. Chưa kiểm bản merge chung. Hành vi phụ thuộc tên khung, selector giao diện và dấu hiệu tư thế K khi Q không phát `social:pair`.

## Requests to coordinator

Nghe trên thiết bị sau khi ghép: đi qua ngưỡng 8 m gần tốp ca, nhận quà và đợi xe bay, chạm sao, ôm rồi khiêu vũ, phát và dừng video trên gác. Kiểm tra máy chiếu tắt khi video đệm hoặc đóng, nhạc hồi đúng mức, không nhân tiếng chuông. Không cần duyệt mẫu ngoài.
