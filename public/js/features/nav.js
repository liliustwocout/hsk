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

/** Chia menu thành các nhóm cho thanh ngang: "Trang chủ" đứng riêng, mỗi mục "sec" là một nhóm thả xuống. */
function menuGroups() {
  const groups = [];
  let home = null, cur = null;
  for (const it of getMenu()) {
    if (it.sec) { cur = { title: it.sec, items: [] }; groups.push(cur); }
    else if (it.k === "home") home = it;
    else if (cur) cur.items.push(it);
  }
  return { home, groups };
}

/** Trang bài học là trang con của "Bài giảng" nên menu vẫn sáng ở mục đó. */
const navTab = () => (curTab === "lesson" ? "lessons" : curTab);

function renderNav() {
  const items = getMenu();
  /* Thanh phẳng cho màn hình nhỏ */
  $("nav").innerHTML = items.map(it =>
    it.sec
      ? `<div class="nav-sec">${esc(it.sec)}</div>`
      : `<button type="button" data-k="${it.k}" class="${it.k === navTab() ? "on" : ""}">${it.label}</button>`
  ).join("");
  $("nav").querySelectorAll("button").forEach(b => {
    b.onclick = () => goTab(b.dataset.k);
  });

  /* Thanh ngang ở trên cùng cho màn hình rộng */
  const { home, groups } = menuGroups();
  const top = $("topNav");
  if (!top) return;
  top.innerHTML =
    (home ? `<button type="button" class="tn-link${navTab() === "home" ? " on" : ""}" data-k="home">${esc(home.label)}</button>` : "") +
    groups.map((g, i) => {
      const active = g.items.some(it => it.k === navTab());
      return `<div class="tn-group${active ? " on" : ""}">
        <button type="button" class="tn-link tn-trigger" aria-haspopup="true" aria-expanded="false" data-g="${i}">${esc(g.title)}<span class="tn-caret" aria-hidden="true"></span></button>
        <div class="tn-panel" role="menu">${g.items.map(it => `<button type="button" role="menuitem" class="tn-item${it.k === navTab() ? " on" : ""}" data-k="${it.k}">${it.label}</button>`).join("")}</div>
      </div>`;
    }).join("");
  top.onclick = e => {
    const item = e.target.closest("[data-k]");
    if (item) { closeTopMenus(); goTab(item.dataset.k); return; }
    const trig = e.target.closest(".tn-trigger");
    if (trig) {
      const open = trig.getAttribute("aria-expanded") === "true";
      closeTopMenus();
      if (!open) trig.setAttribute("aria-expanded", "true");
    }
  };
}

function closeTopMenus() {
  document.querySelectorAll(".tn-trigger[aria-expanded=true]").forEach(t => t.setAttribute("aria-expanded", "false"));
}
document.addEventListener("click", e => { if (!e.target.closest(".tn-group")) closeTopMenus(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeTopMenus(); });

function goTab(k) {
  stopStudioEngine();
  stopActiveRecording();
  window._hwWriter = null;
  if (examTimer) { clearInterval(examTimer); examTimer = null; activeExam = null; }
  curTab = tabOn(k) ? k : "home";
  renderNav();
  renderMain();
  window.scrollTo(0, 0);
}

/* ---------- Menu tài khoản (bấm vào chữ cái đầu ở góc phải) ---------- */
function initialsOf(name) {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  const last = parts[parts.length - 1] || "?";
  return last.charAt(0).toUpperCase();
}

function userMenuItems() {
  const items = isAdmin()
    ? [["account", "Thông tin cá nhân"], ["admAccounts", "Tài khoản và phân quyền"], ["admCourses", "Khóa học, giá và lộ trình"], ["admLog", "Nhật ký hoạt động"]]
    : isTeacher()
      ? [["account", "Thông tin cá nhân"], ["classes", "Lớp học và xếp lớp"], ["fees", "Thu học phí"], ["prog", "Tiến độ học sinh"]]
      : [["account", "Thông tin cá nhân"], ["classes", "Khóa học của tôi"], ["prog", "Tiến độ học"], ["fees", "Lịch sử học phí"]];
  return [...items.filter(([k]) => tabOn(k)), ["account#pw", "Đổi mật khẩu"]];
}

function renderUserMenu() {
  $("userMenuItems").innerHTML = userMenuItems().map(([k, label]) =>
    `<button type="button" class="user-menu-item" role="menuitem" data-um="${k}">${esc(label)}</button>`).join("");
}

function setUserMenu(open) {
  const m = $("userMenu"), b = $("userMenuBtn");
  if (!m) return;
  if (open) { m.hidden = false; void m.offsetWidth; m.classList.add("open"); }
  else { m.classList.remove("open"); setTimeout(() => { if (!m.classList.contains("open")) m.hidden = true; }, 160); }
  b.setAttribute("aria-expanded", String(open));
}

function bindUserMenu() {
  $("userMenuBtn").onclick = e => { e.stopPropagation(); setUserMenu($("userMenu").hidden || !$("userMenu").classList.contains("open")); };
  $("userMenu").onclick = e => {
    const it = e.target.closest("[data-um]");
    if (it) {
      setUserMenu(false);
      const [tab, anchor] = it.dataset.um.split("#");
      window._acctAnchor = anchor || "";
      goTab(tab);
    } else if (e.target.closest("#logoutBtn")) setUserMenu(false);
  };
  document.addEventListener("click", e => { if (!e.target.closest(".user-menu-wrap")) setUserMenu(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") setUserMenu(false); });
}
