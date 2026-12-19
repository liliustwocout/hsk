import { route } from "../../lib/http.js";
import { issueSession } from "../../lib/session.js";
import { logAudit } from "../../lib/services/audit.js";
import { register, toClientAccount } from "../../lib/services/accounts.js";

// POST /api/auth/register  { name, email, password, role, hsk?, teacherCode? }
export default route({
  async POST({ res, body }) {
    const acc = await register(body);
    await issueSession(res, acc);
    await logAudit({ id: acc.id, role: acc.role, name: acc.data.name, email: acc.email }, "register", `Đăng ký tài khoản mới (${acc.role})`);
    return { status: 201, body: { user: toClientAccount(acc) } };
  },
});
