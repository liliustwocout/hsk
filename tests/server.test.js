// Server chạy trên VPS (scripts/app-server.js, scripts/server.js): file tĩnh, API, chặn lỗi đầu vào.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

process.env.DATA_BACKEND = "memory";
process.env.JWT_SECRET = "x".repeat(40);
const { createApp } = await import("../scripts/app-server.js");
const { repo } = await import("../lib/repo/index.js");

let server, port;
before(async () => {
  server = createApp();
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  port = server.address().port;
});
after(() => server.close());

// Dùng http.request thay cho fetch: fetch tự rút gọn "../" trước khi gửi.
const ask = (path, { method = "GET", headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = http.request({ host: "127.0.0.1", port, path, method, headers }, res => {
    let text = "";
    res.on("data", c => (text += c)).on("end", () => resolve({ status: res.statusCode, headers: res.headers, text }));
  });
  req.on("error", reject);
  req.end(body);
});

test("trả trang chủ kèm header bảo mật, lần sau trả 304", async () => {
  const r = await ask("/");
  assert.equal(r.status, 200);
  assert.match(r.headers["content-type"], /text\/html/);
  assert.equal(r.headers["x-content-type-options"], "nosniff");
  assert.equal(r.headers["x-frame-options"], "SAMEORIGIN");
  assert.equal(r.headers["cache-control"], "no-cache");
  const again = await ask("/", { headers: { "if-none-match": r.headers.etag } });
  assert.equal(again.status, 304);
  assert.equal(again.text, "");
});

test("HEAD không trả nội dung", async () => {
  const r = await ask("/", { method: "HEAD" });
  assert.equal(r.status, 200);
  assert.equal(r.text, "");
});

test("không đọc được file ngoài public/", async () => {
  for (const p of ["/../package.json", "/..%2fpackage.json", "/..%5cpackage.json", "/%2e%2e/.env.local", "/js/..%2f..%2flib/config.js", "/index.html%00.js"]) {
    const r = await ask(p);
    assert.ok([400, 404].includes(r.status), `${p} → ${r.status}`);
  }
  for (const p of ["/api/..%2flib/config", "/api/../lib/config", "/api/%2e%2e/lib/config"]) {
    const r = await ask(p);
    assert.equal(r.status, 404, p);
  }
});

test("đường dẫn trang không có đuôi file trả index.html, file thiếu vẫn 404", async () => {
  const home = await ask("/");
  for (const p of ["/bai-giang", "/bai-giang/les_abc", "/quan-tri/nhat-ky", "/lich"]) {
    const r = await ask(p);
    assert.equal(r.status, 200, p);
    assert.equal(r.text, home.text, p);
  }
  assert.equal((await ask("/js/khong-co.js")).status, 404);
  assert.equal((await ask("/api/khong-co")).status, 404);
});

test("địa chỉ sai cú pháp trả 400, server vẫn chạy", async () => {
  assert.equal((await ask("/%E0%A4%A")).status, 400);
  assert.equal((await ask("//")).status < 500, true);
  assert.equal((await ask("/")).status, 200);
});

test("API chạy qua cổng mạng; dữ liệu gửi quá lớn bị từ chối", async () => {
  const ok = await ask("/api/store");
  assert.equal(ok.status, 200);
  assert.equal(ok.headers["cache-control"], "no-store");
  assert.ok(JSON.parse(ok.text).courses.length >= 6);
  assert.equal((await ask("/api/khong-co")).status, 404);
  const big = await ask("/api/consult", { method: "POST", headers: { "content-type": "application/json" }, body: "x".repeat(6 * 1024 * 1024) });
  assert.equal(big.status, 413);
});

test("/api/health báo 200 khi đọc được dữ liệu, 503 khi cơ sở dữ liệu lỗi", async () => {
  const ok = await ask("/api/health");
  assert.equal(ok.status, 200);
  assert.equal(JSON.parse(ok.text).ok, true);
  assert.equal((await ask("/api/health", { method: "HEAD" })).status, 200);

  const real = repo.accounts.countByRole;
  repo.accounts.countByRole = async () => { throw new Error("mật khẩu db sai ở host abc"); };
  try {
    const bad = await ask("/api/health");
    assert.equal(bad.status, 503);
    assert.ok(!bad.text.includes("abc"), "không lộ chi tiết lỗi");
  } finally { repo.accounts.countByRole = real; }
});

test("bản chính thức không chịu khởi động khi thiếu cấu hình hoặc dùng bộ nhớ RAM", () => {
  const file = fileURLToPath(new URL("../scripts/server.js", import.meta.url));
  const run = env => spawnSync(process.execPath, [file], { env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PORT: "0", ...env }, encoding: "utf8", timeout: 10000 });
  const noKey = run({ DATA_BACKEND: "supabase" });
  assert.equal(noKey.status, 1);
  assert.match(noKey.stderr, /JWT_SECRET/);
  const ram = run({ DATA_BACKEND: "memory", JWT_SECRET: "x".repeat(40) });
  assert.equal(ram.status, 1);
  assert.match(ram.stderr, /SUPABASE_URL/);
});
