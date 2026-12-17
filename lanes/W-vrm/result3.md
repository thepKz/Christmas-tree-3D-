# W-vrm, vòng 3: thay nhân vật bằng VRoid

Ngày 17/12/2026, nhánh `lane/w-vrm`, nền `1ffbe81`. **Có thể thay từng vai bằng VRM trong ngân sách.** Hai tệp CC0 nguyên gốc vượt giới hạn. Đường chơi đã được kiểm với bản gộp atlas tạm, không nới chặn và không phát hành mẫu.

## Đã sửa

- `src/character/vrm/index.ts:169`: đo hình học ở tư thế gốc sau cập nhật ma trận, đưa đáy về 0 và chuẩn hóa cả mô hình về 1,70 m / 1,80 m thay cho 1,60 m / 1,75 m. Hướng dẫn: [docs/VROID.md](../../docs/VROID.md) và [README](../../public/characters/vrm/README.md).
- `src/character/vrm/body.ts:7`: xương điều khiển mang tên chuẩn cho K, Q và nhãn của Story. VRM 0.x đã xoay gốc nhưng trục cục bộ vẫn ngược, trước sửa hạ tay lại thành giơ tay. Đo Fleur với tay trái xoay Z −1,4 rad và đùi trái X −1 rad: khuỷu từ y=1,365 thành 1,027 m, đầu gối từ z=−0,261 thành +0,268 m. Vị trí điều khiển và xương da khớp sau sửa.
- `src/character/vrm/body.ts:47`: K tạo pose, Q chỉnh tay/chân sau đó. Chuyển pose sang three-vrm khi cập nhật ma trận trước vẽ, chỉ giải một lần cho mỗi bước đã xếp. Đặt lại spring khi xuất hiện hoặc dịch chuyển hơn 1 m, chặn giật góc khi tiếp đất ở 4π rad/s. Không thêm đồng hồ hay clip GLB mới.
- `src/character/vrm/index.ts:31` và `src/character/vrm/stage.ts:36`: hai Texture cùng nguồn và UV từng khiến K7 bỏ qua màu bóng da. Đồng nhất tham chiếu khi trùng, giữ shade riêng khi khác. Phòng thử truyền đúng vai cho K7, không còn luôn chọn Em. Canh toàn thân theo chiều cao và chỉnh FOV cận theo khoảng từ đầu tới đỉnh. Không sinh texture mới vì VRoid mang ảnh, UV và mặt nạ riêng.
- `tools/vrm/vrm.test.mjs:229`: kiểm hai vai VRM 1, K vẫy và Q ôm, khiêu vũ, ngồi trên xương da với sai số tay/chân dưới 1 mm; CC0 kiểm tay, tóc, vật liệu, trang phục và chặn quá tải. Không sửa K, Q, X hay file chung. Ghi chú `NOTE-T-face.md` có sẵn ngoài Git, không đưa vào commit.

## Bằng chứng ảnh 667 × 375

Đã mở 69 ảnh trong `lanes/review` theo bảng ảnh. Đối chiếu kỹ `r10-k7-compare.jpg`, `r13-s7-height.jpg` và xem `cc0-vrm-reject.jpg`, `r8-wardrobe-667.jpg`, `r12-names-667.jpg`, `r13-ingame-667.jpg`, `r14-hud-667.jpg`. Đây là mẫu kỹ thuật, không thay thiết kế cặp đôi.

| Đã xem từ chính lần chạy cuối | Quan sát |
| --- | --- |
| [Em](r3/her-still-667.webp), [nghiêng và chớp mắt](r3/her-side-667.webp) | Tóc đen có dải ánh tím, mũ trong khung, còn hoa văn má và hai màu mắt. |
| [Anh](r3/him-still-667.webp), [góc xoay](r3/him-side-667.webp) | Tóc đen, kính và hai tai không bị cắt. Đã loại lần thử atlas có tóc trắng do giữ hệ số phát sáng khi bỏ bản đồ phát sáng. |
| [Đứng](r3/village-667.webp), [đi](r3/walk-667.webp), [chạy](r3/run-667.webp), [nhảy](r3/jump-667.webp), [vẫy](r3/wave-667.webp) | Tay hạ đúng tư thế, chuyển động trái/phải, rời bóng chân, tay vẫy nâng cao hơn vai. Khi đi hai người có thể che nhau từ góc K hiện tại. |
| [Ôm](r3/hug-667.webp), [khiêu vũ](r3/dance-667.webp), [ngồi](r3/sit-667.webp) | Q đổi hướng, duỗi tay và gập chân thực sự, dù tên trạng thái K vẫn là idle. Độ khít khi ôm phụ thuộc chiều dài tay và trang phục. |

Ảnh đọc bằng glReadPixels, WebGLRenderer r187 trên ANGLE / RTX 3060 qua EGL, tier 1. 12 WebP lossless đã so RGB từng pixel với PNG. Dùng ánh trăng, đèn nền và nền trơn để không che silhouette. Đây **không phải** ảnh trình duyệt, không ghép giả HUD. Quy tắc 9 cấm browser/dev server. Cầu nối không cấp EXT_color_buffer_float, đo bằng framebuffer thường. Một lượt bị lỗi texStorage2D khi dùng lại ID GL số sau dispose; đã reset state của renderer trong cầu nối giữa hai cảnh và chạy đủ lại, không đổi renderer ứng dụng.

## Đo đường nạp

Trong `assets-src/W-vrm/w3-WA2I5V/` (bỏ qua bởi Git), lấy `git archive` của nền, chép mã W đã sửa vào bản sao. Chỉ trong `copy/public/characters/vrm/`, đặt Fleur làm `her.vrm`, Vulpek làm `him.vrm`. Nạp riêng nguyên gốc trả null vì 16 / 21 lượt vẽ, đúng quy tắc. Cả hai xem được trong phòng thử. Nén WebP và Meshopt không tự giảm số lượt này.

Để thử nhánh **thành công**, tiện ích tạm `atlas.mjs` xếp lại UV lên atlas 1.024 px, gộp index các primitive dùng chung attribute và morph trong từng mesh, tách mắt khỏi da, tổng 5 primitive mỗi vai. Không giảm tam giác. Đây là mô phỏng bản xuất gọn cho hai mẫu, không phải tùy chọn của optimizer. Không đưa atlas hay VRM vào Git. `flow.mjs` đóng gói `createCharacter` của bản sao bằng Rolldown, giả lập DOM và fetch từ đĩa. Mở `?vrm`, thử tệp lỗi, thả từng mẫu, xoay, cận, đóng, vào walk không tham số, gửi phím và chạy `motion`, `nameplates`, `inspect` thật.

```text
node assets-src/W-vrm/w3-WA2I5V/atlas.mjs
her 15588668
him 13829076
python assets-src/W-vrm/w3-WA2I5V/capture.py flow
her VRM 0 / 13.405 tam giác / 5 lượt vẽ
him VRM 0 / 12.061 tam giác / 5 lượt vẽ
requests: [ '/gift/characters/vrm/her.vrm', '/gift/characters/vrm/him.vrm' ] her { calls: 6, triangles: 13407 } him { calls: 6, triangles: 12063 }
her wardrobe true height 1.6999999999995021
him wardrobe true height 1.8000000000000007
village idle { frame: 5, calls: 12, triangles: 25470, points: 0, lines: 0 } [
  'translate3d(309px,110px,0) translate(-50%,-100%)',
  'translate3d(232px,138px,0) translate(-50%,-100%)'
]
```

Hai nhãn đều hiện theo kết quả DOM mô phỏng, vị trí neo thay đổi khi nhảy. X nhận `vrm=true`, `prepare` không yêu cầu mesh thay đồ. `src/wardrobe/panel.ts:93` đã có lời báo giữ đồ VRM, không cần thêm giao diện trùng. Không tải GLB thay thế trong lượt nạp atlas.

| Lượt vẽ / tam giác gồm bóng chân | Tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: |
| VRM 1.0 sinh từ rig S7 | 4 / 11.504 | 5 / 21.036 | 5 / 21.036 |
| VRM 0.x Fleur atlas | 6 / 13.407 | 6 / 13.407 | 6 / 13.407 |
| VRM 0.x Vulpek atlas | 6 / 12.063 | 6 / 12.063 | 6 / 12.063 |

Đếm group hiển thị bằng `totals` và đối chiếu `renderer.info.render` ở tier 1. Trong bản sao cùng tập tài nguyên, chạy `node ../../../../node_modules/vite/bin/vite.js build` trước rồi `build --outDir after` sau thay mã W. JS 1.816.553 → 1.818.228 byte (+1.675), CSS 120.723 và WebP 376.618 byte không đổi. Bản so sánh lược bỏ public/ui nên có cảnh báo URL UI, không dùng làm bản phát hành.

## Kiểm tra tại worktree

Node 24.18.0. Tất cả các lệnh sau exit 0. Chỉ định tệp test Git quản lý để không quét bản sao tạm của những vòng cũ.

```text
node --test tools/vrm/vrm.test.mjs
her 24 hair joints at 30 Hz, max rad/frame 0.4189
him 3 hair joints at 30 Hz, max rad/frame 0.4189
ℹ tests 11
ℹ suites 0
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7491.4296

$tests = @(git ls-files '*.test.mjs'); node --test $tests
ℹ tests 163
ℹ suites 0
ℹ pass 163
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7348.2695

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three-vrm.module.min-Bujx-irF.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-p0wk-JQw.js                   760.29 kB │ gzip: 291.81 kB

✓ built in 860ms

@(Get-ChildItem dist -Filter '*.vrm' -Recurse).Count
0
```

## Giới hạn và đề nghị điều phối

- 180 khung mỗi mẫu với dt=1/30 s là kiểm độ ổn định mô phỏng, không phải benchmark điện thoại. Chưa có hai tệp cá nhân. Không xác nhận trang đầy đủ, CDN, cảm ứng, hậu kỳ hoặc kết quả trên máy thật.
- Nền chưa có K8. Khi ghép, kiểm lại zoom, khung hai người, nhãn tên và bảng Tủ đồ trên trình duyệt ngang 667 × 375 với tệp riêng. Không dùng hai mẫu CC0 làm nhân vật phát hành.
