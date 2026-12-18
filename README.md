# stralightvn

Web học tiếng Trung HSK 3.0: giảng viên quản lý lớp / học phí / bài giảng, học sinh luyện tập và nộp bài.

## Kiến trúc

```
Trình duyệt (public/)  ──fetch /api/*──►  Vercel Functions (api/ + lib/)  ──service_role──►  Supabase Postgres
   FE tĩnh, không giữ khoá                  đăng nhập, phân quyền, nghiệp vụ                    accounts + records
```

| Thư mục | Vai trò |
|---|---|
| `public/` | **FE**: `index.html`, `css/`, `js/` (script thường, nạp theo thứ tự trong `index.html`) |
| `public/js/services/` | `api.js` (gọi BE), `store.js` (bản sao dữ liệu + đồng bộ theo phần khác biệt) |
| `public/js/features/`, `views/` | Tính năng và từng trang (mỗi trang một file) |
| `api/` | **BE**: mỗi file là một endpoint, rất mỏng |
| `lib/` | Logic BE: `permissions.js` (ma trận quyền), `services/`, `repo/` (Supabase hoặc RAM), `session.js` |
| `supabase/migrations/` | Bảng `accounts`, `records`, bật RLS không policy (đẩy lên bằng `npx supabase db push --remote`) |
| `tests/` | Test BE (`npm test`) |

### API
| Endpoint | Ai gọi | Mô tả |
|---|---|---|
| `POST /api/auth/register` `login` `logout`, `GET /api/auth/me` | mọi người | Phiên bằng cookie HttpOnly (JWT) |
| `GET /api/store` | khách / HS / GV | Dữ liệu đúng theo vai trò (khách: bản công khai) |
| `POST /api/store` | HS / GV | Gửi phần thay đổi `{upserts, deletes, progress, settings}`; server kiểm quyền từng mục |
| `POST /api/students`, `/api/students/password` | GV | Tạo học sinh, đặt lại mật khẩu (bcrypt ở server) |
| `POST /api/consult` | khách | Để lại SĐT xin tư vấn |
| `POST /api/ai` | đã đăng nhập | Proxy Gemini (key ở server) |

### Phân quyền
- **Giảng viên**: đọc/ghi tất cả.
- **Học sinh**: đọc nội dung dùng chung + dữ liệu của mình; chỉ ghi bài nộp, kết quả thi, kết quả nghe chép, tiến độ studio, streak của mình.
- **Khách**: trang chủ công khai; link video bài học khoá bị cắt.

## Chạy local
```powershell
npm install
npm run dev        # http://localhost:3000, không có SUPABASE_URL thì dùng bộ nhớ RAM
npm test
```

## Triển khai (Supabase + Vercel)
1. Tạo project Supabase → SQL Editor → chạy `npx supabase db push --remote` (hoặc dán file trong `supabase/migrations/` vào SQL Editor).
2. Vercel → Import repo → thêm biến môi trường (xem `.env.example`):
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `TEACHER_REG_CODE`, (tuỳ chọn) `GEMINI_API_KEY`, `SEED_DEMO=0`.
3. Deploy. Lần đầu có người mở web, server tự gieo dữ liệu mẫu (hoặc `npm run seed`).
4. Mở web → Đăng ký → vai trò Giảng viên → nhập `TEACHER_REG_CODE` để tạo tài khoản giảng viên đầu tiên.

> `SUPABASE_SERVICE_ROLE_KEY` chỉ đặt ở biến môi trường Vercel, tuyệt đối không đưa vào `public/`.

## Giới hạn đã biết
- Đề thi vẫn chấm ở trình duyệt nên học sinh xem được đáp án trong dữ liệu đề (cần endpoint chấm điểm riêng nếu muốn chặt hơn).
- Video tải từ máy chỉ nằm trong IndexedDB của trình duyệt đó; muốn dùng chung hãy dán link video (R2/Bunny/YouTube).
- Chưa giới hạn số lần đăng nhập sai (cần Redis/Upstash hoặc Vercel Firewall rate limit).
- Cập nhật giữa các máy theo chu kỳ 15 giây (không realtime).
