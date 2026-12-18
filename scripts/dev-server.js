// Server dev rất nhỏ: phục vụ public/ và gắn các hàm trong api/ y như Vercel.
//   npm run dev            → http://localhost:3000
// Không có SUPABASE_URL thì tự dùng backend RAM (mất dữ liệu khi tắt).
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { loadEnv } from "./load-env.js";

loadEnv();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
  console.warn("[dev] JWT_SECRET chưa đặt → dùng khoá ngẫu nhiên cho lần chạy này (đăng nhập mất khi restart).");
}
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
};

function findApiFile(pathname) {
  const rel = pathname.replace(/^\/api\/?/, "").replace(/\/+$/, "");
  for (const f of [path.join(root, "api", rel + ".js"), path.join(root, "api", rel, "index.js")]) {
    if (rel && fs.existsSync(f) && f.startsWith(path.join(root, "api"))) return f;
  }
  return null;
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return undefined;
  try { return JSON.parse(raw); } catch { return raw; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith("/api/")) {
      const file = findApiFile(url.pathname);
      if (!file) { res.statusCode = 404; res.setHeader("Content-Type", "application/json"); return res.end('{"error":"Not found"}'); }
      req.body = await readBody(req);
      req.query = Object.fromEntries(url.searchParams);
      const mod = await import(pathToFileURL(file).href);
      return await mod.default(req, res);
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel === "/") rel = "/index.html";
    const file = path.join(root, "public", rel);
    if (!file.startsWith(path.join(root, "public")) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.statusCode = 404; return res.end("Not found");
    }
    res.setHeader("Content-Type", MIME[path.extname(file)] || "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(file).pipe(res);
  } catch (err) {
    console.error(err);
    res.statusCode = 500; res.end("Server error");
  }
});

server.listen(PORT, () => console.log(`[dev] http://localhost:${PORT}  (backend: ${process.env.SUPABASE_URL ? "supabase" : "memory"})`));
