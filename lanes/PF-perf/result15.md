# PF15: đi bộ trên điện thoại, giữ độ nét PF14

Nhánh `lane/pf-perf`, nền `c2fadea2b685ce2c803a75452cdcfc9bc439cc2f`. Bản đo sau cùng: `dist/assets/index-CGIEXtE6.js`, SW `72fbb5fca03ef19de7ac`.

**Đạt cả hai lần đo 6×, giữ gần 30 FPS ở 4×. Tier 1 không vượt 80 lượt vẽ hoặc 450.000 tam giác ở bất kỳ khung nào trong 4.137 khung.** Không giảm độ phân giải so với PF14. Đây là số đo Chromium giả lập, không phải số đo máy thật.

## Ngân sách đi bộ tier 1

[JSON 12 vòng](shots/r15/walk.json) và [dữ liệu từng khung](shots/r15/intervals.json.gz). Cột vượt đếm hợp của hai điều kiện, không cộng hai lần. Đỉnh mỗi đại lượng lấy độc lập. `tier`: ép tier 1 ở 667×375 DPR 2; `wide`: UA iPhone tự chọn tier 1 ở 844×390 DPR 3. Hai tuyến này đo 1×, không dùng để báo kết quả CPU 6×. Trước = base, sau = m.

| Tuyến | Buffer | Khung | Draw đỉnh | Tam giác đỉnh | Vượt | FPS | p95 ms | Tệ nhất ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| tierbase/1 | 1334×750 | 2075 | 87 | 548.316 | 1290 | 58,52 | 20,2 | 438,9 |
| tierm/1 | 1334×750 | 2068 | 75 | 435.611 | 0 | 57,94 | 20,1 | 383,7 |
| widebase/1 | 2080×961 | 2075 | 87 | 558.660 | 1455 | 58,47 | 20,1 | 451,1 |
| widem/1 | 2080×961 | 2069 | 75 | 442.213 | 0 | 57,97 | 20,1 | 393,7 |

Chụp riêng khung xuất phát sẽ bỏ sót đỉnh ở chợ. Trên màn rộng còn dư 5 lượt vẽ và 7.787 tam giác ở đỉnh. Hai tuyến sau vẫn có 10 và 9 khung trên 50 ms; giảm ngân sách hình học không có nghĩa là đã hết khựng.

## CPU khi đi bộ

Cấu hình PF10 giống PF14: Chromium touch mặc định, 667×375, DPR 2, tự chọn tier 0, scale 0,75, DPR thực 1,5 và buffer 1000×562 cả trước và sau. Không ép tier cho các lượt này. Mục tiêu 6× mỗi lượt: FPS trung bình ≥28, p95 ≤50 ms, <3% khung dài. Trước = a/a2, sau = m/m2.

| Lượt / hệ số | FPS | p50 / p95 ms | >50 ms | Tệ nhất ms | Draw giữa / đỉnh | Tam giác giữa / đỉnh | GPU giữa ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| a/6 | 23,69 | 40,2 / 58,4 | 155/856 (18,11%) | 93,3 | 43 / 67 | 159.341 / 311.261 | 10,800 |
| a2/6 | 24,42 | 39,1 / 58,3 | 107/875 (12,23%) | 139,1 | 43 / 68 | 158.319 / 319.015 | 9,962 |
| m/6 | 29,67 | 32,0 / 40,4 | 11/1037 (1,06%) | 79,7 | 40 / 63 | 149.210 / 281.777 | 6,318 |
| m2/6 | 29,73 | 32,0 / 40,3 | 13/1037 (1,25%) | 73,9 | 40 / 63 | 149.350 / 281.777 | 7,639 |
| a/4 | 29,88 | 30,1 / 40,2 | 3/1041 (0,29%) | 82,4 | 43 / 70 | 158.513 / 321.224 | 6,371 |
| a2/4 | 29,96 | 30,1 / 40,2 | 3/1043 (0,29%) | 91,8 | 43 / 70 | 158.513 / 322.312 | 6,309 |
| m/4 | 29,97 | 30,1 / 40,1 | 2/1046 (0,19%) | 84,9 | 40 / 63 | 149.049 / 281.777 | 5,276 |
| m2/4 | 29,96 | 30,1 / 40,1 | 2/1043 (0,19%) | 85,7 | 40 / 63 | 149.081 / 281.777 | 5,602 |

Gộp hai lượt 6×, trước: 24,05 FPS, p95 58,4 ms, 262/1.731 khung >50 ms (15,14%). Sau: **29,70 FPS, p95 40,3 ms, 24/2.074 khung >50 ms (1,16%)**. Cả hai lượt sau đều đạt riêng. Tải CPU máy dùng chung thay đổi giữa các lần thử, không quy toàn bộ chênh lệch FPS cho mã. Số hình học và độ phân giải được kiểm độc lập. [round15.mjs](round15.mjs#L14) tính lại trung bình, phân vị, khung dài, đỉnh và giới hạn buffer từ dãy gốc. Nhãn false ở a/a2 6× và tierbase/widebase là lỗi nền, cả sáu lượt sau đều true.

## Ảnh đã mở và kiểm tra

Mốc đối chiếu: [ảnh điện thoại bị rỗ R58](../review/r58/phone-overview-pixelated.jpg), [chi tiết PF14](../review/r62-pf14-sharp.jpg), [các góc nhân vật W8](../review/r62-w8-scenes.jpg). Dùng [round14.mjs](round14.mjs#L63) ở 844×390 DPR 3, giả lập trễ điều hướng 190 ms, mở cùng năm góc. Bên trái là nền PF14 trong checkout, bên phải là PF15. Từ trên xuống: toàn cảnh, biển, đi bộ đứng yên, chân dung, đang bước. Ảnh chi tiết cắt 724×428 từ ảnh thiết bị mỗi bên, không nội suy phóng to. Ảnh toàn cảnh được thu nhỏ. Tổng draw và tam giác từng mesh khớp bộ đếm cuối khung; không có lỗi WebGL.

| UA | Cấu hình trước = sau | Ảnh toàn cảnh | Cắt cận | Bộ đếm theo mesh |
|---|---|---|---|---|
| iPhone, 4 luồng | tier 1, 0,821656, DPR 2,464969, 2080×961 | [Xem](shots/r15/iphone-scene.webp) | [Xem](shots/r15/iphone-detail.webp) | [JSON](shots/r15/iphone.json) |
| Android, 8 luồng | tier 1, 0,821656, DPR 2,464969, 2080×961 | [Xem](shots/r15/android-scene.webp) | [Xem](shots/r15/android-detail.webp) | [JSON](shots/r15/android.json) |
| Android thấp, 4 luồng | tier 0, 0,75, DPR 2,25, 1899×877 | [Xem](shots/r15/low-scene.webp) | [Xem](shots/r15/low-detail.webp) | [JSON](shots/r15/low.json) |

| UA | Wide: draw / tam giác | Sign | Walk | Portrait | Motion |
|---|---|---|---|---|---|
| iphone | 64 / 379.044 → 63 / 371.540 | 59 / 303.298 → 58 / 294.374 | 79 / 498.912 → 69 / 378.470 | 56 / 248.440 → 55 / 238.092 | 79 / 498.722 → 69 / 377.192 |
| android | 64 / 379.044 → 63 / 371.540 | 59 / 303.298 → 58 / 294.378 | 80 / 498.914 → 70 / 378.472 | 56 / 248.248 → 55 / 238.092 | 79 / 498.722 → 69 / 377.192 |
| low | 57 / 257.426 → 57 / 257.430 | 49 / 161.027 → 49 / 161.031 | 65 / 301.175 → 63 / 285.387 | 45 / 161.094 → 45 / 160.522 | 44 / 156.523 → 42 / 156.509 |

- iPhone: đọc được dấu trong “Gửi Công Túa”, đường viền vàng, vân gỗ, nơ và ray tàu vẫn phân biệt được. Viền áo xa mảnh hơn. Một bông tuyết ở cạnh dưới biển không che chữ.
- Android: vẫn rõ đường len và viền mũ đỏ, kẹp tóc chấm sáng, mắt, vạch tròn trên ray. Khi đi, một số mặt nhà phía sau tối và ít phào hơn; đèn cửa sổ vẫn hiện. Cả hai UA tier 1 đều có 0 proxy.
- Low: nền chụp đúng lúc chớp mắt, bản sau mở mắt. Cùng thấy tóc mái, viền cằm, mép tuyết trên biển và các gói quà. Cây ở xa vẫn mềm hơn tier 1 khi đang đi. Tuyết, pháo hoa, tàu và pha bước không đồng bộ giữa hai lần chụp. Góc wide/sign trùng tọa độ; sai khác vị trí camera ở motion tối đa khoảng 0,018 m.

## Thay đổi

- [Góc nhìn ngoài phố](../../src/render/mobileTier.ts#L3): chỉ khi đang điều khiển ở tier 0/1, FOV ≥49° hoặc đang đi/chạy. Tránh bật lại toàn bộ mô hình khi camera tự thu hẹp ở chợ. [Hậu kỳ](../../src/render/post.ts#L180) dùng đường gom facade tương thích cả trên tier 1 nếu có WEBGL_multi_draw. Giữ nguyên FXAA, bloom, AgX và giới hạn điểm ảnh. Shadow map vốn tắt trên ba cấu hình thử.
- [Nhà và vật thể](../../src/village/architecture.ts#L170): tầm chi tiết ngoài phố 15 m cho nhà, 23 m cho nhà thờ, 11 m cho các vật có LOD khác. [Lưu thứ tự site tĩnh](../../src/village/architecture.ts#L205) để không tải lại ma trận khi camera dịch nhưng danh sách không đổi; tính lại biên khi thứ tự hoặc số lượng đổi. [Test](architecture.test.mjs#L15) kiểm cả đổi thứ tự, thu nhỏ và trở lại. Mẫu thử đầu dùng ghế không có GLB nên không có LOD riêng, đã đổi sang house_01, không sửa hành vi để chiều test.
- [Cắt theo camera](../../src/render/ranges.ts#L15): xét lại điều kiện động kể cả khi camera đứng yên, cắt cả ụ tuyết. [Đồ treo](../../src/ornaments/index.ts#L126) bỏ móc nhỏ và vật khuất phía sau tán khi xa, giữ sao và góc gần. [Cây](../../src/tree/index.ts#L126) giới hạn lớp lá kim và cành con ở xa. [Tuyết](../../src/particles/index.ts#L52) khi đi: 1.600 hạt và 72 tinh thể trên tier 1, giữ 900 và 36 trên tier 0.
- [Cảnh xa](../../src/render/distance.ts#L117): **chỉ tier 0** tạo ảnh có chiều sâu cho cây và xe đỗ. Tái dùng ngay từ bước đầu khi đủ xa, trả về mesh khi tới gần. Tier 1 vẫn vẽ mô hình, bỏ lớp phụ ở xa và viền VRM ngoài 3,2 m ở góc đường phố. Phục hồi layer và vật liệu trong finally. Giữ đèn trời có điều ước và dải lụa sau thử nghiệm giảm lớp.
- [Nhân vật](../../src/character/index.ts#L66): dùng chung palette trùng xương và ma trận nghịch đảo trong cùng một rig tier 1 như tier 0. [Xen kẽ pose](../../src/character/index.ts#L262) chỉ trên tier 0 đủ xa khi không ghép đôi, không có bạn mạng, không diễn hoạt đặc biệt. Không giữ nhân vật chính hai khung liền. [Xe và tuần lộc](../../src/santa/visit.ts#L286): giảm cập nhật khi đã đỗ ở xa, xét khoảng cách đến tâm đàn lúc đi ngang. Không sửa VRM, camera, điều khiển, cấu hình chất lượng hay tài nguyên ảnh. Không cần astra-local: thay texture sẽ làm nhiễu so sánh độ nét và không xử lý chi phí CPU.

## Chẩn đoán và cách đo

[round10.mjs](round10.mjs#L16) chạy 17 mốc quảng trường, cây, chợ, xe Noel qua hai con trỏ chạm. Chromium 158.0.8127.18, Windows, i5-13500, RTX 3060 ANGLE D3D11, một trình duyệt tại một thời điểm, mask 0xfff. Mỗi vòng mở trình duyệt mới. Không bỏ khung khựng; FPS = 1.000 × số khoảng / tổng ms. p95 lấy mẫu đã sắp tại floor(0,95 × N), khung dài tính nghiêm ngặt >50 ms. GPU là trung vị truy vấn nếu có, không phải tổng thời gian khung. Hai VRM được kiểm tra riêng thân + mặt (19.584 và 17.460 tam giác) và WinterKnit (1.377 và 640).

Lượt chẩn đoán 6× riêng trên bản thử C (đã gom facade, cắt ụ tuyết và viền xa): 20,18 FPS, 328/761 khung dài. Phân loại bằng [read12.mjs](read12.mjs): 187 draw, 101 rig, 28 DOM, 10 update, 1 chương trình, 1 hỗn hợp. Trung bình 5,60 ms ma trận nhân vật, 1,29 ms xương, 3,72 ms UpdateLayoutTree; không có khung chụp relief. Trace có chi phí riêng, không dùng để kết luận đạt ngưỡng. Bản trung gian L trước khi xử lý bước đầu và đàn tuần lộc đạt 27,30 và 29,04 FPS, 34/962 và 19/1.016 khung dài. Không tính các lượt thử vào bảng nghiệm thu.

## Lệnh tái lập và đầu ra

Dựng nền ở checkout riêng của `c2fadea` bằng `npx vite build --outDir assets-src/PF-perf/r15/base`, đặt thư mục build đó tại `$base` trong checkout thử. Dùng cùng harness PF15 cho trước/sau. Tên file phép đo thêm tiền tố `pf15` và hậu tố `x` cho hệ số. Chỉ bật PF_DRAWS cho ảnh, không bật trace và không bọc từng draw khi đo FPS.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node --test lanes/PF-perf/distance.test.mjs lanes/PF-perf/facades.test.mjs lanes/PF-perf/pendants.test.mjs lanes/PF-perf/ranges.test.mjs lanes/PF-perf/mobileTier.test.mjs lanes/PF-perf/skinPalettes.test.mjs src/mobile/pacing.test.mjs src/tree/scale.test.mjs src/santa/santa.test.mjs
node --test lanes/PF-perf/architecture.test.mjs
npm run typecheck
npm run check:dau
node --test
npx vite build
node deploy/prepare.mjs
$env:VERIFY_DIST='1'; node --test server/sw.test.mjs; $env:VERIFY_DIST=$null
$base='assets-src/PF-perf/r15/base'
$me=Get-Process -Id $PID; $mask=$me.ProcessorAffinity
try {
  $me.ProcessorAffinity=0xfff; $env:PF_WALK_ONLY=1
  foreach($label in 'pf15a','pf15a2'){node lanes/PF-perf/round10.mjs $label $base 6 4}
  foreach($label in 'pf15m','pf15m2'){node lanes/PF-perf/round10.mjs $label dist 6 4}
  $env:PF_TIER1=1
  node lanes/PF-perf/round10.mjs pf15tierbase $base 1
  node lanes/PF-perf/round10.mjs pf15tierm dist 1
  $env:PF_TIER1=$null; $env:PF_IPHONE=1
  node lanes/PF-perf/round10.mjs pf15widebase $base 1
  node lanes/PF-perf/round10.mjs pf15widem dist 1
  $env:PF_IPHONE=$null; $env:PF_DRAWS=1
  node lanes/PF-perf/round14.mjs pf15draw $base
  node lanes/PF-perf/round14.mjs pf15m dist
} finally {
  $me.ProcessorAffinity=$mask; $env:PF_WALK_ONLY=$env:PF_DRAWS=$env:PF_TIER1=$env:PF_IPHONE=$null
}
node lanes/PF-perf/round15.mjs m
git diff --check
```

Bundle chính: 993.949 → 994.770 byte (+821); nén lại cả hai bằng cùng Node gzipSync: 375.550 → 376.020 byte (+470). Cảnh báo chunk >900 kB tồn tại từ nền. Đuôi log thật, chuẩn hóa ký hiệu terminal:

```text
ℹ tests 49
ℹ pass 49
ℹ fail 0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits
ℹ tests 516
ℹ pass 516
ℹ fail 0
ℹ skipped 0
ℹ duration_ms 18905.2521
dist/assets/index-CGIEXtE6.js                   994.77 kB │ gzip: 378.42 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 656ms
sw 72fbb5fca03ef19de7ac: index.html + 310 resources
ℹ offline 311/311, 72fbb5fca03ef19de7ac
ℹ tests 7
ℹ pass 7
ℹ fail 0
```

## Giới hạn và đề nghị điều phối

Đã sửa lỗi xuất lại WebP trên Windows (Sharp báo không mở được tệp đã có) bằng cách mã hóa vào buffer rồi ghi tệp, chạy lại thành công cả ba bộ. Không thay số liệu nguồn. Không chạy trên Safari hoặc điện thoại vật lý; chưa kiểm nhiệt dài hạn, mọi tổ hợp trang phục, camera tùy ý hoặc thiết bị không có WEBGL_multi_draw. Đề nghị lặp tuyến trên máy thật sau tích hợp, chú ý thời điểm chuyển LOD ở chợ và các khung dài đơn lẻ trên tier 1. Không cần đổi API hay cài thêm gói.
