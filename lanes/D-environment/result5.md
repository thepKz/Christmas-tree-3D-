# Lane D, vòng 5: chân trời mùa đông

## Done

- `src/environment/sky.ts:33` và `:136`: thay hai mặt trụ cũ ở 46 và 76 m. Nâng nếp cực quang hai bên, giữ hướng trăng và PMREM hiện có.
- `src/environment/horizon.ts:54`: hai dãy tuyết cách tâm khoảng 211 và 282 m. Độ cao, thị sai, màu và sương khác nhau. Hạ đèo theo hướng trăng.
- `src/environment/horizon.ts:97` và `:109`: vành thông từ 80 m. Bốn mẫu cây, hai tấm giao nhau gần làng và một tấm hướng camera ở xa, gộp một lượt vẽ. Bóng chân cây theo vị trí thực được ghi một lần vào bản đồ R8 512×512.
- `src/environment/horizon.ts:178`, `:206`, `:270`: phố bờ bắc và sông dùng chung đường uốn. Đèn vàng phản chiếu trên băng, bờ phủ sương giá, tuyết hắt sắc cực quang, sương lướt qua thung lũng theo gió và sáng hơn về phía trăng. Dùng `uTime`, `uWind`, `uReveal` có sẵn. Không thêm hàm cập nhật CPU hay cấp phát từng khung cho chân trời.
- `src/environment/assets.ts:14`, `src/environment/horizon.ts:17`: tier 0 chỉ nạp một ảnh nền địa hình, chia panorama thành ba dải có viền đệm trên một WebP 1024×1008. Nếu thiếu lớp chi tiết ở tier 1/2, nhả ảnh tải dở và dùng bản vẽ sẵn. `src/environment/forest.ts:29` giới hạn cả bộ nhớ và số thông GLB vẽ gần, kể cả khi ảnh thay thế không tải được.
- `src/environment/horizon.test.mjs:1`: kiểm lựa chọn tài nguyên, giới hạn hình học, tọa độ hữu hạn, đường nối atlas, khoảng cách cây, hủy texture và mất ảnh phố.

## Evidence

### Ảnh đã mở

Đã xem 77 ảnh trong `lanes/review/` trên ba bảng ghép và mở riêng `r6-explore-667.jpg`, `r19-perf-667.jpg`, `issue-santa-spot-pine.jpg`, `issue-santa-spot-terrain.jpg`. Hai ảnh Santa là bối cảnh lịch sử, không phải bằng chứng đã chạy lại hành trình Santa. Không di chuyển NPC hay sửa camera của lane khác.

Đã mở từng ảnh bên dưới. Đây là **khung render ngoại tuyến** từ hình học, texture và shader của worktree, không phải ảnh chụp trình duyệt. Dùng Node 24 và Three để xuất cảnh, ANGLE OpenGL ES 3 trên D3D11 để biên dịch, vẽ và đọc pixel. Bao gồm địa hình và nhà của làng, `uTime=4.5`, `uWind=.35`, `uReveal=1`. Sau lần xem đầu đã tăng mật độ thông, thêm bóng chân, giảm độ cong bờ, khử viền đỏ trên mái và chỉnh phần tiếp giáp nền tier 0 để không lộ góc vuông.

| Máy ảnh | Tier 1, 667×375 | Tier 2, 1366×768 | Tier 0, 667×375 |
| --- | --- | --- | --- |
| Quảng trường `(5,3.1,10)` nhìn `(1,11,-35)`, FOV 44° | [Mở ảnh](proof5/plaza-t1-667x375.jpg) | [Mở ảnh](proof5/plaza-t2-1366x768.jpg) | [Mở ảnh](proof5/plaza-t0-667x375.jpg) |
| Bay 60 m `(6,60,-12)` nhìn `(0,31,-143)`, FOV 58° | [Mở ảnh](proof5/sleigh-t1-667x375.jpg) | [Mở ảnh](proof5/sleigh-t2-1366x768.jpg) | [Mở ảnh](proof5/sleigh-t0-667x375.jpg) |

Góc phụ: [mép rừng](proof5/bank-t1-667x375.jpg), [hướng nam](proof5/south-t1-667x375.jpg), [hướng đông tier 1](proof5/east-t1-667x375.jpg), [hướng đông tier 0](proof5/east-t0-667x375.jpg). Ở quảng trường, nhìn thấy các đỉnh núi hai bên mái; sông và phố hiện rõ khi lên cao, không xuyên qua nhà.

Ba nguồn từ `node tools/gen-image.mjs` với astra-local, `opaque 1536x1024`: `alpenglow.png`, `silver-firs.png`, `quay.png`. Đã xem cả ba trước khi xử lý nền đỏ, ghép, nén WebP và xem lại. Ảnh gốc, script và log đo cục bộ trong `assets-src/D-environment/` được gitignore. Không cần công cụ này để chạy ứng dụng.

### Kiểm tra và kích thước

Lần đầu `node --test` dừng ở `tools/vrm/codec.mjs:8` do worktree thiếu `sharp`. Đã sao chép `package.json` và `package-lock.json` vào thư mục trống `assets-src/D-environment/verify5`, chạy `npm ci --prefix assets-src/D-environment/verify5 --ignore-scripts --no-audit --no-fund --prefer-offline` ở đó rồi đặt `$env:NODE_PATH=(Resolve-Path assets-src/D-environment/verify5/node_modules).Path` trong shell kiểm tra. Không thay đổi `node_modules` dự án, dependency hay lockfile. Đuôi đầu ra thật:

```text
> node --test src/environment/horizon.test.mjs
ℹ tests 4
ℹ pass 4
ℹ fail 0

> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

> node --test
ℹ tests 216
ℹ suites 0
ℹ pass 216
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8560.5825
node --test exit 0

> npx vite build
✓ 191 modules transformed.
dist/assets/index-K8JO-Wjw.js                   810.48 kB │ gzip: 310.54 kB
✓ built in 571ms
vite exit 0
```

Mốc `701cc79`: `index-DzDMBrZC.js` 800,13 kB, gzip 307,19 kB. Chênh JS chính **+10,35 kB**, gzip **+3,35 kB**. Pillow đối chiếu `public/textures/env` với `dist`: `17 WebP 1929272 bytes, dimensions OK; byte-identical dist`. Tăng 690.276 byte kể cả các biến thể, dưới trần 2,5 MB. Tối đa 1024 px tier 0/1 và 2048 px tier 2. `git diff --check` sạch.

### Ngân sách

`cost()` đếm draw / tam giác từ hình học toàn môi trường D sau update, nhân instance, tính draw của Points nhưng không quy điểm ra tam giác. Tám tổ hợp pine/cabin/gifts GLB trên ba tier, mỗi tổ hợp hai góc chính và 72 vị trí/hướng phụ. Hàng cực đại lấy riêng từng chỉ số. Không tính PMREM lúc khởi tạo hay module khác.

| Phạm vi | Tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: |
| Chỉ chân trời | 1 / 576 | 6 / 19.556 | 6 / 36.386 |
| D không GLB | 15 / 14.444 | 20 / 40.262 | 20 / 71.450 |
| D đủ GLB | 14 / 50.409 | 19 / 80.137 | 19 / 118.993 |
| D cực đại quan sát | 18 / 50.409 | 23 / 80.137 | 23 / 118.993 |
| Trần | 25 / 60.000 | 25 / 120.000 | 25 / 300.000 |

Tier 1/2: núi 2, rừng 1, sông và nền 1, phố 1, sương 1 (`forceSinglePass`). Tổng tăng 4 lượt so với hai trụ cũ. Lệnh đo cục bộ từ gốc worktree, các nhóm chạy trong shell riêng:

```powershell
python -X utf8 assets-src/D-environment/plates5.py
& ./assets-src/D-environment/shots5.ps1

$env:VILLAGE='0'; $env:MASK='0,1,2,3,4,5,6,7'; $env:CHECK='1'
node assets-src/D-environment/preview5.mjs

$env:VILLAGE='0'; $env:PROFILE='1'; $env:TIERS='1'; $env:SHOTS='plaza,sleigh'
& ./assets-src/D-environment/shots5.ps1
```

```text
mask=7 tier=0 horizon=1/576 upperBeforeCull=14/39177 maxSampled=14/50409
mask=7 tier=1 horizon=6/19556 upperBeforeCull=19/65173 maxSampled=19/80137
mask=7 tier=2 horizon=6/36386 upperBeforeCull=19/96555 maxSampled=19/118993
EXT_disjoint_timer_query, draws 16 frames 64 disjoint 0 min/median/p95 ms [0.0379 0.0399 0.9705]
offline framing: plaza-1 (667, 375)
EXT_disjoint_timer_query, draws 15 frames 64 disjoint 0 min/median/p95 ms [0.0276 0.0317 0.8978]
offline framing: sleigh-1 (667, 375)
```

## Not verified / risks

- Theo `coord.md`, không chạy browser/dev server. Ảnh kiểm bố cục không gồm cây chính, nhân vật, xe, giao diện hay hậu kỳ bloom/AgX. Dùng vật liệu thay thế gần đúng cho PBR và đích PMREM giả. Không xác nhận góc cắt thực trên tuyến bay Y. Thời gian GPU chỉ là phép đo ngoại tuyến riêng D trên RTX 3060, 20 khung làm nóng, 64 khung đo, không chứng minh 60 fps hoặc ≤2,5 ms trên điện thoại.
- Khi hướng camera chúc xuống về đông từ 60 m, phần **trong** vành thông có thể thành mảng xanh trống. `src/village/materials.ts:28` pha hoàn toàn về màu sương khi cách 69 m, `src/village/architecture.ts` loại nhà theo ngưỡng 45/58/68 m. Không chỉnh hai tệp ngoài lane. Tier 0 là tranh tĩnh, không tách thị sai từng cây.

## Requests to coordinator

Kiểm lại đường bay thật cùng Y và lane làng, nhất là góc chúc xuống ở cao độ 60 m, khoảng hiện nhà và mật độ sương. Đo chênh lệch GPU với nhóm D trên điện thoại tier 1 ở cùng vị trí, DPR và thời điểm. Không cần đổi hợp đồng.
