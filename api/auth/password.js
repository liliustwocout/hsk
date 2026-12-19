import { route } from "../../lib/http.js";
import { logAudit } from "../../lib/services/audit.js";
import { changeOwnPassword } from "../../lib/services/accounts.js";

// POST /api/auth/password  { currentPassword, newPassword }  (người đang đăng nhập tự đổi mật khẩu)
export default route({
  async POST(ctx) {
    const user = await ctx.requireUser();
    await changeOwnPassword(user.id, ctx.body.currentPassword, ctx.body.newPassword);
    await logAudit(user, "change_password", "Tự đổi mật khẩu");
    return { ok: true };
  },
});
