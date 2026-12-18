import { route } from "../lib/http.js";
import { readStore, applySync } from "../lib/services/store.js";

export default route({
  // GET /api/store → toàn bộ dữ liệu mà người gọi được phép thấy (khách: bản công khai)
  async GET(ctx) {
    return readStore(await ctx.user());
  },

  // POST /api/store  { upserts, deletes, progress, settings } → { ok, rejected[] }
  async POST(ctx) {
    return applySync(await ctx.requireUser(), ctx.body);
  },
});
