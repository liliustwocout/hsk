import { route } from "../../lib/http.js";
import { issueSession } from "../../lib/session.js";
import { logAudit } from "../../lib/services/audit.js";
import { login, normEmail, toClientAccount } from "../../lib/services/accounts.js";
import { HttpError } from "../../lib/errors.js";
import { clientIp, isBlocked, recordFail, clearFails } from "../../lib/rate-limit.js";

// POST /api/auth/login  { email, password }
export default route({
  async POST({ req, res, body }) {
    const key = `${normEmail(body.email)}|${clientIp(req)}`;
    if (isBlocked(key)) throw new HttpError(429, "Đăng nhập sai quá nhiều lần. Hãy thử lại sau 15 phút hoặc nhờ giảng viên đặt lại mật khẩu.", "too_many_attempts");
    let acc;
    try { acc = await login(body); }
    catch (err) { if (err.code === "bad_credentials") recordFail(key); throw err; }
    clearFails(key);
    await issueSession(res, acc);
    await logAudit({ id: acc.id, role: acc.role, name: acc.data.name, email: acc.email }, "login", "Đăng nhập");
    return { user: toClientAccount(acc) };
  },
});
