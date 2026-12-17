# PF8: tải nguội sau khi ghép vòng 40

## Done

**415/415 test đạt.** Trung vị vào làng của 10 lượt là **12,248 giây**, so với **15,829 giây** của 5 lượt đối chứng cùng vòng 40. Riêng `createVillage` giảm **1.123 → 325,5 ms**. Mở phong bì dưới 2 giây ở 9/10 lượt; điều khiển được dưới 12 giây ở 5/10. Chưa khôi phục ổn định mốc 11,667 giây của PF6.

- `5b463a7`: hoàn tất merge đang dở giữa `812d138` và main `c489c01` (vòng 40). [Nhân vật](../../src/character/index.ts#L47) giữ `Partner`, hướng điều khiển CT2 và [manifest VRM](../../src/character/vrm-manifest.ts#L3) có bảo vệ Node. So với main, tệp này chỉ khác ở import và đường nạp trong `actor`. Camera, physics, framing, moments và các test CT khớp main. V21 đạt cả hai vai; V22 GLB và AN3 không đảo phía khi ôm.
- Hai xung đột khác: [cabin](../../src/environment/index.ts#L122) dùng cùng ánh sáng bình minh cho cả bản tạm và mô hình thay sau, giữ cả chặn tải muộn và `disconnect`; [làng](../../src/village/index.ts#L35) giữ trò treo châu và chợ ngoài nhóm lưới bị thay khi tải chi tiết.
- `c399702`: [gói nhẹ](plaza.mjs#L5) có thêm nhành thông 144×144, ánh kim nhân vật 128×128 và hai trạng thái giày chạy trên atlas 128×64. Dùng đúng WebP gốc, không tạo bằng astra-local vì cần trùng hình khi nâng cấp. [Bộ nạp](../../src/render/plaza.ts#L13) thay các URL base64 dài trong biến CSS kế thừa bằng URL Blob ngắn. Nếu không tạo được Blob thì dùng chuỗi cũ. Chỉ thu hồi khi ảnh đầy đủ tải thành công. [Gợi ý chạm](../../src/ui/walk-hud.css#L29) nằm trên nút chạy thay vì che hình giày. Không thay diện tích chạm, hoạt cảnh hay quy tắc đo.

## Evidence

### 0,8 giây nằm ở đâu?

Tách đúng các lượt ở giữa khi **xếp theo thời gian đi bộ**, không cộng các trung vị độc lập. [PF6](shots/r6/cold1.json) dùng `cold1`; [PF7](shots/r7/runs.json) lấy trung bình `new-3` và `direct-3` trong 10 lượt `new` + `direct`. Số liệu ms lấy từ các mốc đã làm tròn.

| Lượt | Điều hướng → nút sáng | Nút sáng → `story:seal` | Seal → đi được | Tổng |
|---|---:|---:|---:|---:|
| PF6 cold1 | 9561 | 656 | 1450 | 11667 |
| PF7 new-3 | 9054 | 1898 | 1292 | 12244 |
| PF7 direct-3 | 9327 | 1138 | 2458 | 12923 |
| Chênh tại trung vị | −370,5 | **+862** | +425 | **+916,5** |

Khoảng tăng lớn nhất là **sau khi nút sáng, trước khi xử lý mở quà**, gồm chờ khung, kiểm tra điểm chạm và phát sự kiện. [new-3](shots/r7/new-3.json) có tác vụ dài 370 ms lúc 9.053 và 866 ms lúc 10.052. Trong cả hai loạt cũ, trung vị thời điểm JS chính tải xong chỉ tăng 5.230 → 5.250 ms. Không có bằng chứng tải manifest VRM làm mất thêm 0,8 giây.

Dựng lại `d29fee6` và `812d138` trong hai thư mục riêng, chạy 3 cặp xen kẽ. Trung vị đi 12.389 → 13.396 ms, nhưng riêng đoạn từ module cuối tới `scene-ready` tăng 723 → 1.374 ms. Hai lượt có profiler chỉ cách nhau 102 ms. Như vậy độ trễ không cố định ở một hàm hay một commit. Không quy chênh lệch lịch sử cho `sprig.webp`: nó chỉ xuất hiện ở vòng 40.

**Hai chi phí trực tiếp đã xử lý:**

1. [paints](../../src/village/materials.ts#L11) đợi toàn bộ texture qua `Promise.all`. `sprig.webp` mới không có trong gói, nên 5/5 lượt đối chứng đợi thêm GET 27.202 B mất 708–715 ms, chưa tính xếp hàng. [old-3](shots/r8/old-3.json) bắt đầu làng lúc 6.837, nhận nhành thông từ 6.977 tới 7.692. 10/10 lượt mới không còn GET riêng trước khi đi cho nhành thông, `character/gilt.webp` hay `sprint.webp`. Ánh kim và giày không phải hai request chặn làng.
2. Bốn atlas PF7 có tổng 39.660 ký tự CSS, thêm giày thành 47.148. Tải ảnh một lần thành Blob để tránh đưa toàn bộ base64 vào style của `html`. Trong profiler có các lần tính lại layout đồng bộ khi chuyển pha, focus và mở hộp thoại di động. Từ nút sáng tới seal, trung vị 5 lượt đối chứng là 1.023 ms, 10 lượt mới 697,5 ms. Đây là kết quả chung, không phải riêng hiệu ứng Blob.

### Profile lần đầu

[Mẫu CPU và khung dài](shots/r8/profile.json) cùng [số tổng hợp](shots/r8/runs.json). Bật `PF_PROFILE=1` trong bản sao tạm của `round6.mjs`, thêm `PerformanceObserver` loại `long-animation-frame` và ghi `pointerdown`, `pointerup`, `click` ở capture. Không dùng các lượt này để tính bảng tải nguội. `topSelfMs` cộng `timeDeltas` theo đỉnh stack, gồm cả đoạn sau đi tới khi chụp. `frames` là `[bắt đầu, độ dài, renderStart, styleAndLayoutStart, scripts]`; scripts chỉ giữ đoạn trên 25 ms, cột cuối là `forcedStyleAndLayoutDuration`. Cột bố cục dưới đây cộng các đoạn ấy của khung giao với khoảng `enabled − 50 ms` tới `walk`, không phải tổng thời gian CPU.

| Một lượt mỗi bản, ms | Làng | Bố cục đồng bộ | Nút sáng → seal | Đi được |
|---|---:|---:|---:|---:|
| PF6 | 418 | 605,7 | 633 | 11414 |
| PF7 | 231 | 676,2 | 651 | 11516 |
| Vòng 40 sau merge | 1212 | 744,6 | 705 | 12547 |
| Thêm ảnh gói nhẹ, còn base64 | 371 | 567,7 | 651 | 11165 |
| PF8 cuối | 424 | 508,8 | 589 | 11218 |

Không giữ thử nghiệm ngừng vẽ cảnh dưới phong bì: bấm sớm hơn nhưng dồn công việc sang sau seal, tổng 11.887 ms ở lượt thử. Thử riêng hoãn CSS của màn ẩn bị timeout 30 giây tại `waitForFunction(() => pf6.envelope)`, không có mốc phong bì dù nút sáng. Đã bỏ cả hai thử nghiệm, kiểm diff rỗng so với `c399702` và dựng lại đúng mã SW `09cbb29c9f5e0b017977`.

### Bảng tải nguội

[Harness PF6 không sửa](round6.mjs#L15). Chromium 158.0.8127.18 headless, một trình duyệt mỗi lượt, cache mới, touch 667×375 DPR 2, RTX 3060, CPU 4×, SW bật. Loopback HTTP, 562,5 ms mỗi phản hồi, 180.000 B/s dùng chung, Brotli. Mở quà, Bỏ qua, từ chối toàn màn hình, Dạo làng; mốc `walk` cần `data-walk` và player active qua rAF, sau đó `KeyW` phải dịch trên 150 mm. `HTML` là lúc máy chủ thấy yêu cầu đầu tiên so với điều hướng, không trừ khỏi kết quả. Byte tính cả thân phản hồi dở dang, không tính header. Mỗi nhóm chạy mới, cũ, mới. Không loại lượt chậm.

| Lượt | HTML ms | Phong bì ms | Làng ms | Nút sáng ms | Đi được ms | B tới lúc đi | Dịch mm |
|---|---:|---:|---:|---:|---:|---:|---:|
| old-1 | 4686 | 5479 | 1123 | 15117 | 17631 | 1521731 | 195 |
| old-2 | 406 | 1174 | 966 | 11010 | 16535 | 2250916 | 234 |
| old-3 | 17 | 804 | 1202 | 11871 | 15829 | 1918256 | 189 |
| old-4 | 40 | 809 | 1126 | 10844 | 13617 | 1717389 | 233 |
| old-5 | 5 | 783 | 1095 | 11411 | 15317 | 1913850 | 265 |
| **Trung vị cũ** | 40 | 809 | 1123 | 11411 | **15829** | 1913850 | 233 |
| new-1 | 1584 | 2381 | 258 | 10731 | 13494 | 1579862 | 309 |
| new-2 | 4 | 807 | 461 | 9742 | 11521 | 1379493 | 230 |
| new-3 | 5 | 790 | 341 | 9259 | 11229 | 1402121 | 170 |
| new-4 | 2 | 745 | 310 | 9052 | 12779 | 1721275 | 254 |
| new-5 | 3 | 780 | 352 | 9457 | 11620 | 1452503 | 224 |
| new-6 | 3 | 779 | 391 | 9872 | 13072 | 1641758 | 192 |
| new-7 | 3 | 849 | 284 | 9129 | 11166 | 1426754 | 178 |
| new-8 | 3 | 775 | 282 | 8923 | 11717 | 1539839 | 225 |
| new-9 | 5 | 815 | 372 | 9590 | 13813 | 1829077 | 272 |
| new-10 | 5 | 809 | 252 | 12167 | 14297 | 1670598 | 277 |
| **Trung vị mới** | 3,5 | 798,5 | 325,5 | 9523,5 | **12248** | 1559850,5 | 227,5 |

19/19 module, không lỗi ghi nhận ở 15 lượt. Tier 0 tại mốc đi: cả hai bản **62 lượt vẽ, 172.770–172.778 tam giác, 332 collider**. JS chính 969.990 → 970.367 B, Brotli 334.679 → 334.940 B. CSS Brotli 45.004 → 45.048 B. Gói quảng trường Brotli 131.847 → 148.139 B, vẫn dưới trần 150.000 B. Giảm byte tới lúc đi không có nghĩa tổng tài sản nhỏ hơn: phần GLB đã truyền trung vị 604.285 → 346.989 B do vào làng sớm hơn.

### Ảnh đã mở

Đã xem 112 ảnh `lanes/review/` qua ba bảng và mở riêng [màn đầu](../review/r12-first-visit-667.jpg), [cảnh 667](../review/r24-ingame-667.jpg), [orbit CT](../review/r32-ct-orbit-667.jpg), [tóc S12](../review/r36-s12-game.jpg), [so cận T7](../review/r36-t7-compare.jpg). Cũng đã xem ba cặp ảnh gốc/ảnh nhỏ, 15 ảnh `moving` của bảng trên và 5 ảnh profiler.

- [Cũ](shots/r8/old-3.jpg) so với [mới](shots/r8/new-8.jpg) và [waterfall mới](shots/r8/new-8.json): cùng bố cục, cây, hộp quà và hai người. Bản cũ không thấy giày chạy; bản mới có giày riêng dưới gợi ý nhảy. `new-8` là lượt thứ năm sau sắp xếp theo thời gian, không phải trung vị hai lượt giữa.
- Lượt [ảnh riêng](shots/r8/views.json): [phong bì](shots/r8/envelope.jpg) tới [nút sáng](shots/r8/enabled.jpg) thấy dấu sáp, chữ có dấu và hai căn nhà. [Vừa đi](shots/r8/walk.jpg) và [đang đi](shots/r8/moving.jpg) có giày ngay từ đầu, atlas và mặt tiền còn nhẹ. Ảnh giày đầy đủ chỉ về lúc 57.283 ms. SW được yêu cầu lúc 68.160 ms, sau mốc đi 11.954 ms.
- [Cận sau tải](shots/r8/detailed.jpg): kẹp tóc, vành mũ, cúc sao, len, cửa và lan can hiện rõ hơn. Mái che một mắt, vùng da sáng và mép tóc còn răng cưa ở tier 0. Chụp tại 71.937 ms sau khi có cả hai `Face`, `house_01/glb` và `memory-0`: 6 ảnh tương tác, 337 collider, 49 lượt vẽ và 143.697 tam giác ở góc này. Không coi đó là mốc đã tải mọi texture.

### Lệnh và đuôi log thật

Node v24.18.0. Test kiểm gói ban đầu thất bại vì `pack.icons.sprint` là `undefined`, sau đó đạt. [Test PF8](plaza.test.mjs#L95) kiểm đúng nguồn nâng cấp và không thu hồi ảnh nhỏ trước khi tải thành công. Các lệnh sau exit 0:

```text
node --test lanes/CT-control/control.test.mjs lanes/CT-control/pair.test.mjs lanes/PF-perf/manifest.test.mjs lanes/PF-perf/plaza.test.mjs src/village/doors.test.mjs src/environment/dawn.test.mjs
ℹ pass 55
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4508.6798

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 415
ℹ suites 0
ℹ pass 415
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 17387.7005

npx vite build
dist/assets/index-CtC6g2E-.js                   970.36 kB │ gzip: 369.88 kB
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 847ms

node deploy/prepare.mjs
sw 09cbb29c9f5e0b017977: index.html + 303 resources
MB (original): assets=2.892 characters=5.718 gift=1.385 icons=0.690 .=0.033 models=10.606 sound=0.940 textures=12.346 ui=1.228 wardrobe=4.691
312 files, 38 pairs | bytes: original=40527952 gzip=919985 br=855621 disk=42303558

$env:VERIFY_DIST=1; node --test server/sw.test.mjs src/story/postcard.test.mjs
ℹ offline 304/304, 09cbb29c9f5e0b017977
✔ built index.html embeds one self-contained postcard without Google Fonts (5.584ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 630.222
```

Để tái lập, dùng bản `dist` sau Vite và prepare của `5b463a7` tại `$control` và bản `c399702` tại `dist`, không chạy song song. Dùng `PF_PROFILE=1` riêng để lấy profile CPU. Tên tệp quà trong log chia sẻ đã ẩn.

```powershell
$control='assets-src/PF-perf/pf8/control'
$env:QA_CHROME=(Get-ChildItem $env:LOCALAPPDATA\ms-playwright\chromium-*\chrome-win*\chrome.exe | Select-Object -Last 1).FullName
$env:PF_PROFILE=$env:PF_LOCAL=$env:PF_STILLS=$env:PF_NATURAL=$env:PF_SETTLE=$null
foreach ($batch in 1..5) {
  node lanes/PF-perf/round6.mjs "repro-new-$($batch*2-1)" dist
  node lanes/PF-perf/round6.mjs "repro-old-$batch" $control
  node lanes/PF-perf/round6.mjs "repro-new-$($batch*2)" dist
}
$env:PF_STILLS=1; $env:PF_SETTLE=1
node lanes/PF-perf/round6.mjs repro-views dist
```

## Not verified / risks

Chênh 3.581 ms của cả hành trình không thể quy hết cho mã. Máy có tải khác nhau, riêng `old-1` mất 4.686 ms trước khi server thấy yêu cầu HTML; `new-1` mất 1.584 ms. Có tác vụ dài 1.266 ms lúc nút sáng ở `new-4`. Không xác nhận điện thoại thật, HTTPS riêng, VRM tùy chọn đang chạy, hai máy đồng thời hoặc mọi góc tier 1/2. Cảnh báo chunk >900 kB đã có ở đối chứng. Mốc tích hợp là vòng 40, không gồm các thay đổi main về sau.

## Requests to coordinator

Đo lại trên máy nhàn và điện thoại thật, đặc biệt thời gian từ lúc nút sáng đến lúc mở quà. Khi thêm texture vào `paints` tier 0, kiểm waterfall để không đưa một lượt chờ mạng mới vào luồng mở làng.
