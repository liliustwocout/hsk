// Đẩy các biến môi trường từ .env.local lên Vercel (môi trường production).
// Giá trị đi thẳng từ file của bạn sang Vercel CLI, không in ra màn hình.
//   node scripts/push-vercel-env.js
import { spawnSync } from "node:child_process";
import { loadEnv } from "./load-env.js";

loadEnv();
const NAMES = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "JWT_SECRET", "TEACHER_REG_CODE"];
const OPTIONAL = { SEED_DEMO: "0", GEMINI_API_KEY: "" };

const missing = NAMES.filter(n => !process.env[n]);
if (missing.length) {
  console.error("Thiếu trong .env.local:", missing.join(", "));
  process.exit(1);
}

const entries = [...NAMES.map(n => [n, process.env[n]]), ...Object.entries(OPTIONAL).map(([n, d]) => [n, process.env[n] || d])]
  .filter(([n, v]) => NAMES.includes(n) || v !== "");

for (const [name, value] of entries) {
  const r = spawnSync("vercel", ["env", "add", name, "production", "--force"], { input: value, encoding: "utf8", shell: true });
  console.log(r.status === 0 ? "✓" : "✗", name, r.status === 0 ? "" : (r.stderr || r.stdout || "").trim().split("\n").pop());
}
