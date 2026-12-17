# Lane F result

## Done

- `src/memories/frame.ts:53`: khung đồng có nhiều gờ vát, nẹp chìm, đinh và lá nổi, lưng khắc bông tuyết hình tim, huy hiệu phát phim. `src/memories/frame.ts:121`: vòng treo, dây, nơ nhung uốn nếp và viền vàng. `src/memories/frame.ts:168`: giấy ảnh có độ dày, cong cả mặt ảnh và viền.
- `src/memories/prints.ts:17`: nét bút riêng cho ngày tháng trên Polaroid. `src/memories/prints.ts:90`: ảnh sRGB, emissive 0,98, ánh phản chiếu môi trường, bóng mép và `uReveal`. `src/memories/prints.ts:108`: cấu hình mẫu có ba khung ảnh đồng, hai Polaroid và một khung phim. Ảnh 3D giới hạn cạnh dài 512/768/1024 px; lightbox dùng bản gốc.
- `src/memories/index.ts:8`: dùng `memorySlots`, thêm từng vùng chọn vào `ctx.interactive`, đung đưa quanh điểm móc theo `uTime` và `uWind`, nghiêng theo chuột, bỏ qua kéo từ 8 px, chụm và hủy thao tác. Dọn vùng chọn, bộ lắng nghe, DOM và tài nguyên khi dispose.
- `src/memories/lightbox.ts:44` và `src/memories/memories.css:28`: dialog toàn màn hình, mở từ vị trí ảnh, chú thích Source Serif 4 nghiêng, ngày và địa điểm, vuốt, bàn phím, đóng bằng Esc, hỗ trợ giảm chuyển động. Mở phát một sự kiện `memory:open` trước `showModal()`. Duyệt trong dialog không ghi đè vị trí camera gốc; `memory:close` trả index khung ban đầu.
- `src/memories/lightbox.ts:78`: video muted/playsinline có điều khiển, một phần tử dùng chung cho dialog và VideoTexture. Giữ tỉ lệ từng nguồn, kể cả poster 1024x683 và phim 720x720. Dừng, trả lại poster và giải phóng texture khi chuyển mục hoặc đóng. Video quá giới hạn dùng canvas thu nhỏ từ chính phần tử này.

## Evidence

Nhánh `lane/f-memories`, mốc trước khi sửa `e896962`, Node v24.18.0. Không thay phụ thuộc hay hợp đồng chung.

### Typecheck và build

`npm run typecheck` (exit 0). Lần kiểm tra tích hợp đầu có TS2345 do kiểu Object3D của hit; đã chuyển sang đọc `memoryIndex` của mục trúng tia và chạy lại.

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck=0
```

`npx vite build` (exit 0), phần cuối stdout:

```text
✓ 26 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-Dv811uu5.css    4.56 kB │ gzip:   1.77 kB
dist/assets/index-D4tMMeRn.js   978.78 kB │ gzip: 282.11 kB

✓ built in 280ms
vite=0
```

Cả hai lần build đều có cảnh báo `Some chunks are larger than 900 kB after minification.` So với `npx vite build` trên stub (21 modules, built in 304ms): JS 958,39 → 978,78 kB (+20,39; gzip +7,50), CSS 0,87 → 4,56 kB (+3,69; gzip +1,26). Tổng JS+CSS tăng 24,08 kB, gzip tăng 8,76 kB. Không tính ảnh trong `public/` vào bundle.

### Hình học và ngân sách

Đếm mesh có material hiển thị và tổng chỉ số chia ba, không loại theo camera. Tất cả mesh vẽ đều opaque, một vật liệu, không nhóm draw. Plane chọn có `material.visible=false`. Số liệu từ `createMemories` với dữ liệu `public/gift/config.json` và DOM mô phỏng, không phải GPU profiler:

```text
tier=0 draws=[2,3,2,2,2,3] total=14 triangles=[2090,1212,2090,2325,2090,1212] total=11019 textures=10 max=1024
tier=1 draws=[2,3,2,2,2,3] total=14 triangles=[3410,2228,3410,3781,3410,2228] total=18467 textures=10 max=1024
tier=2 draws=[2,3,2,2,2,3] total=14 triangles=[4906,3484,4906,5445,4906,3484] total=27131 textures=10 max=1024
```

Lệnh đã chạy để kiểm lại từng loại độc lập (tier, loại, lượt vẽ, tam giác):

```powershell
node --input-type=module -e "import {frameSize, metalwork, printSurface, ivoryCard} from './src/memories/frame.ts'; for(const tier of [0,1,2]) for(const kind of ['gold','paper','video']) {const size=frameSize(1024/683,kind==='paper'); const parts=[metalwork(size,tier,kind==='video'),printSurface(size,tier)]; if(size.paper) parts.push(ivoryCard(size,tier)); console.log(tier,kind,parts.length,parts.reduce((sum,part)=>sum+part.index.count/3,0))}"
```

```text
0 gold 2 2090
0 paper 3 1212
0 video 2 2325
1 gold 2 3410
1 paper 3 2228
1 video 2 3781
2 gold 2 4906
2 paper 3 3484
2 video 2 5445
```

### Chất liệu và kiểm tra bổ sung

Đã gọi `node tools/gen-image.mjs` qua astra-local ba lần song song với nền opaque và cỡ yêu cầu 1024x1024. Đã mở bảng ảnh gồm cả ba ảnh và các vùng cắt 1:1 trước khi dùng. PIL đọc đầu ra thực 1254x1254, thu nhỏ và ghép vùng UV; kênh R/G/B của relief lần lượt chứa độ nổi, độ nhám, độ kim loại.

```text
saved assets-src/F-memories/paper.png 2583291 bytes
saved assets-src/F-memories/velvet.png 2755072 bytes
saved assets-src/F-memories/chasing.png 3130736 bytes
```

`(Get-ChildItem public/textures/memories/*.webp | Measure-Object Length -Sum).Sum` → `405184` byte, dưới 2,5 MB. `atelier.webp` 1024² 240514 byte, `relief.webp` 1024² 75568 byte, `ivory.webp` 768² 89102 byte.

`ffprobe -loglevel error -select_streams v:0 -show_entries stream=codec_name,width,height,duration -of csv=p=0 public/gift/v1.mp4` → `h264,720,720,6.000000`. `ffmpeg -v error -i public/gift/v1.mp4 -map 0:v:0 -f null -` → exit 0.

Hai lần thử `node --input-type=module` qua stdin dùng Three.js thật với DOM, bộ nạp ảnh và phần tử video mô phỏng. Lần hai kiểm tra nút phát sau khi từ chối autoplay:

```text
Node / simulated DOM: finite attributes, front normals, reveal, ray tap, drag, pinch, cancel, shared video, swipe, previous, Escape, poster recovery, dispose OK; simulated peak playing=1
smoke=0
Synthetic autoplay denial, retry, cancel and immediate disposal: OK
fallback=0
```

Đã xem bản chiếu CPU ở bốn góc từ position/index/UV và ảnh nguồn, gồm mặt trước, lưng khắc, giấy và khung video: `assets-src/F-memories/front-back.jpg` (cục bộ, gitignored). Bản này kiểm hình học và UV, không có chữ canvas hay shader WebGL. Lần chiếu thử đầu dùng `PlaneGeometry.toJSON().data` thiếu lớp ảnh; bản kiểm cuối đọc trực tiếp thuộc tính lưới.

## Not verified / risks

Không chạy trình duyệt hay dev server theo điều phối. Chưa đo FPS, chưa biên dịch shader trên GPU, chưa xác nhận độ sáng với bloom và môi trường cuối, khả năng bấm khi cành che, chữ viết tay, điều khiển video iOS, vuốt thật và phối hợp camera lane G. Kết quả mô phỏng không chứng minh các hành vi đó.

## Requests to coordinator

Không cần thay hợp đồng. Khi ghép lane, kiểm thử desktop và điện thoại dọc/ngang: chạm khung phim, đợi poster chuyển sang phim vuông, vuốt qua ảnh rồi quay lại và đóng. Kiểm tra không còn phát ngầm, poster trở lại đúng tỉ lệ, camera trở về đúng góc ban đầu và thao tác kéo cây không mở dialog. Kiểm tra Tab, phím mũi tên, Esc và chế độ giảm chuyển động.
