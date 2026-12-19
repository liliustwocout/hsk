// Học sinh được thấy gì. Hàm thuần, không đụng DB. Giảng viên và admin thấy hết nên không đi qua đây.

/** Bản ghi cũ chưa có courseId → suy ra từ cấp HSK (id khoá mặc định là course_hsk1..6). */
export const courseIdOf = item => item.courseId || `course_hsk${Number(item.hsk) || 1}`;

export const isTrialLesson = l => (typeof l.isTrial === "boolean" ? l.isTrial : Boolean(l.isPublic));

/** Phạm vi của một học sinh: các lớp đang học (còn tồn tại) và khoá của các lớp đó. */
export function studentScope(user, classes) {
  const ids = Array.isArray(user.classIds) ? user.classIds : [];
  const mine = classes.filter(c => ids.includes(c.id));
  return { classIds: new Set(mine.map(c => c.id)), courseIds: new Set(mine.map(courseIdOf)) };
}

/**
 * - Lớp: chỉ lớp của mình.  - Khoá: đang hiển thị, hoặc mình đang học.
 * - Mục gắn lớp: phải là lớp mình (lớp đã xoá thì không ai thấy).
 * - Bài giảng chung của khoá: mình học khoá đó. Bài học thử: ai cũng thấy.
 * - Bài tập cũ và thông báo chung ("tất cả lớp"): chỉ học sinh đã có lớp.
 */
export function canSee(collection, item, scope) {
  if (collection === "classes") return scope.classIds.has(item.id);
  if (collection === "courses") return item.published !== false || scope.courseIds.has(item.id);
  if (collection === "lessons" && isTrialLesson(item)) return true;
  if (item.classId) return scope.classIds.has(item.classId);
  if (collection === "lessons") return scope.courseIds.has(courseIdOf(item));
  if (collection === "hw" || collection === "cal") return scope.classIds.size > 0;
  return true;
}
