/* Tính toán thuần cho khóa học, video và tiến độ: không đụng giao diện, có test ở tests/learning.test.js. */

/* ---------- Link video ---------- */

function isDirectVideoUrl(url) {
  if (!url) return false;
  const s = String(url).trim();
  return /^https?:\/\/.+\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(s) || /^blob:/i.test(s);
}

/** Link file Google Drive → địa chỉ nhúng được; thư mục hoặc link khác → "". */
function driveEmbedUrl(link) {
  let s = String(link || "").trim();
  if (/^drive\.google\.com\//i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch (_) { return ""; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "";
  if (u.hostname !== "drive.google.com") return "";
  const m = u.pathname.match(/^\/file\/(?:u\/\d+\/)?d\/([\w-]{10,})/);
  const id = m ? m[1] : /^\/(?:open|uc)$/.test(u.pathname) ? u.searchParams.get("id") : "";
  if (!id || !/^[\w-]{10,}$/.test(id)) return "";
  const key = u.searchParams.get("resourcekey");
  return `https://drive.google.com/file/d/${id}/preview` + (key ? `?resourcekey=${encodeURIComponent(key)}` : "");
}

/** "youtube" | "drive" | "direct" | "" (không phát được trong trang). */
function videoKind(link) {
  if (extractYtId(link)) return "youtube";
  if (driveEmbedUrl(link)) return "drive";
  return isDirectVideoUrl(link) ? "direct" : "";
}

/* ---------- Khóa học, lớp, bài giảng ---------- */

/** Bản ghi cũ chưa có courseId → suy ra từ cấp HSK. Phải khớp với lib/access.js ở máy chủ. */
function courseIdOf(item) {
  return item.courseId || "course_hsk" + (Number(item.hsk) || 1);
}

/** Lớp học bài này: bài riêng của lớp, hoặc bài chung của khóa mà lớp đang theo. */
function lessonInClass(lesson, cls) {
  return lesson.classId ? lesson.classId === cls.id : courseIdOf(lesson) === courseIdOf(cls);
}

const hwInClass = (hw, cls) => !hw.classId || hw.classId === cls.id;

function sortLessons(list) {
  const ord = l => (Number.isFinite(Number(l.order)) && l.order !== "" && l.order != null ? Number(l.order) : Infinity);
  return [...list].sort((a, b) => {
    const x = ord(a), y = ord(b);
    return x === y ? String(a.title || "").localeCompare(String(b.title || ""), "vi", { numeric: true }) : x - y;
  });
}

/* ---------- Tiến độ ---------- */

/** Tiến độ của một học sinh trong một lớp. data = { lessons, hw, lessonProgress, submissions }. % tính theo bài giảng. */
function studentProgress(data, studentId, cls) {
  const lessons = sortLessons(data.lessons.filter(l => lessonInClass(l, cls)));
  const hws = data.hw.filter(h => hwInClass(h, cls));
  const done = new Set(data.lessonProgress.filter(p => p.userId === studentId && p.done).map(p => p.lessonId));
  const sent = new Map(data.submissions.filter(s => s.studentId === studentId).map(s => [s.hwId, s]));
  const lessonsDone = lessons.filter(l => done.has(l.id)).length;
  return {
    lessons: lessons.map(l => ({ lesson: l, done: done.has(l.id) })),
    hws: hws.map(h => ({ hw: h, sub: sent.get(h.id) || null })),
    lessonsDone, lessonsTotal: lessons.length,
    hwDone: hws.filter(h => sent.has(h.id)).length, hwTotal: hws.length,
    pct: lessons.length ? Math.round((lessonsDone / lessons.length) * 100) : 0,
  };
}


/* ---------- Chấm bài luyện trong bài giảng (cùng cách chấm với máy chủ: lib/practice.js) ---------- */
const normAnswer = s => String(s ?? "").normalize("NFC").toLowerCase().replace(/[\s.,;:!?'"“”‘’，。！？、；：()（）\-]/g, "");

function gradePractice(practice, answers) {
  const marks = practice.map((x, i) => (x.t === "choice"
    ? answers[i] === x.ans
    : typeof answers[i] === "string" && normAnswer(answers[i]) !== "" && x.ans.some(a => normAnswer(a) === normAnswer(answers[i]))));
  const correct = marks.filter(Boolean).length, total = practice.length;
  return { marks, correct, total, score: total ? Math.round((correct / total) * 100) : 0 };
}
