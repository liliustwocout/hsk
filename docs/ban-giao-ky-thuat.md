# Tài liệu kỹ thuật

## 1. Kiến trúc

```
Trình duyệt (public/)  ──/api/*──►  Node (scripts/server.js)  ──service_role──►  Supabase Postgres
  trang tĩnh, không giữ khóa         đăng nhập, phân quyền, nghiệp vụ              bảng accounts, records
        ▲                                   ▲
        └────────── Caddy (HTTPS) ──────────┘            VPS: sao lưu hằng ngày bằng pg_dump
```

- `public/`: giao diện, script thường nạp theo thứ tự trong `index.html`.
- `api/`: mỗi file là một endpoint. `scripts/app-server.js` gắn chúng vào server HTTP, cùng cách Vercel làm.
- `lib/`: nghiệp vụ. `access.js` (ai thấy gì), `rules.js` (kiểm tra dữ liệu ghi), `permissions.js` (ma trận quyền), `features.js` (bật tắt tính năng), `repo/` (Supabase hoặc RAM).
- Máy chủ là nơi quyết định quyền. Trình duyệt chỉ hiển thị phần đã nhận.

## 2. Cài đặt trên VPS (Ubuntu 22.04 trở lên)

Chuẩn bị: một tên miền trỏ về VPS, một dự án Supabase đã chạy `supabase/migrations/` (`npx supabase db push --remote`).

```bash
sudo apt install -y caddy postgresql-client-16 curl     # pg_dump phải cùng bản chính hoặc mới hơn Supabase
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash - && sudo apt install -y nodejs
sudo useradd --system --home /opt/stralightvn --shell /usr/sbin/nologin stralightvn
sudo git clone <kho-mã> /opt/stralightvn/chinhthuc && cd /opt/stralightvn/chinhthuc && sudo npm ci --omit=dev
sudo install -d -m 750 -o root -g stralightvn /etc/stralightvn
sudo cp .env.example /etc/stralightvn/chinhthuc.env && sudo chmod 640 /etc/stralightvn/chinhthuc.env   # rồi điền giá trị
sudo cp deploy/stralightvn@.service deploy/stralightvn-backup.* /etc/systemd/system/
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile            # sửa TENMIEN
sudo systemctl daemon-reload
sudo systemctl enable --now stralightvn@chinhthuc caddy
```

Bản chạy thử dùng thư mục `/opt/stralightvn/chaythu`, tệp `/etc/stralightvn/chaythu.env` với `PORT=3001` và một dự án Supabase riêng, bật bằng `systemctl enable --now stralightvn@chaythu`.

Server chính thức không khởi động nếu thiếu `JWT_SECRET`, thiếu `SUPABASE_URL` hoặc dùng bộ nhớ RAM, để không chạy nhầm bản mất dữ liệu. systemd tự chạy lại sau 5 giây khi lỗi và tự chạy khi VPS khởi động.

Cập nhật phiên bản: `git pull && npm ci --omit=dev && sudo systemctl restart stralightvn@chinhthuc`.

## 3. Biến môi trường

Xem `.env.example`. Điểm cần nhớ:

| Biến | Ý nghĩa |
|---|---|
| `FEATURES` | Để trống = chỉ giai đoạn 1. Bật thêm từng phần hoặc `all`. Phần tắt thì máy chủ không gửi, không nhận dữ liệu, giao diện không hiện. Dữ liệu cũ không bị xóa. |
| `SEED_DEMO` | `0` ở bản chính thức. `1` chỉ để chạy thử cục bộ, sẽ tạo lớp, bài giảng, đề thi mẫu. |
| `ADMIN_REG_CODE`, `TEACHER_REG_CODE` | Mã đăng ký quản trị viên và giảng viên. Để trống `ADMIN_REG_CODE` sau khi có tài khoản quản trị. |

## 4. Cơ sở dữ liệu

Hai bảng, bật RLS và không có policy, nên khóa anon không đọc được gì; chỉ máy chủ dùng khóa `service_role`.

```
accounts(id pk, email unique, pass_hash, role in admin|teacher|student, data jsonb, created_at)
records (collection, id, owner_id, data jsonb, created_at, updated_at)   pk(collection, id)
```

Các `collection` của giai đoạn 1: `courses`, `classes`, `lessons`, `hw`, `submissions`, `lessonProgress`, `cal`, `settings`. Quan hệ nằm trong `data`:

```
courses ◄── classes.courseId        lessons.courseId ──► courses
classes ◄── lessons.classId (trống = cả khóa)      hw.classId ──► classes
accounts.data.classIds ──► classes        submissions.hwId ──► hw
lessonProgress.id = "<accountId>::<lessonId>"
```

Bản ghi cũ chưa có `courseId` được hiểu là khóa `course_hsk<hsk>`.

## 5. Sao lưu và khôi phục

Mỗi ngày 02:00 (giờ Việt Nam) `stralightvn-backup.timer` chạy `deploy/backup.sh`: ghi `stralightvn-YYYY-MM-DD.dump` vào `/var/backups/stralightvn`, đọc lại để chắc file không hỏng, giữ 7 bản mới nhất. Lỗi thì in ra journal và các bản cũ không bị đụng. Đặt `BACKUP_PING_URL` (vd Healthchecks.io) để nhận email khi quá một ngày không có bản mới.

```bash
sudo cp deploy/backup.env.example /etc/stralightvn/backup.env && sudo chmod 600 /etc/stralightvn/backup.env   # điền thông tin kết nối
sudo systemctl enable --now stralightvn-backup.timer
sudo systemctl start stralightvn-backup.service && journalctl -u stralightvn-backup -n 5    # chạy thử một lần
```

Khôi phục vào một dự án Supabase đã tạo bảng:

```bash
set -a; . /etc/stralightvn/backup-khoiphuc.env; set +a     # thông tin kết nối dự án ĐÍCH
bash deploy/restore.sh /var/backups/stralightvn/stralightvn-2026-12-19.dump            # đích trống
bash deploy/restore.sh /var/backups/stralightvn/stralightvn-2026-12-19.dump --replace  # đích có dữ liệu: xóa rồi nạp
```

Nên chép các bản sao lưu ra nơi khác (rclone, hoặc tải về định kỳ) vì chúng đang nằm cùng VPS. Làm thử khôi phục một lần vào dự án Supabase riêng trước khi nghiệm thu và ghi lại số tài khoản, số bản ghi.

## 6. Theo dõi

`GET /api/health` trả 200 khi đọc được cơ sở dữ liệu, 503 khi không. Đặt UptimeRobot hoặc dịch vụ tương tự gọi mỗi 5 phút, báo qua email.

## 7. Thư viện và dịch vụ bên thứ ba

| Thành phần | Dùng để | Chi phí |
|---|---|---|
| Node.js 22, `@supabase/supabase-js`, `bcryptjs`, `jose` | Máy chủ, mã hóa mật khẩu, phiên đăng nhập | Miễn phí |
| Supabase (Postgres) | Lưu dữ liệu | Free; không có sao lưu tự động, dự án ít hoạt động bị tạm dừng sau khoảng một tuần |
| Caddy | HTTPS tự động | Miễn phí |
| YouTube, Google Drive | Lưu và phát video | Bên B tự quản; video Drive cần cấp quyền xem |
| (tùy chọn) Healthchecks.io, UptimeRobot | Cảnh báo sao lưu và web ngừng | Gói miễn phí |
| (tắt trong GĐ1) Gemini | Nút AI | Theo mức dùng |

## 8. Bảo mật đã làm

Mật khẩu băm bcrypt; phiên là JWT trong cookie HttpOnly, SameSite=Lax, thêm Secure ở bản chính thức; kiểm tra Origin cho thao tác ghi; chặn đăng nhập sai 10 lần trong 15 phút theo email và IP; mọi quyền xem và ghi kiểm tra ở máy chủ; header `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`; body tối đa 5 MB; chống đọc file ngoài `public/`.

Giới hạn: bộ đếm đăng nhập sai nằm trong RAM của một tiến trình; video Drive hoặc YouTube ẩn vẫn lộ link cho học sinh có quyền xem, không chống tải về (cần Bunny Stream, ngoài giai đoạn 1).
