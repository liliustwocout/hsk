import { route } from "../../lib/http.js";

// GET /api/auth/me → { user } hoặc { user: null } khi chưa đăng nhập
export default route({
  async GET(ctx) {
    return { user: await ctx.user() };
  },
});
