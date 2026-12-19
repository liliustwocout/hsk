// Server cho máy dev:  npm run dev  → http://localhost:3000
// Không có SUPABASE_URL thì tự dùng backend RAM (mất dữ liệu khi tắt).
import crypto from "node:crypto";
import { loadEnv } from "./load-env.js";
import { createApp } from "./app-server.js";
import { config } from "../lib/config.js";

loadEnv();
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
  console.warn("[dev] JWT_SECRET chưa đặt → dùng khoá ngẫu nhiên cho lần chạy này (đăng nhập mất khi restart).");
}
const PORT = Number(process.env.PORT || 3000);
createApp({ noStore: true }).listen(PORT, () => console.log(`[dev] http://localhost:${PORT}  (backend: ${config().backend})`));
