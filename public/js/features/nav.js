/* Phân quyền menu & điều hướng */
/* ================= PHÂN QUYỀN MENU ================= */
function isTeacher() {
  return currentUser && currentUser.role === "teacher";
}

function getMenu() {
  if (isTeacher()) {
    return [
      { sec: "Quản trị lớp" },
      { k: "home", label: "🏠 Tổng quan" },
      { k: "students", label: "👥 Học sinh" },
      { k: "classes", label: "🏫 Lớp học & Xếp lớp" },
      { k: "fees", label: "💳 Thu học phí" },
      { k: "lessons", label: "🎬 Bài giảng" },
      { k: "hw", label: "📝 Giao bài tập" },
      { k: "cal", label: "🔔 Lịch & Thông báo" },
      { sec: "Biên soạn HSK 3.0" },
      { k: "exams", label: "🎯 Đề thi HSK 3.0" },
      { k: "flashcard", label: "🃏 Flashcard từ vựng" },
      { k: "shadow", label: "🎙 Shadowing YouTube" },
      { k: "dictation", label: "🎧 Nghe chép (Dictation)" },
      { k: "grammar", label: "📖 Ngữ pháp" },
      { k: "write", label: "✍️ Từ điển & Tập viết" },
      { sec: "Trợ giảng & Giáo án" },
      { k: "ai", label: "🤖 Chấm bài & Trợ lý AI" },
      { k: "plan", label: "📑 Soạn giáo án" },
      { k: "bank", label: "🗂 Ngân hàng đề" },
      { k: "prog", label: "📈 Tiến độ HSK" }
    ];
  }
  return [
    { sec: "Học tập của tôi" },
    { k: "home", label: "🏠 Trang chủ" },
    { k: "exams", label: "🎯 Thi thử HSK 3.0" },
    { k: "flashcard", label: "🃏 Flashcard từ vựng" },
    { k: "daily", label: "⚡ Thử thách hằng ngày" },
    { k: "shadow", label: "🎙 Shadowing YouTube" },
    { k: "dictation", label: "🎧 Nghe chép (Dictation)" },
    { k: "grammar", label: "📖 Ngữ pháp tiếng Trung" },
    { k: "write", label: "✍️ Từ điển & Tập viết" },
    { sec: "Lớp học & Học phí" },
    { k: "classes", label: "🏫 Lớp học của tôi" },
    { k: "lessons", label: "🎬 Bài giảng của lớp" },
    { k: "hw", label: "📝 Bài tập về nhà" },
    { k: "fees", label: "💳 Học phí của tôi" },
    { k: "cal", label: "🔔 Lịch học & Thông báo" },
    { k: "ai", label: "🤖 Chấm bài & Trợ lý AI" }
  ];
}

function renderNav() {
  const items = getMenu();
  $("nav").innerHTML = items.map(it =>
    it.sec
      ? `<div class="nav-sec">${esc(it.sec)}</div>`
      : `<button type="button" data-k="${it.k}" class="${it.k === curTab ? "on" : ""}">${it.label}</button>`
  ).join("");
  $("nav").querySelectorAll("button").forEach(b => {
    b.onclick = () => goTab(b.dataset.k);
  });
}

function goTab(k) {
  stopStudioEngine();
  stopActiveRecording();
  window._hwWriter = null;
  if (examTimer) { clearInterval(examTimer); examTimer = null; activeExam = null; }
  curTab = k;
  renderNav();
  renderMain();
  window.scrollTo(0, 0);
}
