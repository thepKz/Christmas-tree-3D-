# W-vrm | Vòng 6 | 18/12/2026

## Kết quả

Hai mẫu VRoid đang phát hành dùng ba lượt vẽ khi mặc đồ gốc và tối đa năm khi có cánh. Mũ, kẹp, khăn và các lựa chọn thay thế dùng chung một SkinnedMesh. Không sửa tệp VRM, không xuất lại GLB, không thêm phụ thuộc, không sửa perf, render, K, Q hay hợp đồng mạng.

- `src/character/vrm/index.ts:204` đo 1,70 m và 1,80 m trước khi đội mũ, rồi mới đếm số lượt vẽ và tam giác. `src/character/vrm/signature.ts:66` dùng hai xương thật J_Bip_C_Head và J_Bip_C_Neck. Chỉ áp dụng cho hai bố cục VRoid được nhận dạng bởi fitStudio. Các mẫu VRM khác giữ đường cũ.
- `src/character/vrm/tailor.ts:10` dựng các mặt theo vòng, hàn pháp tuyến đường ráp, dùng một đỉnh ở cực. Bê rê bất đối xứng có gân, đường thêu và chóp, kẹp men hồng cong theo mái có chấm và chốt vàng. Khăn cuộn ba nếp, viền quả trám, kem cho Công Túa và xám than cho Anh. Khăn ôm cổ không có đuôi, không thêm spring. `src/character/vrm/signature.ts:6` kết hợp ánh đèn cảnh, hai sắc độ và vân sợi.
- `src/character/vrm/studio.ts:20` hạ phần cổ hoodie và ve áo bên trong khăn, cân lại trục tay áo theo cẳng tay. `src/character/vrm/body.ts:11` bù góc đầu và tay ở xương đích khi cả hai tay cùng vươn tới: chừa vành mũ khi nghiêng đầu và tách độ cao hai tay áo. Không thay vị trí người chơi hoặc camera.
- `src/wardrobe/rig.ts:171` và `:208` dùng mesh trên thay vì đeo thêm GLB cỡ Blender. Kẹp vẫn đi theo tóc khi đổi kiểu đội. Khăn mới thay khăn cũ. Cánh dùng lại cả ba mẫu gốc, bản lề trên ngực trên với độ sâu riêng, không lấy độ sâu từ áo Blender đã lưu. `src/character/vrm/studioLight.ts:85` chỉ nhuộm ô áo của MToon theo sắc độ vải, giữ mắt, tóc, da, cúc và nếp. Trả lại hình học và màu khi tháo.
- `src/wardrobe/panel.ts:78` đổi nhãn không phụ kiện thành “Nguyên bản” trên VRM vì Công Túa đã có mũ. Giữ nhánh `:93` không hiện năm thẻ áo Blender (Đông ấm, Tuyết Tinh, Đêm Sao, Đèn Lồng); các ID đã lưu/nhận vẫn hợp lệ nhưng không thay thân VRM. Không thay giao diện kho đồ của rig Blender.

## Ảnh đã mở và đối chiếu

Ảnh gốc trong `lanes/review/`: ref-her, ref-him, r50-vroid-ingame, r51-w4-color, r52-w5-shading, r42-an5-hug, r42-an5-cheek, r8-wardrobe-667 và r8-x-wardrobe. Đã mở cả PNG len Astra và WebP tối ưu. Ở lần dựng đầu dây áo xuyên qua hàng thêu, cổ áo lộ qua sườn khăn, cẳng tay xuyên tay áo khi ôm và tóc Anh ăn vào mũ ở góc hôn. Sau khi sửa đã dựng lại và xem chín bảng dưới đây.

| Bằng chứng | Cách đọc |
| --- | --- |
| [Công Túa](r6/her-close.webp), [Anh](r6/him-close.webp) | Mỗi khung 755 × 889. Trăng bên trái, thêm đèn bên phải. |
| [Cự ly chơi](r6/play.webp) | 667 × 375 mỗi khung. Trên là Công Túa, dưới là Anh, cùng thứ tự ánh sáng. |
| [Đường ráp và độ ôm](r6/orbit.webp) | Hai bên, ba phần tư, sau gáy. |
| [Đi, chạy, nhảy](r6/motion.webp) | Ba cột theo thứ tự trên. Mỗi vai ba hàng: trước, bên và sau. |
| [Ôm và hôn má](r6/contact.webp) | Hàng trên hug, dưới kiss, cột trái Công Túa dẫn, phải Anh dẫn. Frame 72 ở 30 Hz. |
| [Tủ đồ Công Túa](r6/wardrobe-her.webp), [Tủ đồ Anh](r6/wardrobe-him.webp) | Mỗi bảng có 6 kiểu trên đầu, 3 khăn, 5 màu, 4 trạng thái cánh. Ảnh kết quả của prepare, không phải ảnh chụp giao diện. |
| [Cánh gập](r6/folded.webp) | Sau khi bung rồi gập cùng bản lề. Băng ngọc, Lông vũ, Dải sáng. |

Dùng lại cầu EGL/ANGLE W5, RTX 3060, Three WebGLRenderer, tier 1, DPR 1, glReadPixels. Dựng createVillage, parseVrm, tuneMToon, animate, motion của Q, prepare của tủ đồ và createPost. Nguồn sáng trăng #bdd6ff 1,28 và hemisphere; thêm đèn #ffce95 4,45 cho cột đèn, 2,8 cho tủ đồ. Bộ thử cục bộ ở assets-src, không đưa vào bản phát hành. Lệnh chạy ở gốc nhánh:

```text
node tools/gen-image.mjs assets-src/W-vrm/w6/knit.png "Seamless tileable top-down swatch of off-white luxury hand knitted cashmere sweater. Macro fine dense V-shaped stockinette stitches, straight vertical columns, about 26 columns across, softly spun yarn plies and subtle wool fuzz. All over uniform pattern fills the frame. Soft ivory on pale warm grey in the stitch valleys, neutral greyscale albedo, even flat lighting, no shadows, no gradient, no border, no ribs, no text." opaque 1024x1024
saved assets-src/W-vrm/w6/knit.png 3014546 bytes
python assets-src/W-vrm/w6/capture.py flow after batch turn
her-after-close-moon 23 95965
her-after-play-lamp 26 105283
him-after-close-moon 23 93104
him-after-play-lamp 26 102422
python assets-src/W-vrm/w6/capture.py flow after batch duet
python assets-src/W-vrm/w6/capture.py flow after batch grid
her wings gold { calls: 5, triangles: 24745 }
him wings gold { calls: 5, triangles: 21884 }
python assets-src/W-vrm/w6/proof.py
3561182
```

Số của close/play tính cả cảnh mẫu. Số của grid là riêng rig. Ở hai khung kiss, khoảng cách nhỏ nhất giữa các đỉnh mũ lấy mẫu trên mười vòng và các đỉnh Body của Anh gần mũ lần lượt khoảng 16 và 21 mm. Đây không phải phép kiểm va chạm tam giác liên tục.

## Ngân sách và kiểm thử

`tools/vrm/vrm.test.mjs:381`: mỗi vai, mỗi tier duyệt 6 × 3 × 4 cấu hình đầu, khăn và cánh, luân phiên năm màu và năm ID áo. Tổng cộng 432 lượt. Gửi Look qua hai EventTarget với structuredClone và self=false, kiểm bên nhận, mesh/texture gốc không bị thay bằng đồ Blender, màu riêng, hoàn tác và số lượt vẽ. Bộ đầy đủ còn có test phòng của server. Không phải phiên chơi mạng thật giữa hai thiết bị.

| Tier 0, 1, 2 | Gốc W5 | Mặc định W6 | Tối đa W6 | Dư trên 24.998 |
| --- | ---: | ---: | ---: | ---: |
| Công Túa | 2 / 19.584 | 3 / 20.961 | 5 / 24.746 | 252 |
| Anh | 2 / 17.460 | 3 / 18.100 | 5 / 22.472 | 2.526 |

Tổng JS + CSS dist/assets: 2.339.146 → 2.348.382 byte (+9.236). Chunk VRM 16,77 → 25,77 kB, gzip 6,91 → 10,85 kB. Một ảnh vân len 384 × 384, 29.474 byte trong dist/textures/W-vrm. Cảnh báo chunk trên 900 kB có ở cả hai build. Không tính 9 ảnh bằng chứng vào bundle.

Node v24.18.0, tất cả lệnh kiểm tra dưới đây exit 0. Xuất index để node --test không lặp các checkout cũ trong assets-src, sau đó đối chiếu ngay tại worktree trên cả 65 tệp test được Git quản lý.

```text
node --test tools/vrm/vrm.test.mjs src/wardrobe/wardrobe.test.mjs
ℹ tests 30
ℹ pass 30
ℹ fail 0
ℹ duration_ms 8271.2256

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

git checkout-index --all --prefix=assets-src/W-vrm/w6/check/
Push-Location assets-src/W-vrm/w6/check; node --test; Pop-Location
ℹ tests 477
ℹ suites 0
ℹ pass 477
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 16840.8724

$tests = @(git ls-files '*.test.mjs'); node --test $tests
ℹ tests 477
ℹ pass 477
ℹ fail 0
ℹ duration_ms 20073.0277

npx vite build
✓ 258 modules transformed.
dist/assets/vrm-nkaJ_h0y.js  25.77 kB │ gzip: 10.85 kB
dist/assets/index-aYPK5vm0.js  976.35 kB │ gzip: 372.10 kB
✓ built in 799ms

git diff --cached --check
```

## Giới hạn và đề nghị điều phối

Không mở trình duyệt hay dev server theo coord.md mục 9. Không thấy mũ, kẹp hay khăn xuyên rõ ở các góc đã kiểm sau sửa. Không kết luận mọi khung hay mọi tổ hợp đều sạch. Pose kiss là đường dự phòng của Q cho VRM, có góc vẫn thấy khoảng cách giữa môi và má. Không sửa kịch bản Q. Kiểm thêm hai vai trên máy thật khi ghép: đổi đồ, hủy rồi mặc, reconnect và quay sát lúc áp má. Không có số đo FPS hay kiểm thử điện thoại. Nếu đổi cấu trúc atlas/xương hoặc xuất lại VRoid thì cần đo lại phom. Giữ nguyên NOTE-T-face.md có sẵn ngoài Git.
