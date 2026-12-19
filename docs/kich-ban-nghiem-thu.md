# Kịch bản nghiệm thu giai đoạn 1

Mỗi mục ứng với một tiêu chí trong báo giá. Chạy trên bản chạy thử có `FEATURES` để trống và `SEED_DEMO=0`, rồi lặp lại trên Chrome máy tính, Safari iPhone, Chrome Android. Ghi Đạt hoặc Không đạt kèm ảnh chụp nếu không đạt.

## Chuẩn bị dữ liệu
Quản trị viên tạo bốn tài khoản: giảng viên GV1; học sinh HS-A, HS-B, HS-C. Mật khẩu đặt riêng cho lần thử và đổi sau khi xong. Cần hai video thật của bên B: một YouTube, một Google Drive đã cấp quyền.

| Bước | Việc làm | Kết quả mong đợi |
|---|---|---|
| 0.1 | GV1 vào **Lớp học & Xếp lớp**, tạo lớp "A" thuộc HSK 1 và lớp "B" thuộc HSK 1 | Hai lớp hiện ra, 0 học sinh |
| 0.2 | Xếp HS-A vào lớp A, HS-B vào lớp B, để HS-C chưa có lớp | Sĩ số mỗi lớp là 1 |

## 1. Đăng ký, đăng nhập
| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 1.1 | Đăng ký học sinh mới bằng email thật | Vào được ngay, thấy lời nhắn chờ xếp lớp | |
| 1.2 | Đăng ký giảng viên với mã sai, rồi mã đúng | Sai bị từ chối; đúng vào được menu giảng viên | |
| 1.3 | Đăng xuất, đăng nhập lại; đăng nhập sai mật khẩu 10 lần liên tiếp | Lần thứ 11 báo tạm chặn, mật khẩu đúng cũng chưa vào được trong 15 phút | |
| 1.4 | Mở trang bằng trình duyệt ẩn danh khi chưa đăng nhập | Chỉ thấy trang giới thiệu, không có menu quản lý | |

## 2. Phân quyền theo lớp
| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 2.1 | GV1 đăng bài "Chỉ lớp A" (Dành cho: lớp A) và "Chỉ lớp B" | Cả hai có trong danh sách của GV1 | |
| 2.2 | HS-A mở **Bài giảng** | Thấy "Chỉ lớp A", không thấy "Chỉ lớp B" | |
| 2.3 | HS-C (chưa có lớp) mở **Bài giảng** | Chỉ thấy bài học thử, kèm lời nhắn chờ xếp lớp | |
| 2.4 | Xóa HS-A khỏi lớp A, đợi 15 giây | HS-A không còn thấy "Chỉ lớp A" mà không cần đăng nhập lại | |
| 2.5 | Học sinh mở thẳng địa chỉ `/api/store` trong trình duyệt | Chỉ thấy dữ liệu của lớp mình | |

## 3. Khóa học và bài học
| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 3.1 | GV1 vào **Khóa học HSK**, sửa tên và mô tả HSK 1, lưu | Trang chủ công khai đổi theo | |
| 3.2 | GV1 thêm bài giảng vào HSK 1 với thứ tự 1, 2, 3 | Danh sách xếp đúng thứ tự | |
| 3.3 | GV1 sửa tên một bài, đổi thứ tự, xóa một bài (có hỏi lại) | Mỗi thao tác có hiệu lực | |
| 3.4 | GV1 thử xóa khóa HSK 1 | Báo "Khóa còn N lớp và M bài giảng", không xóa | |
| 3.5 | HS-A vào **Khóa học của tôi** rồi **Vào học** | Chỉ thấy khóa mình tham gia, bấm bài mở trang bài học, có Bài trước và Bài tiếp theo | |

## 4. Video YouTube và Google Drive
| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 4.1 | Dán link YouTube thật vào bài, HS-A mở bài | Video phát ngay trong trang | |
| 4.2 | Dán link Drive thật (đã cấp quyền cho HS-A) | Video phát trong khung; nếu không có nút "mở trong tab mới" | |
| 4.3 | Dán link thư mục Drive, link rỗng, link lạ | Thư mục và link lạ bị từ chối với lời giải thích; rỗng thì lưu bài chưa có video | |
| 4.4 | Lặp 4.1 và 4.2 trên iPhone và Android | Phát được, không tràn màn hình | |

## 5. Bài tập
| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 5.1 | GV1 giao "BT1" cho lớp A, hạn ngày mai; thử giao không chọn lớp | Giao được; không chọn lớp thì báo lỗi | |
| 5.2 | HS-A nộp "BT1" bằng chữ; HS-B và HS-C mở **Bài tập về nhà** | HS-A nộp được; HS-B và HS-C không thấy BT1 | |
| 5.3 | HS-A thử nộp bài trống | Bị chặn | |
| 5.4 | GV1 bấm **Xem bài nộp** của BT1 | HS-A nằm ở "Đã nộp" và đọc được bài; học sinh còn lại ở "Chưa nộp" | |
| 5.5 | GV1 đặt hạn BT1 về hôm qua; HS-A nộp lại | Nhãn "Nộp trễ" | |
| 5.6 | GV1 sửa tên bài tập, rồi xóa (có hỏi lại, nêu số bài đã nộp) | Mỗi thao tác có hiệu lực | |

## 6. Tiến độ học
| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 6.1 | HS-A mở bài 1, bấm **Đánh dấu đã học xong**; GV1 đang mở **Tiến độ học sinh** của lớp A | Trong 15 giây bảng của GV1 đổi thành 1/N, không cần tải lại | |
| 6.2 | HS-A bấm lại để bỏ đánh dấu | Số về 0 | |
| 6.3 | HS-A mở **Tiến độ học** | Thấy bài đã học trên tổng số, bài tập đã nộp trên tổng số của khóa | |
| 6.4 | GV1 bấm **Chi tiết** ở HS-A | Thấy từng bài đã học, chưa học, từng bài tập | |
| 6.5 | GV1 đặt Tiến độ khóa của lớp A là 40% | HS-A thấy "Lớp đã dạy tới 40%"; lớp B không đổi | |

## 7. Vận hành
| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 7.1 | Mở `https://<tên miền>/api/health` | `{"ok":true}` | |
| 7.2 | Khởi động lại VPS | Web tự lên, không cần can thiệp | |
| 7.3 | `systemctl start stralightvn-backup`, xem thư mục sao lưu | Có file `.dump` của hôm nay | |
| 7.4 | Khôi phục file đó vào dự án Supabase thử (`deploy/restore.sh`) | Số tài khoản và bản ghi khớp bản gốc | |
| 7.5 | Mở bản chính thức và bản chạy thử | Hai bản dùng dữ liệu riêng; bản chạy thử không bị lập chỉ mục | |

## 8. Dọn dẹp trước khi bàn giao
Xóa tài khoản và lớp thử, đặt lại mật khẩu quản trị, để trống `ADMIN_REG_CODE`, kiểm tra `SEED_DEMO=0` và `FEATURES` trống trên bản chính thức.
