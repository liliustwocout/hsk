import { route } from "../../lib/http.js";
import { issueSession } from "../../lib/session.js";
import { login, toClientAccount } from "../../lib/services/accounts.js";

// POST /api/auth/login  { email, password }
export default route({
  async POST({ res, body }) {
    const acc = await login(body);
    await issueSession(res, acc);
    return { user: toClientAccount(acc) };
  },
});
