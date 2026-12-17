# Lane D result 2

## Done

Đã mở cả bốn ảnh `lanes/review/` (wide, mobile, closeup, intro). Giữ tương phản lạnh và ấm của thiệp mở đầu. Ảnh rộng vòng 1 cắt mất gần hết nhà, nền tuyết phẳng, cực quang nhạt. Áp dụng hướng mỹ thuật Mộng ảo cho cảnh ngoài trời, không sửa thiệp hay camera.

- P1, mục 1 và 6: `src/environment/clearing.ts:7`, `:41`, `:84`, `:113`, `:214`. Giữ mặt băng phẳng quanh gốc, chuyển dần sang đụn tuyết. Tính độ che sáng từ độ lõm giữa các đụn, bóng thông xanh, bóng tiếp xúc theo đáy từng hộp. Dấu giày xoay theo đường cong về bậc cửa. Hạt lấp lánh hình chữ thập nằm trên tam giác địa hình. Chiếu ảnh đèn mờ ngược theo mắt nhìn, có vân băng, biến dạng nhẹ và bật dần theo `uReveal`, không render cảnh lần hai.
- P1, mục 2 và 5: `src/environment/sky.ts:5`, `:77`, `:119`. Trời xanh đen, tinh vân hồng tím và xanh ngọc, sao màu tránh đĩa trăng, cực quang uốn nếp hai lớp lệch pha. Trăng có địa hình, hai vành hào quang và mây mỏng đón sáng. PMREM vẫn chụp một lần khi khởi tạo.
- P1, mục 3: `src/environment/index.ts:27`, `:75`, `src/environment/props.ts:31`, `:88`, `src/environment/clearing.ts:298`. Giữ vòng lá, quả đỏ, băng tuyết và dây đèn đã có trên GLB. Thêm nơ hai lớp có nút vàng, 10 nến có chân và lửa rung trên các bậu cửa, tăng ánh hổ phách và cho khói cuộn theo gió từ miệng ống khói. Bản dự phòng có vòng lá, nơ, 4 nến và 55 bóng mái. Căn lại nhà theo tỷ lệ màn hình lúc khởi tạo.
- P1 mục 7 và P2 mục 4: `src/environment/forest.ts:82`, `:91`, `src/environment/clearing.ts:262`, `src/environment/sky.ts:134`, `src/environment/index.ts:99`. Làm mềm hai lớp núi và rừng xa, hạ ngọn thông che trăng ở khung dọc. Sương sát mặt đất và tia trăng chung một mặt trụ. Giữ 20/34/52 cây, ưu tiên GLB gần và dùng cành phủ tuyết đơn giản hơn ở xa. Khi đủ GLB giảm 22.692 tam giác tier 1 và 96.020 tam giác tier 2 so với vòng 1.
- `src/environment/assets.ts:14`, `public/textures/env/`: chạy `node tools/gen-image.mjs` qua astra-local cho `opal-ice.png` (2.244.376 byte) và `silk-sky.png` (1.232.260 byte). Đã mở cả hai ảnh gốc. Nén thành `ice.webp`, `dust.webp`, `dust-hd.webp`. `afterglow.webp` là bản chiếu mờ tổng hợp từ chín vòng đèn và ngôi sao, không lấy ảnh cá nhân. Dùng lại nguồn núi và rừng, giảm tương phản và chi tiết theo khoảng cách.

## Evidence

Đo trên nhánh `lane/d-environment`, mốc trước sửa `54cd93c`. Lệnh và đuôi đầu ra thật (bỏ mã màu):

```text
> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

> npx vite build
✓ 57 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-BGkxkokd.js   1,216.68 kB │ gzip: 365.54 kB
✓ built in 11.82s
vite exit 0
```

Trước sửa, cùng worktree: `index-rL2LL4Rn.js` 1.209,34 kB, gzip 363,13 kB. Chênh **+7,34 kB JS, +2,41 kB gzip**. Cảnh báo chunk trên 900 kB có từ trước; lần build cuối có thêm `PLUGIN_TIMINGS` cho `vite:css`. `git diff --check` không báo lỗi. `Get-ChildItem public/textures/env/*.webp | Measure-Object -Property Length -Sum` trả **14 file, 1.238.996 byte**, tăng 38.404 byte, dưới 2,5 MB. Kiểm kích thước với PIL: tối đa 1.024 px trên tier 0/1 và 2.048 px trên tier 2.

`cost()` duyệt `createEnvironment` trước culling, tính nhóm vật liệu, nhân instance, tính draw của Points nhưng không quy thành tam giác. Không tính PMREM khởi tạo hay module khác. Mỗi ô là **draw calls / tam giác**. Hàng tối đa lấy riêng từng chỉ số.

| Tình huống | Tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: |
| Không GLB | 17 / 18.530 | 17 / 41.294 | 17 / 81.346 |
| Đủ ba GLB | 20 / 53.857 | 20 / 81.961 | 20 / 158.025 |
| Tối đa trong tám tổ hợp | 21 / 56.145 | 21 / 82.941 | 21 / 158.834 |
| Trần lane D | 25 / 60.000 | 25 / 120.000 | 25 / 300.000 |

Node 24, `GLTFLoader` và Meshopt thật, thay fetch, giải mã bitmap và đích PMREM. Các bit 1/2/4 là pine/cabin/gifts, SHA-256 rút gọn `8AAE8997C432` / `53B8DB478FA5` / `C7FE3BE33877`. Kiểm giá trị hữu hạn, số cây, sao không đè đĩa trăng, hạt băng, kênh HDR của nến, bóng quà, hướng đường, miệng khói, giao quà với tán/thân, uniform và dispose. Công cụ, nguồn và ảnh thử ở `assets-src/D-environment/` trên máy này, gitignored, không cần cho app.

```text
> $env:SHOT='mobile'; $env:PLATES='1'; $env:DPR='1.6'; node assets-src/D-environment/check.mjs
mask tier calls triangles stars pineGLB pineProc giftIntrusions
0 0 17 18530 6776 0 20 0
0 1 17 41294 12065 0 34 0
0 2 17 81346 19448 0 52 0
... (sáu tổ hợp pha trộn)
7 0 20 53857 6776 3 17 0
7 1 20 81961 12065 5 29 0
7 2 20 158025 19448 18 34 0
runs 24 capture requests 24 shaders 7

> $env:PROFILE='1'; python assets-src/D-environment/render.py
linked: ['Polar night', 'Scintillation', 'Advent tapers', 'Woodsmoke', 'Moon shafts and ground mist', 'Windblown powder', 'Diamond dust']
EXT_disjoint_timer_query, draws 20 frames 64 disjoint 0 min/median/p95 ms [0.0768 0.0809 0.5875]
offline framing: 7 (600, 1299)
```

Đo ngoại tuyến OpenGL ES 3 qua ANGLE D3D11 trên **RTX 3060**, cấu hình tier 1, 375×812 DPR 1,6, 20 khung làm nóng rồi 64 khung đo. Đây là phép đo mô phỏng với bảy cặp shader và hình học môi trường của lane D, không phải GPU điện thoại.

Xem ảnh `r2-wide-7.png`, `r2-mobile-7.png`, `r2-high-7.png`, `r2-orbit-7.png`, `r2-cabin-7.png`, `r2-door-7.png`, `r2-lake-7.png` và `r2-wide-0.png`. Một lệnh gộp ảnh hết thời gian, đã chạy lại các góc còn thiếu. Sau khi xem ảnh đã sửa nhà bị cắt, dấu chân bị kéo ngang và thông xa che trăng. So hai lần `python assets-src/D-environment/render.py` không PROFILE, `REVEAL=0` và `1` cùng `uTime=4.5` ở 600×1299: vùng băng `[1050:1250,50:550]` có 99.526 pixel đổi, kênh đỏ trung bình 37,23 lên 107,51; vùng nhà `[550:710,50:550]` không đổi pixel nào.

## Not verified / risks

Không mở trình duyệt hoặc chạy dev server theo quy ước. Hình ngoại tuyến dùng vật liệu gần đúng thay PBR, không có cây chính, các module khác, PMREM thật, bloom và AgX. Chưa xác nhận tổng chi phí sau tích hợp, 60 fps hoặc GPU ≤2,5 ms trên điện thoại thật. Hướng trăng và vị trí nhà theo tỷ lệ lúc tải, không di chuyển lại khi xoay thiết bị. Phản chiếu mô phỏng không sao chép từng bóng đèn hay ảnh treo.

## Requests to coordinator

- Đối chiếu góc kết thúc mới của G, ánh hắt nền của C và đường đèn của J với dấu chân. Nhà tại `(1.8,-.04,-21)` ở tỷ lệ ≥1,34, `(-4.08,-.04,-21)` ở tỷ lệ ≤0,52, nội suy giữa hai mốc. Kiểm khung dọc, ngang, xoay máy và orbit với cây chính.
- J nên lấy hướng xe trượt từ `Polar night` qua `uniforms.moonDirection.value` và `uniforms.moonRadius.value`: hướng chuẩn hóa `(-.244,.193,-1)` nếu aspect <0,8, `(-.114,.193,-1)` nếu không; bán kính tương ứng `.061` và `.073`.
- Đo `renderer.info` và GPU timer trên điện thoại tier 1 sau khi làm nóng, so bật/tắt riêng nhóm môi trường, cùng góc, DPR và thời điểm. Không cần thay đổi hợp đồng.
