/* Phân quyền menu & điều hướng */
/* ================= PHÂN QUYỀN MENU ================= */
/** Giảng viên hoặc admin: dùng chung bộ công cụ giảng dạy. */
function isTeacher() {
  return Boolean(currentUser) && (currentUser.role === "teacher" || currentUser.role === "admin");
}
function isAdmin() {
  return Boolean(currentUser) && currentUser.role === "admin";
}

const ROLE_LABEL = { admin: "Quản trị viên", teacher: "Giảng viên", student: "Học sinh" };

/** Màn hình thuộc một tính năng ngoài giai đoạn 1: chỉ mở được khi tính năng đó bật. */
const FEATURE_TABS = ["exams", "flashcard", "daily", "shadow", "dictation", "grammar", "write", "ai", "fees", "plan", "bank"];
const tabOn = k => !FEATURE_TABS.includes(k) || hasFeature(k);

function getMenu() {
  const menu = isTeacher() ? [
    { sec: "Quản trị lớp" },
    { k: "home", label: "Tổng quan" },
    { k: "admCourses", label: isAdmin() ? "Khóa học, giá và lộ trình" : "Khóa học HSK" },
    { k: "classes", label: "Lớp học & Xếp lớp" },
    { k: "students", label: "Học sinh" },
    { k: "fees", label: "Thu học phí" },
    { sec: "Giảng dạy" },
    { k: "lessons", label: "Bài giảng" },
    { k: "hw", label: "Giao bài tập" },
    { k: "prog", label: "Tiến độ học sinh" },
    { k: "cal", label: "Lịch & Thông báo" },
    { sec: "Biên soạn HSK 3.0" },
    { k: "exams", label: "Đề thi HSK 3.0" },
    { k: "flashcard", label: "Flashcard từ vựng" },
    { k: "shadow", label: "Shadowing YouTube" },
    { k: "dictation", label: "Nghe chép (Dictation)" },
    { k: "grammar", label: "Ngữ pháp" },
    { k: "write", label: "Từ điển & Tập viết" },
    { sec: "Trợ giảng & Giáo án" },
    { k: "ai", label: "Chấm bài & Trợ lý AI" },
    { k: "plan", label: "Soạn giáo án" },
    { k: "bank", label: "Ngân hàng đề" },
    ...(isAdmin() ? [
      { sec: "Quản trị hệ thống" },
      { k: "admAccounts", label: "Tài khoản và phân quyền" },
      { k: "admLog", label: "Nhật ký hoạt động" },
    ] : []),
  ] : [
    { sec: "Lớp học của tôi" },
    { k: "home", label: "Trang chủ" },
    { k: "classes", label: "Khóa học của tôi" },
    { k: "lessons", label: "Bài giảng" },
    { k: "hw", label: "Bài tập về nhà" },
    { k: "prog", label: "Tiến độ học" },
    { k: "cal", label: "Lịch học & Thông báo" },
    { k: "fees", label: "Học phí của tôi" },
    { sec: "Luyện tập" },
    { k: "exams", label: "Thi thử HSK 3.0" },
    { k: "flashcard", label: "Flashcard từ vựng" },
    { k: "daily", label: "Thử thách hằng ngày" },
    { k: "shadow", label: "Shadowing YouTube" },
    { k: "dictation", label: "Nghe chép (Dictation)" },
    { k: "grammar", label: "Ngữ pháp tiếng Trung" },
    { k: "write", label: "Từ điển & Tập viết" },
    { k: "ai", label: "Chấm bài & Trợ lý AI" },
  ];
  const on = menu.filter(it => it.sec || tabOn(it.k));
  return on.filter((it, i) => !it.sec || (on[i + 1] && !on[i + 1].sec)); // bỏ nhóm không còn mục nào
}

/** Trang bài học là trang con của "Bài giảng" nên menu vẫn sáng ở mục đó. */
const navTab = () => (curTab === "lesson" ? "lessons" : curTab);

/* Biểu tượng nét mảnh cho từng mục menu (viewBox 24). Mục không có biểu tượng dùng chấm tròn. */
const NAV_ICON = {
  home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  classes: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5",
  admCourses: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5",
  lessons: "M3 5h18v14H3zM10 9.5v5l4.5-2.5z",
  hw: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  prog: "M5 21V10M12 21V4M19 21v-7",
  cal: "M3 4h18v17H3zM3 9h18M8 2v4M16 2v4",
  students: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  admAccounts: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  admLog: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  fees: "M3 7h18v12H3zM3 11h18M7 15h3",
};
const navIcon = k => `<svg class="nav-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${NAV_ICON[k] || "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"}"/></svg>`;

function renderNav() {
  const items = getMenu();
  $("nav").innerHTML = items.map(it =>
    it.sec
      ? `<div class="nav-sec">${esc(it.sec)}</div>`
      : `<button type="button" data-k="${it.k}" class="${it.k === navTab() ? "on" : ""}"${it.k === navTab() ? ' aria-current="page"' : ""}>${navIcon(it.k)}<span>${it.label}</span></button>`
  ).join("");
  $("nav").querySelectorAll("button").forEach(b => {
    b.onclick = () => goTab(b.dataset.k);
  });
  renderBottomNav();
}

/* ---------- Điện thoại: thanh dưới giữ mục chính, mục phụ nằm trong bảng "Thêm" ---------- */
const NAV_SHORT = { home: "Trang chủ", classes: "Lớp học", lessons: "Bài giảng", hw: "Bài tập", prog: "Tiến độ" };
const primaryKeys = () => (isTeacher() ? ["home", "classes", "lessons", "hw"] : ["home", "lessons", "hw", "prog"]);

function renderBottomNav() {
  const bar = $("bottomNav");
  if (!bar) return;
  const items = getMenu().filter(it => !it.sec);
  const prim = primaryKeys().map(k => items.find(i => i.k === k)).filter(Boolean);
  const inPrim = prim.some(i => i.k === navTab());
  bar.innerHTML = prim.map(it =>
    `<button type="button" data-k="${it.k}" class="${it.k === navTab() ? "on" : ""}"${it.k === navTab() ? ' aria-current="page"' : ""}>${navIcon(it.k)}<span>${esc(NAV_SHORT[it.k] || it.label)}</span></button>`
  ).join("") +
    `<button type="button" id="moreBtn" class="${inPrim ? "" : "on"}" aria-haspopup="dialog"><svg class="nav-ic" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg><span>Thêm</span></button>`;
  bar.querySelectorAll("[data-k]").forEach(b => { b.onclick = () => goTab(b.dataset.k); });
  $("moreBtn").onclick = openMore;
}

function closeMore() { $("moreSheet").hidden = true; }

function openMore() {
  const prim = new Set(primaryKeys());
  let groups = [], cur = null;
  for (const it of getMenu()) {
    if (it.sec) { cur = { title: it.sec, items: [] }; groups.push(cur); }
    else if (cur && !prim.has(it.k)) cur.items.push(it);
  }
  groups = groups.filter(g => g.items.length);
  const u = currentUser || {};
  $("moreBox").innerHTML = `
    <div class="sheet-grip" aria-hidden="true"></div>
    <button type="button" class="more-user" id="moreUser"><span class="avatar">${esc(initialsOf(u.name))}</span><span><b>${esc(u.name || "")}</b><small>${esc(ROLE_LABEL[u.role] || "Học sinh")} · Thông tin cá nhân</small></span></button>
    ${groups.map(g => `<div class="more-sec">${esc(g.title)}</div><div class="more-list">${g.items.map(it =>
      `<button type="button" data-k="${it.k}" class="${it.k === navTab() ? "on" : ""}">${navIcon(it.k)}<span>${it.label}</span></button>`).join("")}</div>`).join("")}
    <div class="more-foot"><button type="button" class="btn ghost" id="moreTheme">Giao diện sáng / tối</button><button type="button" class="btn danger" id="moreOut">Đăng xuất</button></div>`;
  $("moreBox").querySelectorAll("[data-k]").forEach(b => { b.onclick = () => { closeMore(); goTab(b.dataset.k); }; });
  $("moreUser").onclick = () => { closeMore(); window._acctAnchor = ""; goTab("account"); };
  $("moreTheme").onclick = ev => toggleTheme(ev);
  $("moreOut").onclick = () => { closeMore(); logout(); };
  $("moreBg").onclick = closeMore;
  $("moreSheet").hidden = false;
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("moreSheet") && !$("moreSheet").hidden) closeMore(); });

function goTab(k, opts = {}) {
  stopStudioEngine();
  stopActiveRecording();
  window._hwWriter = null;
  if (examTimer) { clearInterval(examTimer); examTimer = null; activeExam = null; }
  curTab = tabOn(k) ? k : "home";
  if (!opts.noPush) syncUrl(opts.replace);
  else syncUrl(true);
  renderNav();
  renderMain();
  window.scrollTo(0, 0);
}

/* ---------- Tên người dùng ở chân thanh bên ---------- */
function initialsOf(name) {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  const last = parts[parts.length - 1] || "?";
  return last.charAt(0).toUpperCase();
}
