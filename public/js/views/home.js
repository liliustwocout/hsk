/* Trang: home (tổng quan sau đăng nhập) */

const HOME_TILES = [
  ["shadow", "YouTube + AI", "Shadowing luyện nói", "Xem video YouTube tiếng Trung, luyện nói theo mẫu và nhận chấm chữa chi tiết từ AI."],
  ["dictation", "Nghe chép", "Dictation chính tả", "Nghe giọng đọc chuẩn nhiều tốc độ, gõ lại chữ Hán và kiểm tra từng chữ đúng/sai."],
  ["grammar", "Cốt lõi", "Ngữ pháp tiếng Trung", "Công thức trọng tâm, ví dụ song ngữ và bài tập mini-quiz có đáp án."],
  ["flashcard", "Từ vựng", "Flashcard từ vựng", "Lật thẻ ghi nhớ nhanh theo từng cấp HSK 1–6 có giọng đọc tự động."],
  ["ai", "AI hỗ trợ", "Chấm viết & Trợ lý AI", "Nhận xét bài viết, giải thích ngữ pháp và gợi ý sửa câu chi tiết bằng AI."],
  ["exams", "HSK 3.0", "Thi thử HSK 3.0", "Làm đề bấm giờ thực tế, chấm điểm ngay và lưu lịch sử tiến bộ."],
];

Object.assign(Views, {
  home() {
    const teacher = isTeacher();
    const stat = (v, label, color) => `<div class="card stat"><b${color ? ` style="color:${color}"` : ""}>${v}</b><span>${label}</span></div>`;
    const btn = (k, label, ghost) => (tabOn(k) ? `<button class="btn${ghost ? " ghost" : ""}" type="button" data-go="${k}">${label}</button>` : "");
    const unpaid = store.fees.filter(f => f.status !== "paid").reduce((s, f) => s + Number(f.amount || 0), 0);
    const tiles = HOME_TILES.filter(([k]) => tabOn(k));
    let stats, buttons, lead, todo = "";

    if (teacher) {
      const students = store.accounts.filter(a => a.role === "student");
      lead = "Quản lý khóa học, lớp, bài giảng, bài tập và theo dõi học sinh học đến đâu.";
      buttons = btn("lessons", "Bài giảng") + btn("hw", "Giao bài tập", true) + btn("classes", "Lớp học & Xếp lớp", true) + btn("prog", "Tiến độ học sinh", true) + btn("fees", "Thu học phí", true);
      stats = stat(store.classes.length, "Lớp học đang mở") + stat(students.length, "Học sinh")
        + stat(students.filter(s => !getUserClassIds(s).length).length, "Học sinh chờ xếp lớp") + stat(store.lessons.length, "Bài giảng")
        + (tabOn("fees") ? stat(fmtVnd(unpaid), "Học phí còn phải thu", "var(--red)") : "");
    } else {
      const ps = myClasses().map(c => studentProgress(store, currentUser.id, c));
      const sum = k => ps.reduce((s, p) => s + p[k], 0);
      const pending = store.hw.filter(h => !store.submissions.some(s => s.hwId === h.id && s.studentId === currentUser.id));
      lead = "Học theo bài giảng của lớp, nộp bài tập và theo dõi tiến độ của bạn.";
      buttons = btn("lessons", "Vào học") + btn("hw", "Bài tập về nhà", true) + btn("prog", "Tiến độ học", true) + btn("exams", "Thi thử", true);
      stats = stat(ps.length, "Lớp đang học") + stat(`${sum("lessonsDone")}/${sum("lessonsTotal")}`, "Bài đã học")
        + stat(pending.length, "Bài tập chưa nộp", pending.length ? "var(--red)" : "")
        + (tabOn("daily") ? stat(`${currentUser.streak || 0} ngày`, "Chuỗi học liên tiếp") : "")
        + (tabOn("fees") ? stat(unpaid ? fmtVnd(unpaid) : "Đã đủ", "Học phí cần đóng") : "");
      if (!ps.length) todo = emptyClassNote();
      else if (pending.length) todo = `
 <h3>Bài tập cần nộp</h3>
 <div class="card">${pending.slice(0, 5).map(h => `
 <div class="item"><div><b>${esc(h.title)}</b> ${classBadge(h.classId)}<div class="mut">Hạn nộp: ${esc(fmtDay(h.due) || "Không giới hạn")}${h.due && todayStr() > h.due ? " (đã quá hạn)" : ""}</div></div>
 <button class="btn sm" type="button" data-sub="${esc(h.id)}">Nộp bài</button></div>`).join("")}</div>`;
    }

    $("main").innerHTML = `
 <div class="hero">
 <h2>Chào ${esc(currentUser.name)}</h2>
 <p>${lead}</p>
 ${!teacher && myClasses().length ? `<div style="margin-bottom:10px">${myClasses().map(c => `<span class="tag cls-tag" style="margin:0 5px 4px 0">${esc(c.name)}</span>`).join("")}</div>` : ""}
 <div style="display:flex;gap:8px;flex-wrap:wrap">${buttons}</div>
 </div>
 <div class="grid">${stats}</div>
 ${todo}
 ${tiles.length ? `<h3>Công cụ học & luyện thi</h3>
 <div class="grid-3">${tiles.map(([k, tag, title, text]) => `<div class="feat-tile" data-go="${k}"><span class="tag">${tag}</span><h4>${title}</h4><p>${text}</p></div>`).join("")}</div>` : ""}
 <h3>Thông báo gần nhất</h3>
 <div class="card">${store.cal.slice(0, 3).map(c => `
 <div class="item"><div><b>${esc(c.title)}</b> <span class="tag">${esc(fmtDay(c.date))}</span> ${classBadge(c.classId)}<div class="mut">${esc(c.desc)}</div></div></div>`).join("") || '<div class="mut">Chưa có thông báo nào.</div>'}
 </div>`;

    $("main").querySelectorAll("[data-go]").forEach(el => { el.onclick = () => goTab(el.dataset.go); });
    $("main").querySelectorAll("[data-sub]").forEach(el => { el.onclick = () => openSubmitForm(el.dataset.sub); });
  },
});
