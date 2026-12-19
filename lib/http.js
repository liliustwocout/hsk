// Khung chung cho mọi API route: chọn method, parse body, kiểm tra Origin, bắt lỗi, trả JSON.
import { HttpError } from "./errors.js";
import { assertConfig } from "./config.js";
import { readSession, loadSessionUser } from "./session.js";

export { HttpError };

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  const b = req.body;
  if (b == null || b === "") return {};
  if (typeof b === "string") {
    try { return JSON.parse(b); } catch { throw new HttpError(400, "Body không phải JSON hợp lệ."); }
  }
  return b;
}

function assertSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return; // cùng origin thường không gửi Origin cho GET; với POST fetch luôn có
  let host = "";
  try { host = new URL(origin).host; } catch { throw new HttpError(403, "Origin không hợp lệ."); }
  if (host !== req.headers.host) throw new HttpError(403, "Yêu cầu từ nguồn không được phép.");
}

/**
 * route({ GET: fn, POST: fn, ... })  — mỗi fn nhận ctx và trả về object JSON (hoặc { status, body }).
 * ctx: { req, res, body, query, user(), requireUser(), requireTeacher() }
 */
export function route(methods) {
  return async function handler(req, res) {
    try {
      assertConfig();
      const method = (req.method || "GET").toUpperCase();
      const fn = methods[method];
      if (!fn) {
        res.setHeader("Allow", Object.keys(methods).join(", "));
        throw new HttpError(405, "Phương thức không được hỗ trợ.");
      }
      if (method !== "GET" && method !== "HEAD") assertSameOrigin(req);

      let cachedUser;
      const ctx = {
        req,
        res,
        query: req.query || {},
        body: method === "GET" ? {} : parseBody(req),
        async user() {
          if (cachedUser === undefined) {
            const session = await readSession(req);
            cachedUser = session ? await loadSessionUser(session) : null;
          }
          return cachedUser;
        },
        async requireUser() {
          const u = await ctx.user();
          if (!u) throw new HttpError(401, "Bạn cần đăng nhập.", "unauthenticated");
          return u;
        },
        async requireTeacher() {
          const u = await ctx.requireUser();
          if (u.role !== "teacher" && u.role !== "admin") throw new HttpError(403, "Chỉ giảng viên mới thực hiện được.", "forbidden");
          return u;
        },
        async requireAdmin() {
          const u = await ctx.requireUser();
          if (u.role !== "admin") throw new HttpError(403, "Chỉ quản trị viên mới thực hiện được.", "forbidden");
          return u;
        },
      };

      const out = await fn(ctx);
      if (res.writableEnded) return;
      if (out && typeof out === "object" && "status" in out && "body" in out) sendJson(res, out.status, out.body);
      else sendJson(res, 200, out ?? { ok: true });
    } catch (err) {
      const status = err instanceof HttpError ? err.status : err.status || 500;
      if (status >= 500) console.error("[api]", err);
      sendJson(res, status, {
        error: status >= 500 && !(err instanceof HttpError) ? "Lỗi máy chủ." : err.message,
        code: err.code || undefined,
      });
    }
  };
}
