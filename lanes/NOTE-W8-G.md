# W8 → G | Cảnh kết

Bản VRM do parseVrm/loadVrmCharacter trả về đã hạ tay ngay lúc nạp. Nếu cảnh tự đặt lại các khớp, gọi sau khi reset, **trước** mọi động tác tay riêng, cả lúc tua / Bỏ qua:

```ts
import { isVrmBody } from '../character/vrm/pose';

const root = actor.body.children.find(isVrmBody);
root?.relaxArms();
actor.body.updateMatrixWorld(true);
```

Giữ cách đặt tay cũ cho non-VRM. Đừng xoay thêm góc nghỉ của Blender hay xóa rotation của tay VRM sau lời gọi này. Với VRM, khuỷu gập về trước theo Y (trái âm, phải dương). Có thể chỉnh đầu, thân và tay sau relaxArms rồi cập nhật ma trận một lần. W8 chuyển các điều khiển đã đổi sang da ngay cả khi không có bước locomotion, không chạy thêm đồng hồ. Không cần gọi rig.update hai lần. Khi thoát trả các pose đã lưu như cũ. W không sửa camera hay src/sky.
