// Phiên đăng nhập: JWT ký HS256 đặt trong cookie HttpOnly. FE không chạm được vào token.
import { SignJWT, jwtVerify } from "jose";
import { config } from "./config.js";
import { repo } from "./repo/index.js";
import { toClientAccount } from "./services/accounts.js";

const COOKIE = "sl_session";

const secretKey = () => new TextEncoder().encode(config().jwtSecret);

function parseCookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export async function issueSession(res, account) {
  const c = config();
  const maxAge = c.sessionDays * 24 * 3600;
  const token = await new SignJWT({ role: account.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(account.id)
    .setIssuedAt()
    .setExpirationTime(`${c.sessionDays}d`)
    .sign(secretKey());
  const attrs = [`${COOKIE}=${token}`, "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAge}`];
  if (c.isProd) attrs.push("Secure");
  res.setHeader("Set-Cookie", attrs.join("; "));
}

export function clearSession(res) {
  const attrs = [`${COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (config().isProd) attrs.push("Secure");
  res.setHeader("Set-Cookie", attrs.join("; "));
}

export async function readSession(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.sub ? { id: String(payload.sub) } : null;
  } catch {
    return null;
  }
}

/** Luôn đọc lại tài khoản từ DB: đổi vai trò / xoá tài khoản có hiệu lực ngay. */
export async function loadSessionUser(session) {
  const acc = await repo.accounts.findById(session.id);
  return acc ? toClientAccount(acc) : null;
}
