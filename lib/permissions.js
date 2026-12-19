// Ma trận phân quyền – thuần hàm, không đụng DB, dễ test.
//
//   Giảng viên: đọc/ghi mọi bộ sưu tập (trừ dấu "đã học" của học sinh; giá khoá do admin giữ, xem services/rules.js).
//   Học sinh  : đọc nội dung của lớp mình (xem access.js) + dữ liệu CỦA MÌNH; chỉ ghi bài nộp, dấu "đã học",
//               kết quả thi, kết quả nghe chép, tiến độ studio và streak của chính mình.
//   Khách     : chỉ đọc bản công khai (xem readPublicStore).

export const COLLECTIONS = [
  "courses", "classes", "fees", "lessons", "hw", "submissions", "vocab", "exams", "examResults",
  "grammar", "shadow", "dictation", "dictationResults", "bank", "cal", "plans", "lessonProgress", "practiceResults",
];

export const STUDENT_SHARED = ["courses", "classes", "lessons", "hw", "vocab", "exams", "grammar", "shadow", "dictation", "cal"];
export const TEACHER_ONLY = ["bank", "plans"];
/** Chỉ học sinh tự ghi; giảng viên xem nhưng không sửa hộ. */
export const STUDENT_ONLY = ["lessonProgress", "practiceResults"];

export const isAdmin = u => Boolean(u) && u.role === "admin";
/** Giảng viên hoặc admin. */
export const isStaff = u => Boolean(u) && (u.role === "teacher" || u.role === "admin");

/** Bộ sưu tập thuộc về từng học sinh → trường chứa id chủ sở hữu. */
export const OWNER_FIELD = { fees: "studentId", submissions: "studentId", examResults: "userId", dictationResults: "userId", lessonProgress: "userId", practiceResults: "userId" };
export const STUDENT_WRITABLE = ["submissions", "examResults", "dictationResults", "lessonProgress", "practiceResults"];

export const isCollection = c => COLLECTIONS.includes(c);

export function ownerOf(collection, item) {
  const f = OWNER_FIELD[collection];
  if (!f) return null;
  const v = item && item[f];
  return v ? String(v) : null;
}

/** @returns {string|null} lý do từ chối, hoặc null nếu được phép */
export function denyWrite(user, collection, item) {
  if (!user) return "Chưa đăng nhập.";
  if (!isCollection(collection)) return "Bộ sưu tập không tồn tại.";
  if (isStaff(user)) return STUDENT_ONLY.includes(collection) ? "Tiến độ học do học sinh tự đánh dấu." : null;
  if (!STUDENT_WRITABLE.includes(collection)) return "Học sinh không được sửa mục này.";
  if (ownerOf(collection, item) !== user.id) return "Chỉ được ghi dữ liệu của chính mình.";
  return null;
}

export function denyDelete(user, collection) {
  if (!user) return "Chưa đăng nhập.";
  if (!isCollection(collection)) return "Bộ sưu tập không tồn tại.";
  if (!isStaff(user)) return "Học sinh không được xoá.";
  return STUDENT_ONLY.includes(collection) ? "Tiến độ học do học sinh tự đánh dấu." : null;
}

/** Khoá tiến độ studio có dạng `${userId}::${mode}::${lessonId}` – chỉ ghi khoá của mình. */
export const progressOwner = rawKey => String(rawKey).split("::")[0] || null;
export const canWriteProgress = (user, rawKey) => Boolean(user) && progressOwner(rawKey) === user.id;

/* ---------- Tài khoản ---------- */

const TEACHER_FIELDS = ["name", "hsk", "note", "classIds", "unlockedHsk", "streak", "lastDaily"];
const SELF_FIELDS = ["streak", "lastDaily"];

const validators = {
  name: v => typeof v === "string" && v.trim().length >= 1 && v.length <= 100,
  hsk: v => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 6,
  note: v => typeof v === "string" && v.length <= 500,
  classIds: v => Array.isArray(v) && v.length <= 50 && v.every(x => typeof x === "string" && x.length <= 120),
  unlockedHsk: v => Array.isArray(v) && v.length <= 6 && v.every(x => Number.isInteger(Number(x))),
  streak: v => Number.isFinite(Number(v)) && Number(v) >= 0,
  lastDaily: v => typeof v === "string" && v.length <= 10,
};

/**
 * Lọc patch tài khoản theo quyền. Không bao giờ cho đổi email/role/mật khẩu qua đường này.
 * @returns {{ patch: object, error: string|null }}
 */
export function accountPatchFor(actor, target, incoming) {
  const isSelf = actor.id === target.id;
  let allowed;
  if (actor.role === "admin") {
    allowed = TEACHER_FIELDS;
  } else if (actor.role === "teacher") {
    // GV sửa được học sinh; với GV khác chỉ sửa được chính mình.
    if (target.role === "teacher" && !isSelf) return { patch: {}, error: "Không được sửa tài khoản giảng viên khác." };
    allowed = TEACHER_FIELDS;
  } else if (isSelf) {
    allowed = SELF_FIELDS;
  } else {
    return { patch: {}, error: "Không được sửa tài khoản người khác." };
  }
  const patch = {};
  for (const f of allowed) {
    if (!(f in incoming)) continue;
    if (!validators[f](incoming[f])) return { patch: {}, error: `Giá trị "${f}" không hợp lệ.` };
    patch[f] = f === "hsk" || f === "streak" ? Number(incoming[f]) : f === "unlockedHsk" ? incoming[f].map(Number) : incoming[f];
  }
  return { patch, error: null };
}

export const canDeleteAccount = (actor, target) =>
  actor.id !== target.id && (actor.role === "admin" || (actor.role === "teacher" && target.role === "student"));
