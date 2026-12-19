import { route } from "../../lib/http.js";
import { logAudit } from "../../lib/services/audit.js";
import { resetStudentPassword, toClientAccount } from "../../lib/services/accounts.js";

// POST /api/students/password  { studentId, password }  (chỉ giảng viên)
export default route({
  async POST(ctx) {
    const actor = await ctx.requireTeacher();
    const acc = await resetStudentPassword(ctx.body.studentId, ctx.body.password);
    await logAudit(actor, "reset_password", `Đặt lại mật khẩu cho ${acc.email}`, { id: acc.id });
    return { student: toClientAccount(acc) };
  },
});
