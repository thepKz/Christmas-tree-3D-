# Christmas-tree-3D-

**Giáng sinh của hai ta**: món quà Giáng sinh 3D trên trình duyệt. Một cây thông phát sáng giữa khoảng rừng tuyết dưới cực quang,
ảnh và video kỷ niệm treo trên cây, phong bì mở đầu, lá thư tình và màn kết hình trái tim.

- Three.js r187 (WebGL2) + TypeScript + Vite 8, post-processing `postprocessing`, `camera-controls`, `gsap`.
- Cá nhân hoá trong `public/gift/config.json` (tên, lời thư, ảnh, video trong `public/gift/`).
- Đo hiệu năng: thêm `?debug=perf` vào URL (hoặc Ctrl+Shift+D).

```bash
npm ci
npm run dev      # http://127.0.0.1:5174
npm run build    # dist/ với thiệp mở đầu nhúng sẵn
```

Thiệp hiện trước khi tải xong JavaScript. Bản build dùng phông cục bộ, không cần cấu hình Vite riêng.
Để kiểm tra, đóng dấu và nén bản VPS, xem [hướng dẫn phát hành](deploy/README.md).

Cách làm: dự án được xây bởi nhiều "làn" agent song song (xem `lanes/`), nghiên cứu nằm trong `research/`.
Bản đầu tiên (đèn lồng bên sông, không cần build) nằm trong `legacy/v1-lantern/`.
