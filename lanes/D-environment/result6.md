# Lane D, vòng 6: mặt đường mùa đông

## Done

- `src/environment/streets.ts:22`: một atlas điều khiển độ nén, phần đá lộ dưới tuyết và vùng vun theo lối đi, cửa, vòng quanh cây, chợ và sân băng. Hai rãnh theo đế xe cách nhau 0,792 m, bắt đầu từ vị trí đỗ (-7,05; 4,54) của `src/santa/visit.ts:55` và cong theo đoạn về của `src/santa/ride.ts:13`. Vết này cố định, không phải lịch sử chạy xe.
- `src/environment/streets.ts:6` và `:69`: tinh thể neo trên mặt đất, lóe theo hướng nhìn trong vùng đèn rồi mờ dần theo khoảng cách. Phản sáng giải tích trên băng theo camera và `uReveal`, không có lượt render phản chiếu. Layout không có đài phun riêng; dùng công trình nước hiện hữu là giếng `well` tại (-24,5; 24,5) cuối chợ. Không thêm công trình mới.
- `src/environment/drifts.ts:5` và `:23`: một mesh dùng lại vật liệu đường cho các ụ tuyết. Nội suy đúng tam giác của mặt nền để vá mép hở thấy ở chân đèn nhà thờ trong lần dựng thử. Chừa bậc và lối vào. Tier 0 giữ tuyết, vệt mòn, đá, rãnh và vũng băng nhưng bỏ mesh phụ, lóe theo mắt, vết lưỡi và các phản chiếu phụ.
- `src/environment/index.ts:78` và `src/environment/streets.ts:112`: nền D cũ chỉ còn vùng sát gốc sau khi làng nạp. Bổ sung lớp màu trên chính `snow/streets` khi scene nhận nhóm làng. Không đổi collider, hàm độ cao hay file của M. Tháo mesh, phục hồi shader và nhả tài nguyên khi gỡ module. Nếu không có atlas, làng hoặc điểm chèn shader thì giữ nguyên nền ban đầu.
- `src/environment/streets.test.mjs:17`: kiểm vật liệu dùng chung, bề mặt và ngân sách ba tier, raycast chân đèn, ghế và bậc, thứ tự dọn hai module, trường hợp thiếu tài nguyên và shader khác.

## Evidence

### Ảnh đã mở

Đã mở 85 ảnh trong `lanes/review/` qua ba bảng ghép. Xem riêng `r22-ingame-667.jpg` (quảng trường), `r16-door-chip-667.jpg` (hiên), `r19-perf-667.jpg` (đèn và tường) và `issue-santa-spot-terrain.jpg` (vấn đề cũ về góc nhìn; không coi đây là bằng chứng đã sửa camera Santa).

Đã mở và so các cặp **667×375, tier 1** dưới đây, bên trái là commit `7157cc6` trước khi sửa, bên phải là bản cuối. Cùng góc nhìn, FOV 59,5°, thời gian 4,5, gió 0,35, reveal 1. Cột cuối đếm pixel có chênh lệch lớn nhất giữa các kênh RGB > 8/255 trong 175 hàng dưới (116.725 pixel, so PNG trước khi nén). Đây là chỉ báo vùng thay đổi, không phải điểm mỹ thuật.

| Góc và camera (x, y, z) | Trước | Sau | Quan sát | Pixel |
| --- | --- | --- | --- | ---: |
| Cây thông (-0.35, 2.2930, 10.0308) | [Trước](proof6/tree-before.webp) | [Sau](proof6/tree-after.webp) | Vòng tuyết nén nối với lối đá chính, giữ vệt phản sáng của cây | 96.043 |
| Cửa nhà thờ (-1.48, 2.3939, -26.5132) | [Trước](proof6/church-before.webp) | [Sau](proof6/church-after.webp) | Lối quét lệch về đúng bậc, hai bên có tuyết vun, óng dưới đèn | 106.127 |
| Lối chợ (-14.5742, 2.1226, 14.5742) | [Trước](proof6/aisle-before.webp) | [Sau](proof6/aisle-after.webp) | Giữa lối lộ đá, tuyết cao dần sát bệ quầy | 99.310 |
| Sân băng (26.2010, 2.3267, -11.5268) | [Trước](proof6/rink-before.webp) | [Sau](proof6/rink-after.webp) | Bờ băng, ụ chân đèn và ghế, hai vệt lưỡi trượt mảnh, ánh vàng kéo dài | 36.613 |
| Giếng cuối chợ (-20.0672, 2.3267, 20.0672) | [Trước](proof6/market-before.webp) | [Sau](proof6/market-after.webp) | Ba vũng băng viền đóng sương, có ánh đèn theo góc nhìn | 107.303 |
| Điểm đỗ xe (-6.8, 2.9739, 9.7808) | [Trước](proof6/tracks-before.webp) | [Sau](proof6/tracks-after.webp) | Hai rãnh trượt có gờ, hơi cong và tan dần | 81.601 |

Dùng `follow()` của `src/character/camera.ts`, đăng ký collider làng, orbit chúc xuống để soi mặt đường rồi ổn định 126 bước 1/60 s. Node 24.18.0 và Three xuất cảnh; dùng ANGLE GLES 3 trên D3D11 biên dịch shader và đọc pixel ngoại tuyến. Đã sửa bộ chụp cục bộ để xử lý instance và hòa sáng cộng đúng trước khi lấy cả hai mốc. Có xem thêm góc cây pitch mặc định, góc lệch của sân băng, chân đèn, góc gần giếng, tier 0 ở bốn điểm, và 1366×768 tier 2 ở cửa, sân băng, băng gần giếng và rãnh. Ảnh trong báo cáo là WebP chất lượng 95.

### Atlas và chi phí

Chạy `node tools/gen-image.mjs assets-src/D-environment/r6-pack.png "…" opaque 1024x1024` với astra-local để tạo ảnh tuyết nén có rãnh giày chồng nhau, nhìn thẳng từ trên, ánh sáng phẳng. Đã mở ảnh gốc (1254×1254 thực nhận) và xem từng kênh sau xử lý. Khử chênh sáng nền, trộn mép đối diện, nén WebP lossless. `public/textures/env/pack.webp` 832×832, 506.524 byte. R là vi địa hình lặp, G là tuyết vun, B là dấu mòn, A từ 128 đến 255 là vùng đèn. GBA bám `layout(1)` trong 128 m quanh tâm, trục Z đảo khi đóng ảnh. 18 WebP trong env tổng 2.435.796 byte, dưới 2,5 MB; so SHA-256 từng tệp với dist trùng cả 18.

Mốc JS chính trước: `index-bYjx2zyX.js` 835,99 kB, gzip 318,95 kB. Sau: **+7,73 kB, gzip +3,10 kB**. Ảnh bằng chứng không thuộc public.

Đếm bằng `cost()` sau update, tính nhân bản instance, cộng riêng `snow/drifts` vì được gắn dưới đường của M. Không tính đường gốc hay PMREM khởi tạo vào ngân sách D. 8 tổ hợp có/không GLB pine, cabin, gifts × 3 tier. Mỗi tổ hợp 12 góc đi bộ và 72 góc phụ ở ba cao độ. Cực đại theo từng chỉ số; không phải số của toàn ứng dụng.

| Draw / tam giác | Tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: |
| Riêng D6 tăng | 0 / 0 | 1 / 12.684 | 1 / 24.462 |
| Đường gốc + D6 | 1 / 13.448 | 2 / 36.884 | 2 / 75.662 |
| D có đủ GLB | 14 / 50.403 | 20 / 92.813 | 20 / 135.945 |
| D cao nhất quan sát | 18 / 50.403 | 24 / 92.813 | 24 / 135.945 |
| Trần D | 25 / 60.000 | 25 / 120.000 | 25 / 300.000 |

Đo riêng **hai lượt vẽ đường và ụ tuyết** ở 667×375 tier 1 trên RTX 3060, 20 khung làm nóng, 64 khung đo mỗi góc, không chạy đồng thời. Không phải thời gian GPU toàn D hay điện thoại. Lệnh cục bộ cho mỗi góc: `$env:SHOT='tree'; $env:TIER='1'; $env:PROFILE='1'; python assets-src/D-environment/render6.py`. Đuôi log:

```text
EXT_disjoint_timer_query, draws 2 frames 64 disjoint 0 min/median/p95 ms [0.0246 0.0287 0.0297]
offline framing: tree-1 (667, 375)
EXT_disjoint_timer_query, draws 2 frames 64 disjoint 0 min/median/p95 ms [0.0276 0.0307 0.0428]
offline framing: church-1 (667, 375)
EXT_disjoint_timer_query, draws 2 frames 64 disjoint 0 min/median/p95 ms [0.0256 0.0266 0.0406]
offline framing: market-1 (667, 375)
EXT_disjoint_timer_query, draws 2 frames 64 disjoint 0 min/median/p95 ms [0.041  0.043  0.0449]
offline framing: rink-1 (667, 375)
```

### Lệnh kiểm tra

`node_modules` chung thiếu `sharp`. Đã dùng bản 0.35.6 trong thư mục kiểm tra riêng có sẵn từ vòng 5, chỉ đặt `NODE_PATH` cho shell chạy kiểm thử. Không thay đổi package, lockfile hay thư mục dùng chung. Hai cảnh báo VRM vượt ngân sách thuộc test nhân vật tùy chọn, cả hai đều đạt.

```text
> node --test src/environment/streets.test.mjs src/environment/horizon.test.mjs
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 611.7891

> $env:NODE_PATH=(Resolve-Path 'assets-src/D-environment/verify5/node_modules').Path
> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

> node --test
ℹ tests 264
ℹ suites 0
ℹ pass 264
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13115.0811
node --test exit 0

> npx vite build
✓ 209 modules transformed.
dist/assets/index-DChcnrBH.js                   843.72 kB │ gzip: 322.05 kB
✓ built in 781ms
vite exit 0
```

## Not verified / risks

Ảnh là khung render ngoại tuyến, không phải ảnh trình duyệt. Dùng shader mặt đường, làng, đèn và hình học từ worktree, chiếu sáng PBR xấp xỉ và PMREM giả. Không có người chơi, xe, toàn bộ đồ trang trí, HUD, bloom hay AgX. Chưa đo 60 fps và giới hạn GPU điện thoại. Các script cục bộ `preview6.mjs`, `render6.py`, `cost6.mjs`, `bake6.py` cùng nguồn ảnh và log nằm dưới `assets-src/D-environment/` được gitignore. Ứng dụng không cần các script này.

## Requests to coordinator

Kiểm lại 4 góc chính với hậu kỳ và nhân vật trên máy tier 1. Nếu M đổi layout, điểm chèn màu trước sương hoặc hệ tọa độ `snow/streets` thì chạy lại test và đối chiếu vị trí atlas. Nếu có đài phun mới thì chuyển cụm băng từ giếng theo tọa độ mới. Không yêu cầu đổi API.
