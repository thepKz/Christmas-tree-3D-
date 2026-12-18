# K19 | Chân dung VRoid dưới ánh đèn làng

Nhánh `lane/k-character`, đối chứng `a84b307` có K18. [Màu gốc, K18, K19](proof19/detail.webp) và [quét ánh sáng](proof19/sweep.webp). Khi đèn lệch camera ±45°, phần da sáng thấp nhất trong mẫu K19 là **97,61%** (yêu cầu ≥80%). Không thêm lượt vẽ.

## Done

1. `src/character/vrm/animeMaps.ts:55`, `src/character/vrm/anime.ts:62`: thay đường phân sáng bằng ngưỡng góc đơn điệu theo từng hàng UV, uốn vào dưới gò má và cằm. Không trộn thêm 43% kết quả MToon phụ thuộc pháp tuyến, không nhân dải tối dưới cằm. Da vẫn nhận sắc đèn và viền bên. Ánh sáng xiên tạo một mảng ấm có biên khử răng cưa, mái chỉ phủ nhẹ phía trên chân mày. Thu nhỏ bóng mũi và giữ điểm sáng đầu mũi ở giữa.
2. `src/character/vrm/anime.ts:47`: vệt nâu **là chân mày gốc**, không phải đường ráp UV, bóng hay viền. Nó có trong màu diffuse trước khi chiếu sáng: ở Anh (302,232) trên ảnh 755 × 889, UV xấp xỉ (0,608; 0,196), RGB tuyến tính quy về byte (62,20,8). Cả hai atlas có dải chân mày tại U > 0,5, V 0,158–0,218. Hạ, thu và uốn hai cung trước morph/skinning, lấy độ đậm của nét gốc nhưng đổi nâu cam sang màu mực tóc. [NOTE cho W](../NOTE-K19-W7.md). Không sửa `body.ts`, hoạt ảnh, file VRM hay albedo. Không dùng astra-local vì lỗi nằm ở lớp hình học và ngưỡng shader, không cần vẽ đè atlas của T.
3. `src/character/vrm/ink.ts:4`, `:15`: dùng chung đường cắt UV ở bước đẩy đỉnh và loại mảnh, chỉ giữ hàm/cằm. Phép tách lớp cho thấy cả viền mái ở lượt Body cũng lấn vào mắt Em ở 667 × 375. Giảm độ nở viền ấy theo vị trí so với đầu đang chuyển động, không xuyên qua tóc hay tắt viền cả đầu.
4. `src/character/vrm/anime.ts:88`: tăng diện tích lõi bắt sáng theo kích thước điểm ảnh và thêm quầng nhỏ, không đổi hậu kỳ chung. `src/character/vrm/anime.test.mjs:25` kiểm ngưỡng chính diện, vùng dưới mắt và một đường chuyển sáng; `:64` kiểm viền tóc nhận đúng ma trận đầu.

## Evidence

### Ảnh đã xem

Đã mở riêng `lanes/review/r54-k18-ink.jpg`, `r53-w6-her.jpg`, `r53-w6-him.jpg`, `r53-w6-hug-issue.jpg`, xem bảng thu nhỏ 175 ảnh review và đối chiếu hai vòng xoay cùng các vùng mặt trong proof18. Đã mở lại toàn bộ WebP sau khi xuất trong `proof19/`:

- [Trăng](proof19/moon.webp), [đèn](proof19/lamp.webp), [lửa](proof19/fire.webp): trái K18, phải K19. Em trên, Anh dưới. Mỗi vai một chân dung 755 × 889 (FOV 33°, z 1,20 m) và một ảnh chơi 667 × 375 (40°, z 4,55 m). Tier 1, DPR 1, yaw thân −0,18 rad sau 57 bước 1/30 s. Trăng #bdd6ff 1,28; đèn #ffce95 4,45 hoặc lửa #ff862d 1,2. Ảnh lấy từ framebuffer, không tô lại.
- [Em](proof19/her-turn.webp), [Anh](proof19/him-turn.webp): tám góc camera như K18, trái sang phải, hàng trên trước: −1,66; −1,23; −0,83; −0,47; −0,18; 0,25; 0,79; 1,39 rad. Cắt 610 × 610 từ khung 755 × 889, FOV 40°, bán kính 0,78 m. Ở góc nghiêng, tóc thật vẫn che một phần mắt. [Đi bộ](proof19/walk.webp): tier 0, K18 trái và K19 phải.
- [Mắt ở tầm chơi](proof19/eyes.webp): cắt 48 × 36 và phóng 8× nearest từ ảnh trăng. Ba cột: K18, K19 tắt lõi và quầng chính để kiểm tra, K19 đầy đủ. Ở (328,116) của Em, RGB sau hậu kỳ lần lượt là (10,8,25), (5,7,21), (200,196,193). Ở (336,105) của Anh: (165,162,160), (14,10,22), (227,224,221). Điểm sáng hiện lên trong mắt chứ không nâng cả nền.
- Xem thêm ảnh cận đèn ở tier 0/2, bảng ảnh cánh và 16 khung hug/kiss trong thư mục tạm. Tư thế đôi của nhánh này chưa có W7.

### Đo vùng sáng

[Quét đèn](proof19/sweep.webp): camera chính diện, khóa hướng đèn mặt trong hệ đầu, lần lượt −90°, −45°, 0°, 45°, 90°. [Số điểm ảnh](proof19/coverage.json): 30 tổ hợp mỗi vai mỗi bản, gồm góc camera −75°, −45°, 0°, 45°, 75° và đèn thường hoặc khóa hướng. Render chẩn đoán riêng không hậu kỳ, giữ kiểm tra độ sâu và alpha. Chỉ đếm ô da Face U,V < 0,5 còn hiện; tính là bóng khi max(shadow, noseShadow) ≥ 0,5. Tỉ lệ này đo mặt nạ shader, không phải độ sáng màn hình. Vùng dưới mắt: V 0,29–0,322 và |U−0,25| 0,036–0,103.

| Vai | Bản | Chính diện đèn −45° / +45° | Thấp nhất khi đèn lệch camera ±45° | Mẫu bóng dưới mắt / mẫu vùng này |
| --- | --- | ---: | ---: | ---: |
| Em | K18 | 70,07% / 70,95% | 44,70% | 10.217 / 62.259 |
| Em | K19 | 99,87% / 99,87% | 97,61% | 0 / 64.695 |
| Anh | K18 | 76,87% / 75,68% | 59,77% | 10.079 / 81.711 |
| Anh | K19 | 99,88% / 99,89% | 97,69% | 0 / 82.925 |

Với đèn ngang −90° khi nhìn thẳng, bóng trở lại ở má dưới: còn 89,38% sáng cho Em và 90,10% cho Anh. Ở −45° chính diện còn 585 và 801 pixel mực hàm/cằm.

### Hiệu năng

[Thời gian từng khung](proof19/walk.json). Cùng EGL/ANGLE D3D11 RTX 3060 và bài K18: tier 0, 667 × 375, hai actor đi tại chỗ tốc độ 1,6, làng, skin palettes và hậu kỳ. A/B rồi B/A xen kẽ, mỗi lượt mỗi bản mỗi mức 30 khung làm nóng + 240 khung đo; ba lượt, không bỏ mẫu. Đo thời gian thực gồm glFinish và cầu Python, cộng chờ bằng (hệ số − 1) × thời gian JS ngoài lúc chờ cầu. FPS gộp = 720.000 / tổng ms. K18 nạp lại từ Git, bao gồm anime, animeMaps và ink.

| Mức | Bản | FPS từng lượt | FPS gộp | p50 / p95 ms | >50 ms | JS / cầu ms trung bình |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 4× | K18 | 43,15 / 45,93 / 40,26 | 42,99 | 21,16 / 32,50 | 2 | 4,05 / 6,27 |
| 4× | K19 | 43,48 / 46,33 / 38,28 | 42,43 | 21,56 / 32,26 | 1 | 4,10 / 5,98 |
| 6× | K18 | 29,95 / 33,14 / 31,98 | 31,63 | 29,70 / 41,82 | 17 | 3,99 / 6,59 |
| 6× | K19 | 24,26 / 33,38 / 31,37 | 29,11 | 29,58 / 40,54 | 13 | 4,00 / 9,13 |

**6× đạt 28 FPS khi gộp, không đạt ở lượt 1.** Khung đo thứ 181 K19 mất 2.039,79 ms, trong đó 2.004,19 ms chờ cầu, JS 5,31 ms. Không đủ dữ kiện quy nguyên nhân cho GPU. p50 và p95 ở 6× không tăng nhưng FPS gộp thấp hơn K18. Cập nhật đôi kèm updateMatrixWorld cưỡng bức trung bình 1,67 ms ở 6× so với 1,64 ms đối chứng, vẫn cao hơn mức 1 ms trong brief ban đầu.

Cả cảnh benchmark giữ 27 lượt / 131.637 tam giác. Riêng hai rig giữ 10 / 76.105. Đếm qua totals, gồm WinterKnit, chưa cộng bóng chân tách riêng:

| Điều kiện | Em: lượt / tam giác | Anh: lượt / tam giác |
| --- | ---: | ---: |
| Tier 0 từ 8 m | 3 / 20.961 | 3 / 18.100 |
| Tier 0 gần, tier 1, tier 2 | 5 / 40.545 | 5 / 35.560 |
| Tier 1 cánh gold | 6 / 36.819 | 6 / 32.332 |

Sau mỗi lần đo, lưu bản sao hai tệp walk-4x.json và walk-6x.json với tiền tố pass1-, pass2-, pass3- để ghép kết quả.

### Lệnh thực chạy

Bản sao harness W/K18 tại `assets-src/K-character/r19` là dữ liệu tạm gitignored trên máy. Chụp baseline, probe, mask first trước khi sửa. Các lệnh EGL sau exit 0; 4 biến thể low/high/grid/duet chạy trực tiếp sau khi vòng lặp PowerShell con không tìm được python.

~~~text
node assets-src/K-character/r19/inspect.mjs
python assets-src/K-character/r19/capture.py flow after batch baseline
python assets-src/K-character/r19/capture.py flow after batch probe
python assets-src/K-character/r19/capture.py flow after batch mask first
python assets-src/K-character/r19/mask.py old
python assets-src/K-character/r19/capture.py flow after batch layers
python assets-src/K-character/r19/capture.py flow after batch turn fit
python assets-src/K-character/r19/capture.py flow after batch mask
python assets-src/K-character/r19/mask.py new
python assets-src/K-character/r19/capture.py flow after batch sweep
python assets-src/K-character/r19/capture.py flow after batch perf low
python assets-src/K-character/r19/capture.py flow after batch low
python assets-src/K-character/r19/capture.py flow after batch high
python assets-src/K-character/r19/capture.py flow after batch grid
python assets-src/K-character/r19/capture.py flow after batch duet
python assets-src/K-character/r19/proof.py
python assets-src/K-character/r19/capture.py flow after batch pinOff fast
python assets-src/K-character/r19/eyes.py
~~~

Node v24.18.0. Test mới ban đầu so nhầm đối tượng bọc uniform; đã sửa kiểm tra trực tiếp ma trận đầu rồi chạy lại. Các lệnh cuối exit 0:

~~~text
node --test src/character/vrm/anime.test.mjs src/character/*.test.mjs tools/vrm/vrm.test.mjs src/wardrobe/wardrobe.test.mjs
ℹ tests 82
ℹ pass 82
ℹ fail 0
ℹ duration_ms 7162.3206

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 490
ℹ suites 0
ℹ pass 490
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 18075.91

npx vite build
dist/assets/vrm-BiTaFnwZ.js 32.51 kB │ gzip: 13.34 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
dist/assets/index-DRboGev2.js 981.31 kB │ gzip: 373.99 kB
✓ built in 747ms

git diff --check
~~~

So với log result18: VRM chính +0,70 kB, gzip +0,21 kB; index vẫn 981,31 kB, cảnh báo 900 kB đã có. Không thêm phụ thuộc hoặc texture tải qua mạng.

## Not verified / risks

Theo coord mục 9, không dùng trình duyệt hay dev server. Harness chỉ có làng, không có cây/HUD/bootstrap đầy đủ và không nạp được canvas nền Element 480 × 384 như K18. Chưa xác minh trên điện thoại thật hoặc CDP. Ánh mắt ở tầm chơi chỉ chiếm vài pixel, có thể đổi theo góc và tóc che.

## Requests to coordinator

Khi ghép W7 giữ shader K19, không đưa lại dải fringe W6. Kiểm lại ánh mắt với atlas T12 và tuyến đi bộ PF 4×/6× bằng CDP trên bản tích hợp, nhất là các khung chờ dài.
