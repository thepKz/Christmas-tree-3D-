# PF12: vòng đi bộ ở 6×, 18/12/2026

**Đạt ở cả hai lượt 6× không bật trace:** 29,30 và 28,91 FPS trung bình, p95 41,7 và 43,8 ms, 1,27% và 1,77% khung trên 50 ms. Mục tiêu từng lượt: ≥28 FPS, ≤50 ms, <3%. **4× giữ 29,93 và 29,96 FPS**. Không dùng số trung vị thay FPS trung bình.

| Vòng đi | Trước, lượt 1 / 2 | Sau, lượt 1 / 2 |
|---|---|---|
| 6× FPS trung bình | 28,67 / 27,87 | 29,30 / 28,91 |
| 6× p95 ms | 44,7 / 48,7 | 41,7 / 43,8 |
| 6× khung >50 ms | 34 / 46 | 13 / 18 |
| 4× FPS trung bình | 29,93 / 29,91 | 29,93 / 29,96 |
| 4× p95 ms | 40,1 / 40,2 | 40,1 / 40,2 |
| 4× khung >50 ms | 3 / 5 | 2 / 2 |

6× gộp hai lượt: **80/2.016 (3,97%) xuống 31/2.041 (1,52%)**. Chặng 6–11 quanh chợ giảm từ 42 xuống 5 khung dài. Chặng 0 tăng từ 9 lên 12; không phải chặng nào cũng nhanh hơn. 4× còn 4/2.086 thay vì 8/2.089, nhưng đỉnh từng lượt tăng từ 84,9 và 80,4 lên 87,0 và 89,9 ms. Nền hôm nay nhẹ hơn số PF11 ghi trong brief. Mọi so sánh dưới đây dùng nền đo lại, không trộn số cũ.

## Chẩn đoán trước khi sửa

Nền `0d3bb469c2cd4479ba65e013209ae39076f8d774`, nhánh `lane/pf-perf`. Dùng [Playwright chromium.startTracing](trace12.mjs) trên [vòng 6× riêng](shots/r12/profile.json) có lấy mẫu V8, timeline và mốc `PF12`. 26,96 FPS, p95 54,1 ms, **61/965** khung dài. [Dãy khoảng thật](shots/r12/profile-walk.json), [từng khung và nhãn](shots/r12/profile-long.json), [8.204 sự kiện Chromium đã lọc và số đo](shots/r12/profile-timeline.json.gz). JSON overlay cuối có `fps=29`, `p95=40.5`, `hitches50ms=90`, CPU update 5,4636 ms, render 16,4418 ms. Đây là các cửa sổ 120/220 khung và bộ đếm từ lúc mở, không phải số của cả vòng.

| Nhóm chính | Số | Toàn bộ số thứ tự khung >50 ms, từ 1 | Dấu hiệu |
|---|---:|---|---|
| CSS / layout HUD | 35 | 21, 31, 281, 303, 344, 354, 439, 463, 533, 560, 583, 600, 606, 635, 642, 644, 645, 648, 667, 668, 669, 675, 676, 689, 690, 702, 708, 713, 714, 718, 742, 749, 786, 868, 943 | UpdateLayoutTree + Layout 23,6–41,9 ms |
| Duyệt và vẽ cảnh | 16 | 1, 2, 5, 8, 9, 10, 35, 61, 62, 64, 88, 89, 90, 108, 137, 513 | Render chính trừ ma trận cảnh ≥15 ms, không có đỉnh chuyên biệt lớn hơn theo quy tắc dưới |
| Rig và palette | 4 | 3, 6, 63, 109 | Ma trận nhân vật + cập nhật skeleton 9,3–14 ms; không đo riêng shader skinning trên GPU |
| Biên dịch / chờ chương trình | 2 | 4, 506 | 36,2 và 35,7 ms trong lệnh GL. Khung 4 còn có 45,5 ms CSS + layout |
| Cập nhật khác | 2 | 49, 324 | 46,7 và 47,9 ms trước khi vẽ. GC nhỏ 3,69 ms ở khung 49 không giải thích hết |
| Upload texture | 1 | 7 | 71,6 ms, tổng khung 148,5 ms |
| GC | 1 | 420 | MajorGC 19,025 ms. Đỉnh MinorGC cả vòng chỉ 4,004 ms |
| Chụp `distance.ts` | 0 | Không có | Không có render camera trực giao layer 29 trong cửa sổ đo |
| Âm thanh | 0 | Không có đỉnh | Các lệnh tạo nguồn, resume, decode đã dò tối đa 1,7 ms; không đo audio thread |

[Cách ghép](read12.mjs): đồng bộ `performance.now()` với timestamp của `performance.mark`, chỉ xét PID/TID của mốc, cắt sự kiện theo từng khoảng `renderer.info.reset` liên tiếp, kiểm độ dài từng khoảng. Đã đối chiếu độc lập danh sách 61 khung và thời lượng 8 lớp sự kiện từ tệp nén. Nhãn là **phân loại thực nghiệm**, không phải phép cộng các thời gian lồng nhau. Lấy tín hiệu đầu tiên đủ ngưỡng theo thứ tự capture, upload, compile/link/getProgramInfoLog, audio (mỗi loại ≥10 ms), style + layout ≥15, GC ≥10, rig ≥9, update ≥15, draw ≥15, còn lại mixed. Lệnh GL có thể đợi driver. Không ép tất cả vào GC hoặc skinning.

## Thay đổi chính

1. **HUD trước.** Trace invalidation ở nền cho thấy 89 lần khớp mỗi selector `body:has(.winter-settings[open]) > :not(...)` và `body:has(.winter-camera[open]) > :not(...)`. Việc đổi `hidden` trên bảng tên, nút hành động và gợi ý cũng khiến cả cây bị xét lại. [Cài đặt](../../src/ui/settings.ts#L58) và [chụp ảnh](../../src/ui/camera.ts#L94) đặt dialog trước các lớp cần ẩn; [CSS cài đặt](../../src/ui/settings.css#L11) và [CSS chụp](../../src/ui/camera.css#L1) dùng selector anh em, vẫn loại canvas và dialog. Sau bước đó, trace không còn hai selector này nhưng còn 719 lần khớp theo tag button và 465 lần theo path. Thu hẹp [nút đổi vai](../../src/story/story.css#L766), [trò chuyện](../../src/ui/walk-hud.css#L274) và [nét lịch](../../src/ui/camera.css#L112). [Bảng tên trang trí](../../src/story/names.ts#L156) vốn `aria-hidden` chỉ đổi display khi qua rìa khung; nút tương tác vẫn dùng hidden/inert. Không thay chữ hay luật chọn hành động.
2. **Duyệt cảnh.** CPU profile nền có `projectObject` và `updateMatrixWorld` trong nhóm được lấy mẫu nhiều nhất ở render. [skinPalettes](../../src/render/skinPalettes.ts#L3) bỏ duyệt vẽ nhánh xương chỉ có Bone/Object3D/Group, không ngắt cập nhật ma trận. Khi gắn phụ kiện vào bất kỳ khớp nào thì phục hồi nhánh. Lần thử so constructor không bỏ được nhánh collider, đã sửa để xét loại node. Cây nhân vật vẫn có 548 node, 261 xương, số node đi qua `traverseVisible` từ 520 xuống 163. Bốn mesh VRM, 19.584 + 17.460 tam giác và một palette mỗi người vẫn đủ. Không giảm tần số hoạt ảnh.
3. **Chương trình và texture.** Trace bổ sung có `PF_DETAIL=1` xác định hai lần chờ chương trình `Snow globe` 21,5 và 22,3 ms khi bắt đầu di chuyển. [distance.ts](../../src/render/distance.ts#L21) dùng chung mã shader, kích thước là uniform riêng của từng atlas, gọi compile khi chụp hướng đầu tiên. Không tăng số lần chụp. [warmAtlas](../../src/render/plaza.ts#L96) đợi ảnh giải mã và khởi tạo texture tier 0 nếu chưa hủy hay thay ảnh. Áp dụng cho [VFX](../../src/vfx/batch.ts#L21) lúc tải thẳng và nâng cấp từ gói, cùng [vải quầy ảnh](../../src/memories/market.ts#L82). Trace chi tiết nhận diện `/textures/vfx/frost.webp` và `/textures/memories/nocturne.webp`. Chỉ xử lý đường nâng cấp chưa đủ, trace thử vẫn có 64,4 ms ở frost. Bản cuối đỉnh tổng upload theo khung trong trace còn 1,4 ms. Nếu không giải mã sớm được vẫn để Three tải bình thường.

Không sửa `src/character/vrm/`, tệp VRM, main, core, trần FPS, camera, LOD, phân giải, vật liệu hoặc ngân sách hiệu ứng. Không thêm gói, không sinh ảnh astra-local vì đây là độ trễ tải chính những texture hiện có. Không có cắt giảm hình ảnh ở bất cứ tier nào.

## Evidence

### Các lượt chẩn đoán, không dùng làm bảng đạt

[Thống kê từng thử nghiệm, selector, đỉnh GL và SHA-256 trace gốc](shots/r12/iterations.json). Trace `style` thu thêm invalidation, `profile` lấy mẫu V8. Một số lần dò còn bọc lệnh draw để nhận dạng mesh, nên không dùng các lượt này để tính delta FPS người chơi.

| Lượt | Khung >50 ms | Nhãn DOM | Đỉnh UpdateLayoutTree ms |
|---|---:|---:|---:|
| profile, nền | 61/965 | 35 | 40,475 |
| style, nền | 76/925 | 32 | 38,182 |
| hud, bỏ hai selector toàn cây | 56/978 | 28 | 33,284 |
| hud2, thu hẹp tag | 57/937 | 32 | 29,666 |
| warm, bảng tên và chương trình xa | 45/965 | 19 | 30,104 |
| textures, quầy và nâng cấp VFX | 56/885 | 17 | 24,319 |
| rig, VFX trực tiếp và thử lọc xương đầu | 42/943 | 15 | 22,461 |
| finalTrace, profile bản cuối | 64/912 | 16 | 25,676 |

**Khi bật profile, bản cuối không đạt ngưỡng:** [25,73 FPS, p95 52,9 ms](shots/r12/finalTrace.json). [Chi tiết](shots/r12/finalTrace-long.json) còn 34 draw, 16 DOM, 6 rig, 3 update, 3 mixed, 1 program, 1 GC. Khung 473 vẫn đợi chương trình 30,7 ms. Đỉnh cả khung giảm từ 148,5 còn 89,5 ms nhưng tỷ lệ chậm của lượt profile không giảm. Không suy diễn toàn bộ chênh lệch này là do công cụ. [Timeline lọc](shots/r12/finalTrace-timeline.json.gz) kèm các mốc đo trực tiếp; trace đầy đủ nằm ở `assets-src/PF-perf/r10/pf12finalTrace/6x-chromium.json` và `pf12profile/6x-chromium.json` trên máy đo, không đưa toàn bộ nhật ký trình duyệt vào Git.

### Đo nghiệm thu trước và sau

[round10.mjs](round10.mjs): Vite preview cục bộ, Playwright Chromium 158.0.8127.18 chạy lần lượt từng trình duyệt, ANGLE D3D11 RTX 3060, CPU affinity `0xfff`, throttle trước điều hướng, `?debug=perf`, tắt đồ thị, không service worker. Viewport ngang cảm ứng 667×375, DPR thiết bị 2, tự chọn tier 0, scale 0,8, buffer 667×375. Chờ Santa và đi bộ, ổn định 4,5 giây, điều khiển qua 17 mốc, không cắt đầu vòng. Đứng trước cây và cận Em (FOV 43°) thêm 220 khoảng mỗi cảnh; đổi Anh và dịch tới chợ, Santa chỉ để chụp. 8 phiên đều `complete=true`, không có lỗi ghi nhận. A1/A2 là trước, B1/B2 là sau. Dữ liệu thô [tại đây](shots/r12/), thêm `-walk`, `-tree`, `-close` trước đuôi `.json` của mỗi phiên. Tính lại FPS = 1000 × số khoảng / tổng ms, p95 từ toàn dãy đã sắp xếp, đếm nghiêm ngặt >50 ms. Draw và tam giác: trung vị/đỉnh. GPU: trung vị truy vấn ms, không phải chi phí GPU điện thoại. CPU: update / render trung bình của 220 khung cuối, không nhất thiết giảm ở từng lượt.

| Lượt | Cảnh | FPS TB | p50 ms | p95 ms | >50 ms | Max ms | Draw | Tam giác | GPU | CPU |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [a1-6×](shots/r12/a1-6x.json) | walk | 28.67 | 32 | 44.7 | 34/1015 (3.35%) | 108.5 | 39/59 | 145662/258504 | 8.305 | 4.92 / 13.84 |
| [a1-6×](shots/r12/a1-6x.json) | tree | 28.43 | 30.2 | 52.5 | 15/220 (6.82%) | 64.1 | 59/61 | 258504/258522 | 5.115 | 4.32 / 16.43 |
| [a1-6×](shots/r12/a1-6x.json) | close | 30.01 | 30.2 | 40.2 | 0/220 (0.00%) | 40.5 | 38/38 | 106090/106090 | 2.026 | 4.56 / 17.07 |
| [a2-6×](shots/r12/a2-6x.json) | walk | 27.87 | 33.6 | 48.7 | 46/1001 (4.60%) | 168.5 | 39/59 | 145650/258504 | 5.753 | 5.39 / 15.62 |
| [a2-6×](shots/r12/a2-6x.json) | tree | 28.59 | 30.1 | 49.8 | 8/220 (3.64%) | 58.9 | 59/61 | 258504/258522 | 6.302 | 4.49 / 16.04 |
| [a2-6×](shots/r12/a2-6x.json) | close | 30.07 | 30.2 | 40.3 | 0/220 (0.00%) | 42.2 | 37/38 | 104282/106090 | 0.49 | 4.69 / 18.32 |
| [b1-6×](shots/r12/b1-6x.json) | walk | 29.30 | 32.6 | 41.7 | 13/1026 (1.27%) | 75.2 | 39/59 | 145712/258504 | 8.222 | 5.73 / 16.14 |
| [b1-6×](shots/r12/b1-6x.json) | tree | 28.91 | 30.2 | 47 | 5/220 (2.27%) | 56.5 | 60/61 | 258504/258522 | 5.697 | 4.65 / 16.94 |
| [b1-6×](shots/r12/b1-6x.json) | close | 30.01 | 30.1 | 40.3 | 0/220 (0.00%) | 43.3 | 38/38 | 106162/106162 | 2.479 | 4.69 / 16.14 |
| [b2-6×](shots/r12/b2-6x.json) | walk | 28.91 | 31.9 | 43.8 | 18/1015 (1.77%) | 76.6 | 39/59 | 145724/258504 | 7.546 | 5.40 / 15.15 |
| [b2-6×](shots/r12/b2-6x.json) | tree | 29.73 | 30.2 | 40.1 | 0/220 (0.00%) | 41.8 | 60/61 | 258504/258522 | 5.708 | 3.94 / 14.81 |
| [b2-6×](shots/r12/b2-6x.json) | close | 30.02 | 31.3 | 40.2 | 0/220 (0.00%) | 46.1 | 38/38 | 106162/106162 | 0.415 | 4.67 / 17.84 |
| [a1-4×](shots/r12/a1-4x.json) | walk | 29.93 | 30.1 | 40.1 | 3/1044 (0.29%) | 84.9 | 39/60 | 145651/258506 | 5.267 | 3.23 / 7.99 |
| [a1-4×](shots/r12/a1-4x.json) | tree | 29.69 | 30.2 | 40.2 | 0/220 (0.00%) | 45.2 | 59/60 | 258504/258522 | 3.032 | 2.94 / 10.41 |
| [a1-4×](shots/r12/a1-4x.json) | close | 29.97 | 30.1 | 40.1 | 0/220 (0.00%) | 44.6 | 38/38 | 106162/106162 | 1.662 | 2.88 / 10.13 |
| [a2-4×](shots/r12/a2-4x.json) | walk | 29.91 | 30.1 | 40.2 | 5/1045 (0.48%) | 80.4 | 39/60 | 145662/258506 | 5.356 | 3.62 / 9.24 |
| [a2-4×](shots/r12/a2-4x.json) | tree | 30.01 | 30.1 | 40.1 | 0/220 (0.00%) | 45.3 | 59/60 | 258504/258522 | 4.318 | 2.59 / 8.57 |
| [a2-4×](shots/r12/a2-4x.json) | close | 30.01 | 30.1 | 40.1 | 0/220 (0.00%) | 40.8 | 38/38 | 106162/106162 | 1.789 | 2.80 / 9.19 |
| [b1-4×](shots/r12/b1-4x.json) | walk | 29.93 | 30.1 | 40.1 | 2/1043 (0.19%) | 87 | 39/60 | 145662/258506 | 5.247 | 3.58 / 8.67 |
| [b1-4×](shots/r12/b1-4x.json) | tree | 30.01 | 30.1 | 40.1 | 0/220 (0.00%) | 40.4 | 59/60 | 258504/258522 | 3.321 | 3.00 / 10.26 |
| [b1-4×](shots/r12/b1-4x.json) | close | 30.01 | 30.1 | 40.1 | 0/220 (0.00%) | 44.4 | 38/38 | 106162/106162 | 0.585 | 3.20 / 10.90 |
| [b2-4×](shots/r12/b2-4x.json) | walk | 29.96 | 30.1 | 40.2 | 2/1043 (0.19%) | 89.9 | 39/60 | 145648/258506 | 4.899 | 4.08 / 11.07 |
| [b2-4×](shots/r12/b2-4x.json) | tree | 30.01 | 30.1 | 40.1 | 0/220 (0.00%) | 45.1 | 59/60 | 258504/258522 | 3.584 | 3.02 / 10.88 |
| [b2-4×](shots/r12/b2-4x.json) | close | 30.01 | 30.1 | 40.1 | 0/220 (0.00%) | 42.5 | 38/38 | 106162/106162 | 0.382 | 3.20 / 11.16 |

### Ảnh đã mở

Đã xem 170 ảnh trong `lanes/review/` qua bốn bảng thumbnail và mở riêng [r19-perf](../review/r19-perf-667.jpg), [r24-ingame](../review/r24-ingame-667.jpg), [r51-w4-color](../review/r51-w4-color.jpg). Các ảnh đời trước chỉ là mốc tham khảo, không dùng để tính chênh lệch PF12.

Đã xem cả hai bảng so A1 bên trái, B1 bên phải và mở cận ảnh gốc 6×. Mỗi liên kết ghép hai ảnh 1.334×750, cùng thao tác, không đồng bộ thời gian tuyết và chớp mắt.

| Cảnh | 6× | 4× | Quan sát |
|---|---|---|---|
| Cây | [Cặp ảnh](shots/r12/6x-tree.webp) | [Cặp ảnh](shots/r12/4x-tree.webp) | Đủ hai người, xe, hộp quà, tàu, vệt chân. Lời thoại đang mờ dần ở cả hai ảnh 6×, đọc rõ ở 4×. |
| Chợ | [Cặp ảnh](shots/r12/6x-market.webp) | [Cặp ảnh](shots/r12/4x-market.webp) | Hai bảng tên bám người, đèn, quầy, cây nhỏ và dấu dẫn đường còn nguyên. |
| Santa | [Cặp ảnh](shots/r12/6x-santa.webp) | [Cặp ảnh](shots/r12/4x-santa.webp) | Xe đỏ, bím vàng, áo ông già Noel và nút gặp vẫn ở đúng vị trí. |
| Em | [Cặp ảnh](shots/r12/6x-her.webp) | [Cặp ảnh](shots/r12/4x-her.webp) | Tóc, viền vai, dây hoodie còn đủ; ảnh sau 6× chụp lúc chớp mắt, ảnh 4× mở mắt. |
| Anh | [Cặp ảnh](shots/r12/6x-him.webp) | [Cặp ảnh](shots/r12/4x-him.webp) | Giữ tóc, khăn cổ tối và khuy áo. Cả hai bản có răng cưa ở tóc và mặt ít khối trên tier 0. |

### Tái lập và kiểm tra

Build A ở mã nền với `npx vite build --outDir assets-src/PF-perf/r12/base`, giữ bản đó để đo bằng harness PF12. Build B dùng `npx vite build`. Sau chỉnh thụt lề và bổ sung kiểm tra callback, SHA-256 của JS và CSS build lại trùng bản đã đo. Không chạy đồng thời hai Chromium.

~~~powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$me=Get-Process -Id $PID; $saved=$me.ProcessorAffinity
try {
  $me.ProcessorAffinity=0xfff
  $base='assets-src/PF-perf/r12/base'
  foreach ($name in 'pf12a1','pf12a2') { node lanes/PF-perf/round10.mjs $name $base 6 4 }
  foreach ($name in 'pf12b1','pf12b2') { node lanes/PF-perf/round10.mjs $name dist 6 4 }
  $env:PF_TRACE='profile'
  node lanes/PF-perf/round10.mjs pf12profile $base 6
  node lanes/PF-perf/round10.mjs pf12finalTrace dist 6
  $env:PF_TRACE='style'
  node lanes/PF-perf/round10.mjs pf12style $base 6
  foreach ($name in 'pf12profile','pf12finalTrace','pf12style') { node lanes/PF-perf/read12.mjs "assets-src/PF-perf/r10/$name/6x" }
} finally { $me.ProcessorAffinity=$saved; $env:PF_TRACE=$null }
~~~

Lượt đo thật chạy A, trace nền, các thử nghiệm, B, rồi trace cuối. `PF_DETAIL=1` chỉ bật khi truy mesh ở các lượt trung gian. Lỗi đã xử lý: mock TextureLoader VFX gọi callback không có đối số nên thao tác đọc ảnh ban đầu làm `movement.test.mjs` báo unhandledRejection. Đã bảo vệ callback, không đổi mock. Cảnh báo VRM dự phòng của các fixture test không xuất hiện ở tám phiên đo. Entry 976,11 → 976,92 kB, gzip 372,01 → 372,30 kB. Cảnh báo chunk >900 kB có từ nền. Đuôi log thực, cả bốn lệnh kiểm tra và HUD exit 0:

~~~text
node --test lanes/PF-perf/skinPalettes.test.mjs lanes/PF-perf/plaza.test.mjs lanes/PF-perf/distance.test.mjs src/vfx/movement.test.mjs
ℹ tests 41
ℹ pass 41
ℹ fail 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 478
ℹ suites 0
ℹ pass 478
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13784.2918

npx vite build
dist/assets/index-CaFIPjNO.js                   976.92 kB │ gzip: 372.30 kB
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 683ms

node lanes/PF-perf/hud12.mjs dist
.winter-settings canvas visible, HUD hidden then restored
.winter-camera canvas visible, HUD hidden then restored
~~~

## Not verified / risks

Đây là giả lập CPU, không chứng minh 30 FPS liên tục trên điện thoại thật hoặc khi nóng. Không đo lại toàn bộ tier 1/2, thời gian mở lạnh, mạng đôi hay tổ hợp phụ kiện động. Phần dịch tải GPU sang lúc giải mã và chuẩn bị atlas có thể dời chi phí sang lúc vào cảnh. Hai thời điểm vẫn đáng chú ý là bước đầu và lúc quầy ảnh lần đầu vào tầm nhìn. Không có thay đổi trong phần tô bóng của W.

## Requests to coordinator

Đo lại cùng lộ trình sau ghép W, ưu tiên điện thoại thật và lượt vào làng rồi đi ngay. Không cần thay hợp đồng hoặc tăng ngân sách.
