import { route } from "../../lib/http.js";
import { logAudit } from "../../lib/services/audit.js";
import { createStudent, toClientAccount } from "../../lib/services/accounts.js";

// POST /api/students  { name, email, password?, hsk, classIds?, note? }  (chỉ giảng viên)
// Để trống password → server tự sinh; mật khẩu gốc chỉ trả về đúng một lần này.
export default route({
  async POST(ctx) {
    const actor = await ctx.requireTeacher();
    const { account, password } = await createStudent(ctx.body);
    await logAudit(actor, "create_account", `Tạo học sinh ${account.email}`, { id: account.id });
    return { status: 201, body: { student: toClientAccount(account), password } };
  },
});
