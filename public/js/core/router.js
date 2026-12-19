/* Địa chỉ riêng cho từng trang (không dùng dấu #). Mỗi trang trong ứng dụng có một đường dẫn,
   ví dụ /bai-giang, /bai-giang/<mã bài>. Máy chủ trả index.html cho các đường dẫn này. */
const ROUTES = {
  home: "", classes: "lop-hoc", lessons: "bai-giang", hw: "bai-tap", prog: "tien-do", cal: "lich",
  students: "hoc-sinh", fees: "hoc-phi", account: "tai-khoan", admCourses: "khoa-hoc",
  admAccounts: "quan-tri/tai-khoan", admLog: "quan-tri/nhat-ky",
  exams: "de-thi", flashcard: "flashcard", daily: "thu-thach", shadow: "shadowing", dictation: "nghe-chep",
  grammar: "ngu-phap", write: "tap-viet", ai: "tro-ly-ai", plan: "giao-an", bank: "ngan-hang-de",
};
const SITE_TITLE = document.title;

function pathForTab(k) {
  if (k === "lesson" && window._lessonId) return "/bai-giang/" + encodeURIComponent(window._lessonId);
  const slug = ROUTES[k === "lesson" ? "lessons" : k];
  return "/" + (slug === undefined ? "" : slug);
}

function tabFromPath(pathname) {
  const p = String(pathname || "").replace(/^\/+|\/+$/g, "");
  const m = p.match(/^bai-giang\/(.+)$/);
  if (m) { try { return { tab: "lesson", lessonId: decodeURIComponent(m[1]) }; } catch (_) { return { tab: "lessons" }; } }
  const tab = Object.keys(ROUTES).find(k => ROUTES[k] === p);
  return { tab: tab || "home" };
}

/** Trang này người dùng hiện tại có được mở không (theo menu của vai trò và tính năng đang bật). */
function tabAllowed(k) {
  return k === "lesson" || k === "account" || getMenu().some(it => it.k === k);
}

/** Đọc đường dẫn hiện tại để biết cần mở trang nào; trang không hợp lệ thì về trang chủ. */
function resolveRoute() {
  const r = tabFromPath(location.pathname);
  if (r.lessonId) window._lessonId = r.lessonId;
  return tabAllowed(r.tab) && tabOn(r.tab) ? r.tab : "home";
}

function syncUrl(replace) {
  const url = pathForTab(curTab);
  if (location.pathname !== url) history[replace ? "replaceState" : "pushState"](null, "", url);
  const item = getMenu().find(it => it.k === navTab());
  document.title = (curTab === "home" || !item ? "" : item.label + " · ") + "stralightvn";
}

function resetToLandingUrl() {
  if (location.pathname !== "/") history.replaceState(null, "", "/");
  document.title = SITE_TITLE;
}

window.addEventListener("popstate", () => {
  if (typeof currentUser === "undefined" || !currentUser) return;
  goTab(resolveRoute(), { noPush: true });
});

/* Liên kết neo (#...) chỉ cuộn tới mục, không đổi địa chỉ trang. */
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute("href").slice(1);
  const el = id && document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  else if (!id) window.scrollTo({ top: 0, behavior: "smooth" });
});
