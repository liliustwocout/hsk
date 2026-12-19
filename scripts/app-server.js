// Server HTTP dùng chung cho máy dev (dev-server.js) và VPS (server.js):
// phục vụ public/ và gắn các hàm trong api/ y như Vercel.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const API = path.join(ROOT, "api");
const MAX_BODY = 5 * 1024 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
};

// Giữ giống "headers" trong vercel.json.
const HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

const isFile = f => { try { return fs.statSync(f).isFile(); } catch { return false; } };
const inside = (dir, file) => file.startsWith(dir + path.sep);

function fail(res, status, message) {
  if (res.headersSent) { res.destroy(); return; }
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify({ error: message }));
}

function findApiFile(pathname) {
  const rel = pathname.slice("/api/".length).replace(/\/+$/, "");
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/i.test(rel)) return null;
  return [path.join(API, rel + ".js"), path.join(API, rel, "index.js")].find(isFile) || null;
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size <= MAX_BODY) chunks.push(c); // quá giới hạn thì đọc bỏ, để còn trả lời được 413
    else chunks.length = 0;
    if (size > MAX_BODY * 4) { req.destroy(); break; }
  }
  if (size > MAX_BODY) return { tooBig: true };
  return { text: Buffer.concat(chunks).toString("utf8") };
}

function sendStatic(req, res, pathname, noStore) {
  if (req.method !== "GET" && req.method !== "HEAD") return fail(res, 405, "Phương thức không được hỗ trợ.");
  let file = path.resolve(PUBLIC, "." + (pathname === "/" ? "/index.html" : pathname));
  // Đường dẫn trang (không có đuôi file, vd /bai-giang) trả index.html để trình duyệt tự chọn trang.
  if (!pathname.includes("\0") && !path.extname(pathname) && !isFile(file)) file = path.join(PUBLIC, "index.html");
  if (pathname.includes("\0") || !inside(PUBLIC, file) || !isFile(file)) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("Không tìm thấy trang.");
  }
  const st = fs.statSync(file);
  const etag = `W/"${st.size.toString(36)}-${Math.trunc(st.mtimeMs).toString(36)}"`;
  res.setHeader("Content-Type", MIME[path.extname(file)] || "application/octet-stream");
  // no-cache: trình duyệt giữ bản sao nhưng luôn hỏi lại, nên cập nhật web là thấy ngay.
  res.setHeader("Cache-Control", noStore ? "no-store" : "no-cache");
  res.setHeader("ETag", etag);
  if (req.headers["if-none-match"] === etag) { res.statusCode = 304; return res.end(); }
  res.setHeader("Content-Length", st.size);
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).on("error", () => res.destroy()).pipe(res);
}

export function createApp({ noStore = false } = {}) {
  return http.createServer(async (req, res) => {
    for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
    try {
      const [rawPath, rawQuery = ""] = req.url.split(/\?(.*)/s);
      let pathname;
      try { pathname = decodeURIComponent(rawPath); } catch { return fail(res, 400, "Địa chỉ không hợp lệ."); }
      if (!pathname.startsWith("/api/")) return sendStatic(req, res, pathname, noStore);

      const file = findApiFile(pathname);
      if (!file) return fail(res, 404, "Không tìm thấy API này.");
      const body = await readBody(req);
      if (body.tooBig) return fail(res, 413, "Dữ liệu gửi lên quá lớn.");
      req.body = body.text || undefined; // handler tự đọc JSON và báo lỗi 400
      req.query = Object.fromEntries(new URLSearchParams(rawQuery));
      const mod = await import(pathToFileURL(file).href);
      await mod.default(req, res);
    } catch (err) {
      console.error("[server]", err);
      fail(res, 500, "Lỗi máy chủ.");
    }
  });
}
