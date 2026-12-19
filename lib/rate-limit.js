// Chặn dò mật khẩu: đếm số lần đăng nhập sai theo email + IP trong RAM của tiến trình.
// Bản VPS chạy một tiến trình nên đủ dùng; khởi động lại thì đếm lại từ đầu.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;
const MAX_KEYS = 10000;
const fails = new Map(); // key -> { n, until }

function current(key) {
  const f = fails.get(key);
  if (f && f.until <= Date.now()) { fails.delete(key); return null; }
  return f || null;
}

/** IP do proxy ngay phía trước ghi vào (phần tử cuối); phần đầu do trình duyệt tự khai nên không tin được. */
export function clientIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",").pop().trim();
  return fwd || (req.socket && req.socket.remoteAddress) || "";
}

export const isBlocked = key => (current(key)?.n || 0) >= MAX_FAILS;

export function recordFail(key) {
  const f = current(key);
  if (f) { f.n++; return; }
  if (fails.size >= MAX_KEYS) for (const k of [...fails.keys()]) current(k); // dọn mục hết hạn
  if (fails.size >= MAX_KEYS) fails.delete(fails.keys().next().value);
  fails.set(key, { n: 1, until: Date.now() + WINDOW_MS });
}

export const clearFails = key => fails.delete(key);
