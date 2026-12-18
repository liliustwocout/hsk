import { route } from "../../lib/http.js";
import { createStudent, toClientAccount } from "../../lib/services/accounts.js";

// POST /api/students  { name, email, password?, hsk, classIds?, note? }  (chỉ giảng viên)
// Để trống password → server tự sinh; mật khẩu gốc chỉ trả về đúng một lần này.
export default route({
  async POST(ctx) {
    await ctx.requireTeacher();
    const { account, password } = await createStudent(ctx.body);
    return { status: 201, body: { student: toClientAccount(account), password } };
  },
});
