/* Trang: homework (giao bài, nộp bài, theo dõi nộp bài) */

/** Form giao / sửa bài tập. hw = null → giao bài mới. */
function openHwForm(hw, presetClass, presetLesson) {
  if (!store.classes.length) { toast("Hãy tạo lớp học trước khi giao bài."); return; }
  const cur = hw || { classId: presetClass || "", lessonId: presetLesson || "", due: "" };
  const lessonOpts = (clsId, selected) => {
    const cls = getClassById(clsId);
    const list = cls ? sortLessons(store.lessons.filter(l => lessonInClass(l, cls))) : [];
    return `<option value="">Không gắn bài giảng nào</option>` + list.map(l => `<option value="${esc(l.id)}"${l.id === selected ? " selected" : ""}>${esc(l.title)}</option>`).join("");
  };
  openModal(hw ? "Sửa bài tập" : "Giao bài tập", `
 <form id="hfForm">
 <label for="hfTitle">Tên bài tập *</label><input id="hfTitle" value="${esc(cur.title || "")}" placeholder="vd: Viết 20 chữ Hán bài 4">
 <div class="row" style="margin-top:10px">
 <div><label for="hfCls">Giao cho lớp *</label><select id="hfCls"><option value="">Chọn lớp</option>${store.classes.map(c => `<option value="${esc(c.id)}"${c.id === cur.classId ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
 <div><label for="hfDue">Hạn nộp (để trống = không giới hạn)</label><input id="hfDue" type="date" value="${esc(cur.due || "")}"></div>
 </div>
 <label for="hfLes" style="margin-top:10px;display:block">Thuộc bài giảng</label>
 <select id="hfLes">${lessonOpts(cur.classId, cur.lessonId)}</select>
 <div class="mut" style="font-size:12.5px;margin-top:4px">Bài tập sẽ hiện ở cuối trang bài giảng này. Chọn lớp trước để thấy danh sách bài.</div>
 <label for="hfDesc">Yêu cầu chi tiết</label>
 <textarea id="hfDesc" rows="4" placeholder="Nhập yêu cầu bài tập, cách nộp...">${esc(cur.desc || "")}</textarea>
 <div id="hfErr" class="auth-err"></div>
 <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
 <button class="btn ghost sm" type="button" id="hfCancel">Hủy</button>
 <button class="btn sm" type="submit">${hw ? "Lưu thay đổi" : "Giao bài"}</button>
 </div>
 </form>`);
  $("hfCancel").onclick = closeModal;
  $("hfCls").onchange = () => { $("hfLes").innerHTML = lessonOpts($("hfCls").value, ""); };
  $("hfForm").onsubmit = e => {
    e.preventDefault();
    const title = $("hfTitle").value.trim(), cls = getClassById($("hfCls").value);
    if (!title) { setAuthErr("hfErr", "Hãy nhập tên bài tập."); return; }
    if (!cls) { setAuthErr("hfErr", "Hãy chọn lớp để giao bài."); return; }
    const fields = { title, classId: cls.id, hsk: Number(cls.hsk) || 1, due: $("hfDue").value || "", desc: $("hfDesc").value.trim(), lessonId: $("hfLes").value || "" };
    if (hw) {
      const target = store.hw.find(h => h.id === hw.id);
      if (!target) { closeModal(); toast("Bài tập này vừa bị xóa."); Views.hw(); return; }
      Object.assign(target, fields);
    } else store.hw.unshift({ id: genId(), createdAt: Date.now(), ...fields });
    saveStore();
    closeModal();
    toast(hw ? "Đã lưu bài tập." : `Đã giao bài cho ${cls.name}.`);
    renderMain();
  };
}

/** Nhãn "Bài: ..." bấm được, dẫn tới bài giảng của bài tập. */
const hwLessonTag = hw => {
  const l = hw.lessonId && store.lessons.find(x => x.id === hw.lessonId);
  return l ? `<button type="button" class="tag tag-link" data-go-lesson="${esc(l.id)}">Bài: ${esc(l.title)}</button>` : "";
};

/** Khối "Bài tập thực hành" ở cuối trang bài giảng. */
function lessonHwBlock(l, teacher) {
  const list = store.hw.filter(h => h.lessonId === l.id);
  const rows = list.map(x => {
    const mySub = teacher ? null : store.submissions.find(s => s.hwId === x.id && s.studentId === currentUser.id);
    const target = teacher ? hwStudents(x) : [];
    const sent = target.filter(stu => store.submissions.some(s => s.hwId === x.id && s.studentId === stu.id)).length;
    return `
 <div class="item hw-row">
 <div>
 <b>${esc(x.title)}</b> ${classBadge(x.classId)} ${teacher ? `<span class="tag">${sent}/${target.length} đã nộp</span>` : subTag(mySub)}
 <div class="mut" style="margin-top:4px">Hạn nộp: <b>${esc(fmtDay(x.due) || "Không giới hạn")}</b>${mySub ? ` · Nộp lúc ${esc(subTime(mySub))}` : ""}</div>
 ${x.desc ? `<div style="margin-top:4px;white-space:pre-line">${esc(x.desc)}</div>` : ""}
 </div>
 <div class="les-acts">${teacher
      ? `<button class="btn sm" data-hw-view="${esc(x.id)}" type="button">Xem bài nộp</button><button class="btn ghost sm" data-hw-edit="${esc(x.id)}" type="button">Sửa</button>`
      : `<button class="btn sm${mySub ? " ghost" : ""}" data-hw-sub="${esc(x.id)}" type="button">${mySub ? "Xem hoặc sửa bài nộp" : "Nộp bài"}</button>`}</div>
 </div>`;
  }).join("");
  if (!rows && !teacher) return "";
  return `
 <section class="card" style="margin-top:14px" aria-labelledby="lsHwTitle">
 <div class="page-head" style="margin-bottom:6px"><h3 id="lsHwTitle" style="margin:0">Bài tập thực hành</h3>
 ${teacher ? '<button class="btn sm" type="button" id="lsHwAdd">Giao bài cho bài này</button>' : ""}</div>
 ${rows || '<div class="mut">Chưa có bài tập nào cho bài giảng này.</div>'}
 </section>`;
}

function bindLessonHw(l, teacher) {
  const each = (attr, fn) => $("main").querySelectorAll(`[${attr}]`).forEach(b => { b.onclick = () => fn(b.getAttribute(attr)); });
  each("data-hw-sub", openSubmitForm);
  each("data-hw-view", openSubmissionsModal);
  each("data-hw-edit", id => openHwForm(store.hw.find(h => h.id === id)));
  if (teacher && $("lsHwAdd")) {
    const cls = l.classId || (store.classes.find(c => lessonInClass(l, c)) || {}).id || "";
    $("lsHwAdd").onclick = () => openHwForm(null, cls, l.id);
  }
}

const subTime = s => (s.submittedTs ? fmtTime(s.submittedTs) : fmtDay(s.submittedAt));
const subTag = s => (!s ? '<span class="tag unpaid">Chưa nộp</span>' : s.late ? '<span class="tag late">Nộp trễ</span>' : '<span class="tag paid">Đã nộp</span>');

/** Đổi link trong bài nộp thành liên kết bấm được (chỉ http/https, đã escape trước). */
const linkify = text => esc(text).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);

/** Học sinh cần nộp một bài: thành viên lớp, hoặc mọi học sinh đã có lớp với bài cũ không gắn lớp. */
const hwStudents = hw => (hw.classId ? getStudentsInClass(hw.classId) : store.accounts.filter(a => a.role === "student" && getUserClassIds(a).length));

function openSubmissionsModal(hwId) {
  const hw = store.hw.find(h => h.id === hwId);
  if (!hw) return;
  const rows = hwStudents(hw).map(stu => ({ stu, sub: store.submissions.find(s => s.hwId === hw.id && s.studentId === stu.id) }));
  const sent = rows.filter(r => r.sub), missing = rows.filter(r => !r.sub);
  openModal(`Tình hình nộp bài: ${hw.title}`, `
 <div class="mut">${esc(getClassName(hw.classId))} · Hạn nộp: <b>${esc(fmtDay(hw.due) || "Không giới hạn")}</b></div>
 <h3>Đã nộp (${sent.length}/${rows.length})</h3>
 ${sent.map(({ stu, sub }) => `
 <details class="sub-row"><summary><b>${esc(stu.name)}</b> ${subTag(sub)} <span class="mut">${esc(subTime(sub))}</span></summary>
 <div class="sub-body">${linkify(sub.note || "(Không có nội dung)")}</div></details>`).join("") || '<div class="mut">Chưa có ai nộp.</div>'}
 <h3>Chưa nộp (${missing.length})</h3>
 ${missing.map(({ stu }) => `<div class="item"><b>${esc(stu.name)}</b><span class="mut">${esc(stu.email)}</span></div>`).join("") || `<div class="mut">${rows.length ? "Cả lớp đã nộp." : "Lớp chưa có học sinh."}</div>`}`);
}

function openSubmitForm(hwId) {
  const hw = store.hw.find(h => h.id === hwId);
  if (!hw) return;
  const mine = () => store.submissions.find(s => s.hwId === hwId && s.studentId === currentUser.id);
  const existing = mine();
  const overdue = Boolean(hw.due) && todayStr() > hw.due;
  openModal(`Nộp bài: ${hw.title}`, `
 <form id="sfForm">
 <div class="mut" style="margin-bottom:8px">Hạn nộp: <b>${esc(fmtDay(hw.due) || "Không giới hạn")}</b></div>
 ${hw.desc ? `<div style="margin-bottom:10px;white-space:pre-line">${esc(hw.desc)}</div>` : ""}
 ${overdue ? '<div class="seo-note" style="margin-bottom:8px">Đã quá hạn. Bạn vẫn nộp hoặc sửa được, bài sẽ ghi là nộp trễ.</div>' : ""}
 <label for="sfNote">Bài làm, hoặc link ảnh / tài liệu</label>
 <textarea id="sfNote" rows="7" maxlength="20000" placeholder="Gõ bài làm, hoặc dán link ảnh, link Google Drive...">${esc(existing ? existing.note || "" : "")}</textarea>
 <div id="sfErr" class="auth-err"></div>
 <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
 <button class="btn ghost sm" type="button" id="sfCancel">Hủy</button>
 <button class="btn sm" type="submit">${existing ? "Cập nhật bài nộp" : "Nộp bài"}</button>
 </div>
 </form>`);
  $("sfCancel").onclick = closeModal;
  $("sfForm").onsubmit = e => {
    e.preventDefault();
    const note = $("sfNote").value.trim();
    if (!note) { setAuthErr("sfErr", "Bài nộp đang trống."); return; }
    // Giờ nộp và nhãn "nộp trễ" do máy chủ ghi; ở đây chỉ để hiện ngay.
    const fields = { note, submittedAt: todayStr(), submittedTs: Date.now(), late: overdue };
    const row = mine();
    if (row) Object.assign(row, fields);
    else store.submissions.unshift({ id: genId(), hwId, studentId: currentUser.id, studentName: currentUser.name, ...fields });
    saveStore();
    closeModal();
    toast("Đã nộp bài.");
    renderMain();
  };
}

Object.assign(Views, {
  hw() {
    const teacher = isTeacher();
    const classes = teacher ? store.classes : myClasses();
    const clsFlt = classes.some(c => c.id === window._hwCls) ? window._hwCls : "all";
    const list = store.hw.filter(x => canViewByClass(x.classId, clsFlt));

    $("main").innerHTML = `
 <div class="page-head">
 <h2>${teacher ? "Bài tập" : "Bài tập về nhà"}</h2>
 ${teacher ? '<button class="btn" id="hwAdd" type="button">Giao bài tập</button>' : ""}
 </div>
 ${!teacher && !classes.length ? emptyClassNote() : ""}
 ${teacher || classes.length > 1 ? `<div class="row"><div><label for="hwClsFlt">Lớp</label><select id="hwClsFlt"><option value="all">Tất cả lớp</option>${classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></div></div>` : ""}
 <div class="card">
 ${list.map(x => {
      const mySub = teacher ? null : store.submissions.find(s => s.hwId === x.id && s.studentId === currentUser.id);
      const target = teacher ? hwStudents(x) : [];
      const sent = target.filter(stu => store.submissions.some(s => s.hwId === x.id && s.studentId === stu.id)).length;
      const overdue = !teacher && !mySub && x.due && todayStr() > x.due;
      return `
 <div class="item hw-row">
 <div>
 <b>${esc(x.title)}</b> ${classBadge(x.classId)} ${hwLessonTag(x)} ${teacher ? `<span class="tag">${sent}/${target.length} đã nộp</span>` : subTag(mySub)}
 <div class="mut" style="margin-top:4px">Hạn nộp: <b>${esc(fmtDay(x.due) || "Không giới hạn")}</b>${overdue ? " (đã quá hạn)" : ""}${mySub ? ` · Nộp lúc ${esc(subTime(mySub))}` : ""}</div>
 ${x.desc ? `<div style="margin-top:4px;white-space:pre-line">${esc(x.desc)}</div>` : ""}
 </div>
 <div class="les-acts">
 ${teacher ? `
 <button class="btn sm" data-hw-view="${esc(x.id)}" type="button">Xem bài nộp</button>
 <button class="btn ghost sm" data-hw-edit="${esc(x.id)}" type="button">Sửa</button>
 <button class="btn danger sm" data-hw-del="${esc(x.id)}" type="button">Xóa</button>` : `
 <button class="btn sm${mySub ? " ghost" : ""}" data-hw-sub="${esc(x.id)}" type="button">${mySub ? "Xem hoặc sửa bài nộp" : "Nộp bài"}</button>`}
 </div>
 </div>`;
    }).join("") || `<div class="mut">${teacher ? "Chưa có bài tập nào." : "Chưa có bài tập nào được giao."}</div>`}
 </div>`;

    $("main").querySelectorAll("[data-go-lesson]").forEach(b => { b.onclick = () => openLesson(b.dataset.goLesson); });
    if ($("hwClsFlt")) {
      $("hwClsFlt").value = clsFlt;
      $("hwClsFlt").onchange = e => { window._hwCls = e.target.value; Views.hw(); };
    }
    const each = (attr, fn) => $("main").querySelectorAll(`[${attr}]`).forEach(b => { b.onclick = () => fn(b.getAttribute(attr)); });
    each("data-hw-sub", openSubmitForm);
    each("data-hw-view", openSubmissionsModal);
    each("data-hw-edit", id => openHwForm(store.hw.find(h => h.id === id)));
    each("data-hw-del", id => {
      const hw = store.hw.find(h => h.id === id);
      if (!hw) return;
      const n = store.submissions.filter(s => s.hwId === id).length;
      if (!confirm(`Xóa bài tập "${hw.title}"${n ? ` cùng ${n} bài đã nộp` : ""}? Không thể hoàn tác.`)) return;
      store.hw = store.hw.filter(x => x.id !== id);
      store.submissions = store.submissions.filter(s => s.hwId !== id);
      saveStore();
      toast("Đã xóa bài tập.");
      Views.hw();
    });
    if (teacher) $("hwAdd").onclick = () => openHwForm(null, clsFlt);
  },
});
