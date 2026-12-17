# PF-perf vòng 7: Node, VRM và lần mở đầu

## Done

**5 lỗi CT đã hết.** Không sửa test hay mock CT. Nhánh bắt đầu ở `34691d5`, đã chứa main `956f65d` (CT). Sửa tại `bd9defd`. Khi main cập nhật thêm AN3, K12 và MO2, đã ghép `75a5271` vào `79b3b36` và kiểm lại trên cả hai worktree.

**Tải đầu:** trong 10 lượt mỗi bản trên nội dung vòng 39, trung vị đi bộ 12,493 → 12,584 giây (+91 ms). Không tái lập ổn định 11,7 giây của PF6. [Plugin](plaza.mjs#L59) tại `827b1a4` phân biệt module lời mời với chunk chuyển tiếp trùng tên bằng đường dẫn module. Browser chỉ yêu cầu một JS lời mời thay vì hai. Gói quảng trường không thay đổi.

- [Manifest VRM](../../src/character/vrm-manifest.ts#L3) chỉ liệt kê tên qua Vite client. Node không có môi trường Vite nhận danh sách rỗng. [Nhân vật](../../src/character/index.ts#L46) chọn theo đúng tên, không gọi glob. Giữ tải động VRM, fallback, timeout 12/90 giây và preload thấp cho hai thân LOD1 mặc định.
- [Đọc link và preload](../../src/render/plazaLink.ts#L1) không giữ DOM lúc import, bỏ qua document thiếu selector, link thiếu href, head hoặc createElement thiếu. Không nhập Three.js vào entry lời mời. [Lời mời](../../src/net/invitation.ts#L4) vẫn chờ cấp quyền HTTPS trước config. [SW](../../src/net/boot.ts#L124) vẫn đợi scene-ready và thêm 10 giây khi có pack.
- Đã rà các hunk PF6 trong `src`. Dùng chung helper ở [tier](../../src/render/mobileTier.ts#L13), [tải pack](../../src/render/plaza.ts#L14), [post](../../src/render/post.ts#L145), [warmup](../../src/story/index.ts#L51) và [nền lời mời](../../src/story/view.ts#L21). Bảo vệ cả bước đổi atlas và canvas. Hai glob SW ở `src/net/boot.ts:35,39` có từ main, chỉ chạy trong offline sau kiểm base Vite và SW. Không đổi danh sách offline.
- [Test manifest](manifest.test.mjs#L10) chạy thật cả Node lẫn Vite với `her.vrm` và `him-backup.vrm` trong thư mục tạm: chỉ nhận her, một chunk, không đóng gói model. [Test DOM](plaza.test.mjs#L18) kiểm thiếu API, không fetch ngoài ý muốn, CORS và mức ưu tiên.

## Evidence

### Tái hiện và kiểm tra

`node --test lanes/CT-control/control.test.mjs` trên `34691d5`: 3/8, năm lần `TypeError: document.getElementById is not a function` ở `actor:44`. Khi chỉ bảo vệ DOM: 3/8, năm lần `TypeError: (intermediate value).glob is not a function`. Tách manifest: 8/8, kể cả test không thêm WebGL batch ở cả ba tier, cảm ứng, WASD, prompt và pinch. Trên nền vòng 38: main 375/375, nhánh 382/382. Khi thêm test Vite đã sửa cách đọc mảng kết quả build lib, không sửa test bên ngoài PF.

Đuôi log vòng 39 và bản cuối, Node v24.18.0, tất cả kiểm tra dưới đây exit 0. Sau vòng 39 có thêm V8 và brief CT2 trên main, không đổi `src`. Đã chạy lại `node --test` ngay tại main `af7638b` (không thay worktree đó), chưa ghép thêm các tài liệu và harness QA vào nhánh.

```text
git -C ../../christmas-tree rev-parse --short HEAD
75a5271
Push-Location ../../christmas-tree; node --test; Pop-Location
ℹ tests 387
ℹ suites 0
ℹ pass 387
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9670.7404

Push-Location ../../christmas-tree; git rev-parse --short HEAD; node --test; Pop-Location
af7638b
ℹ tests 387
ℹ suites 0
ℹ pass 387
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11292.3909

node --test lanes/CT-control/control.test.mjs lanes/PF-perf/manifest.test.mjs lanes/PF-perf/plaza.test.mjs lanes/PF-perf/mobileTier.test.mjs
ℹ tests 18
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2309.1903

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 395
ℹ suites 0
ℹ pass 395
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10863.6146

npx vite build
dist/assets/index-DwUrljjz.js                   946.72 kB │ gzip: 361.59 kB
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 692ms

node deploy/prepare.mjs
sw 072c1797b752b882d9ba: index.html + 302 resources
MB (original): assets=2.845 characters=5.718 gift=1.385 icons=0.690 .=0.033 models=10.606 sound=0.940 textures=12.318 ui=1.228 wardrobe=4.691
311 files, 38 pairs | bytes: original=40453527 gzip=895026 br=831570 disk=42180123

$env:VERIFY_DIST=1; node --test server/sw.test.mjs src/story/postcard.test.mjs
ℹ offline 303/303, 072c1797b752b882d9ba
✔ built index.html embeds one self-contained postcard without Google Fonts (6.9798ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 634.3234
```

### Tải lạnh

Cùng [harness PF6](round6.mjs#L15), không sửa cách đo. Chromium 158.0.8127.18 headless, một phiên mỗi lần, cache mới, touch 667×375 DPR 2, RTX 3060, CPU 4×, SW bật. HTTP loopback có độ trễ 562,5 ms và băng thông chung 180.000 B/s, Brotli. Tính từ điều hướng, gồm byte thân đã gửi của tệp dở dang. Chạm Mở quà, Bỏ qua, bỏ toàn màn hình, Dạo làng. Đợi `data-walk` và player active qua rAF, sau đó kiểm KeyW dịch trên 0,15 m. Không dùng lượt chụp riêng để tính trung vị.

Đối chứng không phải main thuần (sẽ thiếu PF6). Dùng cây Git `1690e18` từ `git merge-tree --write-tree 34691d5 75a5271`, tức PF6 + cùng nội dung vòng 39 nhưng chưa sửa PF7. Build trong thư mục cách ly bằng Vite sẵn có và `node deploy/prepare.mjs`, không triển khai. Lần đầu đóng gói đối chứng thiếu `lanes/PF-perf/updates.ts`; đã bổ sung các import ngoài src trước khi đo. Cùng public, kiểm `git diff --quiet 1690e18 HEAD -- public`.

| Trung vị theo cột | Đối chứng (10) | PF7 cuối (10) |
|---|---:|---:|
| Phong bì / FCP (ms) | 870 / 938 | 787 / 866 |
| Bắt đầu config (ms) | 3541 | 3034 |
| Mở quà bật (ms) | 9725 | 9723,5 |
| Đi được (ms) | 12492,5 | 12583,5 |
| Đã truyền tới lúc đi (B) | 1528377 | 1672154 |
| Trong đó GLB đang tải (B) | 383086 | 451596 |
| Lượt dưới 12 s | 4/10 | 3/10 |

Dung lượng thực tới lúc đi tăng 143.777 B (+9,4%), không phải tất cả là dữ liệu chặn đường vào làng. Cùng nhóm `index.html`, `assets/*.{js,json,css}` và `gift/config.json` đã yêu cầu đến mốc đi: 22 → 21 request, 734.935 → 734.999 B theo kích thước trọn tệp (+64 B). Entry 946.896 → 946.724 B, Brotli 327.299 → 327.318 B. `plaza-C1lXTadk.json.br` giữ 131.847 B. So với [gốc PF6](shots/r6/baseline.json) 15.964.906 B, mức giảm hiện là 89,5%, khác phiên bản nội dung. Không suy ra tốc độ khung hình hay tương đương thống kê.

**[Dữ liệu 40 lượt](shots/r7/runs.json)** trích từ waterfall, thời gian ms, dung lượng B. `before/after` là 5 cặp vòng 38 (12.431/13.490 ms); `merge` là 5 lượt ngay sau ghép (13.152 ms, lượt đầu nhận HTML ở server sau 9.661 ms, lượt 3 có tác vụ dài 7.370 ms). `control/fix` là 5 cặp vòng 39 trước thay plugin (11.760/12.508 ms). `direct` là 5 lượt đầu bản cuối (12.923 ms). `old/new` là 5 cặp luân phiên cuối (12.889/12.244 ms). Bảng 10 lượt trên gộp `control + old` và `direct + new`, không loại lượt chậm. Có sai khác tải máy và thời điểm nhận HTML giữa các loạt.

| Cặp cuối | Đối chứng ms | PF7 ms | Đối chứng B | PF7 B |
|---|---:|---:|---:|---:|
| 1 | 15339 | 10994 | 1736609 | 1358945 |
| 2 | 12096 | 15808 | 1529955 | 2125017 |
| 3 | 14117 | [12244](shots/r7/new-3.json) | 1907250 | 1583109 |
| 4 | [12889](shots/r7/old-4.json) | 12202 | 1510245 | 1601871 |
| 5 | 11656 | 14006 | 1432493 | 1898647 |

Lệnh bao 5 cặp cuối hết hạn sau 299 s. Không xác nhận exit của `old-5` nhưng có đủ waterfall và ảnh sau KeyW; kiểm riêng JSON cả 40 lượt: đủ 19 module, tier 0 tự chọn, displacement > 0,15 m, 0 lỗi do harness ghi nhận, một config, hai thân LOD1, không SW/VRM/visit/closing/couple/sleigh/wardrobe/interior trước mốc đi. 10 lượt bản cuối: 61 lượt vẽ, 171.554 đến 171.558 tam giác, 331 collider ngay lúc đi. Không dùng chỉ số ở ảnh đã tải xong để thay số lúc mới vào.

Tái lập các cặp cuối, từ thư mục gốc nhánh, sau khi build và stamp như trên:

```powershell
$env:QA_CHROME=(Get-ChildItem $env:LOCALAPPDATA\ms-playwright\chromium-*\chrome-win*\chrome.exe | Select-Object -Last 1).FullName
$tree=git merge-tree --write-tree 34691d5 75a5271
$dir='assets-src/PF-perf/pf6/compare-repro'
if (Test-Path $dir) { throw 'Chọn thư mục mới' }
New-Item -ItemType Directory -Path $dir
git archive --format=zip -o "$dir/base.zip" $tree -- index.html package.json tsconfig.json vite.config.ts src public deploy lanes/PF-perf/plaza.mjs lanes/PF-perf/updates.ts lanes/T-char-face/acting.ts server/social-rules.ts
Expand-Archive "$dir/base.zip" -DestinationPath $dir
Push-Location $dir
node ../../../../node_modules/vite/bin/vite.js build
node deploy/prepare.mjs
Pop-Location
$env:PF_STILLS=$null; $env:PF_SETTLE=$null; $env:PF_NATURAL=$null; $env:PF_LOCAL=$null
foreach ($sample in 1..5) {
  $order=if ($sample % 2) { 'new','old' } else { 'old','new' }
  foreach ($version in $order) {
    $target=if ($version -eq 'old') { "$dir/dist" } else { 'dist' }
    node lanes/PF-perf/round6.mjs "repro-$version-$sample" $target
  }
}
$env:PF_STILLS=1; $env:PF_SETTLE=1
node lanes/PF-perf/round6.mjs repro-views
```

### Ảnh đã mở

Đã xem bảng 104 ảnh ban đầu ở `lanes/review/`, mở riêng [lần đầu](../review/r12-first-visit-667.jpg), [cảnh 667](../review/r24-ingame-667.jpg), [CT orbit](../review/r32-ct-orbit-667.jpg), [T6 Em](../review/r34-t6-her.jpg) và [T6 Anh](../review/r34-t6-him.jpg). Sau khi ghép xem thêm [ánh sáng K12](../review/r35-k12-close.jpg), [AN3 ôm](../review/r35-an3-hug.jpg) và [AN3 hôn má](../review/r35-an3-cheek.jpg).

- Đã xem ảnh `moving` của cả 40 lượt. [Đối chứng](shots/r7/old-4.jpg) và [bản cuối](shots/r7/new-3.jpg) ở hai mốc trung vị của loạt luân phiên: cùng bố cục, hai người và ánh cây. Tư thế, tuyết và pha hướng dẫn thay đổi theo thời gian.
- Lượt ảnh riêng `views` chụp tại `79b3b36` trước khi bỏ request chuyển tiếp. Tên tệp quà cá nhân đã ẩn trong log. [Phong bì](shots/r7/envelope.jpg) tới [Mở quà](shots/r7/enabled.jpg): nền chuyển từ mờ sang rõ, dấu sáp, chữ đề tặng và hai cạnh nhà không bị mất.
- [Vừa vào](shots/r7/walk.jpg) và [di chuyển](shots/r7/moving.jpg): có hai người, tuyết, quà, người tuyết, dấu chân và cây. Bảng tên, nhà và điều khiển đang dùng bản nhẹ. Nút chạy còn trống ở khung đầu, không coi đó là cảnh đã tải đủ.
- [Cận sau tải](shots/r7/detailed.jpg): thấy tóc, kẹp, cúc áo, vân len, vòng lá cửa, lan can, viền bảng tên và hình giày. Tóc còn che một mắt. [Log ảnh](shots/r7/views.json) ghi cả hai Face, house_01/glb và memory-0 đã qua điều kiện đợi rồi chụp ở 74.104 ms, 12.639.369 B; 6 ảnh tương tác, 348 collider, 47 lượt vẽ và 140.683 tam giác ở góc khác. SW tới server lúc 68.386 ms, sau khi đi được ở 13.794 ms. Không đồng nhất mốc chụp với thời điểm hoàn tất mọi tài sản.

## Not verified / risks

Không đo trên Android/iPhone thật, HTTPS riêng hoặc hai người đồng thời. Chưa kiểm một VRM tự chọn trong phiên thật. Không đo lại toàn ma trận tier 1/2. Không thay hình học, shader, texture gốc hoặc tạo ảnh astra-local: lỗi thuộc đường nạp, thay ảnh sẽ làm lệch đối chứng. Cảnh báo chunk trên 900 kB có cả ở bản đối chứng.

## Requests to coordinator

Giữ plugin PF6 khi tích hợp. Kiểm lại HTTPS có quyền và một phiên nguội trên điện thoại. Chuyển ảnh nút chạy trước khi atlas tới CT/UI để quyết định hình dự phòng, không sửa UI của lane khác ở đây.
