/* Trang: prog. Học sinh xem tiến độ của mình; giảng viên xem từng học sinh trong lớp và chỉnh % tiến độ khóa. */

const progressBar = (pct, label) => `<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i style="width:${pct}%"></i></div>`;

/** Chi tiết từng bài, dùng cho cả học sinh lẫn giảng viên. */
const progressDetail = p => `
 <h3>Bài giảng (${p.lessonsDone}/${p.lessonsTotal})</h3>
 ${p.lessons.map(({ lesson, done }) => `<div class="item"><span>${esc(lesson.title)}</span><span class="tag ${done ? "paid" : "cls-all"}">${done ? "Đã học" : "Chưa học"}</span></div>`).join("") || '<div class="mut">Khóa chưa có bài giảng.</div>'}
 <h3>Bài tập (${p.hwDone}/${p.hwTotal})</h3>
 ${p.hws.map(({ hw, sub }) => `<div class="item"><span>${esc(hw.title)}</span>${subTag(sub)}</div>`).join("") || '<div class="mut">Lớp chưa có bài tập.</div>'}`;

function myProgress() {
  $("main").innerHTML = `
 <h2>Tiến độ học</h2>
 ${myClasses().map(c => {
    const p = studentProgress(store, currentUser.id, c);
    return `
 <section class="card">
 <h3 style="margin-top:0">${esc(courseTitle(courseIdOf(c)))}</h3>
 <div class="mut" style="margin-bottom:12px">${esc(c.name)}</div>
 <div class="grid">
 <div class="stat"><b>${p.lessonsDone}/${p.lessonsTotal}</b><span>Bài đã học</span></div>
 <div class="stat"><b>${p.hwDone}/${p.hwTotal}</b><span>Bài tập đã nộp</span></div>
 <div class="stat"><b>${p.pct}%</b><span>Tiến độ của bạn</span></div>
 ${c.progressPct != null ? `<div class="stat"><b>${esc(c.progressPct)}%</b><span>Lớp đã dạy tới</span></div>` : ""}
 </div>
 ${progressBar(p.pct, "Tiến độ của bạn")}
 <details style="margin-top:14px"><summary>Xem từng bài</summary>${progressDetail(p)}</details>
 </section>`;
  }).join("") || emptyClassNote()}`;
}

function teacherProgress() {
  const cls = getClassById(window._progCls) || store.classes[0];
  if (!cls) { $("main").innerHTML = '<h2>Tiến độ học sinh</h2><div class="card mut">Chưa có lớp học nào.</div>'; return; }
  const rows = getStudentsInClass(cls.id)
    .map(s => ({ s, p: studentProgress(store, s.id, cls) }))
    .sort((a, b) => String(a.s.name).localeCompare(String(b.s.name), "vi"));

  $("main").innerHTML = `
 <h2>Tiến độ học sinh</h2>
 <div class="row"><div><label for="pgCls">Lớp</label><select id="pgCls">${store.classes.map(c => `<option value="${esc(c.id)}"${c.id === cls.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div></div>
 <div class="card">
 <form id="pgForm" class="pg-form">
 <div><b>${esc(courseTitle(courseIdOf(cls)))}</b><div class="mut">Lớp đã dạy tới đâu. Học sinh nhìn thấy con số này.</div></div>
 <div class="pg-set"><label for="pgPct">Tiến độ khóa (%)</label><input id="pgPct" type="number" min="0" max="100" step="1" required value="${esc(cls.progressPct ?? 0)}"><button class="btn sm" type="submit">Lưu</button></div>
 </form>
 ${progressBar(Number(cls.progressPct) || 0, "Tiến độ khóa")}
 </div>
 <div class="card">
 <div class="adm-table-wrap"><table class="adm-table">
 <thead><tr><th>Học sinh</th><th>Bài đã học</th><th>Bài tập đã nộp</th><th>Tiến độ</th><th></th></tr></thead>
 <tbody>${rows.map(({ s, p }) => `
 <tr><td><b>${esc(s.name)}</b><div class="mut">${esc(s.email)}</div></td>
 <td>${p.lessonsDone}/${p.lessonsTotal}</td><td>${p.hwDone}/${p.hwTotal}</td>
 <td style="min-width:130px">${p.pct}%${progressBar(p.pct, "Tiến độ của " + s.name)}</td>
 <td><button class="btn ghost sm" type="button" data-stu="${esc(s.id)}">Chi tiết</button></td></tr>`).join("") || '<tr><td colspan="5" class="mut">Lớp chưa có học sinh.</td></tr>'}</tbody>
 </table></div>
 </div>`;

  $("pgCls").onchange = e => { window._progCls = e.target.value; teacherProgress(); };
  $("pgForm").onsubmit = e => {
    e.preventDefault();
    const target = getClassById(cls.id);
    if (!target) { toast("Lớp này vừa bị xóa."); teacherProgress(); return; }
    target.progressPct = Math.max(0, Math.min(100, Math.round(Number($("pgPct").value) || 0)));
    saveStore();
    toast("Đã lưu tiến độ khóa.");
    teacherProgress();
  };
  $("main").querySelectorAll("[data-stu]").forEach(b => {
    b.onclick = () => {
      const row = rows.find(r => r.s.id === b.dataset.stu);
      openModal(row.s.name, progressDetail(row.p));
    };
  });
}

Object.assign(Views, {
  prog() { return isTeacher() ? teacherProgress() : myProgress(); },
});
