# Lane W-vrm, vòng 4: hai nhân vật VRoid trong làng

18/12/2026, `lane/w-vrm`, so với `b085205`. Giữ nguyên hai tệp `.vrm`, không vẽ lại texture, không đổi nguồn sáng, hậu kỳ, mã của K hay thư viện. Không dùng astra-local: vệt cam nằm ngay trong bản đồ phát sáng của VRoid, còn da xanh là do cách MToon nhận ánh sáng.

## Đã sửa

1. `src/character/vrm/index.ts:33`: nhận đúng hai atlas Face/Body của VRoid. Đã kiểm sau `tuneMToon` ở cả ba tier. Base và shade vốn đã là hai ảnh sRGB khác nhau, normal và mặt nạ độ rộng viền là dữ liệu tuyến tính. Không giải mã gamma lần hai. Tên `FaceMouth` khiến K bỏ qua phần da mặt, còn `Body_00_SKIN` bị coi như da dù chứa cả áo và tóc. Shift/toony thực tế sau K là 0,71/0,91 trên mặt và 0,28/0,86 trên thân. Giữ hai cặp này, nhân shade lần lượt với `(0.95,1.03,1.02)` và `(1.17,1.18,1.04)`.
2. `src/character/vrm/index.ts:39`: bù phần xanh dương vượt đỏ của key và fill ngay trong shader MToon, không đổi màu đèn điểm. Ánh trăng `#bdd6ff` 1,28 cộng hemisphere `#b3cbff`/`#809bc1` 1,04 làm cả vùng sáng và tối lạnh. Nén phần sáng mạnh trước bloom để mặt không phát quầng dưới đèn. Renderer giữ NoToneMapping và exposure mặc định, AgX nằm trong composer. Không dùng hiệu ứng tóc dành cho atlas Winter của Blender.
3. `src/character/vrm/index.ts:46`: matcap 8 × 8 của cặp này màu đen. Vệt rộng, vàng đã có trên ảnh emissive số 4 của Body, không chỉ là rim. Thu hẹp vùng phát sáng, cân lại thành vệt tím nhạt, giữ mắt nguyên vẹn. Ngừng trộn rim đồng vào atlas này. Không phát sinh lượt vẽ viền.
4. `src/character/vrm/index.ts:125`: dò tên không phân biệt hoa thường. Biên độ tình cảm khi đứng yên trong `animation.ts` lên đến 0,54, không phải lệnh mở miệng. Tách vùng này khỏi Joy, không cộng Joy nền vào surprised hoặc shy. Cả hai mẫu: `blink → Fcl_EYE_Close`, `happy → Fcl_ALL_Joy`, `surprised → Fcl_ALL_Surprised`, `shy → relaxed → Fcl_ALL_Fun`.
5. `src/character/vrm/studio.ts:6` và `src/character/vrm/body.ts:59`: 28 khớp CoatSkirt không có trọng số đỉnh trên áo đã xuất. Giữ hai lò xo trước trái/phải để truyền dao động vào vạt trước khi skinning. Giữ khớp có trọng số và tổ tiên, loại đầu mút trống. Tạo khoảng hở giữa các lớp vải, tay hạ và hông. Chỉ chỉnh hình học lúc nạp khi khớp tên atlas, xương và số đỉnh Body của đúng hai bộ đồ (10.413/8.812). Không ghi vào tệp gốc.

## Bằng chứng hình ảnh đã xem

Đã mở bảng 169 ảnh `lanes/review`, soi riêng [r50](../review/r50-vroid-ingame.jpg), đối chiếu r48 K16 trăng/đèn/lửa, r49 và ref-her/ref-him. Tệp r50 trong Git thực tế là bảng 800 × 908. Má Em `(403,163)` = `142,151,166`, má Anh `(411,551)` = `145,154,169`, áo Anh `(414,764)` = `78,83,86`. Mẫu VRoid dùng để đo là `thumbnailImage: 6` nhúng trong từng VRM, không phải tranh ref. Trên ảnh 1024 × 1024, má `(390,714)` Em `250,231,219`, Anh `251,235,223`; áo Anh `(140,997)` `176,149,129`. Mục tiêu là giữ sắc ấm, không sáng bằng ảnh studio ban ngày.

**Trái trước, phải sau. Các hàng từ trên xuống: trăng, đèn, lửa.** Mỗi ô giữ đúng kích thước yêu cầu. Đã mở từng bảng WebP sau nén qua bản xem và kiểm cận các khung PNG.

| Khung | Em | Anh |
|---|---|---|
| Cận 755 × 889 | [Hoodie](r4/her-close.webp) | [Trench coat](r4/him-close.webp) |
| Chơi 667 × 375 | [Em toàn thân](r4/her-play.webp) | [Anh toàn thân](r4/him-play.webp) |

RGB trung bình làm tròn từ chính WebP đính kèm, tọa độ tính trong từng ô từ trên trái. Cận 13 × 13 tại má `(410,300)` và áo `(477,657)`. Chơi 3 × 3 tại má Em `(335,121)`, má Anh `(335,112)`, áo `(344,158)`. Vùng chơi rất nhỏ, dễ lẫn màu viền.

| Khung | Má Em trước → sau | Má Anh trước → sau | Áo Anh trước → sau |
|---|---|---|---|
| Cận trăng | 147,155,170 → 194,173,164 | 149,158,173 → 194,173,165 | 66,78,88 → 162,133,114 |
| Cận đèn | 183,176,180 → 200,174,162 | 185,180,184 → 198,175,162 | 123,113,111 → 179,146,123 |
| Cận lửa | 170,162,172 → 200,172,161 | 170,165,176 → 198,173,163 | 101,93,98 → 175,137,117 |
| Chơi trăng | 146,149,161 → 196,172,162 | 133,135,152 → 195,166,162 | 67,78,88 → 164,132,116 |
| Chơi đèn | 187,172,179 → 203,176,160 | 182,168,170 → 202,170,159 | 122,113,111 → 178,146,123 |
| Chơi lửa | 172,158,168 → 200,172,158 | 161,146,160 → 204,167,159 | 106,97,101 → 176,138,117 |

Trên đỉnh tóc Em ở ô cận trăng, vùng `[289,479) × [124,157)` có 1.681 → 0 pixel cam theo `R > 75, R-B > 32, R-G > 20`. Vẫn còn ánh mảnh trên từng lọn. [Biểu cảm](r4/moods.webp): Em trên, Anh dưới, lần lượt nghỉ, chớp mắt, vui, ngạc nhiên và ngại. [Chuyển động](r4/movement.webp): đi, chạy, nhảy; mỗi vai có trước, bên và sau. Đã xem thêm 11 pha chạy mỗi vai, phát hiện và sửa các mảng quần xuyên vạt, da xuyên giày và áo trong xuyên tay áo. Không thấy lại các mảng này trong bảng cuối. [Cả hai cùng bước](r4/pair.webp) ở khung 60 của lượt đo hiệu năng.

### Cách dựng và giới hạn

Theo `coord.md` mục 9, không mở trình duyệt hay máy chủ. Dùng lại cầu nối EGL/ANGLE của W3, Three r187, RTX 3060, `glReadPixels` trên framebuffer, tier 1, DPR 1. Lần này chạy `createVillage`, `parseVrm`, `tuneMToon`, `animate` và `createPost` thật với AgX, bloom, FilmPrint. Cố định camera, pose, giờ và đèn khi đổi loader `b085205` sang W4. Hai lượt đèn/lửa thêm riêng từng PointLight theo `rooms.ts` và `roomLight.ts` (`#ffce95` 4,45 và `#ff862d` 1,2) ở khoảng cách kiểm soát trong cùng quảng trường, không phải ảnh chụp bên trong nhà. Nền trời trơn, không ghép HUD, không chạy cây, thời tiết, chữ canvas chào làng hay toàn bộ bootstrap. Đây là ảnh GPU từ module game, không phải ảnh trình duyệt hay phép đo điện thoại.

Lệnh cục bộ với cầu nối trong `assets-src/W-vrm/w4` (gitignored, nguồn so sánh giải nén từ `git archive b085205 src server public index.html package.json tsconfig.json vite.config.ts` vào `orig`):

```text
python assets-src/W-vrm/w4/capture.py flow poses stride batch
her-after-close-moon 22 94588
her-after-play-moon 25 103906
him-after-close-moon 22 92464
him-after-play-moon 25 101782
python assets-src/W-vrm/w4/capture.py flow perf batch
python assets-src/W-vrm/w4/proof.py
```

## Chuyển động và hiệu năng

Đo riêng mỗi rig bằng `tools/vrm/runtime.mjs:totals` sau K, cùng kết quả ở **tier 0, 1 và 2**. Em 2 lượt/19.584 tam giác, 61 → 43 khớp spring. Anh 2 lượt/17.460 tam giác, 84 → 38 khớp. Không đổi số tam giác hay lượt vẽ. Mỗi người còn 36 khớp tóc. Test `tools/vrm/vrm.test.mjs:282` chạy 180 khung nghỉ, các morph và 60 bước mỗi trạng thái ở 30 Hz. Joy và A bằng 0 trong toàn bộ đoạn nghỉ. Bước xoay tóc lớn nhất lúc đi là 0,2211/0,2383 rad, chạy và nhảy không vượt 0,4189 rad/bước. Biến thiên lớn nhất của vector điều khiển hai mép vạt Anh so với đầu đoạn: 24,73/55,70/51,51 mm khi đi/chạy/nhảy, không phải quãng đường thế giới của đỉnh.

`?debug=perf` gọi `PerfOverlay.frame/report` trong harness, cả hai rig đang bước, 667 × 375, 27 lượt/121.366 tam giác cả cảnh và hậu kỳ. Đảo thứ tự A/B từng khung, 16 khung làm nóng, 220 mẫu mỗi bản, đo cả giao tiếp JS/Python và `glFinish`, không phải GPU timer. CPU hai rig đo riêng với 8 bước/mẫu. Kết quả ms p50/p95:

| Lượt | CPU hai rig trước → sau | Khung EGL trước → sau |
|---|---|---|
| 1 | 0,96/1,21 → 0,76/0,93 | 8,99/15,11 → 8,68/13,37 |
| 2 | 1,08/1,41 → 0,87/1,11 | 9,01/11,33 → 8,60/10,82 |

Có ngoại lệ 338,8 ms sau sửa ở lượt 1 (trước 89,7 ms), lượt 2 đỉnh 14,4 → 12,7 ms. Không kết luận hết giật. Thử ban đầu gửi từng lệnh GL riêng qua IPC cho p95 41,96 → 46,94 ms. Hai lượt trên gom lệnh để bớt chi phí IPC; PNG khung 60 sau sửa có cùng SHA-256 giữa hai cách gửi. Không suy ra FPS máy thật.

## Kiểm tra

Node 24.18.0, các lệnh dưới exit 0. `node --test` ở bản xuất sạch bằng `git checkout-index` để không tự quét snapshot W cũ trong `assets-src` (lượt trước của vòng này tại gốc ghi nhận 12 lỗi fixture ngoài Git). Kiểm tra lại ngay trong worktree với 63 tệp test do Git quản lý, cùng 464/464.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test tools/vrm/vrm.test.mjs src/character/portrait.test.mjs src/character/walk-view.test.mjs
ℹ tests 34
ℹ pass 34
ℹ fail 0

$tests = @(git ls-files '*.test.mjs'); node --test $tests
ℹ tests 464
ℹ pass 464
ℹ fail 0
ℹ duration_ms 10024.2939

git checkout-index --all --prefix=assets-src/W-vrm/w4/check/
Push-Location assets-src/W-vrm/w4/check; node --test; Pop-Location
ℹ tests 464
ℹ suites 0
ℹ pass 464
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10693.9413

npx vite build
✓ 253 modules transformed.
dist/assets/index-b_31XSin.js                   964.52 kB │ gzip: 368.13 kB
✓ built in 663ms

git diff --cached --check
```

Tổng JS/CSS trong `dist/assets` từ `b085205` 2.315.371 → 2.319.033 byte (+3.662). Bản đối chứng cần có cả `lanes/PF-perf` và `lanes/T-char-face/acting.ts`. Cả hai build đều cảnh báo chunk index 964,52 kB vượt ngưỡng 900 kB. Không thêm phụ thuộc. Ảnh kiểm tra chỉ ở `lanes/W-vrm/r4`, không nằm trong bundle.

## Giới hạn và đề nghị điều phối

Chưa kiểm trên điện thoại hoặc trình duyệt thật. Cần kiểm lại `?debug=perf` ở làng đầy đủ khi ghép; ảnh mẫu không chứng minh không xuyên ở mọi tư thế tương tác. Nếu xuất lại atlas hoặc thay phiên bản MToon, kiểm lại các vùng UV, trọng số vạt và các điểm chèn shader. Giữ nguyên ghi chú cũ chưa theo dõi `NOTE-T-face.md`, không merge hoặc push.
