# PF-perf vòng 2: V02 và V10

## Done

**12/12 mẫu đạt giới hạn lượt vẽ và tam giác.** Đây là trần chi phí dựng hình, không phải chứng nhận 60 fps. Nhánh `lane/pf-perf` đã có `b44fc23` khi bắt đầu (`3356e02`). Merge thêm `main` tại `2849f3c` vào `37cd405` để đo cả nhân vật T3 và HUD Q7. Mốc sản phẩm sau sửa: `031649b`.

- `src/village/doors.test.mjs:54` (`400a739`): tái hiện `0 !== 3` tại dòng 151 cũ cả ba tier. Mock chỉ đếm HEAD. Nay ghi phương thức thực (kể cả GET mặc định) và URL, bỏ qua blob nội bộ. Lúc vào kiểm đúng GET theo ID; lần vào lại giữ cùng phòng và số yêu cầu không tăng. Vẫn kiểm tổng ba lượt và không tải cabin lần hai. Giữ nguyên loader một GET, deadline và hủy timer ở `src/core/gltf.ts:10`.
- [Đo và chẩn đoán](baseline2.md): chỉ ghép công việc PF1 vẫn có đỉnh **82** ở T1 1366 và T0 667. `src/render/facades.ts:14` chọn shader có đủ bản đồ trước, cho phép ghép khi bộ đệm paint thực sự không lấy mẫu atlas (7) hoặc kính (8). Không trộn hai texture khác nhau đang dùng hay LOD gần và xa. [Test](facades.test.mjs) kiểm cả ma trận, ẩn/hiện, uniforms, kính, giải phóng batch và trường hợp không được ghép.
- `src/props/path.ts:148` và `src/props/craft.ts:151`: gộp phần tĩnh chung chất liệu của biển, hang đá và người tuyết khi có WEBGL_multi_draw. Giữ chữ trên biển, hình học, texture, culling riêng, ánh sáng và gỡ tài nguyên của batch. Không đổi DPR, bloom, camera, giới hạn chất lượng hay bộ đếm. Dùng lại texture thông astra-local của PF1; không cần thêm texture hay gói mới.

## Evidence

### V02

[JSON đầy đủ](matrix2.json). Chromium 158.0.8127.18 headless, WebGL2 ANGLE D3D11, RTX 3060, Vite dev cổng 5286, `?debug=perf&tier=N`. Trong từng ảnh: trái main, phải PF, trên ngắm, dưới dạo. Bảng lấy max riêng của JSON và 60 khung render khác nhau kế tiếp sau ảnh. GPU và FPS lấy từ JSON, không phải giá trị đỉnh. T1 ≤80/450000; T2 ≤95/900000. T0 dùng trần T1 để kiểm thêm vì đề không quy định riêng.

| Tier và ảnh | Ngắm calls/tris | Dạo calls/tris | GPU ms sau ngắm / dạo | FPS sau ngắm / dạo | DPR sau |
|---|---|---|---|---|---|
| [0 667×375](shots/r2/t0-667.webp) | 104/312751 → 64/228977 | 117/356301 → 77/283595 | 0.51 / 6.28 | 27.4 / 22.6 | 1 |
| [0 1366×768](shots/r2/t0-1366.webp) | 104/312751 → 64/228977 | 115/354229 → 76/283595 | 2.43 / 15.81 | 87.5 / 69.2 | 1 |
| [1 667×375](shots/r2/t1-667.webp) | 110/574581 → 61/357768 | 130/651425 → 79/439042 | 0.69 / 0.97 | 57.4 / 40.1 | 1.6 |
| [1 1366×768](shots/r2/t1-1366.webp) | 111/584277 → 61/357768 | 130/651383 → 79/439046 | 1.42 / 9.54 | 42.2 / 65.3 | 1 |
| [2 667×375](shots/r2/t2-667.webp) | 122/1022891 → 71/654169 | 141/1106197 → 89/752965 | 2.63 / 1.59 | 50.8 / 51.4 | 2 |
| [2 1366×768](shots/r2/t2-1366.webp) | 122/1022891 → 71/654165 | 141/1106265 → 89/752965 | 4.79 / 5.37 | 66.3 / 91.3 | 1 |

Đã mở 6 cặp ảnh, còn thấy mái nhà, cửa sáng, biển chữ, quà, tàu, tuyết, hang đá, đèn sao, Santa và hai nhân vật khi dạo. Chuyển động, camera và thời điểm lời thoại khác nhau. Đây không phải so pixel. 667×375 là mô phỏng cảm ứng, không phải điện thoại thật. T0 667 tự điều chỉnh scale 0,8. T1 còn đúng một lượt dư ở đỉnh, cần đo lại sau tích hợp.

### Kiểm tra độc lập

```text
node --test
ℹ tests 131
ℹ suites 0
ℹ pass 131
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6847.1106
node --test=0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck=0

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BrvXeKEG.js                   719.54 kB │ gzip: 277.34 kB

✓ built in 1.09s
build=0
```

So với Vite build ngay sau merge `37cd405` (`node node_modules/vite/bin/vite.js build --outDir assets-src/PF-perf/merge2Build`), 17 JS: 1.758.562 → 1.759.411 byte (+849), gzip từng tệp bằng node:zlib: 551.330 → 551.661 byte (+331). Chunk chính theo Vite 718,69 → 719,54 kB. Ảnh đối chứng chỉ nằm dưới lanes, không vào bản phát hành.

[Luồng quà](shots/r2/gift.webp) và chặn GET phòng 01 trong 6 giây, lâu hơn hạn 4,8 giây:

```text
667x375 RECORDED mute, envelope, reveal, explore, 3D tap, gallery, playback, move, run, jump, drag, pinch, back, letter, wish, finale, replay console groups: 2
{ model: 'handmade', exit: true, spawn: true } [ 'GET' ] timeouts: 1
stall RECORDED  console groups: 4
```

### V10

[Chi tiết](rooms2.json) và [ảnh phòng: trái trước, phải sau](shots/r2/rooms.webp). Đo trên UI nguyên bản bằng phím E để tách lỗi nút tim khỏi tải phòng. Trước: 3 HEAD, 3 GET, 3 cảnh báo timeout phòng. Sau: đúng 3 GET, **0 timeout**. Mỗi lần ra đều đợi thêm 5,1 giây, không còn timer ghi nhầm. Nhà 01, 04, 07 đều HTTP 200, lần lượt 888176, 1023152 và 881104 byte (đã so tệp gốc), `mount=spawn`, đủ `world:enter` và `world:exit` đúng ID. Không dịch chuyển người chơi bằng script.

```text
main --keys: doors RECORDED switch him and her, interior_01 in and out (E), interior_04 in and out (E), interior_07 in and out (E), story restored after doors console groups: 15
PF --keys: doors RECORDED switch him and her, interior_01 in and out (E), interior_04 in and out (E), interior_07 in and out (E), story restored after doors console groups: 2
PF --preview-layout: doors RECORDED switch him and her, interior_01 in and out (tap), interior_04 in and out (E), interior_07 in and out (tap), story restored after doors console groups: 2

node --test lanes/PF-perf/facades.test.mjs lanes/PF-perf/gltf.test.mjs src/village/doors.test.mjs
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2613.6942
```

Chẩn đoán khi chạy: hai bản đều chặn tap tại cửa 01 trước GET. Lượt E đầu thiếu bytes/status trong Resource Timing dù đã có spawn. Hook PF tăng buffer lên 2048 trước điều hướng, không bỏ kiểm tra status hay bytes. Một lượt main quá hạn chụp cây và cả hai bản từng quá hạn khi đi tới 07 (z dừng quanh -17,23). Chạy lại cùng tuyến và ngưỡng thành công. Không sửa test chung, không coi kiểm tra E hay CSS thử là bằng chứng chạm thành công trên bản gốc.

### Lệnh chạy lại

Chạy từ gốc, một Chromium mỗi lần. Bộ đo dùng Vite cổng riêng; PF_BASE đọc mã TS qua git show, không đổi checkout. Môi trường đã có Playwright. Lệnh doors mặc định kiểm chạm thật và dự kiến dừng ở nút bị che. Hai tùy chọn chỉ dùng để kiểm riêng phím và thử patch, không ép click.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:PF_PROFILE='1'; $env:PF_BASE='2849f3c'; $env:PF_RUN='base2'
node lanes/PF-perf/bench.mjs
$env:PF_PROFILE=''; $env:PF_RUN='doorsBefore2'
node lanes/PF-perf/bench.mjs doors
$env:PF_RUN='baseFinal2'
node lanes/PF-perf/bench.mjs doors --keys
$env:PF_BASE=''; $env:PF_RUN='after2'
node lanes/PF-perf/bench.mjs
$env:PF_RUN='doorsAfter2'
node lanes/PF-perf/bench.mjs doors
$env:PF_RUN='pfDoorRetry'
node lanes/PF-perf/bench.mjs doors --keys
$env:PF_RUN='preview2'
node lanes/PF-perf/bench.mjs doors --preview-layout
$env:PF_RUN='stall2'
node lanes/PF-perf/bench.mjs stall
$env:PF_RUN='gift2'
node lanes/PF-perf/bench.mjs 667x375
git apply --check --reverse --unidiff-zero lanes/PF-perf/patches/props-round2.patch
git apply --check lanes/PF-perf/patches/door-layout-proposal.patch
```

## Not verified / risks

- Các đỉnh chỉ mô tả hai góc mặc định trong khoảng lấy mẫu, không phải toàn bộ đường dạo, tủ đồ đang mở hay cuộc gọi nhiều người. Không xác nhận Safari, GPU không có WEBGL_multi_draw, điện thoại thật hoặc 60 fps liên tục. Không trộn công việc thay đổi sau mốc main ghi trên vào phép đối chứng.
- Có cảnh báo THREE.Clock và một cảnh báo WebGL GL_INVALID_VALUE: glGetProgramiv: Program object expected ở T1 667 sau sửa (cũng đã thấy trong báo cáo PF1). Không có pageerror, shader compile error hay cảnh báo bỏ module trong ma trận sau sửa. Chưa cô lập nguyên nhân cảnh báo WebGL.

## Requests to coordinator

- **M/Q:** [Chạm bị chặn trên cả hai bản](shots/r2/blocked.webp). Ở 667×375, nút tim tại `src/social/social.css:105` nằm trên nút cửa của `src/village/doors.css:33`. [Patch đề xuất](patches/door-layout-proposal.patch) đẩy nút cửa sang trái khi có nút tim ở chiều cao ≤430px. [Thử trong trang QA](shots/r2/layout-test.webp): nhà 01/07 chạm, 04 dùng E, vào và ra được, truyện được khôi phục. **Chưa áp patch vào CSS sản phẩm** theo ranh giới PF. Kiểm thêm các vùng an toàn, menu tim đang mở và các kích thước khác trước khi ghép.
- **J:** [Patch đạo cụ](patches/props-round2.patch) đã áp dụng tại 031649b. Không áp lần hai. Cả hai lệnh git apply --check bên trên đều trả 0.
