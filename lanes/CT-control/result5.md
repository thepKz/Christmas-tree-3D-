# CT-control 5: chuyển động người trên hai VRM

## Done

Chọn **CT5 dùng CMU**. Cùng khung F367 (6,117 s), CT4 cho Em thân 6°, hai khuỷu 35°/40°, mũi giày 70°/72°. CT5 là 16°, 85°/96°, 27°/42°. Chân trái đưa lên thì tay phải lên, chân phải duỗi sau. Anh đang chạy trên nền phẳng, không lấy đà hay tiếp đất theo Em. Đổi người điều khiển cho kết quả tương ứng.

- Đã mở ảnh gốc [r66](../review/r66-user-jump-unhuman.png) và [r65](../review/r65-ct4-feel.png). Ở r66 thấy rõ tay Em buông ra ngoài và chân Anh gập, hai khuỷu văng ngang. Kiểm code cho thấy guide cũ thực ra **luôn** truyền grounded, không nhận lệnh nhảy của Em. Vấn đề của Anh có cả tư thế chạy và cách IK ghi đè chân đưa. Không suy ra trạng thái nhân vật chỉ từ một ảnh.
- `tools/ct-mocap.mjs:29` đọc BVH 120 Hz bằng BVHLoader tại máy, bỏ mẫu rest số 0, khử yaw đường chạy, tính góc từ đoạn xương trong không gian thế giới. Không sao chép Euler BVH: offset đùi CMU xiên, khác rest VRM. Dòng 71 ghép hai nửa bước, lấy trung bình trái/phải lệch nửa chu kỳ và đóng seam, 32 khoảng/chu kỳ. Dòng 125 làm bật hai chân và bật khi chạy; dòng 149 nén frame u8 + int16 LE như reel. `src/character/cmu.ts` chứa 7 clip dùng chung cả hai vai, không nạp BVH lúc chạy.
- `src/character/perform.ts:269` trộn theo tốc độ và pha quãng đường. Chỉ jump/stop có dịch gốc cục bộ (Y, Z); vị trí thế giới vẫn do physics, không cộng thêm quỹ đạo lần hai. Pha lên/xuống bám vận tốc dọc và `jumpArc`. Giữ cử chỉ vẫy, rét, xoay thân và lối đi riêng của tương tác đôi. Không retarget lần nữa các tay đã chuẩn hóa. Dòng 351 giới hạn sau phối lớp.
- `src/character/kinematics.ts:40` và `:115` dùng trục gập thực, ghép quỹ đạo chân đưa vào giữa hai lần khóa và hướng gối theo hướng giày. Chặn gập gối ở nghiệm IK bằng khoảng với tối thiểu theo định lý cos, không bẻ lại xương sau khóa. Chân đặt đầu tiên về pha 0 lúc đáp mạnh.
- `src/social/companion.ts:105` dò trên đường đi riêng khoảng 0,24 s phía trước, phân biệt gờ cao hơn bậc 35 cm tới 62 cm với nền phẳng/dốc, tránh collider, reset khi đổi điểm. `src/social/motion.ts:391` và `src/social/duet.ts:20` truyền tải trạng thái dọc riêng của guide cục bộ, không lấy tín hiệu nhảy từ người dẫn. Không đổi giao thức mạng. `lanes/CT-control/control.test.mjs:306` thử 0/16/47 cm ở 20/60/120 Hz, chỉ gờ 47 cm kích hoạt một cú bật; dòng 333 đổi vai trên cùng đường chạy.

## Evidence

### Ảnh đã mở và đối chiếu

Mỗi hàng là cùng tick 60 Hz, nghiêng và góc 3/4 (mỗi ô 844 × 390), gồm cả hai nhân vật và góc từng bên ngay dưới chân. Dùng hai phép chiếu trực giao bám từng nhân vật để tránh người trước che người sau, không đổi xương. Cột trái dưới đây chụp trên runtime `9ba667a` trước khi sửa, không phải chế độ giả lập CT4 trong runtime CT5.

| Mốc | CT4 | CT5 |
|---|---|---|
| Đứng, khởi bước, đi, chuyển chân F16/27/60/73 | [trước](ct4-walk.webp) | [sau](ct5-walk.webp) |
| Chạy, thu chân, nước rút, đạp F170/179/331/340 | [trước](ct4-run.webp) | [sau](ct5-run.webp) |
| Đà, rời đất, đỉnh, chuẩn bị đáp F347/350/367/379 | [trước](ct4-jump.webp) | [Em nhảy](ct5-jump.webp), [Anh nhảy](ct5-him-jump.webp) |
| Chạm đất, hấp lực, hãm, thu chân F382/386/399/413 | [trước](ct4-stop.webp) | [Em dẫn](ct5-stop.webp), [Anh dẫn](ct5-him-stop.webp) |

[Camera hành trình CT5](ct5-camera.png) dùng cùng bốn mốc và camera phối cảnh của r65. Đã xem cả bản này: hai tay thấp sát áo ở khởi bước, tay đối bên lên trước ngực lúc bật, Anh tiếp tục chạy, giày gần mép dưới. Dải góc bên cho thấy thân thực sự đổ trước, không phải hiệu ứng camera. Không dùng astra-local vì lỗi là tư thế, không phải bề mặt; giữ nguyên vật liệu và mesh.

### Trục và phép đo

`lanes/CT-control/poses.mjs:15` lấy world position của **normalized bones sau updateMatrixWorld**, kể cả bù vai của áo, chuyển về thân hoặc body. Dòng 80 kiểm hai bên từng tick. Độ dạng là góc ra ngoài mặt phẳng dọc thân, không phải độ vung trước/sau. Test thất bại nếu dạng vượt 25°; tách hai khái niệm này để vung 45–60° vẫn hợp lệ.

| Xương | Quy ước trong VRM 1.0, Euler XYZ |
|---|---|
| Hips, spine, chest | +Y lên, +Z trước, +X trái nhân vật. +X quay thân về trước, +Y xoắn ngang, Z nghiêng khi rẽ. Hips nhận 38% pitch và spine 62%; chest chia yaw đối trọng. |
| Neck, head | Bù pitch âm và yaw của ngực, nhìn theo mục tiêu bằng Y. |
| UpperArm | Rest T: cánh tay Em trái tới khuỷu (+0,2176; 0; 0), Anh (+0,2219; 0; 0), phải ngược dấu. Với s = +1 trái, −1 phải: Z = −s × 87°, X âm vung trước. Chặn độ mở điều khiển ở 15° trước bù áo, trừ tay đang vẫy. |
| LowerArm, hand, ngón | Gập về trước quanh −sY, 0–145°. Bàn tay trung tính hướng vào đùi, biên quay cổ tay 40°. Các đốt gập mềm quanh −sZ, ngón cái thêm X. Vẫy giữ mặt phẳng gập riêng và vẫn chặn góc tổng. |
| UpperLeg, lowerLeg | Rest gần −Y, hơi lùi theo −Z (Em −10,8/−25 mm; Anh −8,2/−27,6 mm ở chân trái). Đùi −X ra trước, gối +X 0–150° có bù lệch rest; chân trụ theo pole +Z của giày. |
| Foot, toes | Bàn chân +X chúc xuống, −X nhấc mũi. Mũi đo từ vector ankle tới toes, không phải góc cổ chân tuyệt đối: giày nằm phẳng Em 32°, Anh 30°. F379 Em 26°/31°, mũi đã nhấc trước chạm. |

### Số đo so với nguồn

Nguồn trực tiếp: các tệp `assets-src/mocap/cmu/16_*.bvh` đã có, theo [MOCAP-NOTE](MOCAP-NOTE.md) và READMEFIRST.txt 170–182, CMU Graphics Lab, bản BVH Bruce Hahne/cgspeed. Không tải thêm. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

Đơn vị độ, số làm tròn. Cột số: thân / vai trái / khuỷu trái / đùi trái / gối trái / hướng mũi trái. Vai so với thân; đùi so với phương thẳng đứng, dấu dương ra trước. CMU dùng Spine tới Neck và Foot tới ToeBase; VRM dùng hips tới upperChest và Foot tới Toes. Mốc cùng loại không phải khớp từng mẫu thời gian. IK chân trụ, rest giày và biên độ theo ROUND5 làm góc khác bản gốc.

| Pha | Clip và frame nguồn | CMU thô | VRM Em |
|---|---|---|---|
| Nghỉ F16 | 33:240, nghỉ cuối clip 240–285 | 0/1/23/12/32/20 | 1/1/18/2/5/32 |
| Đi F60 | 15:133, chu kỳ 133–271 | 6/−3/20/30/19/−8 | 4/−26/17/30/16/32 |
| Chạy F170 | 35:48, chu kỳ 48–144 | 17/−5/105/−19/40/94 | 10/25/89/−23/38/74 |
| Nước rút F331 | 55:103, chu kỳ 103–175 | 37/−34/81/52/68/30 | 17/−39/85/33/42/32 |
| Nén F347 | 09:270 | 97/20/58/34/70/21 | 26/6/73/32/71/35 |
| Bật F350 | 09:295 | 39/18/137/−1/52/57 | 22/−1/87/27/60/35 |
| Đỉnh F367 | 09:325 + 55:98 | 23/8/39/27/86/81 và 40/−36/77/56/83/40 | 16/−35/85/64/87/27 |
| Chạm F382 | 09:355 | 25/−28/43/35/33/34 | 21/−30/51/38/34/32 |
| Hấp lực F386 | 09:365, giữ pitch 09:350 | 22/−8/35/48/72/20 | 23/−3/37/23/59/32 |
| Hãm F399 | 08:145, hãm 99–194 | 4/1/28/27/41/22 | 4/5/47/3/26/32 |

09 là bật xa **hai chân**, không phải cú nhảy chạy. Clip bound mượn đối pha tay chân 55:84–98, giữ đường gập gối dẫn 09 và giới hạn góc mũi. Không bê nguyên độ gập sát người của 09 hay góc xuất phát 40° của 55. Đỉnh Anh F367 khi tự nhảy: thân 15°, đùi 64°/−23°, gối 88°/35°, khuỷu 85°/96°. Khi chỉ theo Em ở cùng tick, Anh có một gối duỗi và một gối thu trong bước chạy, không có cue bật/đáp.

| Đi đều trên hai vai | Nửa khoảng vung vai | Khuỷu trung bình | Mục tiêu ROUND5 |
|---|---:|---:|---|
| Đi | 24,95° | 20,1° | 20–30°, khoảng 20° |
| Chạy | 46,93° | 85,5° | 45–60°, 80–90° |
| Nước rút | 53,47° | 88,0° | 45–60°, 80–90° |

Hai lần 440 khung trước bài địa hình: dạng lớn nhất 11,60°, gập khuỷu 102°, gối 128,67°, cổ tay 0°. Tích góc vai với đùi cùng bên trung bình âm ở cả 3 vận tốc trên cả 2 vai. Độ trượt lớn nhất 0,00000955 cm trong hai bài đổi vai tier 1: vị trí **một đỉnh dưới đế** mỗi giày so với đầu mỗi lần khóa liên tục, không phải mọi đỉnh hoặc pha đưa chân. Test ngưỡng <2 cm qua cả ba tier, gồm dốc/bậc.

### Lệnh đã chạy và đuôi kết quả

~~~text
node tools/ct-mocap.mjs
node tools/ct-mocap.mjs --check
CMU 16 idle, walk, run, sprint, stop, jump, bound 9052 bytes

$env:CT5_STRIP='after'
node --test --test-reporter=spec --test-name-pattern='CT5|CT4.*tier 1' lanes/CT-control/control.test.mjs
844x390 tier 1 ms { walk: 183.33, brake: 133.33, run: 216.67, stop: 133.33, sprint: 233.33 }
jump { peak: 0.89984375, airborne: 34, fall: 15, impact: 12 } snow { steps: 18, sounds: 18, prints: 18 }
beat error cycles walk/run/sprint [ 0, 0, 0 ]
ℹ tests 3
ℹ pass 3
ℹ fail 0
PROOF EXIT=0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
TYPECHECK EXIT=0

node --test
CT tier 0 calls 0 triangles 0
CT tier 1 calls 0 triangles 0
CT tier 2 calls 0 triangles 0
✔ VRM 1: both S7 roles, K wave and Q interaction poses reach the actual skin before draw (119.4631ms)
ℹ tests 528
ℹ suites 0
ℹ pass 528
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 34819.6441
TEST EXIT=0

npx vite build
dist/assets/perform-DmO-3TPw.js                  68.85 kB │ gzip:  27.08 kB
dist/assets/index-MfID3YW1.js                   191.35 kB │ gzip:  84.59 kB
✓ built in 732ms
VITE EXIT=0
~~~

Lệnh kiểm tổng chạy trong PowerShell mới, không đặt CT5_STRIP. Vite trước sửa trên cùng checkout: perform 57,42/19,56 kB, index 191,32/84,58 kB. Chênh riêng perform +11,43 kB (+7,52 gzip), index +0,03 (+0,01 gzip). Số draw/tri ở trên là phần controller thêm, không phải cả cảnh. Không thêm thư viện. Trong lúc làm đã sửa lỗi kiểu ghi Euler vào mảng số, đường import Node và hồi quy tay vẫy do xóa trục gập phụ (lượt đầu 527/528); đã chạy lại ca riêng và toàn bộ.

## Not verified / risks

Ảnh CPU dùng mesh skin VRM thật trên nền kiểm tra, không phải trình duyệt hay shader cuối. Không mở dev server theo coord. Chưa đo FPS, chạm điện thoại hay hai kết nối thật. Bộ nguồn chỉ có một người; hai vai dùng chung chuyển động, không phải hai diễn viên. Gờ riêng được kiểm với terrain tổng hợp; guide vẫn né collider tĩnh thay vì cho nhảy xuyên vật. Các tệp BVH được ignore và chỉ cần khi bake lại.

## Requests to coordinator

Kiểm camera thứ ba và chuyển nhịp khi đổi hướng, lấy đà sát bậc, vẫy tay và đi đôi trên điện thoại thật sau ghép nhánh. Không cần đổi contract.
