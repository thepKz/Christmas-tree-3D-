# F-memories, vòng 3: phòng áp mái 06

## Done

Nhánh `lane/f-memories`, nền `5fd9fbb`. Cấu hình thực có **5 ảnh và 1 phim**, không phải 6 ảnh và 1 phim. Không tự đưa `m4.jpg` vào album: mục thứ tư là video. Không sửa GLB, cấu hình quà, sound, story, village hay dependency khai báo.

- `src/memories/index.ts:80`, `attic.ts:19`: nhận `world:enter` sau khi village đặt phòng vào scene. Chỉ gắn nếu có điểm treo của `interior_06`. Tính độ võng theo đoạn dây trong `tools/blender/village/winter_rooms.py:416`, dùng hệ trục phòng kể cả khi nhà bị xoay. Chia tối đa 5 / 6 / 6 / 7 ảnh lên bốn dây. Đã dịch các kẹp trên piano để lộ hai cặp nến sau khi soi ảnh đầu.
- `src/memories/prints.ts:257`, `attic.ts:33`: dùng lại texture ảnh sRGB của cây, làm giấy cong, chữ, kẹp gỗ lò xo, nơ nhung gắn sao và ánh ấm. Lắc quanh móc bằng `uTime`, `uWind`, tôn trọng giảm chuyển động. Dùng chung batch. Không tải lại bộ ảnh cho dây treo. Giấy phòng, trang trí màn chiếu chỉ tạo khi vào; khi rời thì tháo cả vùng bấm phụ trên 5 khung tĩnh. Lượt tải thumbnail cây ban đầu và ảnh trang trí sẵn của village vẫn thuộc luồng cũ.
- `src/memories/lightbox.ts:108`, `lightbox.ts:328`: chiếu bốn góc đúng khung vừa chạm, dùng chuyển động FLIP, ngày/nơi/chú thích, vuốt và phím mũi tên. Bỏ qua tệp ảnh không tải được, giữ index gốc cho bus. Tách phim khỏi vòng vuốt trong phòng. Không kích hoạt `tree:touch` trong nhà, không mở nhầm cây sau tường.
- `src/memories/projector.ts:83`, `lightbox.ts:178`, `memories.css:201`: màn cuộn, núm đồng tiện, đầu đá đỏ, gá bắt vít, viền da ép nhũ, vòng kéo. Chạm màn mới phát video đầu tiên từ cấu hình, một decoder, `playsInline`, mở tiếng trừ khi người xem tắt âm. Không kéo giãn khi poster ngang chuyển sang phim vuông. Dialog trong suốt giữ nút âm thanh và đóng, không che màn chiếu. Dừng khi chạm nền, đóng, hết phim, chuyển tab, lỗi hoặc rời phòng. `memory:open` và `memory:close` cùng index để mixer hạ nhạc 6 dB rồi trả về. Không thêm đường đèn ngoài làng (tùy chọn).

## Evidence

### Ảnh đã xem

Đã mở 60 ảnh `lanes/review/` theo ba bảng, mở riêng [r11-l5-rooms.jpg](../review/r11-l5-rooms.jpg) để đối chiếu đèn, đàn, sofa, mặt trăng. Đã xem [rooms.webp](../V-qa/shots/r3/rooms.webp) và [story.webp](../V-qa/shots/r3/story.webp) của QA để so HUD, viewer và video cũ. Đây là ảnh **trước** thay đổi, không tính là nghiệm thu F3.

Các liên kết dưới đây là **bản dựng GPU ngoại tuyến đã xem**, không phải ảnh chụp trình duyệt. Đọc GLB thật bằng `GLTFLoader` + Meshopt, trích hình học, UV, ma trận của các phần trước khi gộp, lightmap phòng, ảnh cấu hình và atlas. ANGLE D3D11 trên RTX 3060 qua EGL pbuffer. Shader ánh sáng đơn giản hóa, chữ và nút phát vẽ lại từ lệnh canvas. Không có HUD, nhân vật, PMREM hay hậu kỳ của trang. Khung phim lấy từ file thật bằng OpenCV, không phải poster.

| Bản dựng | Phòng | Dây | Cận kẹp | Chờ phát | Phim 1 s | Phim 4 s |
| --- | --- | --- | --- | --- | --- | --- |
| 667×375 | [phòng](egl/room-667.webp) | [ảnh](egl/prints-667.webp) | [kẹp](egl/clip-667.webp) | [màn](egl/screen-667.webp) | [1 s](egl/film1-667.webp) | [4 s](egl/film4-667.webp) |
| 1366×768 | [phòng](egl/room-1366.webp) | [ảnh](egl/prints-1366.webp) | [kẹp](egl/clip-1366.webp) | [màn](egl/screen-1366.webp) | [1 s](egl/film1-1366.webp) | [4 s](egl/film4-1366.webp) |

Kiểm tra riêng trong worktree, script nháp gitignored `node assets-src/F-memories/inspect3.mjs` và `python -X utf8 assets-src/F-memories/capture3.py` đều exit 0. Lượt đầu bộ dựng đọc thiếu trường emissive của vật liệu basic, rồi dùng nhầm tint đen cho ảnh emissive và giữ tham chiếu ma trận poster sau đổi tỷ lệ. Đã sửa bộ dựng và xem lại ảnh. Node dùng DOM và phần tử video giả lập, Three.js/raycast thật. Thử vào nhà khác, vào phòng xoay 90°, kéo không mở, chạm từng ảnh ở 3 tier, quay lại không nhân đôi và thử tệp thiếu. Kết quả viewer khi chạm ảnh đầu ở cả hai kích thước:

```text
viewport 667 375 viewer public/gift/m1.jpg 01 / 05 project public/gift/v1.mp4 index 3
viewport 1366 768 viewer public/gift/m1.jpg 01 / 05 project public/gift/v1.mp4 index 3
caption: Lần đầu mình nắm tay nhau, tuyết rơi trắng phố.
date: 24.12.2025
place: Phố đèn
```

### Chi phí

Đếm mesh có material hiện qua `traverseVisible` trên `attic-keepsakes` sau update và tổng index/3. Không tính GLB, ảnh tĩnh hoặc chi phí ánh sáng có sẵn. Một batch mỗi 8 ảnh gồm giấy, kim loại và ảnh. Màn chiếu 3 lượt, thay map khi chạy. Khi ra khỏi phòng không còn nhóm này.

| Cấu hình | Draw calls | Tam giác tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: | ---: |
| 1 ảnh | 3 | 1.716 | 2.132 | 4.212 |
| 5 ảnh + phim như config | 6 | 11.474 | 14.706 | 26.258 |
| 24 ảnh | 9 | 41.184 | 51.168 | 101.088 |

Astra-local qua `node tools/gen-image.mjs assets-src/F-memories/marquee.png "..." opaque 1536x1024`, chỉ mô tả da đỏ, nhũ vàng, cành thông và sao; không gửi ảnh quà. Log `saved assets-src/F-memories/marquee.png 4020494 bytes`. Đã xem ảnh gốc và dải sau nén `public/textures/memories/marquee.webp` 1024×128, 71.844 byte. Tổng texture lane 467.968 byte. Ảnh trên dây dùng map 512/768/1024 px tối đa; phim giới hạn 1024 px trên điện thoại.

Vite so với bản `5fd9fbb` nạp từ `git show` qua plugin `load` với `write:false`, cùng worktree. Đo số byte chính xác và `node:zlib.gzipSync` trên entry: JS 737.210 → 745.165 (+7.955, gzip +2.987), CSS 84.892 → 85.217 (+325, gzip +51).

### Kiểm tra cuối, Node 24.18.0

Lượt `node --test` đầu 138 đạt, 2 lỗi. Test sound yêu cầu tên sfx là literal, đã tách `tick` và `paper` ở lane F. VRM thiếu `sharp` trong node_modules cục bộ (không phải junction); `npm install --no-save --offline --ignore-scripts --no-fund --no-audit` khôi phục 8 gói theo lock có sẵn. Không sửa manifest, lock hay test của lane khác. Kiểm tra lại toàn bộ:

```text
$ node --test src/memories/attic.test.mjs
ℹ tests 4
ℹ pass 4
ℹ fail 0

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck=0

$ node --test
ℹ tests 155
ℹ suites 0
ℹ pass 155
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9037.3703
test=0

$ npm run check:dau
check-dau: 0 hits
check-dau=0

$ npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CShtpHMV.js                   745.16 kB │ gzip: 286.73 kB

✓ built in 555ms
vite=0
```

## Not verified / risks

Điều 9 của `lanes/coord.md` cấm lane mở browser hoặc dev server. **Chưa có ảnh chụp viewer F3 trong trình duyệt**; dữ liệu DOM mô phỏng không kiểm chứng layout, hit vùng HUD, tốc độ khung hình hoặc media policy trên máy thật. `ffprobe -v error -show_entries stream=codec_name,width,height,duration public/gift/v1.mp4` chỉ có một stream H.264 720×720 dài 6 giây, **không có track âm thanh**. Không ghép thêm tiếng. Test âm thanh xác nhận gain mục tiêu trong mixer, không chứng minh đã nghe thực tế.

## Requests to coordinator

Không yêu cầu thay đổi API. Trong lượt QA có quyền dùng trình duyệt, chụp ở 667×375 và 1366×768: Dạo làng, Vào phòng áp mái, quay về piano, chạm ảnh đầu, kiểm `01 / 05`, vuốt qua ảnh không có ngày rồi đóng. Chạm màn bên phải piano, kiểm `dialog.memories-view[data-projecting] video` tăng `currentTime`, xem khung vuông ở giây 1 và 4, kiểm HUD và nhạc trở lại sau 6 giây. Thử thêm một video có tiếng trong fixture để nghe khi bật/tắt âm, rồi ra và vào lại phòng.
