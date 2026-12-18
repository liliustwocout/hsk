// Nghiệp vụ tài khoản: đăng ký, đăng nhập, học sinh do giảng viên tạo, đặt lại mật khẩu.
import crypto from "node:crypto";
import { HttpError } from "../errors.js";
import { config } from "../config.js";
import { repo } from "../repo/index.js";
import { assertPasswordPolicy, hashPassword, verifyPassword } from "../passwords.js";

export const normEmail = e => String(e ?? "").trim().toLowerCase();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Dạng gửi cho FE: gộp data + id/email/role, tuyệt đối không có passHash. */
export function toClientAccount(acc) {
  return { ...acc.data, id: acc.id, email: acc.email, role: acc.role };
}

const newId = () => "acc_" + crypto.randomBytes(8).toString("hex");

function cleanName(name) {
  const n = String(name ?? "").trim();
  if (!n) throw new HttpError(400, "Vui lòng nhập họ tên.");
  if (n.length > 100) throw new HttpError(400, "Họ tên quá dài.");
  return n;
}

function cleanEmail(email) {
  const e = normEmail(email);
  if (!EMAIL_RE.test(e) || e.length > 200) throw new HttpError(400, "Email không hợp lệ.");
  return e;
}

function cleanHsk(v) {
  const n = Number(v || 1);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : 1;
}

async function insertAccount(acc) {
  try {
    await repo.accounts.insert(acc);
  } catch (err) {
    if (err.code === "DUPLICATE") throw new HttpError(409, "Email này đã được đăng ký.", "email_taken");
    throw err;
  }
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export async function register({ name, email, password, role, hsk, teacherCode }) {
  const isTeacher = role === "teacher";
  if (isTeacher) {
    const expected = config().teacherRegCode;
    if (!expected) throw new HttpError(403, "Đăng ký giảng viên đang tắt. Hãy liên hệ quản trị.", "teacher_reg_disabled");
    if (!safeEqual(String(teacherCode ?? "").trim(), expected)) throw new HttpError(403, "Mã xác thực Giảng viên không đúng.", "bad_teacher_code");
  }
  const acc = {
    id: newId(),
    email: cleanEmail(email),
    role: isTeacher ? "teacher" : "student",
    passHash: await hashPassword(assertPasswordPolicy(password)),
    createdAt: Date.now(),
    data: {
      name: cleanName(name),
      hsk: isTeacher ? 6 : cleanHsk(hsk),
      classIds: [],
      unlockedHsk: [],
      note: isTeacher ? "Giảng viên" : "Học sinh mới",
      streak: 0,
      lastDaily: "",
      createdAt: Date.now(),
    },
  };
  await insertAccount(acc);
  return acc;
}

export async function login({ email, password }) {
  const acc = await repo.accounts.findByEmail(normEmail(email));
  const ok = await verifyPassword(password, acc && acc.passHash);
  if (!acc || !ok) throw new HttpError(401, "Email hoặc mật khẩu không đúng.", "bad_credentials");
  return acc;
}

export function generateTempPassword(len = 8) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (const b of crypto.randomBytes(len)) out += chars[b % chars.length];
  return out;
}

/** Giảng viên tạo học sinh. Để trống mật khẩu → tự sinh và trả về để giảng viên gửi cho học sinh. */
export async function createStudent({ name, email, password, hsk, classIds, note }) {
  const plain = password ? assertPasswordPolicy(password) : generateTempPassword(8);
  const acc = {
    id: newId(),
    email: cleanEmail(email),
    role: "student",
    passHash: await hashPassword(plain),
    createdAt: Date.now(),
    data: {
      name: cleanName(name),
      hsk: cleanHsk(hsk),
      classIds: Array.isArray(classIds) ? classIds.filter(x => typeof x === "string").slice(0, 50) : [],
      unlockedHsk: [],
      note: String(note ?? "").slice(0, 500),
      streak: 0,
      lastDaily: "",
      createdAt: Date.now(),
    },
  };
  await insertAccount(acc);
  return { account: acc, password: plain };
}

export async function resetStudentPassword(studentId, password) {
  const acc = await repo.accounts.findById(String(studentId));
  if (!acc || acc.role !== "student") throw new HttpError(404, "Không tìm thấy học sinh.");
  await repo.accounts.updatePassHash(acc.id, await hashPassword(assertPasswordPolicy(password)));
  return acc;
}
