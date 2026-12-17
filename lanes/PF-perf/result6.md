# PF-perf vòng 6: lần mở link đầu tiên trên điện thoại

## Done

Bản gốc `22f2b25` mất 90,520 giây tới lúc điều khiển được nhân vật, lại bỏ qua 3 module. Trên bản mới, **trung vị 5 lần mở lạnh là 11,667 giây và 1.401.888 B**, giảm 91,2% dung lượng tới lúc đi bộ. Phong bì hiện trong dưới 2 giây ở 5/5 lượt, Dạo làng dưới 12 giây ở 4/5 lượt khi bấm Bỏ qua. **Chưa đạt ổn định**: có một lượt 13,557 giây và một lượt xem trọn mở đầu 14,808 giây. Không rút ngắn hoạt cảnh hay tự bỏ qua thay khách.

- [Plugin Vite](plaza.mjs#L20) dùng sharp sẵn có tạo bản WebP nhỏ của ảnh công khai, bốn atlas UI và neo từ GLB làng. Gói 131.847 B Brotli, không nhúng dữ liệu quà cá nhân. Không tạo texture mới bằng astra-local: mục tiêu là giảm byte nhưng giữ đúng họa tiết gốc. Không thêm dependency. `tsconfig.json` cho phép import đuôi .ts với noEmit để các kiểm thử Node dùng cùng mã nguồn.
- [Nhận diện mạng chậm](plaza.mjs#L47) trong production: con trỏ thô, TTFB trên 350 ms hoặc mạng báo tối đa 3G, không ép tier 1/2. [Bộ nạp](../../src/render/plaza.ts#L12) chỉ thay ảnh ở điện thoại tier 0; nếu không có pack thì đi đường thường. [Nâng cấp](../../src/render/plaza.ts#L60) thay ảnh trên cùng texture sau khi vào cảnh, tối đa 1024 px; bỏ qua texture đã dispose. [Shader](../../src/render/post.ts#L145) biên dịch với đích render của composer.
- [Quảng trường](../../src/village/index.ts#L35), [rừng và quà](../../src/environment/index.ts#L83) dựng trước bằng hình học dự phòng. Sau khi vào khám phá, thư hoặc kết, đợi 1,5 giây rồi tải chi tiết, không đăng ký lại toàn bộ cửa và collider. [Ảnh kỷ niệm](../../src/memories/index.ts#L36) tải muộn và lấy lại phòng hiện tại nếu người chơi đã vào nhà.
- [Nhân vật](../../src/character/index.ts#L45) ưu tiên hai thân LOD1 mặc định, không chờ tải xong mới đi. Lấy thân và mặt song song, chỉ gọi loader VRM nếu có VRM tương ứng khi build. [Kết phim](../../src/sky/finale.ts#L18) chuẩn bị khi đọc thư. Nhạc trên điện thoại chờ lần dùng đầu. Quần áo, nội thất và xe của Santa đã có cơ chế tải theo nhu cầu, không viết lại các module này.
- [Lời mời](../../src/net/invitation.ts#L1) chạy trước gói 3D, vẫn đợi bước cấp quyền HTTPS trước khi preload cấu hình. [SW](../../src/net/boot.ts#L125) chỉ đăng ký sau scene-ready, thêm 10 giây khi có gói nhẹ. [Nền mời](../../src/net/net.css#L1) giữ ảnh đã tải thay vì chuyển sang một WebP khác giữa lúc nút sáng lên.

## Evidence

### Waterfall trước và sau

Mốc từ đầu điều hướng, thời gian ms, byte phần thân gửi tới đúng mốc (kể cả tệp đang tải). Số request ghi theo thứ tự đã bắt đầu / hoàn tất. Bản gốc đo một lần để đối chứng; sau sửa lấy trung vị từng cột của cold1 đến cold5. Cold1 có đúng trung vị của cả ba mốc chính.

| Mốc | Gốc ms | Gốc B | Gốc request | Sau ms | Sau B | Sau request (cold1) |
|---|---:|---:|---:|---:|---:|---:|
| Phong bì | 746 | 10765 | 7/1 | 780 | 11137 | 7/1 |
| FCP | 812 | 10765 | 7/1 | 852 | 11137 | 7/1 |
| Mở quà bật | 87460 | 15414687 | 137/124 | 9561 | 1025137 | 34/29 |
| Điều khiển trong làng | 90520 | 15964906 | 141/128 | 11667 | 1401888 | 39/33 |

| Log JSON | Bì ms | FCP ms | Nút ms | B tới nút | Làng ms | B tới làng | Req tới làng | Di chuyển m | Module | Lỗi/cảnh báo ghi nhận |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [baseline](shots/r6/baseline.json) | 746 | 812 | 87460 | 15414687 | 90520 | 15964906 | 141/128 | 0.160 | 16/19 | 11 |
| [cold1](shots/r6/cold1.json) | 780 | 852 | 9561 | 1025137 | 11667 | 1401888 | 39/33 | 0.288 | 19/19 | 0 |
| [cold2](shots/r6/cold2.json) | 781 | 864 | 10154 | 1143948 | 13557 | 1754496 | 43/37 | 0.248 | 19/19 | 0 |
| [cold3](shots/r6/cold3.json) | 823 | 876 | 9065 | 1082419 | 11370 | 1495031 | 39/33 | 0.229 | 19/19 | 0 |
| [cold4](shots/r6/cold4.json) | 728 | 792 | 8489 | 994878 | 10029 | 1270053 | 40/34 | 0.166 | 19/19 | 0 |
| [cold5](shots/r6/cold5.json) | 742 | 804 | 9654 | 1015202 | 11736 | 1387194 | 40/34 | 0.162 | 19/19 | 0 |
| [unskipped](shots/r6/unskipped.json) | 792 | 872 | 9194 | 1003982 | 14808 | 2010158 | 52/46 | 0.159 | 19/19 | 0 |
| [photo6](shots/r6/photo6.json) | 801 | 868 | 8430 | 992476 | 13398 | 1882565 | 46/40 | 0.184 | 19/19 | 0 |

- `baseline` ghi 6 timeout GLB, 3 module quá 15 giây và 2 lỗi HTTP 404. SW bắt đầu ở 4.794 ms, trước khi cảnh sẵn sàng. Bản mới không có yêu cầu sw.js, trang phục, nội thất, sleigh, VRM, visit, closing hay couple trước khi điều khiển ở cả 5 lượt. Gói điều phối finale nhỏ vẫn nằm trong đường khởi động. Cold1: config chỉ một lần từ 3.332 tới 3.941 ms, song song với entry kết thúc 5.231 ms.
- Tier 0 tự chọn, không ép tham số. Đầu lượt đi bộ: gốc 34 lần vẽ, 94.503 tam giác, 322 collider với cảnh thiếu module. Cả 5 lượt sau sửa 61 lần vẽ, 171.554 tam giác, 331 collider. Sau di chuyển cold1: 62 lần vẽ, 175150 tam giác. Ở ảnh chi tiết: 45 lần vẽ, 140.627 tam giác, 336 collider và 6 ảnh tương tác, **góc máy khác**. Không coi các số này là tốc độ khung hình.
- Lượt chậm cold2 đã xong 19 module ở 8.791 ms nhưng có tác vụ dài 1.632 ms tại 8.054 ms và 1.170 ms tại 10.154 ms. Nút bật lúc 10.154 ms, ghi nhận mở lúc 11.663 ms. Không loại lượt chậm hay trừ thời gian bấm.

### 15 request lớn nhất trước sửa

Xếp theo số byte thực gửi tới mốc Dạo làng (`byWalk`), không theo dung lượng danh nghĩa. Kết thúc là thời điểm gửi hết nếu quan sát được, kể cả sau mốc. Chưa xong có thể là bị hủy. Đường dẫn tương đối, không cộng dồn các yêu cầu trùng.

| Tài nguyên | Bắt đầu (ms) | Kết thúc (ms) | B tới Dạo làng | B cả tệp |
|---|---:|---:|---:|---:|
| `characters/her/her_lod1.glb` | 46304 | 73239 | 852816 | 852816 |
| `characters/her/her.glb` | 43643 | chưa xong | 814825 | 1270052 |
| `textures/tree/balsam.webp` | 49181 | 66045 | 513752 | 513752 |
| `textures/env/pack.webp` | 21177 | 34718 | 506524 | 506524 |
| `characters/him/him.glb` | 75505 | chưa xong | 501068 | 1108780 |
| `characters/her/face.glb` | 34720 | 49180 | 469832 | 469832 |
| `characters/him/him_lod1.glb` | 75928 | chưa xong | 464270 | 830140 |
| `characters/him/face.glb` | 69154 | 81539 | 453404 | 453404 |
| `models/gifts.glb` | 10756 | chưa xong | 426864 | 427964 |
| `textures/props/atelier.webp` | 62833 | 75469 | 412896 | 412896 |
| `textures/village/cobbles.webp` | 34086 | 46776 | 412796 | 412796 |
| `textures/tree/fir.webp` | 47795 | 61614 | 407936 | 407936 |
| `textures/env/snow-nrg.webp` | 16913 | 28119 | 377754 | 377754 |
| `models/cabin.glb` | 10630 | 20507 | 362824 | 362824 |
| `textures/village/timber.webp` | 34141 | 45020 | 341736 | 341736 |

### 15 request lớn nhất sau sửa (cold1)

| Tài nguyên | Bắt đầu (ms) | Kết thúc (ms) | B tới Dạo làng | B cả tệp |
|---|---:|---:|---:|---:|
| `assets/index-R8aQ5_nx.js` | 628 | 5231 | 317827 | 317827 |
| `characters/her/her_lod1.glb` | 8638 | chưa xong | 147421 | 852816 |
| `characters/him/him_lod1.glb` | 8706 | chưa xong | 136397 | 830140 |
| `assets/plaza-C1lXTadk.json` | 2991 | 5279 | 131847 | 131847 |
| `assets/three.core-DbXhRA8X.js` | 628 | 2848 | 90096 | 90096 |
| `assets/midwinter-DxdjCmSp.webp` | 5540 | 7336 | 89390 | 89390 |
| `assets/three.module-t0MyPJHQ.js` | 629 | 2723 | 79843 | 79843 |
| `assets/index-B1wfM8--.css` | 2849 | 4083 | 43469 | 43469 |
| `textures/story/fonts/greatvibes-normal-400-latin.woff2` | 5661 | 7162 | 42800 | 42800 |
| `textures/story/starlight.webp` | 9876 | 12261 | 41400 | 63034 |
| `textures/P-type/noel.webp` | 9877 | 12261 | 41400 | 62554 |
| `textures/story/seal.webp` | 9974 | 12087 | 37103 | 50532 |
| `textures/story/fonts/cormorantgaramond-italic-600-latin.woff2` | 5661 | 6944 | 23784 | 23784 |
| `textures/story/fonts/cormorantgaramond-normal-600-latin.woff2` | 5661 | 6934 | 23396 | 23396 |
| `textures/story/fonts/bevietnampro-normal-500-latin.woff2` | 5662 | 6904 | 21892 | 21892 |

### Ảnh đã xem

Đã xem các bảng ảnh cho 94 ảnh trong `lanes/review/` và mở riêng [phong bì](../review/start-after-667x375.png), [lần đầu](../review/r12-first-visit-667.jpg), [lộ cảnh chậm](../review/issue-reveal-slow-667.jpg), [trong làng](../review/r24-ingame-667.jpg). Đây là tài liệu tham khảo, không dùng để suy ra thời gian.

- [Gốc sau khi di chuyển](shots/r6/before-walk.jpg): người và cây vẫn có dù timeout, nhưng nền tuyết thiếu nhiều vật thể. [Phong bì](shots/r6/envelope.jpg) xuất hiện trước khi gói JS chính hoàn tất.
- Bản thử [nền mới về một phần](shots/r6/partial-backdrop.jpg) làm phần dưới thiệp trống. Bản cuối [Mở quà](shots/r6/enabled.jpg) giữ nền nhà, cây và tuyết kín khung hình khi nút bật.
- [Vừa đi bộ](shots/r6/walk.jpg) và [đang đi](shots/r6/moving.jpg): biểu tượng trên chân dung đã có hình, có người tuyết, tàu, cây, quà và dấu chân. Nút điều hướng, bảng tên và mặt nhà còn dùng bản nhẹ, chưa có đủ đường viền lúc vừa vào.
- [Cận cảnh sau khi nạp](shots/r6/detailed.jpg): có lan can, vòng lá cửa, đèn, hoa văn điều khiển và bề mặt len. Mái tóc nữ vẫn che một phần mắt. Không chỉnh rig trong lane hiệu năng. Lượt ảnh riêng photo6 đạt điều kiện có Face của cả hai, house_01/glb và memory-0, đợi thêm 1,2 giây và chụp ở 81,890 giây, 14.182.028 B. SW bắt đầu ở 77,891 giây trong log máy chủ. Không đồng nhất mốc này với hoàn tất tất cả asset hoặc thời điểm gọi register.

### Cách đo và tái lập

[round6.mjs](round6.mjs) chạy một Chromium 158.0.8127.18 headless mỗi lần, profile mới, touch ngang 667×375 DPR 2, vi-VN, RTX 3060 ANGLE D3D11. Dùng CDP CPU 4×, không tắt SW, không dùng cache có sẵn. Server HTTP loopback giới hạn Fast 3G bằng độ trễ 562,5 ms mỗi phản hồi và **180000 B/s chia chung** giữa các tệp, ưu tiên .br từ deploy/prepare. Không tính header, TLS, upload hay chi phí nhà mạng. Không phải phép đo CDP mạng hoặc thiết bị vật lý. Dấu thời gian mở bì dựa vào rAF sau khi figure được bố trí nên báo thêm FCP.

Điều hướng `/?debug=pf6` để đọc context sẵn có. Chạm Mở quà ngay khi bật, chạm Bỏ qua khi có, bỏ đề nghị toàn màn hình, chạm Dạo làng. Mốc là rAF sau khi có data-walk và player.active. Giữ KeyW và xác nhận thay đổi tọa độ Z trên 0,15 m sau đó. Unskipped không bỏ qua hoạt cảnh. Photo6 tách khỏi thống kê vì chụp ảnh làm thay đổi thời gian. Đối chứng dùng dist đã build và stamp riêng từ 22f2b25, giữ cục bộ, không đưa tài sản riêng vào Git. Tên log cold1..5, unskipped, photo6 lần lượt lấy từ thư mục final1..5, fullIntro, finalViews.

```text
$env:QA_CHROME=(Get-ChildItem $env:LOCALAPPDATA\ms-playwright\chromium-*\chrome-win*\chrome.exe | Select-Object -Last 1).FullName
node lanes/PF-perf/round6.mjs baseline assets-src/PF-perf/pf6/base
foreach ($i in 1..5) { node lanes/PF-perf/round6.mjs final$i }
$env:PF_NATURAL=1; node lanes/PF-perf/round6.mjs fullIntro
$env:PF_NATURAL=$null; $env:PF_STILLS=1; $env:PF_SETTLE=1
node lanes/PF-perf/round6.mjs finalViews
```

### Lệnh kiểm tra và đuôi log

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 331
ℹ suites 0
ℹ pass 331
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10847.7028

npx vite build
dist/assets/index-R8aQ5_nx.js                   919.40 kB │ gzip: 350.33 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 723ms

node deploy/prepare.mjs
sw d6de736097464e0f36e4: index.html + 285 resources
MB (original): assets=2.746 characters=5.695 gift=1.385 icons=0.690 .=0.033 models=16.301 sound=0.940 textures=11.663 ui=1.212 wardrobe=4.723
294 files, 36 pairs | bytes: original=45386529 gzip=859631 br=799010 disk=47045170

$env:VERIFY_DIST=1; node --test server/sw.test.mjs src/story/postcard.test.mjs
ℹ offline 286/286, d6de736097464e0f36e4
✔ built index.html embeds one self-contained postcard without Google Fonts (4.7524ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 562.1933
```

Tất cả lệnh kiểm tra trên thoát 0. Có [3 test PF6](plaza.test.mjs) cho nội dung gói, tier và lỗi tải, nâng cấp tại chỗ và dispose. Entry: 918.935 → 919.402 B (+467 B), Brotli 318.053 → 317.827 B (-226 B) theo tệp build. Tách thêm script lời mời và gói ảnh ở bảng trên, nên đây không phải tổng JS. Cảnh báo chunk trên 900 kB có từ bản gốc. [Patch tham chiếu](patches/render-round6.patch) chứa các hunks nguồn đã áp dụng, đã kiểm bằng `git apply --check --reverse --unidiff-zero lanes/PF-perf/patches/render-round6.patch`. Không áp dụng lần hai sau khi lấy commit.

## Not verified / risks

Chưa đạt dưới 12 giây trong mọi lượt hoặc khi xem trọn mở đầu. Nâng cấp nền không đồng nghĩa tải xong hình chất lượng cao trong 12 giây. Nếu chưa nhận diện được mạng chậm, gói nhẹ hỏng hoặc người dùng ép tier cao, có thể đi đường tải thường. Không kiểm thực địa iPhone/Android, HTTPS với link có quyền, VRM tùy chọn, cài ngoại tuyến qua trình duyệt sau toàn bộ giai đoạn tải nền, hay benchmark lại tier 1/2. Kiểm SW ngoại tuyến là kiểm tra tự động với dist đã stamp.

## Requests to coordinator

Khi tích hợp, giữ plugin và kiểm lại link mời HTTPS trên máy thật, nhất là lượt đầu, quay lại và mở lúc mất mạng. Kiểm lại cận mặt với lane nhân vật; không dùng trung vị có bỏ qua để cam kết thời gian xem trọn hoạt cảnh.
