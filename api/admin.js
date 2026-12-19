import { route, HttpError } from "../lib/http.js";
import { logAudit, listAudit } from "../lib/services/audit.js";
import { repo } from "../lib/repo/index.js";
import {
  toClientAccount, createAccountAsAdmin, updateAccountAsAdmin, resetAnyPassword,
} from "../lib/services/accounts.js";

// GET  /api/admin?what=audit            → nhật ký hoạt động (admin)
// POST /api/admin { action, ... }       → create | update | delete | resetPassword (tài khoản, admin)
export default route({
  async GET(ctx) {
    await ctx.requireAdmin();
    return { audit: await listAudit(Math.min(Number(ctx.query.limit) || 300, 1000)) };
  },

  async POST(ctx) {
    const admin = await ctx.requireAdmin();
    const b = ctx.body || {};
    switch (b.action) {
      case "create": {
        const { account, password } = await createAccountAsAdmin(b);
        await logAudit(admin, "create_account", `Tạo tài khoản ${account.email} (${account.role})`, { id: account.id });
        return { status: 201, body: { account: toClientAccount(account), password } };
      }
      case "update": {
        const acc = await updateAccountAsAdmin(admin, b.id, b);
        await logAudit(admin, "update_account", `Sửa tài khoản ${acc.email} (vai trò: ${acc.role})`, { id: acc.id });
        return { account: toClientAccount(acc) };
      }
      case "resetPassword": {
        const acc = await resetAnyPassword(b.id, b.password);
        await logAudit(admin, "reset_password", `Đặt lại mật khẩu cho ${acc.email}`, { id: acc.id });
        return { ok: true };
      }
      case "delete": {
        const acc = await repo.accounts.findById(String(b.id));
        if (!acc) throw new HttpError(404, "Không tìm thấy tài khoản.");
        if (acc.id === admin.id) throw new HttpError(400, "Không thể xoá chính mình.");
        await repo.accounts.remove(acc.id);
        await logAudit(admin, "delete_account", `Xoá tài khoản ${acc.email} (${acc.role})`, { id: acc.id });
        return { ok: true };
      }
      default:
        throw new HttpError(400, "Thao tác không hợp lệ.");
    }
  },
});
