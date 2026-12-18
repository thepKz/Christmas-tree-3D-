# PF10: tốc độ đi bộ trong làng, 18/12/2026

**4× đạt cả ba cảnh. 6× đạt 24 FPS trung vị ở cả hai lượt, chưa giữ được 24 FPS trung bình trong mọi lượt đi.** Trên 4×, đường đi tăng từ 27,33 lên 29,83 FPS trung bình; p95 giảm từ 48,2 xuống 40,2 ms và khung trên 50 ms từ 44/1.007 xuống 7/1.039. Trên 6×, hai lần đi cùng build có trung vị 24,10 và 26,39 FPS, trung bình 22,45 và 24,71 FPS. Cảnh cây và cận đều trên 27 FPS trung bình ở 6×.

## Done

- Nhánh lane/pf-perf ban đầu ở 12f439d. Theo NOTE-r10-vrm của điều phối, đã chạy `git merge --ff-only main` tới b085205, gồm VRoid 83ce9bf. Build đối chứng từ src và public sạch của b085205. Không trộn số thử trên GLB vào bảng VRM. Trong lúc đo, main nhận GLB dự phòng 1115715 rồi K17 ở 7b3558f. Đã đối chiếu diff: các thay đổi này không sửa hai tệp VRM hay src/character/vrm. Hai bản đo đều dựa trên b085205 để giữ nguyên đối chứng; chưa đo bản tích hợp K17.
- [Post](../../src/render/post.ts#L108) cho tier 0 biên dịch trước vào đúng render target của composer, khôi phục ở scene-ready. Profile di chuyển trước sửa có 718 mẫu ở getProgramInfoLog. Sau sửa, đỉnh vòng đi 4× từ 500,4 xuống 82,9 ms. Không suy mọi khựng đều do shader. Shadow map vốn tắt; tier 0 không có DOF hay outline hull, bloom đã gộp với hiệu ứng cuối. Giữ AgX, tuyết, ánh cây, độ phân giải và trần tiết kiệm pin.
- [Biến cho K17](../../src/render/mobileTier.ts#L4): `uHairDetail` vào các shader nhận spread ctx.uniforms. Khi đi ở tier 0 là 0 tại FOV ≥ 56°, tăng dần tới 1 tại FOV ≤ 46°, các trường hợp khác là 1. Đây là đầu vào cho K17, không tuyên bố K17 đã dùng nó. Không chạm mô hình, khuôn mặt, hình học tóc hay src/character/vrm/.
- [Điểm gắn nhân vật](../../src/character/index.ts#L51) cho yêu cầu VRM cục bộ tier 0 tối đa 30 s thay vì 12 s khi không dùng gói plaza. Vẫn hiện mẫu dự phòng trong lúc tải. Có lượt thử trước sửa chỉ thấy 10.747 tam giác cho Em dù đã có GET VRM, bị loại. Bài đo kiểm cả tổng tam giác trên các mesh đang hiển thị, không chỉ URL. [Palette](../../src/render/skinPalettes.ts#L3) chỉ dùng chung trong cùng rig khi xương cùng tham chiếu, thứ tự và toàn bộ ma trận nghịch đảo giống nhau, chưa cấp texture. Hai skin của Em đều có 118 khớp và hai skin của Anh đều có 143; kết quả thực tế một palette/người. Không đổi skin weights hay vật liệu. [Nhịp tư thế](../../src/character/index.ts#L196) cho bạn đồng hành tier 0 theo khoảng cách camera: khoảng tối thiểu 1/16 giây sau 3,6 m, 1/12 sau 6 m và 1/8 sau 10 m. Không giữ tư thế khi FOV < 56°, với người điều khiển, khi có đối tác mạng, trong động tác do director điều khiển hoặc lúc nhân vật chính vẫy tay. Giữa các mẫu, PoseGroup vẫn cập nhật vị trí và hướng mà social đặt cho mesh cùng bóng. Chỉ giữ ma trận bind nghịch đảo và bảng xương của tư thế đã tính nếu rig có toàn mesh skin gắn liền và ma trận nhóm cha không đổi. Có [test chuyển, xoay, ra khỏi tầm nhìn rồi trở lại](skinPalettes.test.mjs#L5).
- [Mặt tiền](../../src/render/facades.ts#L52) bỏ batch rỗng, chỉ đổi ma trận và cờ thực sự khác. [Chỉ mục](../../src/render/ranges.ts#L16) chỉ ghi phần sau điểm thay đổi đầu tiên, giữ các lượt ghi còn chờ. [Ảnh](../../src/memories/batches.ts#L41) có biên tính theo vị trí, kích thước, chừa khoảng lắc; [tàu](../../src/props/railway.ts#L186) kiểm cả quỹ đạo thay vì dựng lại danh sách từng toa. Không bỏ hitbox.
- [Đạo cụ](../../src/props/index.ts#L22), [Santa](../../src/santa/visit.ts#L70) và [dân làng](../../src/village/people.ts#L83) tách trạng thái chương trình vẽ Mesh, InstancedMesh, BatchedMesh và SkinnedMesh dùng cùng shader. Giữ thời gian chung; khi xa giảm số lần tạo dáng tuần lộc đang đỗ, khớp dân làng, [đồ treo](../../src/ornaments/index.ts#L156); khớp cập nhật ngay khi đổi người trong slot. [Chuyển động](../../src/village/villagerMotion.ts#L91) không tính sàn hai lần với người ngoài tầm chào. [Dấu chân](../../src/story/footprints.ts#L23) chỉ đọc kích thước viewport lần đầu và sau resize, giải phóng listener theo signal của guide; CSS hỗ trợ compositing khi di chuyển.

## Evidence

### Đo trực tiếp

[Harness](round10.mjs#L1), Vite preview trên loopback, Chromium 158.0.8127.18 headless, một trình duyệt mỗi lần. Touch landscape 667×375, DPR thiết bị 2, cả hai tự chọn tier 0, scale 0,8, drawing buffer 667×375. ANGLE D3D11 RTX 3060, CPU i5-13500. Chặn service worker, không giới hạn mạng, Emulation.setCPUThrottlingRate trước điều hướng. Cùng cấu hình affinity 0xfff cho tiến trình đo trên CPU lai để hạn chế thay đổi nhóm lõi, không đổi ưu tiên hay tiến trình khác. Máy vẫn có tác vụ nền. Các lần thăm dò không cố định nhóm lõi dao động mạnh, không dùng so với bảng này.

- `?debug=perf`, ẩn đồ thị bằng Ctrl+Shift+D cho cả hai bản như PF5, đọc JSON qua console sau mỗi cảnh. Đo giữa hai lần renderer.info.reset thực tế, không đếm callback RAF mà game bỏ qua, không cắt khung dài. FPS p50 = 1.000 / p50 ms. FPS TB = số khoảng / tổng giây thực trôi qua. GPU là trung vị kết quả truy vấn WebGL2, không cộng với CPU. Cột lượt vẽ và tam giác là trung vị/đỉnh.
- Đi từ (0, 7) bằng joystick và kéo camera qua 17 mốc quanh cây, qua các quầy, ghế và Santa rồi về gốc. Không đặt lại vị trí trong lượt đi. Một đường thử vướng ghế, đã chuyển mốc tránh ghế trước khi chạy cả hai bản. Cây và cận mỗi cảnh 220 khoảng hình sau khi ổn định. Cận đo Em ở FOV 43°; đổi sang Anh để kiểm hình riêng, không tính là mẫu tốc độ thứ tư. Mốc chợ và Santa trong ảnh là ảnh chụp bổ sung tại vị trí cố định sau đo, không chèn thời gian chụp vào số liệu.
- Đủ hai VRM: Em 7.510 + 12.074 = 19.584 tam giác; Anh 7.012 + 10.448 = 17.460. Các lượt trên có complete=true, errors rỗng. [Trước 4×](shots/r10/before-4x.json), [sau 4×](shots/r10/after-4x.json), [trước 6×](shots/r10/before-6x.json), [sau 6×](shots/r10/after-6x.json), [lặp 6×](shots/r10/repeat-6x.json). Mảng thô trong [shots/r10](shots/r10/) cùng tên thêm -walk, -tree, -close. PerfOverlay chỉ giữ 220 khung cuối, hitches50ms cộng dồn từ boot, nên khác bộ đếm từng cảnh.

| CPU, cảnh | Bản | p50 ms | p95 ms | FPS p50 | FPS TB | >50 ms / tổng | Max ms | Draw | Tam giác | GPU ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 4× Vòng đi | Trước | 32.4 | 48.2 | 30.86 | 27.33 | 44/1007 | 500.4 | 68/76 | 298886/322092 | 9.706 |
| 4× Vòng đi | Sau | 30.2 | 40.2 | 33.11 | 29.83 | 7/1039 | 82.9 | 68/76 | 297690/325394 | 7.376 |
| 4× Cây | Trước | 30.2 | 44.1 | 33.11 | 29.06 | 1/220 | 68.2 | 66/67 | 289804/289822 | 5.453 |
| 4× Cây | Sau | 30.2 | 40.1 | 33.11 | 30.01 | 0/220 | 43.3 | 65/66 | 289804/289822 | 4.592 |
| 4× Cận | Trước | 30.1 | 40.2 | 33.22 | 30.02 | 0/220 | 44.7 | 41/43 | 119815/121625 | 1.463 |
| 4× Cận | Sau | 30 | 40.2 | 33.33 | 30.01 | 0/220 | 40.6 | 39/39 | 106162/106162 | 0.398 |
| 6× Vòng đi | Trước | 50.2 | 75.8 | 19.92 | 18.5 | 372/737 | 546 | 68/75 | 297912/321979 | 16.332 |
| 6× Vòng đi | Sau | 41.5 | 67.9 | 24.1 | 22.45 | 160/832 | 167.9 | 68/76 | 297149/328005 | 13.143 |
| 6× Vòng đi | Lặp | 37.9 | 58.9 | 26.39 | 24.71 | 117/896 | 187.8 | 68/76 | 297560/320862 | 12.408 |
| 6× Cây | Trước | 38 | 62.9 | 26.32 | 24.63 | 26/220 | 91.7 | 65/66 | 289804/289804 | 6.707 |
| 6× Cây | Sau | 34.2 | 59.1 | 29.24 | 27.64 | 17/220 | 80.7 | 65/67 | 289804/289822 | 7.034 |
| 6× Cây | Lặp | 32.8 | 53.4 | 30.49 | 28.38 | 16/220 | 65 | 65/67 | 289804/289822 | 6.687 |
| 6× Cận | Trước | 31.9 | 40.2 | 31.35 | 30.05 | 0/220 | 41.4 | 41/41 | 119807/119903 | 1.521 |
| 6× Cận | Sau | 32.7 | 40.2 | 30.58 | 29.87 | 0/220 | 42 | 37/39 | 104352/106162 | 0.418 |
| 6× Cận | Lặp | 30.8 | 40.4 | 32.47 | 30.01 | 0/220 | 44.8 | 38/39 | 104354/106162 | 0.364 |

### CPU theo module

Trung bình ms trên 220 khung cuối của từng cảnh qua [measureUpdates](updates.ts#L6). Render gồm cập nhật ma trận toàn cảnh, VRM trong updateMatrixWorld và lệnh vẽ. Số của character không bao gồm phần VRM này. Trước khi gộp palette, profile riêng ở cây với VRM đếm 548 node nhân vật, 261 xương. Trong profile di chuyển 6×, có 2.237 mẫu tự thân ở đường cập nhật bộ xương Three và 3.979 mẫu có three-vrm trong stack. Thăm dò riêng trên bản trung gian 6×: trong 210 khung bình thường, trung vị cập nhật ma trận cảnh 8,8 ms, bảng xương 1,9 ms. Khi tạm bỏ hai việc đó cho bạn đồng hành trong 153 khung, còn 5,3 và 0,8 ms. Đây là đoạn đường khác nhau để khoanh vùng chi phí, không phải so sánh cùng camera. Không dùng các lượt có profiler hoặc tắt thành phần làm kết quả nghiệm thu. Với bản cuối, thời gian CPU render ở 220 khung cuối vòng đi 6× từ 32,10 ms xuống 23,57 ms và 21,56 ms. Số lượt vẽ trung vị vẫn là 68. Đã tính lại các chỉ số trong bảng từ 15 tập khung hình thô.

| CPU, cảnh | Bản | Update | Render | Character | Santa | Village | Ornaments | Social |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 4× Vòng đi | Trước | 4.30 | 16.85 | 1.05 | 0.69 | 0.70 | 0.39 | 0.43 |
| 4× Vòng đi | Sau | 3.89 | 12.80 | 0.99 | 0.63 | 0.55 | 0.26 | 0.43 |
| 4× Cây | Trước | 4.27 | 16.49 | 0.99 | 0.75 | 0.49 | 0.43 | 0.51 |
| 4× Cây | Sau | 3.31 | 11.05 | 0.84 | 0.33 | 0.34 | 0.42 | 0.43 |
| 4× Cận | Trước | 3.71 | 12.54 | 0.89 | 0.70 | 0.33 | 0.42 | 0.31 |
| 4× Cận | Sau | 3.68 | 11.35 | 0.92 | 0.69 | 0.34 | 0.45 | 0.32 |
| 6× Vòng đi | Trước | 7.84 | 32.10 | 2.17 | 1.19 | 1.16 | 0.62 | 0.83 |
| 6× Vòng đi | Sau | 6.90 | 23.57 | 1.87 | 1.04 | 0.93 | 0.46 | 0.94 |
| 6× Vòng đi | Lặp | 6.26 | 21.56 | 1.61 | 1.02 | 0.95 | 0.43 | 0.73 |
| 6× Cây | Trước | 6.03 | 27.29 | 1.43 | 1.16 | 0.68 | 0.55 | 0.76 |
| 6× Cây | Sau | 5.82 | 21.36 | 1.38 | 0.57 | 0.57 | 0.76 | 0.94 |
| 6× Cây | Lặp | 5.28 | 18.41 | 1.26 | 0.48 | 0.60 | 0.77 | 0.66 |
| 6× Cận | Trước | 5.60 | 21.34 | 1.44 | 1.08 | 0.46 | 0.58 | 0.51 |
| 6× Cận | Sau | 6.20 | 20.89 | 1.43 | 1.17 | 0.46 | 0.76 | 0.78 |
| 6× Cận | Lặp | 5.84 | 19.59 | 1.38 | 1.11 | 0.50 | 0.76 | 0.54 |

### Ảnh đã mở

Đã mở 168 ảnh review ban đầu qua ba bảng, kiểm riêng [r19](../review/r19-perf-667.jpg), [r24](../review/r24-ingame-667.jpg), [r32](../review/r32-ct-orbit-667.jpg), [r49](../review/r49-faces-ingame.jpg) và [r50 VRoid](../review/r50-vroid-ingame.jpg) khi cập nhật main. Không dùng các ảnh lịch sử làm đối chứng tốc độ. Dưới đây là ảnh đã so trực tiếp, **trái trước, phải sau**, mỗi nửa 1.334×750. Không cố định đồng hồ, nên ánh sao, tuyết, nét mặt và lời thoại khác pha.

| CPU | Quảng trường | Cận Em | Cận Anh | Chợ | Xe và tuần lộc |
|---|---|---|---|---|---|
| 4× | [Cây](shots/r10/4x-tree.webp) | [Em](shots/r10/4x-her.webp) | [Anh](shots/r10/4x-him.webp) | [Chợ](shots/r10/4x-market.webp) | [Ông già Noel](shots/r10/4x-santa.webp) |
| 6× | [Cây](shots/r10/6x-tree.webp) | [Em](shots/r10/6x-her.webp) | [Anh](shots/r10/6x-him.webp) | [Chợ](shots/r10/6x-market.webp) | [Ông già Noel](shots/r10/6x-santa.webp) |

Hai người còn trên sân trước cây, thấy tàu và gói quà, hai dây áo hoodie, hàng cúc áo khoác, đèn cửa và lan can sau lưng, quầy chợ, dấu chân, dây cương và nút gặp Santa. Không thấy biến dạng mới do gộp palette. Da vẫn thiên lạnh, tóc có viền vàng và cận Anh cắt đỉnh tóc như ảnh gốc; không chỉnh nhân vật của W/K/S/T. Không tạo texture astra-local vì không có bề mặt cần thay và phải so cùng asset.

### Chạy lại và đuôi log

Dùng Node 24.18.0 và Playwright có sẵn. Chạy trong mỗi checkout sau khi build, chép harness vào lane đối chứng nếu cần. Với bản nền đã dùng thư mục dist/pf10-vrm, bản sau dùng dist. Không chạy hai trình duyệt song song.

~~~powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$me=Get-Process -Id $PID; $saved=$me.ProcessorAffinity
try {
  $me.ProcessorAffinity=0xfff
  node lanes/PF-perf/round10.mjs rigid dist 6
  node lanes/PF-perf/round10.mjs rigid dist 4
  node lanes/PF-perf/round10.mjs checkRigid dist 6
} finally { $me.ProcessorAffinity=$saved }
~~~

~~~text
node --test lanes/PF-perf/ranges.test.mjs lanes/PF-perf/mobileTier.test.mjs lanes/PF-perf/facades.test.mjs lanes/PF-perf/train.test.mjs lanes/PF-perf/skinPalettes.test.mjs lanes/CT-control/control.test.mjs
ℹ tests 23
ℹ pass 23
ℹ fail 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 466
ℹ suites 0
ℹ pass 466
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10816.336

npx vite build
dist/assets/index-CDnc5O9b.js                   966.98 kB │ gzip: 369.14 kB
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 708ms
~~~

Cả ba lệnh chính exit 0 ở lần kiểm cuối. Lượt đầu sau khi thêm test giữ tư thế có 465/466: src/net/net.test.mjs:71 chưa thấy gói join sau 200 vòng setImmediate. Chạy riêng node --test src/net/net.test.mjs đạt 11/11; chạy lại toàn bộ đạt 466/466, không sửa mã mạng hay test đó. Entry đối chứng index-D_zwEweX.js 964,52 kB, gzip 368,14 kB; sau tăng 2,46 kB và 1,00 kB gzip. Cảnh báo chunk lớn có cả trước sửa. Log test dự phòng VRM 0.x thuộc fixture fleur/vulpek quá ngân sách, không phải hai nhân vật đang đo.

## Not verified / risks

- Không xác nhận FPS tối thiểu, điện thoại vật lý, nhiệt khi chạy dài, phiên mạng hai người hoặc cảnh khác ba phép đo. GPU máy tính không giả lập băng thông GPU điện thoại. 4× qua quy tắc của brief ở cả ba cảnh nhưng chưa phải mọi khung đều trong 33,33 ms.
- **6× đi còn dao động**: p95 từ 75,8 xuống 67,9 và 58,9 ms. Lượt đầu dưới 24 FPS trung bình, lượt lặp trên 24. Không xác nhận giữ 24 FPS ổn định; không bỏ khung dài, hạ chi tiết cận hay đổi trần pin. Cận 6× lượt đầu chậm hơn nền 0,18 FPS trung bình. Các ảnh tĩnh không chứng minh độ mượt giữa hai mẫu tư thế.

## Requests to coordinator

Đề nghị W đo riêng bộ xương lò xo trên thiết bị thấp và kiểm tra nhịp bước đôi khi đi ngang màn hình. K17 trong 7b3558f có nhánh LOW riêng và chưa đọc uHairDetail. Đo lại sau khi ghép W/K, nhất là lối chợ và chỗ quay về cây.
