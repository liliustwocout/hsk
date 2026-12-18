import { route } from "../../lib/http.js";
import { clearSession } from "../../lib/session.js";

// POST /api/auth/logout
export default route({
  async POST({ res }) {
    clearSession(res);
    return { ok: true };
  },
});
