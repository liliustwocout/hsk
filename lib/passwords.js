import bcrypt from "bcryptjs";
import { HttpError } from "./errors.js";

export const MIN_PASSWORD = 6;
export const MAX_PASSWORD = 72; // giới hạn của bcrypt

export function assertPasswordPolicy(pw) {
  const s = String(pw ?? "");
  if (s.length < MIN_PASSWORD) throw new HttpError(400, `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.`);
  if (s.length > MAX_PASSWORD) throw new HttpError(400, `Mật khẩu tối đa ${MAX_PASSWORD} ký tự.`);
  return s;
}

export const hashPassword = pw => bcrypt.hash(pw, 10);

// Hash giả để thời gian phản hồi khi email không tồn tại gần giống khi sai mật khẩu.
const DUMMY_HASH = bcrypt.hashSync("không-tồn-tại", 10);
export async function verifyPassword(pw, hash) {
  return bcrypt.compare(String(pw ?? ""), hash || DUMMY_HASH).then(ok => ok && Boolean(hash));
}
