# Kế hoạch thực hiện giai đoạn 1

Căn cứ: báo giá v8 ngày 19/12/2026, mục "Tiêu chí hoàn thành giai đoạn 1". Trạng thái: đã duyệt, đang thực hiện.

## 1. Mục tiêu

Sáu hạng mục cốt lõi đạt đúng tiêu chí trong báo giá, chạy trên tên miền chính thức và được bên B xác nhận nghiệm thu trong 4 tuần kể từ ngày nhận cọc.

Không làm trong giai đoạn này: các tính năng của gói Khởi đầu nhóm 1 và gói Nâng cao, nộp bài bằng file tải lên, chấm điểm bài tập, tự lấy lại mật khẩu qua email, bảo vệ video bằng Bunny Stream.

## 2. Hiện trạng so với tiêu chí

Đã đọc code và chạy thử trên bộ nhớ RAM. 14/14 test hiện có đều qua, nhưng chưa test nào kiểm tra việc tách dữ liệu theo lớp.

| Hạng mục | Đã có | Còn thiếu để nghiệm thu |
|---|---|---|
| Đăng ký, đăng nhập | Đăng ký, đăng nhập, đăng xuất, đổi mật khẩu; giảng viên đăng ký bằng mã | Chưa giới hạn số lần đăng nhập sai |
| Phân quyền | Chặn học sinh ghi dữ liệu của người khác | **Học sinh chưa xếp lớp vẫn nhận từ máy chủ toàn bộ lớp, bài giảng, bài tập của mọi lớp.** Việc lọc theo lớp chỉ làm ở trình duyệt |
| Khóa học HSK 1-6 | 6 khóa mặc định, trang quản lý khóa | Chỉ quản trị viên sửa được khóa, tiêu chí yêu cầu giảng viên. Bài giảng không gắn với khóa và không có nút Sửa |
| Video bài giảng | YouTube phát ngay trong trang | Link Google Drive chỉ mở ra tab mới. Bài giảng bị khóa khi chưa đóng học phí, dù học sinh đã ở trong lớp |
| Bài tập | Giao theo lớp, nộp bài, xem đã nộp và chưa nộp | Nộp được cả vào bài của lớp khác và bài không tồn tại. Nộp được bài trống. Không sửa được bài đã giao |
| Tiến độ học | Một thanh % chung cho mỗi cấp HSK, chỉ giảng viên thấy | Chưa có nút "đã học xong", chưa có số liệu theo từng học sinh |
| Vận hành | Chạy trên Vercel và Supabase | Chưa có VPS, sao lưu hằng ngày, theo dõi, tài liệu bàn giao |

## 3. Cách làm

### Quan hệ khóa học, lớp, bài giảng

| Cách | Ưu | Nhược |
|---|---|---|
| **A. Khóa học chứa bài giảng; lớp học theo một khóa (chọn)** | Đúng chữ trong tiêu chí. Hai lớp cùng khóa dùng chung bài giảng | Phải thêm liên kết khóa cho lớp và bài giảng cũ |
| B. Giữ như hiện nay, coi lớp là khóa | Ít sửa | Khóa học không có bài bên trong; mở lớp mới phải đăng lại bài |

Với cách A, lớp và bài giảng có thêm `courseId`. Dữ liệu cũ chưa có trường này thì suy ra từ cấp HSK (`course_hsk1` đến `course_hsk6`), nên không phải chuyển đổi dữ liệu.

### Nơi chạy

| Cách | Nhận xét |
|---|---|
| **VPS chạy web, Supabase gói Free giữ dữ liệu, VPS tự sao lưu (chọn)** | Khớp phí vận hành 450.000 đồng/tháng, gần như không phải sửa phần dữ liệu |
| Vercel và Supabase như hiện nay | Gói Hobby của Vercel chỉ cho mục đích cá nhân, phi thương mại. Supabase Free không có sao lưu tự động; riêng gói Pro đã 25 USD/tháng, vượt mức phí gộp |
| VPS chạy cả web và Postgres | Bớt phụ thuộc, nhưng phải viết lại lớp truy cập dữ liệu |

Supabase Free tạm dừng dự án ít hoạt động khoảng một tuần. Lịch sao lưu hằng ngày kết nối vào cơ sở dữ liệu nên giảm rủi ro này, và phần theo dõi sẽ báo nếu bị dừng.

Nguồn: [điều khoản Vercel](https://vercel.com/legal/terms), [bảng giá Supabase](https://supabase.com/pricing), [quy định tạm dừng dự án](https://supabase.com/kb/faqs/platform/free-project-pausing).

### Quy tắc chốt cho cả giai đoạn

- Máy chủ quyết định ai thấy gì. Trình duyệt chỉ hiển thị phần đã nhận.
- Học sinh thấy bài giảng khi: lớp mình học theo khóa đó, hoặc bài gắn riêng cho lớp mình, hoặc là bài học thử. Bài gắn riêng cho lớp khác thì không.
- Vào lớp là xem được bài của lớp. Khóa bài theo học phí tắt trong giai đoạn 1.
- Học sinh chưa xếp lớp chỉ thấy bài học thử và lời nhắn chờ giảng viên xếp lớp.
- Các màn hình ngoài giai đoạn 1 (đề thi, flashcard, tập viết, AI, học phí, shadowing, nghe chép, ngữ pháp, giáo án, ngân hàng đề, thử thách hằng ngày) tạm ẩn bằng cấu hình, không xóa code. Giữ lại Lịch và Thông báo.

## 4. Các gói việc

Mỗi gói viết test trước, xong thì `npm test` phải qua hết.

### Gói 0. Chốt nền

- Lưu lại phần thay đổi đang dở trong working tree thành một mốc trước khi sửa tiếp. Cần bạn cho phép commit.
- Kiểm tra migration thêm vai trò quản trị viên đã chạy trên Supabase chưa.
- Gửi bên B danh sách tiêu chí và các câu hỏi ở mục 6.

### Gói 1. Phân quyền theo lớp ở máy chủ

Làm đầu tiên vì các gói sau đều dựa vào đây.

- Tạo `lib/access.js`: hàm thuần trả lời "học sinh này có được thấy mục này không".
- `lib/services/store.js`: lọc lớp, bài giảng, bài tập, lịch và mọi nội dung gắn lớp trước khi gửi. Học sinh chỉ nhận lớp của mình, kèm sĩ số.
- Mục gắn với lớp đã xóa thì học sinh không thấy. Hiện nay xóa lớp sẽ biến bài tập của lớp đó thành bài chung cho tất cả (`public/js/features/classes.js`); đổi thành giữ nguyên và ghi nhãn "Lớp đã xóa".
- Đăng nhập sai 10 lần trong 15 phút thì tạm chặn, tính theo email và địa chỉ IP.

Đạt khi: học sinh lớp A gọi thẳng API không thấy gì của lớp B; học sinh chưa có lớp chỉ thấy bài học thử; bỏ học sinh khỏi lớp thì mất quyền ở lần tải kế tiếp.

### Gói 2. Bật tắt tính năng

- Thêm `lib/features.js`, đọc biến môi trường `FEATURES`. Để trống nghĩa là chỉ chạy giai đoạn 1.
- Máy chủ không gửi và không nhận dữ liệu của phần đang tắt; `/api/ai` từ chối khi AI tắt.
- Menu, trang chủ sau đăng nhập và trang giới thiệu chỉ hiện phần đang bật.
- Dữ liệu mẫu chỉ được tạo khi `SEED_DEMO=1`. Bản chính thức chỉ có sẵn 6 khóa HSK, không có lớp giả hay số tài khoản ngân hàng giả.

Đạt khi: với `FEATURES` trống, không còn lối nào dẫn tới phần ngoài giai đoạn 1 và không có lỗi trong console.

### Gói 3. Khóa học và bài học

- Giảng viên tạo, sửa, xóa khóa theo cấp HSK. Giá và giảm giá vẫn do quản trị viên giữ (`lib/permissions.js`, `lib/services/store.js`).
- Không cho xóa khóa còn lớp hoặc bài giảng; báo rõ còn bao nhiêu.
- Form lớp và form bài giảng chọn khóa học. Bài giảng có nút Sửa, thứ tự trong khóa, hỏi lại khi xóa.
- Học sinh có trang khóa của mình: danh sách bài theo thứ tự, bấm vào mở trang bài học.

Đạt khi: giảng viên làm trọn vòng tạo, sửa, xóa cả khóa lẫn bài; học sinh chỉ thấy khóa mình tham gia.

### Gói 4. Video YouTube và Google Drive

- `public/js/core/utils.js`: nhận diện các dạng link Drive (`/file/d/ID`, `open?id=`, `uc?id=`) và chuyển sang khung xem trước để nhúng.
- Kiểm tra link khi lưu. Link thư mục Drive hoặc link sai thì báo ngay.
- Luôn có nút "Mở trong tab mới" dưới video Drive: file giới hạn quyền cần học sinh đăng nhập Google, và trình duyệt chặn cookie bên thứ ba có thể không phát được trong khung.
- Bỏ lựa chọn "Tải file video từ máy", vì video chỉ nằm trên máy của giảng viên, học sinh không xem được.

Đạt khi: cả YouTube và Drive phát ngay trong trang bài học trên máy tính và điện thoại, thử bằng link thật của bên B.

### Gói 5. Bài tập

- Máy chủ chỉ nhận bài nộp cho bài tập có thật của lớp mình, không nhận bài trống, tự ghi tên và giờ nộp.
- Giao bài bắt buộc chọn lớp. Giảng viên sửa được bài đã giao, hỏi lại khi xóa.
- Danh sách nộp bài gồm: đã nộp, nộp trễ, chưa nộp. Bấm vào để đọc bài.

Đạt khi: giao bài cho lớp A, học sinh A nộp được, học sinh B không thấy; giảng viên thấy đúng hai danh sách đã nộp và chưa nộp.

### Gói 6. Tiến độ học

- Thêm bộ dữ liệu `lessonProgress`, mỗi học sinh mỗi bài một bản ghi. Học sinh chỉ ghi được của mình và cho bài mình được xem. Bỏ đánh dấu được.
- Trang bài học có nút "Đã học xong".
- Học sinh có trang tiến độ: số bài đã học trên tổng số, số bài tập đã nộp trên tổng số, theo từng khóa.
- Giảng viên chọn lớp, thấy bảng từng học sinh với hai số đó và bấm vào để xem chi tiết.
- Giảng viên chỉnh % tiến độ khóa theo từng lớp, thay cho thanh % chung theo cấp HSK. % của từng học sinh do hệ thống tính.

Đạt khi: học sinh đánh dấu xong, giảng viên thấy số thay đổi trong vòng 15 giây mà không cần tải lại trang.

### Gói 7. Triển khai và sao lưu

- `scripts/server.js` cho VPS, dùng chung phần định tuyến với server dev, kèm HTTPS và tự khởi động lại khi lỗi.
- `/api/health` để theo dõi và cảnh báo khi web hoặc cơ sở dữ liệu ngừng.
- Sao lưu cơ sở dữ liệu mỗi ngày, giữ 7 bản, nằm trên VPS, tách khỏi Supabase. Khôi phục thử một lần vào dự án Supabase khác trước nghiệm thu.
- Bản chạy thử dùng tên miền phụ và cơ sở dữ liệu riêng, không dùng chung với bản chính thức.

Đạt khi: khởi động lại VPS thì web tự lên; khôi phục thử ra đủ dữ liệu.

### Gói 8. Kiểm thử và bàn giao

- Kịch bản kiểm thử cho bên B, mỗi tiêu chí trong báo giá một mục, kèm tài khoản và dữ liệu mẫu.
- Chạy đủ kịch bản trên Chrome, Safari trên iPhone và Chrome trên Android.
- Tài liệu: cài đặt, biến môi trường, sơ đồ cơ sở dữ liệu, sao lưu và khôi phục, danh sách thư viện và dịch vụ bên thứ ba, hướng dẫn cho giảng viên.
- Dọn dữ liệu thử, bàn giao quyền quản trị sau đợt thanh toán cuối.

## 5. Lịch theo mốc trong báo giá

Tuần tính từ ngày nhận cọc và chốt tiêu chí.

| Tuần | Việc | Kết quả cho bên B |
|---|---|---|
| 1 | Gói 0, 1, 2 | Danh sách tiêu chí đã xác nhận |
| 2 | Gói 3, 4 | Xem trước khóa học và video |
| 3 | Gói 5, 6, 7 (bản chạy thử) | Link chạy thử và kịch bản kiểm thử, mốc thanh toán đợt 2 |
| 4 | Bên B kiểm thử 5 ngày làm việc, sửa lỗi trong 3 ngày sau mỗi đợt góp ý; Gói 7 (bản chính thức), Gói 8 | Nghiệm thu, bàn giao, bắt đầu bảo hành 60 ngày |

Tuần 4 chật: 5 ngày kiểm thử cộng 3 ngày sửa đã dài hơn một tuần làm việc. Nên gửi link chạy thử vào giữa tuần 3.

## 6. Cần chốt với bên B trong tuần 1

| Câu hỏi | Nếu không có ý kiến khác |
|---|---|
| "Chỉnh phần trăm tiến độ khóa" là chỉnh cho cả lớp hay từng học sinh? | Cả lớp; % từng học sinh do hệ thống tính |
| Học sinh nộp bài dạng gì? | Gõ chữ hoặc dán link ảnh, tài liệu |
| Có nhận bài nộp trễ không? | Có, ghi nhãn "Nộp trễ" |
| Học sinh tự đăng ký hay giảng viên tạo tài khoản? | Cả hai; tự đăng ký xong phải chờ xếp lớp |
| Quên mật khẩu thì sao? | Giảng viên đặt lại |
| Video chính dùng YouTube hay Drive? | Cả hai; Drive do bên B tự phân quyền |

Cần bên B cung cấp: tên miền, logo và tên thương hiệu, vài link video thật, danh sách lớp và khóa.

## 7. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Video Drive không phát trong khung trên một số máy | Thử bằng link thật ở tuần 2, có nút mở tab mới, khuyên dùng YouTube ẩn nếu không cần chặn người ngoài |
| Tên miền hoặc link video đến trễ | Xin ngay tuần 1; thời gian chờ bên B không tính vào tiến độ theo báo giá |
| Hai giảng viên sửa cùng một mục, người lưu sau ghi đè | Chấp nhận trong giai đoạn 1, ghi trong hướng dẫn |
| Yêu cầu mới phát sinh khi kiểm thử | Đối chiếu bảng tiêu chí; ngoài bảng thì báo giá riêng |
