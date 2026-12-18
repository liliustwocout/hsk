// Gieo dữ liệu mẫu vào Supabase ngay (không cần đợi có người mở web).  npm run seed
import { loadEnv } from "./load-env.js";
loadEnv();
const { assertConfig } = await import("../lib/config.js");
const { ensureSeeded } = await import("../lib/services/seed.js");
assertConfig();
await ensureSeeded();
console.log("Seed xong (bỏ qua nếu đã có dữ liệu).");
