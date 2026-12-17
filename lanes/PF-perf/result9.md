# PF9: mở thư trước khi dựng xong cây

## Done

**10/10 lượt nguội đọc được thư thật trước 3 giây** trên profile V10. Trung vị bấm được cả phong bì lẫn “Mở quà” sau 1.035,5 ms, thấy thư sau 1.975 ms, đi bộ sau 9.441 ms. Lượt chậm nhất tới thư là 2.856 ms. Các mốc đều từ navigation, không lấy phong bì tĩnh làm nút bấm.

- [Lời mời](../../src/net/invitation.ts#L39) nhận quyền HTTPS như trước rồi dựng form và tải cấu hình ưu tiên cao, không đợi Three.js. Dùng chung yêu cầu với [thư dự phòng](../../src/net/boot.ts#L2); không nhúng nội dung riêng vào HTML hay pack. Không can thiệp vào main, hợp đồng sự kiện, quyền phòng hoặc thời điểm đăng ký SW.
- [Form](../../src/story/view.ts#L181) dùng một DOM, một chỗ kiểm mật mã, cùng tên NFC và chữ ký. Chạm sớm mở ngay thư có thể cuộn, có “Đang thắp cây…” và [vòng tải](../../src/story/arrival.css#L5). Đóng hoặc Escape hủy lượt đang chờ. [Khi cảnh sẵn sàng](../../src/story/index.ts#L78), nối đúng yêu cầu một lần nếu mật mã không thay đổi, [bay thẳng tới cây](../../src/story/opening.ts#L6) không đợi thêm 1,6 giây mở bì. Chạm sau khi cảnh sẵn sàng vẫn có hoạt cảnh mở bì đầy đủ.
- [HTML](../../src/story/postcard.html#L59) và [meter](../../src/story/load.ts#L3) hiển thị dung lượng nén của phản hồi HTTP(S) đã xong, không đếm lại ảnh data/blob, không cộng lỗi. Vòng cung phản ánh bước boot, số ở giữa là byte thực, không dự đoán tổng. Tôn trọng giảm chuyển động. Mỗi lượt quan sát được 18 đến 29 số đo tăng dần.
- [Plugin](plaza.mjs#L65) ưu tiên entry lời mời. TTFB 150 ms không qua ngưỡng cũ 350 ms nên bản gốc nạp nguyên làng ngay cả khi tier 0. Từ 140 ms trên thiết bị con trỏ thô dùng pack đã có, trừ tier 1/2 chỉ định. Hoãn lớp lót ẩn và để chi tiết làng, ảnh kỷ niệm, bản đầy đủ của vật liệu nâng cấp sau. Không sinh texture bằng astra-local: tái dùng giấy, dấu sáp, hoa và viền holly có sẵn để bảo toàn nét gốc và giảm tải.

## Evidence

### Mười lượt production độc lập

[Harness PF9](round9.mjs#L15) dùng cùng [máy chủ HTTPS Brotli](../../tests/e2e/production.mjs) và thông số [V10](../../tests/e2e/round10.mjs#L144), Chromium 158.0.8127.18, 667×375 cảm ứng, DPR 2, 4× CPU, RTT 150 ms, 500.000 B/s xuống và 125.000 B/s lên, cellular4g. Mỗi lượt một BrowserContext mới, không bật lại cache cũ. Một trình duyệt tại một thời điểm.

Từ commit điều hướng, đo từng khung: cả hai nút enabled, không inert, kiểm hit-test tại tâm cả hai; lượt lẻ chạm phong bì, lượt chẵn chạm “Mở quà”. Thư cần đoạn có chữ thật, hit-test và opacity giấy > 0,5. Chỉ bỏ qua đề nghị toàn màn hình, không nhảy qua hoạt cảnh bay. Đi bộ = player.active cùng HUD hiện. Cột cuối là tổng transferSize của resource đã hoàn tất theo responseEnd, không phải dung lượng dở dang, không gồm HTML (11.340 B mới, 11.438 B cũ). [Số liệu lượt đo](shots/r9/runs.json).

| Lượt | Nút ms | Chạm ms | Thư ms | Cảnh ms | Đi ms | B nút | B chạm | B cảnh | B đi |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cold1 | 1244 | 1854 | 2222 | 6198 | 9838 | 261203 | 432698 | 1254149 | 2167279 |
| cold2 | 1010 | 1245 | 1595 | 5437 | 9089 | 82181 | 284899 | 1248919 | 1591711 |
| cold3 | 1094 | 2209 | 2773 | 5333 | 9556 | 164804 | 581654 | 1248919 | 1619487 |
| cold4 | 969 | 1286 | 1649 | 5380 | 9032 | 82181 | 265106 | 1248919 | 1591711 |
| cold5 | 999 | 2093 | 2412 | 5766 | 9326 | 82181 | 491964 | 1248919 | 1591711 |
| cold6 | 1158 | 1414 | 1783 | 5652 | 9215 | 84631 | 261203 | 1248919 | 1591711 |
| cold7 | 1036 | 1693 | 2036 | 5965 | 9596 | 82181 | 421967 | 1248919 | 1591711 |
| cold8 | 1044 | 1271 | 1632 | 5727 | 9114 | 84631 | 261203 | 1248919 | 1591711 |
| cold9 | 1035 | 2108 | 2856 | 6303 | 10011 | 82181 | 491964 | 1248919 | 1619487 |
| cold10 | 1021 | 1539 | 1914 | 6350 | 9907 | 82181 | 349094 | 1248919 | 1591711 |

Trung vị từ click tới thư 365,5 ms. Cả 10 lượt đều dùng pack, không có lỗi trang hoặc HTTP ≥400. Điểm đầu đi bộ tier 0: 62 lượt vẽ, 172.778–172.786 tam giác theo renderer.info.render. Không sửa hình học. Không có yêu cầu /models/village/ trước scene-ready ở 10 lượt.

Bản gốc 3647c18 đo lại hai lần tới nút 38.005 và 35.203 ms, tới làng 48.453 và 43.006 ms, không có thư sớm. Trung vị byte trước khi bấm được giảm 13.758.872 → 82.181 (99,40%); tới lúc chạm giảm 97,29%; tới scene-ready 13.758.872 → 1.248.919 (90,92%); tới đi bộ giảm 88,81%.

Waterfall trước scene-ready, hai lượt cụ thể (byte):

| Nhóm | [Gốc 1](shots/r9/base1.json) | [PF9 2](shots/r9/cold2.json) |
|---|---:|---:|
| JS | 561352 | 563211 |
| CSS | 45413 | 45592 |
| Pack | 0 | 148439 |
| textures/ gồm phông | 8889034 | 339734 |
| models/ | 2920426 | 0 |
| gift/ | 901790 | 3766 |
| ui/ | 576830 | 6828 |
| Nền và icon | 141349 | 141349 |
| Tổng | 14036194 | 1248919 |

Riêng houses.glb (889.368 B), expressions.webp (554.644 B), balsam.webp (514.052 B), pack.webp (506.824 B) không còn nằm trong đường tới scene-ready của lượt PF9 2. Bundle gzip: JS chính 373,57 → 368,08 kB, JS lời mời 2,86 → 9,36 kB, CSS chính 50,19 → 50,38 kB, HTML 11,75 → 11,61 kB. Tổng Brotli của 38 tệp nén tăng 1.939 B; lợi ích đến từ thứ tự tải và hoãn asset, không phải tổng build nhỏ hơn.

### Đối chứng mạng nhanh

Cùng thiết bị giả lập, không hạn chế CPU hay mạng. Đo A/B/A tuần tự, mở mới Chromium mỗi nhóm, mỗi lượt dùng context sạch: gốc 3647c18 ba lần, PF9 năm lần, gốc ba lần. Cùng Chromium, harness, cổng HTTPS động và cơ chế nén. SW stamp gốc 22a47d32b1f40a230b7f, PF9 06279bf61b8044df3ab9.

| Trung vị ms | Nút | Thư | Cảnh | Đi |
|---|---:|---:|---:|---:|
| Gốc, n=6 | 2435,5 | không mở sớm | 2420 | 7571,5 |
| PF9, n=5 | 233 | 815 | 2239 | 5347 |
| Chỉ PF9 tier 1, n=4 | 252 | 896 | 2122,5 | 5306,5 |

Không lượt nhanh nào bật pack. Riêng pair-fast2 tự chọn tier 0; bốn lượt còn lại tier 1, 72 lượt vẽ và 423.299–423.315 tam giác lúc vừa đi. Không thấy chậm đi theo trung vị A/B/A. Không suy ra mọi lượt đều nhanh hơn: loạt đầu 3 gốc / 3 mới cho mốc cảnh 1.738 / 2.976 ms trong khi mốc đi 6.883 / 6.210 ms; 5 lượt mới riêng cho 2.200 / 5.606 ms. Do độ dao động đó đã đo lại A/B/A thay vì bỏ số bất lợi. [runs.json](shots/r9/runs.json) bao gồm cả các loạt này.

Để tái lập A/B/A, dựng riêng 3647c18 bằng Vite và deploy/prepare.mjs như bản mới; từ từng thư mục gốc tương ứng chạy cùng đường dẫn tuyệt đối tới round9.mjs mới, đối số theo thứ tự: base-pair-fast 3, pair-fast 5, base-late-fast 3.

### Ảnh đã mở và kiểm tra

- Mở 123 ảnh trong lanes/review/ qua ba bảng liên hệ, gồm r6-intro-667, r12-first-visit, r12-welcome-back, start-before-after, ảnh mật mã, các góc cận nhân vật và HUD. Soi riêng [issue-reveal-slow-667](../review/issue-reveal-slow-667.jpg) và [cold V10](../V-qa/shots/r10/cold.webp). Đã mở cả ảnh do lệnh r10-load mới chụp.
- [Phong bì](shots/r9/envelope.jpg): tên, dấu sáp và viền lá không đè lên nút. [Thư](shots/r9/letter.jpg): nền giấy có hoa, vòng tải 1,2 MB và trạng thái chờ không che đoạn văn. [Dọc, sai mã](shots/r9/portrait.jpg) và [ngang, đúng mã](shots/r9/unlocked.jpg) dùng fixture khi chặn hẳn JS cảnh.
- [Vừa vào làng](shots/r9/walk.jpg): HUD và nhân vật dùng bản nhẹ. [Cận sau nâng cấp](shots/r9/detail.jpg): thấy rõ hơn cúc áo, kẹp, lan can và hoa văn cửa. [Mốc kiểm](shots/r9/final-views1.json) 29.659 ms có cả hai Face, house_01/glb, memory-0, 6 ảnh tương tác, 349 collider, 48 lượt vẽ và 137.667 tam giác. Đây là lượt ảnh riêng, không trộn vào 10 lượt đo.

### Lệnh và đuôi log thực tế

Node v24.18.0. Các lệnh kiểm cuối đều exit 0.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 444
ℹ suites 0
ℹ pass 444
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 15071.6649

npx vite build
dist/assets/index-CMeFl7m9.js                   964.07 kB │ gzip: 368.08 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 1.06s
```

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
node deploy/prepare.mjs
node src/net/letter.e2e.mjs
node tests/e2e/round7.mjs r10-load
node lanes/PF-perf/round9.mjs cold 10
node lanes/PF-perf/round9.mjs fast 3
node lanes/PF-perf/round9.mjs final-views
node lanes/PF-perf/arrival.e2e.mjs
node lanes/PF-perf/round9.mjs idle-fast 5
```

```text
PASS: offline quick letter, wrong code rejected, correct code opens full text
PASS: dock and accessible name: Thư gửi Mây
PASS: 503 retries, in-place recovery, passcode still required
r10-load RECORDED cold envelope and walk console groups: 3
PASS: blocked 3D, passcode, Enter, Escape, reopen, cancel, normal reveal once
cold10 {"timing":{"envelope":1021,"tap":1539,"letter":1914,"ready":6350,"walkTap":9859,"walk":9907},"bytes":{"envelope":82181,"tap":349094,"letter":434202,"ready":1248919,"walkTap":1591711,"walk":1591711},"tier":0,"pack":true,"ttfb":150,"errors":[]}
```

V10 không sửa: 1.070 ms tới nút, tap 5.904 ms vì chờ DOMContentLoaded rồi chụp màn hình, preview 6.008 ms, scene-ready 6.303 ms, đi 10.123 ms, 54 resource và 1.575.663 B. Bài PF9 đo độc lập để tách chờ ảnh ra khỏi thời gian người dùng có thể chạm. [Test chặn 3D](arrival.e2e.mjs) và [test logic](arrival.test.mjs) bổ sung cho test gốc.

## Not verified / risks

- Chưa đo điện thoại vật lý, Safari, hai người đồng thời hoặc VPS thật. TTFB là chỉ báo, máy chủ phản hồi chậm vẫn có thể kích hoạt gói nhẹ dù băng thông cao. Tier 0 lúc mới vào còn mềm và có răng cưa; không khẳng định mọi vật liệu đã nâng cấp ở mốc chụp cận.
- Vite tiếp tục cảnh báo chunk >900 kB. V10 ghi cảnh báo Three.Clock và hai preload thân LOD1 chưa được dùng ngay; không có lỗi JS. Detector UI chỉ cảnh báo quầng sáng tiêu đề postcard có từ trước, giữ theo ART-DIRECTION.
- Trong bước dựng phép đo, biến timing trùng với script của trang gây timeout, đã tách thành pfMarks. Bản đối chứng tách riêng lúc đầu thiếu server/social-rules; đã lấy đúng tệp từ commit gốc. Không dùng lần chạy lỗi để tính số.

## Requests to coordinator

Không cần đổi hợp đồng để ghép. Nếu đồng nhất bộ tải cấu hình trong main.ts sau này, có thể bỏ lần đọc config riêng thứ hai (1.883 B mỗi phản hồi trên profile này). Hiện vẫn giữ đường retry và fallback của main nguyên vẹn.
