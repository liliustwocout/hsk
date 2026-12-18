/* Cấu hình phía trình duyệt. Không có bí mật nào ở đây: mọi khoá nằm ở server (biến môi trường Vercel). */
const API_BASE = "/api";
const POLL_MS = 15000;      // chu kỳ tự làm mới dữ liệu khi đang đăng nhập
const SYNC_DEBOUNCE_MS = 350; // gom nhiều thao tác lưu liên tiếp thành một lần gửi
const THEME_KEY = "stralightvn_theme";
