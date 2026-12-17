# Ghi chú dự án: Cây thông Noel 3D trên trình duyệt

## Bốn thành phần cần có
1. **Engine dựng hình WebGL**: Three.js (thuần JS, có thể không cần build tool) hoặc React + React Three Fiber + `@react-three/drei`.
2. **Tài nguyên đồ họa**: hệ hạt (PointsMaterial / InstancedMesh + công thức hình nón xoắn ốc) hoặc model `.glb/.gltf` nạp bằng `GLTFLoader`.
3. **Lớp tương tác**: `OrbitControls` (xoay, zoom), `Raycaster` (click vào quả châu/ảnh); tùy chọn MediaPipe Hands (cử chỉ tay qua webcam).
4. **Hạ tầng**: chạy qua HTTPS nếu dùng camera trên điện thoại.

## Cảnh Three.js tối thiểu
Scene, Camera, Renderer, Lights.

## Hiệu ứng
- Post-processing Bloom để tạo ánh sáng phát sáng.
- Tuyết: hạt rơi hoặc shader GLSL.
- Hiệu ứng bung hạt (Chaos ↔ Formed) dễ làm nhất với hệ hạt.

## Âm thanh và ảnh
- Web Audio API hoặc `<audio>`; chỉ phát được sau lần click đầu tiên của người dùng.
- Ảnh làm texture, có thể đóng khung kiểu Polaroid.

## Tham khảo
- https://github.com/gzhang33/Christmas-tree (React + R3F)
- https://github.com/ntsd/threejs-merry-christmas (Three.js, hạt / GLTF)
- https://discourse.threejs.org/t/festive-3d-christmas-scene/77065

## Tạo ảnh qua 9router (máy cục bộ)
Dùng để tạo element, background, sprite… cho nhanh. Khóa nằm trong `.env` (không commit).

```bash
curl -X POST http://localhost:20128/v1/images/generations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $NINEROUTER_KEY" \
  -H "Accept: text/event-stream" \
  -d '{"model":"cx/gpt-6-sol-image","prompt":"...","n":1,"size":"auto","quality":"auto","background":"auto","image_detail":"high","output_format":"png","watermark":true,"prompt_extend":true}'
```

## Đã dựng: "Cây Đèn Ước" (2026-12-17)
Khác biệt so với các repo cây hạt thông thường: cây kết từ đèn lồng Hội An + đom đóm, đặt bên sông phố cổ dưới cực quang.
- `index.html`, `style.css`, `main.js` (Three.js 0.170 qua importmap, không cần build), `audio.js` (hộp nhạc tổng hợp bằng Web Audio, "Silent Night" – public domain).
- Ảnh tạo bằng 9router: `assets/bg-night.jpg`, `lantern-red.png`, `lantern-gold.png`, `star.png` (bản gốc trong `assets/src/`, không commit).
- Tạo thêm ảnh: `node tools/gen-image.mjs assets/src/ten.png "prompt" transparent 1024x1024`.
- Chạy: `python -m http.server 5173` rồi mở http://localhost:5173 (thêm `?debug` để có `window.__tree`).
- Tương tác: viết điều ước → đèn bay từ mặt sông lên gắn vào cây (lưu localStorage, bấm đèn để đọc); nút/Space tan cây thành đom đóm; nhạc bật sau khi bấm "Thắp đèn".
