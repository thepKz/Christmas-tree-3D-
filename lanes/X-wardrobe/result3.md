# Lane X-wardrobe, vòng 3

## Done

Nhánh `lane/x-wardrobe`, mốc đầu `e09f4b9`. Mục tiêu là khớp dáng S7 cao 1,70 m và 1,80 m. **Đã kiểm được phần mặc thử, lưu và chơi tại máy. Máy chủ chưa chuyển tiếp ba ID mới**, xem mục cuối.

- `tools/blender/wardrobe/couture.py:96` thay mặt bít ngang đáy bằng lót tối nối theo đường viền. Điều chỉnh độ dài và trọng số theo đùi để chân bước qua gấu khi chạy và ngồi. Xuất lại cả tám bộ cũ trên S7.
- `tools/blender/wardrobe/couture.py:148` thêm Dạ đêm: dạ đen, khăn hồng cùng tông kẹp tóc cho Em; dạ than, khăn len xám cho Anh. Có ve, nẹp, túi, khuy, đai lưng và tua khăn. Khăn gốc tháo được khi chọn khăn khác. `tools/blender/wardrobe/regalia.py:58` và `:76` thêm Kính tròn và bịt tai Chấm hồng, dùng được cho cả hai.
- `tools/blender/wardrobe/textures.py:9` ghép hai vân dệt từ astra-local đã mở xem (`assets-src/X-wardrobe/wool.png` và `rib.png`) thành `public/wardrobe/wool.webp` 1024 × 1024. `atelier.py:100` và `pack.mjs:82` cùng thư mục cập nhật danh mục, vật liệu, ảnh nhỏ và GLB. Không đưa ảnh nguồn thô vào Git.
- `src/wardrobe/rig.ts:35` bỏ mũ khi vướng phụ kiện hoặc mặc dạ, giữ tóc và kẹp. Dòng 59 dùng dáng nghỉ cho rig dự phòng K; dòng 162 chỉnh vị trí phụ kiện theo đầu; dòng 195 giữ bản lề cánh ở lưng trong suốt lúc mở và gập, lùi riêng trên áo choàng Đêm Sao.
- `src/wardrobe/style.ts:4` khai báo đồ mới. `src/wardrobe/turntable.ts:6` lấy chiều cao từng người, khoảng trống trên đầu và bề ngang cánh để đặt máy quay. `src/wardrobe/wardrobe.css:68` và dòng 109 chỉnh lưới để cả năm bộ, sáu lựa chọn trên đầu và ba khăn nằm vừa từng thẻ tương ứng.
- `src/wardrobe/wardrobe.test.mjs:140` kiểm biên khung hình; dòng 186 kiểm lót, gấu áo và khăn tháo được; dòng 235 kiểm phục hồi rig K ở ba mức chất lượng.

## Evidence

### Ảnh đã mở xem

Đã xem bảng ảnh `lanes/review/`, đối chiếu riêng [tủ đồ trước](../review/r8-wardrobe-667.jpg), [trong làng](../review/r13-ingame-667.jpg), [chiều cao](../review/r13-s7-height.jpg), [so dáng Em](../review/r13-s7-her-compare.jpg), [so dáng Anh](../review/r13-s7-him-compare.jpg) và [rập trên S7](../S-char-body/renders/round7/wardrobe.jpg). Ảnh Cycles sau khi dựng: [trang phục](renders/outfits.jpg), [phụ kiện và cánh](renders/regalia.jpg).

| Ảnh vòng 3 | 667 × 375, tier 1 | 1366 × 768, tier 2 |
|---|---|---|
| 5 bộ, chính diện | [Em](shots3/her-outfits-667.jpg) / [Anh](shots3/him-outfits-667.jpg) | [Em](shots3/her-outfits-1366.jpg) / [Anh](shots3/him-outfits-1366.jpg) |
| 5 bộ × 5 tư thế | [Em](shots3/her-poses-667.jpg) / [Anh](shots3/him-poses-667.jpg) | [Em](shots3/her-poses-1366.jpg) / [Anh](shots3/him-poses-1366.jpg) |
| Cận đầu, hai góc | [Em](shots3/her-details-667.jpg) / [Anh](shots3/him-details-667.jpg) | [Em](shots3/her-details-1366.jpg) / [Anh](shots3/him-details-1366.jpg) |
| Tủ đồ | [Em](shots3/her-panel-667.jpg) / [Anh](shots3/him-panel-667.jpg) | [Em](shots3/her-panel-1366.jpg) / [Anh](shots3/him-panel-1366.jpg) |
| Phụ kiện | [Em](shots3/her-accessories-667.jpg) / [Anh](shots3/him-accessories-667.jpg) | [Em](shots3/her-accessories-1366.jpg) / [Anh](shots3/him-accessories-1366.jpg) |
| Thử cánh | [Em](shots3/her-wings-667.jpg) / [Anh](shots3/him-wings-667.jpg) | [Em](shots3/her-wings-1366.jpg) / [Anh](shots3/him-wings-1366.jpg) |
| Đi trong làng | [Em](shots3/her-walk-667.jpg) / [Anh](shots3/him-walk-667.jpg) | [Em](shots3/her-walk-1366.jpg) / [Anh](shots3/him-walk-1366.jpg) |
| Lượn trong làng | [Em](shots3/her-glide-667.jpg) / [Anh](shots3/him-glide-667.jpg) | [Em](shots3/her-glide-1366.jpg) / [Anh](shots3/him-glide-1366.jpg) |

Ba hàng đầu là ảnh ghép từ `studio3.mjs` với GLB S7 và shader K. Thứ tự bộ: Đông ấm, Tuyết Tinh, Đêm Sao, Đèn Lồng, Dạ đêm. Trong bảng tư thế, mỗi hàng là một bộ; các cột là đi, chạy, lượn, ngồi, ôm. Dùng clip của rig cho ba cột đầu và `motion` của Q cho hai cột cuối, chỉ hiện một người để thấy rõ nếp và cạnh áo. Phối lần lượt Băng ngọc / Hào quang / Đỏ lựu, Lông vũ / Vương miện / Sương lam, Dải sáng / Bịt tai, Băng ngọc / Chấm hồng, Lông vũ / Kính tròn. Đã soi đặc biệt gấu ở bước chạy và tư thế ngồi, vành miện, quai bịt tai và gọng nhìn nghiêng. Đây là kiểm theo mẫu, không phải mọi tổ hợp hoặc mọi khung của clip.

Năm hàng sau là ảnh trực tiếp trong game: mở quà, Dạo làng, thử đồ, Mặc ngay, kiểm `localStorage` riêng cho từng người, đi và nhảy. Kiểm đúng rig S7 bằng xương tóc và số xương 75/70, không chụp rig thay thế. Cả tám lần đo lưới trang phục/phụ kiện đều không tràn hai chiều và không có thẻ dưới 46 px. Cả bốn lần lượn ghi nhận `wings:open` rồi `wings:close`. Chrome headless 159.0.8154.107, một tiến trình trình duyệt; dùng Playwright sẵn có qua `NODE_PATH` và Chrome qua `X_CHROME`.

```text
node lanes/X-wardrobe/proof3.mjs --studio
lanes/X-wardrobe/shots3/him-poses-1366.jpg
lanes/X-wardrobe/shots3/him-details-1366.jpg
Browser errors: 0

node lanes/X-wardrobe/proof3.mjs --game
grid 1366 him-accessories { x: 0, y: 0, small: 0 }
grid 1366 him-panel { x: 0, y: 0, small: 0 }
glide 1366 him [ 0.9927346603939236, -0.06799999999999892 ]
game 1366 him 70 wool glasses gold 2
Browser errors: 0
```

### Ngân sách

Đếm tam giác theo index của GLB và số mesh `wardrobe:` trên hai LOD của mỗi rig. Chỉ tính phần X thêm cho **một** người, không gồm thân S, nền, hiệu ứng hay lượt vẽ riêng khi mở tủ.

| Bộ | Em | Anh |
|---|---:|---:|
| Đông ấm | 5160 | 4616 |
| Tuyết Tinh | 7144 | 7808 |
| Đêm Sao | 8116 | 8780 |
| Đèn Lồng | 7296 | 7960 |
| Dạ đêm | 6752 | 7216 |

- Mỗi bộ 1 draw call, dưới 12.000 tam giác. Cả đôi cánh 2 calls: Băng ngọc 2832, Lông vũ 3784, Dải sáng 3744, dưới 4000. Mỗi phụ kiện 1 call: Hào quang 1924, Vương miện 1866, Bịt tai 1188, Chấm hồng 2840, Kính tròn 2456, mỗi khăn rời 888.
- Tier 0, 1 và 2 dùng cùng mesh X. Tối đa với Đêm Sao, Lông vũ, Chấm hồng và khăn rời: **5 calls, 15.628 tam giác cho Em, 16.292 cho Anh** ở cả LOD0 và LOD1.
- `public/wardrobe/`: 20 GLB tổng 1.812.812 byte; 27 WebP gồm cả thumbnail và nền tổng 2.308.614 byte, dưới 2,5 MB. Blender 5.1.2 kiểm hình học kín, đỉnh duy nhất trong từng phần.
- So 19 tệp JS/CSS ở `assets-src/X-wardrobe/base3/assets` với `dist/assets`: 1.869.178 → 1.871.416 byte (**+2238**); cộng dung lượng từng tệp sau `gzipSync`: 581.474 → 582.114 byte (**+640**). Không cộng GLB/WebP vào số JS/CSS.

### Lệnh và phần cuối kết quả

Chạy từ gốc, Node v24.18.0, dùng module đã cài ở worktree chính. Tất cả lệnh dưới trả 0.

```powershell
$base=(git worktree list --porcelain | Select-Object -First 1).Substring(9)
$env:NODE_PATH="$env:NODE_PATH;$base/node_modules"
```

```text
node --test src/wardrobe/wardrobe.test.mjs
ℹ tests 13
ℹ suites 0
ℹ pass 13
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1128.086

git apply --check lanes/X-wardrobe/room3.patch

node --test lanes/X-wardrobe/check-room3.mjs
✔ X3 isolated room with proposed allowlist relays both looks (79.3672ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 700.969

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npm run check:dau
check-dau: 0 hits

node --test
ℹ tests 154
ℹ suites 0
ℹ pass 154
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8389.3964

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DkpLvjLW.js                   739.67 kB │ gzip: 284.49 kB

✓ built in 514ms
```

## Not verified / risks

- Chưa đo FPS trên điện thoại thật. Viewport nhỏ giả lập cảm ứng trong Chrome; không đại diện cho GPU điện thoại. Ảnh Em lượn 667 có bong bóng thoại Q che một phần cánh trái; ảnh desktop và bảng tư thế cho thấy hai cánh.
- Ảnh ôm chỉ kiểm dáng từng người, không xác minh tiếp xúc giữa hai bộ đồ khi hai người ôm nhau trong một phòng thật. Không kết luận về mọi tư thế chuyển tiếp, dáng S8 hay từng VRM bên ngoài.
- `server/room.mjs:178` hiện bỏ qua toàn bộ gói có `wool`, `rose` hoặc `glasses`. Bài `check-room3.mjs` dùng hai client `net/sync` và WebSocket thật trên loopback với thay đổi nạp **trong bộ nhớ**. Hai chiều đều qua; không phải bằng chứng máy chủ chưa vá đã hỗ trợ.

## Requests to coordinator

Khi ghép, nhờ điều phối hoặc O bổ sung ba ID vào danh sách cho phép bằng `git apply lanes/X-wardrobe/room3.patch` nếu chưa có. Chạy lại `node --test lanes/X-wardrobe/check-room3.mjs` (tự dùng mã gốc khi đã có đủ thay đổi), sau đó xác nhận hai trang cùng phòng nhìn thấy đồ mới của nhau. X không sửa tệp ngoài phạm vi sở hữu.
