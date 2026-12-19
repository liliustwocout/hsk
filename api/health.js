// Dịch vụ theo dõi gọi địa chỉ này: 200 = web và cơ sở dữ liệu đều chạy, 503 = cơ sở dữ liệu lỗi.
import { route, HttpError } from "../lib/http.js";
import { repo } from "../lib/repo/index.js";

async function check() {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("quá 8 giây")), 8000); });
  try {
    await Promise.race([repo.accounts.countByRole("admin"), late]);
    return { ok: true };
  } catch (err) {
    console.error("[health]", err.message);
    throw new HttpError(503, "Cơ sở dữ liệu không phản hồi.");
  } finally { clearTimeout(timer); }
}

export default route({ GET: check, HEAD: check });
