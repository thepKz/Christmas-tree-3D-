# Lane X-wardrobe, vòng 4: Bay trên làng

## Done

- `src/wardrobe/lift.ts:1` và `wardrobe.css:16`: giữ Nhảy hoặc Space khi đang trên không. Vòng sức bay ôm viền joystick và đi theo lúc kéo, có vị trí riêng khi dùng bàn phím. Nhả phím, huỷ chạm, chuyển cửa sổ, vào nhà hoặc rời chế độ đi bộ thì ngừng nâng. Khi bay, đưa nhãn lên khỏi đầu cánh.
- `src/wardrobe/flight.ts:12`: góc nghiêng lấy từ chênh lệch hướng ngắn nhất, kể cả qua ±π. Giới hạn nâng 5,5 giây mỗi lượt, hồi khi chạm đất. Nhấn nhanh giữ nguyên đỉnh nhảy. Hãm rơi ở đoạn cuối, vòm cao 22 m ở tâm, giảm theo bán kính, đẩy vào từ 61 m, chặn ở 70 m. Dùng đồng hồ chung, không thêm vòng lặp game.
- `src/wardrobe/rooftops.ts:39`: lấy vị trí công trình từ layout và dò mặt hướng lên của GLB hoặc bản dựng dự phòng. Hộp va chạm gốc của nhà thờ cao bằng cả chóp nên không thể dùng làm mặt mái cho mọi điểm. Chỉ hiệu chỉnh tạm độ cao hộp của công trình dưới chân, hoàn trả khi rời, đổi chế độ hoặc dispose. Chóp hẹp dùng tâm cụm đỉnh cao nhất và vùng đỡ 0,68 m để hãm đà, cân chân. Không sửa mã làng hay bộ vật lý.
- `src/wardrobe/rig.ts:198`, `trail.ts:6`, `flightCamera.ts:5`: gập gọn khi đi, vỗ khi lên, nghiêng khi đổi hướng. Tinh thể xanh, lông vũ vàng và hai dải hồng lam theo đầu cánh. Giữ sự kiện mở/đóng cho Z. Camera lùi, nâng và kiểm vật cản bằng boomLimit, trả dần về camera đi bộ. Chế độ giảm chuyển động bỏ rung cánh, nghiêng, vệt X và phần dịch camera X.
- `src/wardrobe/index.ts:38` và `:162`: từ pose hiện có của người cùng phòng (anim, velocity, yaw, position) và bộ đồ đã đồng bộ, tái hiện bay và vệt phía bên kia. Không thêm gói tin, máy chủ, thư viện hoặc tệp ngoài lane.

## Evidence

### Ảnh đã mở và đối chiếu

Đã xem bảng ảnh trong `lanes/review/`, mở riêng [cánh cũ](../review/r8-x-wardrobe.jpg), [nhảy](../review/r6-walk-jump-667.jpg), [HUD](../review/r14-hud-667.jpg), [góc làng và nhà thờ](../review/r9-m-village-667.webp) và [khung hiệu năng](../review/r19-perf-667.jpg). Đã xem lại từng ảnh sau đây. Cả 17 JPEG đều là **667×375**, lấy từ game, không ghép cảnh.

| Cánh | 1 | 2 | 3 | 4 | Trang cùng phòng |
|---|---|---|---|---|---|
| Băng ngọc | [Cất cánh](shots4/ice-takeoff.jpg) | [Lên cao](shots4/ice-climb.jpg) | [Nghiêng](shots4/ice-bank.jpg) | [Đáp mái](shots4/ice-landing.jpg) | [Anh nhìn Em](shots4/ice-peer.jpg) |
| Lông vũ | [Cất cánh](shots4/gold-takeoff.jpg) | [Lên cao](shots4/gold-climb.jpg) | [Nghiêng](shots4/gold-bank.jpg) | [Đáp mái](shots4/gold-landing.jpg) | [Anh nhìn Em](shots4/gold-peer.jpg) |
| Dải sáng | [Cất cánh](shots4/silk-takeoff.jpg) | [Lên cao](shots4/silk-climb.jpg) | [Nghiêng](shots4/silk-bank.jpg) | [Đáp mái](shots4/silk-landing.jpg) | [Anh nhìn Em](shots4/silk-peer.jpg) |

Nhà thờ: [tiếp cận chóp](shots4/tower-approach.jpg) và [đáp đúng tâm](shots4/tower-landing.jpg). Chạy từ gốc cây qua cổng bắc, không gán tọa độ người chơi. Ảnh cuối cho thấy chân nằm hai bên tâm thánh giá, cánh đã gập và vòng đã đầy.

Lỗi đã sửa sau khi xem ảnh và test: cánh băng vượt khung thử đồ, vệt vàng cháy trắng, nhãn che đầu cánh và điểm đáp trượt khỏi chóp làm bộ vật lý trả người chơi về đường. Đã bổ sung hồi quy với church.glb thật. Kịch bản chụp cũng phải mở menu mobile và đi qua khe lan can thay vì chạy xuyên tường.

### Hai client và quỹ đạo

Một Chrome headless 159.0.8154.107, hai trang tách phiên, tier 1, Vite cục bộ và WebSocket qua `server/room.mjs` nguyên bản. Thử và mặc bằng giao diện, giữ cảm ứng CDP cho Băng ngọc và Dải sáng, Space cho Lông vũ. Dùng phím điều hướng theo mốc vị trí. Mỗi chuyến có đúng một cặp wings:open/close. Trang Anh đo thấy cánh Em mở và thân nghiêng trong cả ba chuyến tới mái. Độ cao là tọa độ Y của chân, đơn vị m.

| Chuyến | Đỉnh tại Em / Anh | Đáp tại cả hai | Nghiêng thân tối đa | Sức thấp nhất → đáp |
|---|---:|---:|---:|---:|
| Băng ngọc | 17,306 / 17,304 | 7,787 | 0,231 rad | 26% → 100% |
| Lông vũ | 17,246 / 17,241 | 7,784 | 0,229 rad | 26% → 100% |
| Dải sáng | 17,333 / 17,326 | 7,804 | 0,229 rad | 26% → 100% |
| Dải sáng lên tháp | 19,080 / 19,078 | 17,647 | Bay thẳng | 7% → 100% |

Khoảng cách camera tới chân lớn nhất khoảng 5,62 m. Kiểm riêng mô phỏng ở 20/60/120 Hz với bộ locomotion của K: giữ đến hết sức, đạt 21,57 / 21,52 / 21,53 m, không hồi trên không. Ở 60 Hz, nhấn nhanh đều lên 0,7895 m, không cánh 36 khung, lượn 85 khung. Đã thử bay hướng ra rìa ở chín vị trí và thêm test kiểm vòm.

### Chi phí

- `node tools/gen-image.mjs` qua astra-local tạo một tấm nền đen có bông tuyết pha lê và lông vũ. Đã mở PNG gốc và [atlas WebP](../../public/wardrobe/flight.webp) 512×256 sau khi cắt và thu bằng Pillow. Thêm 24.302 byte. Tổng 28 WebP trong public/wardrobe: 2.332.916 byte, dưới 2,5 MB.
- Theo index GLB, mỗi đôi cánh vẫn 2 lượt vẽ: băng 2.832, lông vũ 3.784, lụa 3.744 tam giác. Từng bộ dưới 12.000. Tối đa hình học X trước vệt trên mỗi người: 5 lượt, Em 15.628, Anh 16.292, cả hai LOD. Đếm index trong flight.test.mjs: vệt mỗi người thêm 1 lượt (forceSinglePass), lần lượt 32/56/88 tam giác ở tier 0/1/2. Khi cả hai cùng bay, tối đa X là 12 lượt, 31.984 / 32.032 / 32.096 tam giác. Không tính nhân vật gốc, VFX Z hay cảnh làng.
- Bản gốc 701cc79: `npx vite build --outDir assets-src/X-wardrobe/base4`. Cộng 20 JS/CSS của mỗi bản, trước và sau: 1.988.402 → 1.998.159 byte (+9.757). Cộng từng tệp gzipSync: 638.716 → 642.274 byte (+3.558), không gồm tài nguyên tĩnh.

### Lệnh và phần cuối kết quả thật

PowerShell, Node v24.18.0, dùng Playwright có sẵn. Các lệnh dưới đều kết thúc mã 0.

```powershell
$base=(git worktree list --porcelain | Select-Object -First 1).Substring(9)
$env:NODE_PATH="$env:NODE_PATH;$base/node_modules"
$env:X_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
```

```text
node lanes/X-wardrobe/proof4.mjs
settled tower [3.6791718531142923,17.64699935913086,-34.06446736904825]
tower {"max":19.079758032349126,"roll":0.0000013487933621435701,"min":7,"landed":true,"camera":5.621661701083046,"trail":true,"at":[3.679155737048749,17.64699935913086,-34.064421595825685],"refill":100,"events":["wings:open","wings:close"],"wing":"silk"}
partner {"wing":"silk","max":19.077738340683613,"spread":true,"bank":true,"position":{"x":3.6791703138299314,"y":17.64699935913086,"z":-34.06446299713721}}
Browser errors: 0

node --test src/wardrobe/flight.test.mjs src/wardrobe/wardrobe.test.mjs
ℹ tests 21
ℹ suites 0
ℹ pass 21
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1299.1183

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npm run check:dau
check-dau: 0 hits

node --test
ℹ tests 220
ℹ suites 0
ℹ pass 220
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12725.5785

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-B1jG6tnw.js                   809.08 kB │ gzip: 310.59 kB

✓ built in 793ms
```

## Not verified / risks

- Đây là viewport cảm ứng mô phỏng trên máy tính, không phải đo FPS trên điện thoại. Chưa thử mạng di động trễ cao hoặc hai máy thật. Đồng bộ tư thế, không đồng bộ từng hạt hoặc từng pha dao động.
- Đã kiểm trực tiếp một mái nhà theo ba chuyến và tháp theo một chuyến, không khẳng định mọi mép mái, ống khói hay avatar VRM. Hiệu chỉnh cao độ dùng chung hộp của nhà đang đứng, không phải mô phỏng từng mặt dốc cho mọi tác nhân đồng thời. Test VRM tùy chọn có cảnh báo vượt ngân sách dùng mẫu dự phòng, không làm suite lỗi.

## Requests to coordinator

Không cần đổi giao thức. Khi ghép, kiểm lại trên máy cảm ứng thật với joystick và Nhảy giữ đồng thời, đặc biệt nếu K đổi trọng lực hoặc M đổi layout, tên mesh hay collider nhà.
