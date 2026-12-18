import { route } from "../../lib/http.js";
import { issueSession } from "../../lib/session.js";
import { register, toClientAccount } from "../../lib/services/accounts.js";

// POST /api/auth/register  { name, email, password, role, hsk?, teacherCode? }
export default route({
  async POST({ res, body }) {
    const acc = await register(body);
    await issueSession(res, acc);
    return { status: 201, body: { user: toClientAccount(acc) } };
  },
});
