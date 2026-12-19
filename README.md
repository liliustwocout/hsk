# stralightvn

Web học tiếng Trung HSK 3.0: giảng viên quản lý lớp / học phí / bài giảng, học sinh luyện tập và nộp bài.

## Kiến trúc

```
Trình duyệt (public/)  ──/api/*──►  Node (scripts/server.js) hoặc Vercel  ──service_role──►  Supabase Postgres
   FE tĩnh, không giữ khoá            đăng nhập, phân quyền, nghiệp vụ                          accounts + records
```

Giai đoạn 1 chạy trên VPS (Caddy + systemd + sao lưu hằng ngày), xem `deploy/`. Vẫn chạy được trên Vercel như trước.

| Thư mục | Vai trò |
|---|---|
| `public/` | **FE**: `index.html`, `css/`, `js/` (script thường, nạp theo thứ tự trong `index.html`) |
| `public/js/core/learning.js` | Hàm dùng chung: quy tắc bài giảng thuộc khóa/lớp nào, tiến độ, nhận diện link video |
| `public/js/features/`, `views/` | Tính năng và từng trang (mỗi trang một file) |
| `api/` | **BE**: mỗi file là một endpoint, rất mỏng; `api/health.js` để theo dõi |
| `lib/` | Logic BE: `access.js` (ai thấy gì), `services/rules.js` (kiểm tra dữ liệu ghi), `features.js` (bật tắt), `permissions.js`, `repo/` (Supabase hoặc RAM) |
| `scripts/` | `app-server.js` (server dùng chung), `dev-server.js`, `server.js` (VPS) |
| `deploy/` | systemd, Caddyfile, sao lưu và khôi phục |
| `supabase/migrations/` | Bảng `accounts`, `records`, bật RLS không policy |
| `tests/` | Test (`npm test`) |
| `docs/` | Kế hoạch, tài liệu kỹ thuật, hướng dẫn giảng viên, kịch bản nghiệm thu |

### Phân quyền
- **Quản trị viên**: mọi thứ, gồm giá khóa học, tài khoản, nhật ký.
- **Giảng viên**: khóa (trừ giá), lớp, bài giảng, bài tập, tiến độ lớp, học sinh.
- **Học sinh**: chỉ nhận lớp mình, bài giảng của khóa/lớp mình và bài học thử; chỉ ghi bài nộp và tiến độ học của mình.
- **Khách**: trang giới thiệu và bài học thử.

### Bật tắt tính năng
Biến `FEATURES` (xem `.env.example`). Để trống thì chỉ có giai đoạn 1; các phần khác (đề thi, flashcard, học phí, AI...) bị ẩn và máy chủ không gửi, không nhận dữ liệu của chúng.

## Chạy local
```powershell
npm install
npm run dev        # http://localhost:3000, không có SUPABASE_URL thì dùng bộ nhớ RAM
npm test
```
Muốn có dữ liệu mẫu khi chạy local: đặt `SEED_DEMO=1`, `SEED_DEMO_PASSWORD=...`, `FEATURES=all`.

## Triển khai
Xem `docs/ban-giao-ky-thuat.md` (VPS) và `docs/kich-ban-nghiem-thu.md`. Tóm tắt: chạy migration trên Supabase, đặt biến môi trường, `npm start` (qua systemd). `SUPABASE_SERVICE_ROLE_KEY` chỉ đặt ở máy chủ, không bao giờ đưa vào `public/`.

## Giới hạn đã biết
- Đề thi vẫn chấm ở trình duyệt nên học sinh xem được đáp án trong dữ liệu đề (cần endpoint chấm điểm riêng nếu muốn chặt hơn).
- Video tải từ máy chỉ nằm trong IndexedDB của trình duyệt đó; muốn dùng chung hãy dán link video (R2/Bunny/YouTube).
- Giới hạn đăng nhập sai nằm trong RAM của một tiến trình (đủ cho VPS một tiến trình, không dùng chung giữa nhiều bản Vercel).
- Cập nhật giữa các máy theo chu kỳ 15 giây (không realtime).
