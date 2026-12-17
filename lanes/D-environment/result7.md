# Lane D, vòng 7: Thời tiết trong làng

## Done

- `src/environment/weather.ts:10` và `:91`: chu kỳ 900 giây. 10 phút trời sao, 3 phút tuyết dày (150–330 s, vào và ra mỗi bên 30 s), 2 phút quang (330–450 s). Khi chạy riêng, pha lấy từ `ctx.uniforms.uTime`. Không tạo đồng hồ tích lũy riêng.
- Với phòng hợp lệ, `joined` và `pong` chưa có giờ server. Dùng `HEAD index.html` cùng origin lấy HTTP Date, bù nửa giây làm tròn và đo giữa lượt đi/về theo uTime, cộng độ lệch cố định từ mã phòng. Không gửi query, khóa, cookie hay referrer. Lấy lại sau 15 phút, khi trở lại tab hoặc có mạng. Lỗi hoặc thiếu Date thì giữ mốc gần nhất (ban đầu là uTime), thử lại sau 60 s. Chuyển mốc trong 8 s. Đồng bộ pha và cường độ gió, không đồng bộ từng hạt tuyết.
- `src/environment/sky.ts:42`, `:71`, `:109`: khi tuyết dày giảm sao và cực quang, kéo mây bạc qua đĩa trăng. Trời quang mở mây, nâng dải lục ngọc, tím và ánh sao. Không thay hướng trăng, không thu PMREM lại. `src/environment/clearing.ts:278` và `src/environment/horizon.ts:171` giữ tốc độ nền, chỉ dịch sương một đoạn hữu hạn theo gió, tránh giật khi uTime đã lớn.
- `src/environment/flurry.ts:5`: một lớp Points xác định theo seed, trôi xiên theo gió, hướng bông theo camera, mờ trước 1,8 m và sát biên vùng rơi, ấm lên gần cây. `:56` tách độ trong hai lớp tuyết gốc khỏi bụi sáng và hiệu ứng khác. Nếu thiếu module particles thì lớp mới cũng vẽ tuyết nhẹ. Không thêm texture: dùng lại bầu trời, noise và atlas tinh thể hiện có. Không cần gọi astra-local để vẽ lại những chi tiết này.
- `src/environment/index.ts:113` và `src/environment/weather.ts:69`: khi nhận `story:phase = finale`, lập tức tắt lớp bổ sung, đưa hai uniform thời tiết về 0 và trả gió gốc. Giữ nguyên trong suốt finale, kể cả khi có kết quả mạng muộn. Không ẩn tuyết nền do particles điều khiển. Hòa lại trong 8 s khi rời finale. Ẩn tuyết bổ sung khi mở ký ức, thư, vào nhà hoặc bật giảm chuyển động.

### Hợp đồng gió cho nhân vật

Đọc `ctx.uniforms.uWind.value` mỗi update, miền 0..1, không đổi tham chiếu uniform. Environment cập nhật trước nhân vật. Gió nền 0,35; hai nhịp gió chồng lên nhau trong đợt tuyết, đỉnh lý thuyết 0,90; quang 0,17. Trong nhà, giảm chuyển động và finale trả 0,35. `src/character/animation.ts:158` đã đọc cho khăn, tóc và lọn hai bên; `src/wardrobe/rig.ts:106` đọc cho trang phục. Nên dùng làm biên độ, không nhân với thời gian tuyệt đối để lấy pha. Hai lớp lụa hiện có nhân tốc độ với toàn bộ uTime nên D giữ riêng gió nền cho vật liệu đó và phục hồi khi tháo. Không sửa file lane khác.

## Evidence

Mốc `d797f2a` trên `lane/d-environment`. Đã mở 90 ảnh ở `lanes/review/` theo ba bảng 30 ảnh. Soi riêng `r23-d5-horizon.jpg` (góc nhà thờ và thung lũng), `r24-ingame-667.jpg` (bông lớn đã gần mặt nhân vật), `r25-d6-ground.jpg` và `r22-n7-finale.jpg` (cảnh xe ngang trăng và chữ). Lần dựng đầu tuyết xiên hơi giống bụi sao. Đã tăng độ rõ ở trung cảnh thay vì tăng bông lớn sát máy.

### Ảnh đã mở và đối chiếu

Tám ảnh dưới là khung hình ngoại tuyến tier 1, 667×375, WebP lossless. Đối chiếu từng ảnh với PNG đọc từ GPU: không lệch pixel. Giữ camera và seed giữa các pha.

| Mốc | Nhà thờ | Cao 60 m | uWind | Điểm tuyết thêm | Độ hiện tuyết gốc |
| --- | --- | --- | ---: | ---: | ---: |
| Yên, 48 s | [Cửa sổ hoa](proof7/bell-calm.webp) | [Thung lũng](proof7/ride-calm.webp) | 0,3500 | 0 | 1 |
| Tuyết dày, 219 s | [Bông xiên](proof7/bell-flurry.webp) | [Mây qua trăng](proof7/ride-flurry.webp) | 0,8928 | 5.200 | 1 |
| Quang, 388 s | [Rèm sáng](proof7/bell-clear.webp) | [Đèo và trăng](proof7/ride-clear.webp) | 0,1700 | 0 | 0 |
| Cùng 219 s, gửi sự kiện finale | [D trả trời cho N](proof7/bell-finale.webp) | | 0,3500 | 0 | 1 |

[Cận ban công, vòng lá và dây đèn](proof7/porch-flurry.webp): tuyết nhỏ trước gỗ và mái, không thành màn trắng. Đã xem thêm ba pha cùng góc nhà thờ ở tier 0 (667×375) và tier 2 (1366×768). Camera nhà thờ (4,2; 2,15; -5), ban công (-4; 2,16; -12), trên cao (6; 60; -12).

Node 24.18.0 xuất hình học, uniform và shader của worktree, gồm hai lớp tuyết thật từ createSnow và lụa từ N. ANGLE GLES 3 trên D3D11, MSAA 4× và sRGB. Cập nhật công cụ cục bộ vòng 6 cho 3 lượt chân trời thay vì 6, instanced attributes của tinh thể và blend đúng vật liệu. Một số lượt gộp quá thời gian của REPL; đã kiểm lại các file sau khi dựng. Công cụ trong `assets-src/D-environment/` là file cục bộ gitignored, không chạy trong app.

~~~powershell
$env:SHOTS='bell,ride,porch'; $env:TIERS='1'; $env:STATES='calm,flurry,clear,finale'
node assets-src/D-environment/preview7.mjs
$env:TIER='1'; $env:SHOT='bell-flurry'
python -X utf8 assets-src/D-environment/proof7.py
# offline framing: bell-flurry-1 (667, 375)
~~~

### Chi phí

Đếm `cost()` sau update nhân số instance, gồm ụ tuyết D6 trên đường làng. 8 tổ hợp GLB pine/cabin/gifts × 3 tier × (5 góc và 72 hướng ở 3 cao độ). Không tính đường gốc hoặc module khác. Lấy cực đại riêng từng cột trong pha dày nhất.

| Tier | Số điểm thêm lúc tuyết dày | Tăng draw / tam giác | D cực đại quan sát | Trần D |
| --- | ---: | ---: | ---: | ---: |
| 0 | 2.100 | 1 / 0 | 19 / 50.401 | 25 / 60.000 |
| 1 | 5.200 | 1 / 0 | 22 / 92.809 | 25 / 120.000 |
| 2 | 8.200 | 1 / 0 | 22 / 135.939 | 25 / 300.000 |

Khi đủ particles, yên và quang không thêm draw. JS chính trước `index-CJ-SJ7Y6.js` 869,40 kB (gzip 331,48 kB), sau tăng 6,38 kB (gzip 2,37 kB). Env vẫn 18 WebP, 2.435.796 byte. Ảnh QA không thuộc public.

~~~powershell
$env:SHOTS='plaza,bell,path,ride,porch'; $env:TIERS='0,1,2'; $env:STATES='flurry'
$env:MASK='0,1,2,3,4,5,6,7'; $env:CHECK='1'
node assets-src/D-environment/preview7.mjs
# 24 tổ hợp, exit 0
~~~

Đo riêng Polar night, Scintillation và Spindrift nếu hiện. Lệnh `$env:PROFILE='1'; $env:TIER='1'; $env:SHOT='bell-flurry'; python -X utf8 assets-src/D-environment/proof7.py`, lần lượt bell-calm, bell-flurry, bell-clear. RTX 3060, 667×375, 20 khung làm nóng mỗi pha. Không phải GPU toàn làng hoặc điện thoại.

~~~text
EXT_disjoint_timer_query, draws 2 frames 64 disjoint 0 min/median/p95 ms [0.0317 0.0338 0.0367]
EXT_disjoint_timer_query, draws 3 frames 64 disjoint 0 min/median/p95 ms [0.0307 0.0389 0.0607]
EXT_disjoint_timer_query, draws 2 frames 64 disjoint 0 min/median/p95 ms [0.0215 0.0225 0.0392]
~~~

### Kiểm tra

`src/environment/weather.test.mjs:1` thêm 8 test: 9.000 mẫu mỗi tier, độ liên tục và lặp, lớp tuyết và lụa thật, phòng giả lập lệch giờ vào, lỗi mạng, thiếu Date, finale, giảm chuyển động và phục hồi. Dùng sharp 0.35.6 từ thư mục kiểm tra riêng có sẵn vì node_modules chung thiếu gói. Không sửa dependencies. Có cảnh báo thử VRM vượt ngân sách và Node stripTypeScriptTypes, không có test hỏng.

~~~text
> $env:NODE_PATH=(Resolve-Path 'assets-src/D-environment/verify5/node_modules').Path
> node --test src/environment/weather.test.mjs src/environment/horizon.test.mjs src/environment/streets.test.mjs
ℹ tests 16
ℹ pass 16
ℹ fail 0
ℹ duration_ms 1326.6124
focus exit 0

> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

> node --test
ℹ tests 299
ℹ suites 0
ℹ pass 299
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 18142.4067
node --test exit 0

> npx vite build
✓ 220 modules transformed.
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CHR6jhEx.js                   875.78 kB │ gzip: 333.85 kB
✓ built in 1.26s
vite exit 0
~~~

## Not verified / risks

Không chạy trình duyệt hoặc dev server theo coord. Ảnh dùng PBR xấp xỉ, PMREM giả, không HUD, nhân vật, bloom hay AgX. Ảnh finale chứng minh D tắt khi nhận sự kiện, không phải phim N7 hoàn chỉnh. Chưa đo hai điện thoại thật: HTTP Date chỉ chính xác theo giây và còn lệch do độ trễ. Khi proxy bỏ Date, hai máy có thể lệch pha cho đến lần lấy mốc thành công. Phần nối vật liệu phụ thuộc nhận diện shader tuyết và tên hai lớp lụa.

## Requests to coordinator

Kiểm hai máy mở cùng phòng lệch nhau 30 giây, đưa một máy về nền rồi quay lại, xem tóc và khăn khi có gió. Thử vào finale từ 219 s và 388 s, bỏ qua và xem lại, đo GPU điện thoại tier 1. Nếu O sau này phát mốc thời gian phòng chính thức thì ưu tiên mốc đó thay HTTP Date. Không cần đổi API để ghép D7.
