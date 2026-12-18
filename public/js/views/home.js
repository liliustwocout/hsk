/* Trang: home */
Object.assign(Views, {
  home() {
    const students = store.accounts.filter(a => a.role === "student");
    const myFees = isTeacher() ? store.fees : store.fees.filter(f => f.studentId === currentUser.id);
    const unpaid = myFees.filter(f => f.status !== "paid").reduce((s, f) => s + Number(f.amount || 0), 0);
    const paid = myFees.filter(f => f.status === "paid").reduce((s, f) => s + Number(f.amount || 0), 0);
    const myClasses = isTeacher() ? store.classes : getUserClassIds(currentUser).map(getClassById).filter(Boolean);
    const recentCal = store.cal.filter(c => canViewByClass(c.classId, "all")).slice(0, 3);

    $("main").innerHTML = `
      <div class="hero">
        <span class="tag">HSK 3.0 · stralightvn</span>
        <h2>Chào mừng ${esc(currentUser.name)} ✦</h2>
        <p>${isTeacher()
          ? "Không gian quản trị lớp học, thu học phí và biên soạn nội dung luyện thi HSK 3.0 dành riêng cho Giảng viên."
          : "Luyện đề chuẩn HSK 3.0, Flashcard từ vựng, Shadowing phát âm, Tập viết chữ Hán và theo dõi bài tập lớp học."}</p>
        ${!isTeacher() ? `<div style="margin-bottom:10px">${myClasses.length ? myClasses.map(c => `<span class="tag cls-tag" style="margin:0 5px 4px 0">🏫 ${esc(c.name)}</span>`).join("") : '<span class="tag cls-all">Bạn chưa được xếp vào lớp riêng nào</span>'}</div>` : ""}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" type="button" data-go="exams">🎯 ${isTeacher() ? "Quản lý đề thi HSK" : "Trải nghiệm thi thử ngay"}</button>
          <button class="btn ghost" type="button" data-go="classes">🏫 ${isTeacher() ? "Lớp học & Xếp lớp" : "Lớp học của tôi"}</button>
          <button class="btn ghost" type="button" data-go="fees">💳 ${isTeacher() ? "Thu học phí" : "Xem học phí của tôi"}</button>
          ${isTeacher() ? '<button class="btn ghost" type="button" data-go="flashcard">🃏 Đăng từ vựng mới</button>' : '<button class="btn ghost" type="button" data-go="daily">⚡ Thử thách 5 câu hôm nay</button>'}
        </div>
      </div>

      <div class="grid">
        ${isTeacher()
          ? `<div class="card stat"><b>${store.classes.length}</b><span>Lớp học đang mở</span></div>
             <div class="card stat"><b>${students.length}</b><span>Học sinh trong lớp</span></div>
             <div class="card stat"><b>${fmtVnd(paid)}</b><span>Học phí đã thu</span></div>
             <div class="card stat"><b style="color:var(--red)">${fmtVnd(unpaid)}</b><span>Còn phải thu</span></div>`
          : `<div class="card stat"><b>${myClasses.length}</b><span>Lớp đang theo học</span></div>
             <div class="card stat"><b>HSK ${esc(currentUser.hsk || 1)}</b><span>Trình độ mục tiêu</span></div>
             <div class="card stat"><b>🔥 ${currentUser.streak || 0} ngày</b><span>Chuỗi học liên tiếp</span></div>
             <div class="card stat"><b style="color:${unpaid > 0 ? "var(--red)" : "var(--green)"}">${unpaid > 0 ? fmtVnd(unpaid) : "Đã đủ"}</b><span>Học phí cần đóng</span></div>`
        }
      </div>

      <h3>✨ Công cụ học & luyện thi nổi bật</h3>
      <div class="grid-3">
        <div class="feat-tile t-blue" data-go="shadow">
          <span class="tag" style="background:rgba(255,255,255,.22);color:#fff">YouTube + AI</span>
          <h4>🎙 Shadowing luyện nói</h4>
          <p>Xem video YouTube tiếng Trung, luyện nói theo mẫu và nhận chấm chữa chi tiết từ AI.</p>
        </div>
        <div class="feat-tile t-teal" data-go="dictation">
          <span class="tag" style="background:rgba(255,255,255,.22);color:#fff">Nghe chép</span>
          <h4>🎧 Dictation chính tả</h4>
          <p>Nghe giọng đọc chuẩn nhiều tốc độ, gõ lại chữ Hán và kiểm tra từng chữ đúng/sai.</p>
        </div>
        <div class="feat-tile t-red" data-go="grammar">
          <span class="tag" style="background:rgba(255,255,255,.22);color:#fff">Cốt lõi</span>
          <h4>📖 Ngữ pháp tiếng Trung</h4>
          <p>Công thức trọng tâm, ví dụ song ngữ và bài tập mini-quiz có đáp án.</p>
        </div>
        <div class="feat-tile t-sky" data-go="flashcard">
          <span class="tag" style="background:rgba(255,255,255,.22);color:#fff">${store.vocab.length} từ</span>
          <h4>🃏 Flashcard từ vựng</h4>
          <p>Lật thẻ ghi nhớ nhanh theo từng cấp HSK 1–6 có giọng đọc tự động.</p>
        </div>
        <div class="feat-tile t-purple" data-go="ai">
          <span class="tag" style="background:rgba(255,255,255,.22);color:#fff">AI Hỗ trợ</span>
          <h4>🤖 Chấm viết & Trợ lý AI</h4>
          <p>Nhận xét bài viết, giải thích ngữ pháp và gợi ý sửa câu chi tiết bằng AI.</p>
        </div>
        <div class="feat-tile t-amber" data-go="exams">
          <span class="tag" style="background:rgba(255,255,255,.22);color:#fff">HSK 3.0</span>
          <h4>🎯 Thi thử HSK 3.0</h4>
          <p>Làm đề bấm giờ thực tế, chấm điểm ngay và lưu lịch sử tiến bộ.</p>
        </div>
      </div>

      <h3>🔔 Thông báo gần nhất</h3>
      <div class="card">
        ${recentCal.map(c => `
          <div class="item">
            <div><b>${esc(c.title)}</b> <span class="tag">${esc(c.date)}</span> ${classBadge(c.classId)}<div class="mut">${esc(c.desc)}</div></div>
          </div>`).join("") || '<div class="mut">Chưa có thông báo nào.</div>'}
      </div>

      <h3>🎓 Lộ trình khóa học HSK 3.0 tại stralightvn</h3>
      <div class="grid-3">
        ${COURSES.map(c => `
          <div class="card" style="margin:0">
            <span class="tag">HSK ${c.hsk}</span>
            <h4 style="margin:8px 0 4px">${esc(c.title)}</h4>
            <div class="mut" style="margin-bottom:8px">${esc(c.desc)}</div>
            <div style="font-weight:700;color:var(--red)">💳 Học phí: ${esc(c.fee)}</div>
          </div>`).join("")}
      </div>
    `;
    $("main").querySelectorAll("[data-go]").forEach(el => {
      el.onclick = () => goTab(el.dataset.go);
    });
  },

});
