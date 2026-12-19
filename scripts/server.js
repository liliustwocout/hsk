// Server chạy thật trên VPS, đứng sau Caddy. Biến môi trường do systemd nạp (xem deploy/).
import { createApp } from "./app-server.js";
import { assertConfig } from "../lib/config.js";

process.env.NODE_ENV = "production"; // cookie đăng nhập chỉ đi qua HTTPS

try {
  const c = assertConfig();
  if (c.backend !== "supabase") throw new Error("Bản chạy thật phải có SUPABASE_URL. Bộ nhớ RAM sẽ mất hết dữ liệu khi khởi động lại.");
} catch (err) {
  console.error("[server] Không khởi động:", err.message);
  process.exit(1);
}

const PORT = Number(process.env.PORT || 3000);
const server = createApp();
server.listen(PORT, "127.0.0.1", () => console.log(`[server] đang chạy ở 127.0.0.1:${PORT}`));
server.on("error", err => { console.error("[server]", err.message); process.exit(1); });

// systemctl restart: trả lời xong các yêu cầu đang chạy rồi mới thoát.
for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 10000).unref();
  });
}
