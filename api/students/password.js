import { route } from "../../lib/http.js";
import { resetStudentPassword, toClientAccount } from "../../lib/services/accounts.js";

// POST /api/students/password  { studentId, password }  (chỉ giảng viên)
export default route({
  async POST(ctx) {
    await ctx.requireTeacher();
    const acc = await resetStudentPassword(ctx.body.studentId, ctx.body.password);
    return { student: toClientAccount(acc) };
  },
});
