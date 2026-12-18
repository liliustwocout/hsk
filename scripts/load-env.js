// Nạp .env (nếu có) vào process.env — chỉ dùng cho script dev/seed, Vercel tự cấp env khi chạy thật.
import fs from "node:fs";

export function loadEnv(files = [".env.local", ".env"]) {
  for (const f of [].concat(files)) loadEnvFile(f);
}

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m || line.trim().startsWith("#")) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
