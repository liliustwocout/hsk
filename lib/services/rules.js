// Luật nghiệp vụ khi ghi: kiểm tra liên kết (lớp, khoá, bài) và chuẩn hoá bản ghi trước khi lưu.
// Quyền "ai được ghi bộ nào" nằm ở permissions.js; ở đây là "nội dung có hợp lệ không".
import { repo } from "../repo/index.js";
import { isAdmin, isStaff } from "../permissions.js";
import { studentScope, canSee, courseIdOf } from "../access.js";
import { dayVN } from "../dates.js";
import { cleanPractice, gradePractice } from "../practice.js";

const PRICE_DEFAULTS = { fee: "Liên hệ", price: 0, discountPct: 0, discountEnds: "" };
const MAX_NOTE = 20000;
const blank = v => !String(v ?? "").trim();
const isObj = v => v && typeof v === "object" && !Array.isArray(v);

/** Bộ nhớ đệm cho một lần đồng bộ: mỗi bộ sưu tập chỉ đọc CSDL một lần. */
export function writeContext(user, upserts) {
  const cache = new Map();
  const load = (collection, ownerId) => {
    if (!cache.has(collection)) {
      cache.set(collection, repo.records.list({ collections: [collection], ownerId })
        .then(rows => new Map(rows.map(r => [r.id, { ...r.data, id: r.id }]))));
    }
    return cache.get(collection);
  };
  return {
    user,
    load,
    async hasClass(id) {
      const sent = Array.isArray(upserts.classes) ? upserts.classes : []; // lớp vừa tạo, gửi cùng lượt
      return Boolean(id) && ((await load("classes")).has(id) || sent.some(c => c && c.id === id));
    },
    scope: async () => studentScope(user, [...(await load("classes")).values()]),
  };
}

const RULES = {
  async courses(item, ctx) {
    if (blank(item.title)) return { error: "Khóa học cần có tên." };
    const hsk = Number(item.hsk);
    if (!Number.isInteger(hsk) || hsk < 1 || hsk > 6) return { error: "Cấp HSK phải từ 1 đến 6." };
    if (isAdmin(ctx.user)) return { data: item };
    // Giảng viên sửa nội dung khoá; giá và giảm giá giữ nguyên như quản trị viên đã đặt.
    const prev = (await ctx.load("courses")).get(String(item.id));
    const data = { ...item };
    for (const [k, def] of Object.entries(PRICE_DEFAULTS)) {
      if (!prev) data[k] = def;
      else if (k in prev) data[k] = prev[k];
      else delete data[k];
    }
    return { data };
  },

  classes(item) {
    if (blank(item.name)) return { error: "Lớp học cần có tên." };
    const p = item.progressPct;
    if (p != null && !(typeof p === "number" && p >= 0 && p <= 100)) return { error: "Tiến độ khóa phải từ 0 đến 100%." };
    return { data: item };
  },

  lessons(item) {
    if (blank(item.title)) return { error: "Bài giảng cần có tên." };
    if (item.practice == null) return { data: item };
    const r = cleanPractice(item.practice);
    return r.error ? { error: r.error } : { data: { ...item, practice: r.list } };
  },

  async hw(item, ctx) {
    if (blank(item.title)) return { error: "Bài tập cần có tên." };
    if (!(await ctx.hasClass(item.classId))) return { error: "Hãy chọn lớp để giao bài." };
    return { data: item };
  },

  async submissions(item, ctx) {
    if (isStaff(ctx.user)) return { data: item };
    const hw = (await ctx.load("hw")).get(String(item.hwId));
    if (!hw || !canSee("hw", hw, await ctx.scope())) return { error: "Bài tập này không thuộc lớp của bạn." };
    if (blank(item.note)) return { error: "Bài nộp đang trống." };
    if (String(item.note).length > MAX_NOTE) return { error: "Bài nộp quá dài." };
    const mine = await ctx.load("submissions", ctx.user.id);
    const id = String(item.id);
    if ([...mine.values()].some(s => s.hwId === hw.id && s.id !== id)) return { error: "Bạn đã nộp bài này, hãy cập nhật bài cũ." };
    const now = Date.now(), day = dayVN(now);
    const data = {
      id, hwId: hw.id, studentId: ctx.user.id, studentName: ctx.user.name, note: String(item.note).trim(),
      submittedAt: day, submittedTs: now, late: Boolean(hw.due) && day > hw.due, createdAt: mine.get(id)?.createdAt ?? now,
    };
    mine.set(id, data);
    return { data };
  },

  /** Học sinh nộp bài luyện: máy chủ tự chấm lại, điểm gửi kèm không được tin. */
  async practiceResults(item, ctx) {
    const lesson = (await ctx.load("lessons")).get(String(item.lessonId));
    if (!lesson || !canSee("lessons", lesson, await ctx.scope()) || !Array.isArray(lesson.practice) || !lesson.practice.length) {
      return { error: "Bài luyện này không thuộc lớp của bạn." };
    }
    if (item.id !== `${ctx.user.id}::${lesson.id}`) return { error: "Mã kết quả không hợp lệ." };
    if (!Array.isArray(item.answers) || item.answers.length > lesson.practice.length) return { error: "Bài làm không hợp lệ." };
    const answers = item.answers.map(v => (Number.isInteger(v) ? v : typeof v === "string" ? v.slice(0, 300) : null));
    const g = gradePractice(lesson.practice, answers);
    const prev = (await ctx.load("practiceResults", ctx.user.id)).get(item.id);
    const now = Date.now();
    const data = {
      id: item.id, userId: ctx.user.id, lessonId: lesson.id, answers,
      correct: g.correct, total: g.total, score: g.score,
      attempts: (prev?.attempts || 0) + 1, best: Math.max(prev?.best || 0, g.score), at: now, createdAt: prev?.createdAt ?? now,
    };
    return { data };
  },

  async lessonProgress(item, ctx) {
    const lesson = (await ctx.load("lessons")).get(String(item.lessonId));
    if (!lesson || !canSee("lessons", lesson, await ctx.scope())) return { error: "Bài học này không thuộc lớp của bạn." };
    if (item.id !== `${ctx.user.id}::${lesson.id}`) return { error: "Mã tiến độ không hợp lệ." };
    const done = Boolean(item.done);
    return { data: { id: item.id, userId: ctx.user.id, lessonId: lesson.id, done, doneAt: done ? Date.now() : null } };
  },
};

/** @returns {Promise<{ data?: object, error?: string }>} bản ghi đã chuẩn hoá, hoặc lý do từ chối */
export async function prepareItem(collection, item, ctx) {
  const rule = RULES[collection];
  return rule ? rule(item, ctx) : { data: item };
}

/** @returns {Promise<string|null>} lý do không cho xoá */
export async function denyDeleteReason(collection, id) {
  if (collection !== "courses") return null;
  const rows = await repo.records.list({ collections: ["classes", "lessons"] });
  const used = c => rows.filter(r => r.collection === c && courseIdOf(r.data) === id).length;
  const classes = used("classes"), lessons = used("lessons");
  return classes || lessons ? `Khóa học còn ${classes} lớp và ${lessons} bài giảng, hãy chuyển hoặc xóa trước.` : null;
}
