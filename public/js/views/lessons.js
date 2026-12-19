/* Trang: lessons (danh sách bài giảng) và lesson (trang một bài học) */

const VIDEO_TAG = {
  youtube: '<span class="tag" style="background:var(--red-bg);color:var(--red)">YouTube</span>',
  drive: '<span class="tag cls-tag">Google Drive</span>',
  direct: '<span class="tag cls-tag">Video trực tiếp</span>',
};
const videoTag = l => VIDEO_TAG[videoKind(l.link)] || (l.idbKey ? '<span class="tag unpaid">Video chỉ có trên máy đã tải lên</span>' : '<span class="tag cls-all">Chưa có video</span>');

const isLessonDone = id => store.lessonProgress.some(p => p.userId === currentUser.id && p.lessonId === id && p.done);

function setLessonDone(lessonId, done) {
  const id = `${currentUser.id}::${lessonId}`;
  const row = store.lessonProgress.find(p => p.id === id);
  if (row) row.done = done;
  else store.lessonProgress.push({ id, userId: currentUser.id, lessonId, done });
  saveStore();
}

const myPractice = id => store.practiceResults.find(r => r.userId === currentUser.id && r.lessonId === id);

/** Khối luyện tập ở cuối bài giảng: học sinh làm, nộp là chấm điểm ngay. Không hạn nộp. */
function practiceBlock(l, teacher) {
  const list = Array.isArray(l.practice) ? l.practice : [];
  if (!list.length) return teacher ? `<section class="card" style="margin-top:14px"><h3 style="margin:0">Luyện tập</h3><div class="mut" style="margin-top:6px">Bài này chưa có phần luyện tập. Bấm "Sửa bài giảng" để thêm câu hỏi, học sinh làm xong được chấm điểm ngay.</div></section>` : "";
  const ansText = x => (x.t === "choice" ? x.opts[x.ans] : x.ans.join(" / "));
  if (teacher) {
    const classes = store.classes.filter(c => lessonInClass(l, c));
    const stu = store.accounts.filter(a => a.role === "student" && getUserClassIds(a).some(id => classes.some(c => c.id === id)));
    return `
 <section class="card" style="margin-top:14px">
 <h3 style="margin:0">Luyện tập (${list.length} câu)</h3>
 ${list.map((x, i) => `<div class="prac-item"><span class="num">${i + 1}</span><div style="min-width:0;flex:1"><div style="white-space:pre-line">${esc(x.q)}</div><div class="mut" style="margin-top:4px">Đáp án: <b>${esc(ansText(x))}</b>${x.t === "choice" ? ` · ${x.opts.length} lựa chọn` : ""}</div></div></div>`).join("")}
 <details class="prac-a" style="margin-top:10px"><summary>Kết quả của học sinh (${stu.filter(a => store.practiceResults.some(r => r.userId === a.id && r.lessonId === l.id)).length}/${stu.length} đã làm)</summary>
 ${stu.map(a => { const r = store.practiceResults.find(x => x.userId === a.id && x.lessonId === l.id);
      return `<div class="item"><b>${esc(a.name)}</b>${r ? `<span class="tag ${r.score >= 80 ? "paid" : r.score >= 50 ? "" : "unpaid"}">${r.correct}/${r.total} câu · ${r.score} điểm</span><span class="mut">tốt nhất ${r.best} · ${r.attempts} lần làm</span>` : '<span class="mut">Chưa làm</span>'}</div>`; }).join("") || '<div class="mut">Chưa có học sinh nào trong lớp học bài này.</div>'}
 </details>
 </section>`;
  }
  const last = myPractice(l.id);
  return `
 <section class="card" style="margin-top:14px" aria-labelledby="lsPracTitle">
 <h3 id="lsPracTitle" style="margin:0">Luyện tập</h3>
 <div class="mut" style="margin:4px 0 6px" id="pracInfo">${last ? `Lần gần nhất: ${last.correct}/${last.total} câu đúng, ${last.score} điểm. Tốt nhất ${last.best} điểm, đã làm ${last.attempts} lần.` : "Làm xong bấm nộp, bài được chấm điểm ngay. Không có hạn nộp, làm lại bao nhiêu lần cũng được."}</div>
 <form id="pracForm">
 ${list.map((x, i) => `
 <div class="prac-item" data-q="${i}">
 <span class="num">${i + 1}</span>
 <div style="min-width:0;flex:1">
 <div style="white-space:pre-line;line-height:1.6">${esc(x.q)}</div>
 ${x.t === "choice"
    ? `<div class="prac-opts">${x.opts.map((o, k) => `<label class="prac-opt"><input type="radio" name="pq${i}" value="${k}"> <span>${esc(o)}</span></label>`).join("")}</div>`
    : `<input class="prac-text" name="pq${i}" autocomplete="off" placeholder="Gõ đáp án của bạn">`}
 <div class="prac-fb" aria-live="polite"></div>
 </div>
 </div>`).join("")}
 <div id="pracErr" class="auth-err"></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
 <button class="btn" type="submit" id="pracSubmit">Nộp bài và chấm điểm</button>
 <button class="btn ghost" type="button" id="pracRedo" style="display:none">Làm lại</button>
 </div>
 </form>
 </section>`;
}

function bindPractice(l) {
  const form = $("pracForm");
  if (!form) return;
  const list = l.practice, rows = [...form.querySelectorAll(".prac-item")];
  const read = () => list.map((x, i) => {
    if (x.t === "choice") { const c = form.querySelector(`input[name=pq${i}]:checked`); return c ? Number(c.value) : null; }
    return form.querySelector(`input[name=pq${i}]`).value;
  });
  const ansText = x => (x.t === "choice" ? x.opts[x.ans] : x.ans.join(" / "));
  const lock = on => form.querySelectorAll("input").forEach(i => { i.disabled = on; });
  form.onsubmit = e => {
    e.preventDefault();
    setAuthErr("pracErr", "");
    const answers = read();
    const empty = answers.findIndex((v, i) => (list[i].t === "choice" ? v == null : !String(v).trim()));
    if (empty >= 0) { setAuthErr("pracErr", `Hãy trả lời câu ${empty + 1} (và các câu còn trống) trước khi nộp.`); rows[empty].scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    const g = gradePractice(list, answers);
    rows.forEach((row, i) => {
      const x = list[i], ok = g.marks[i];
      row.classList.toggle("ok", ok);
      row.classList.toggle("bad", !ok);
      row.querySelector(".prac-fb").innerHTML = `<b>${ok ? "Đúng" : "Chưa đúng"}.</b>${ok ? "" : ` Đáp án: <b>${esc(ansText(x))}</b>.`}${x.exp ? `<div>${esc(x.exp)}</div>` : ""}`;
    });
    // Ghi kết quả ngay để hiện; máy chủ chấm lại và ghi điểm chính thức.
    const id = `${currentUser.id}::${l.id}`, prev = store.practiceResults.find(r => r.id === id), now = Date.now();
    const rec = { id, userId: currentUser.id, lessonId: l.id, answers, correct: g.correct, total: g.total, score: g.score, attempts: (prev ? prev.attempts : 0) + 1, best: Math.max(prev ? prev.best : 0, g.score), at: now };
    if (prev) Object.assign(prev, rec); else store.practiceResults.push(rec);
    saveStore();
    $("pracInfo").textContent = `Kết quả: ${g.correct}/${g.total} câu đúng, ${g.score} điểm. Tốt nhất ${rec.best} điểm, đã làm ${rec.attempts} lần.`;
    lock(true);
    $("pracSubmit").style.display = "none";
    $("pracRedo").style.display = "";
    toast(`${g.correct}/${g.total} câu đúng, ${g.score} điểm.`);
  };
  $("pracRedo").onclick = () => {
    form.reset();
    lock(false);
    rows.forEach(r => { r.classList.remove("ok", "bad"); r.querySelector(".prac-fb").innerHTML = ""; });
    $("pracSubmit").style.display = "";
    $("pracRedo").style.display = "none";
    rows[0].scrollIntoView({ block: "center", behavior: "smooth" });
  };
}

function openLesson(id) {
  window._lessonId = id;
  goTab("lesson");
}

/** Form thêm / sửa bài giảng. lesson = null → thêm mới. */
function openLessonForm(lesson, preset = {}) {
  if (!store.courses.length) { toast("Hãy tạo khóa học trước."); return; }
  const cur = lesson || { classId: preset.classId || "" };
  const courseId = lesson ? courseIdOf(lesson) : preset.courseId || sortedCourses()[0].id;
  openModal(lesson ? "Sửa bài giảng" : "Thêm bài giảng", `
 <form id="lfForm">
 <label for="lfTitle">Tên bài giảng *</label><input id="lfTitle" value="${esc(cur.title || "")}" placeholder="vd: Bài 1 – Thanh điệu và Pinyin">
 <div class="row" style="margin-top:10px">
 <div><label for="lfCourse">Khóa học *</label>${courseSel("lfCourse", courseId)}</div>
 <div><label for="lfCls">Dành cho</label><select id="lfCls"></select></div>
 <div><label for="lfOrder">Thứ tự trong khóa</label><input id="lfOrder" type="number" min="1" value="${esc(cur.order ?? "")}" placeholder="Tự xếp cuối"></div>
 </div>
 <label for="lfLink">Link video YouTube hoặc Google Drive</label>
 <input id="lfLink" value="${esc(cur.link || "")}" placeholder="https://www.youtube.com/watch?v=... hoặc https://drive.google.com/file/d/...">
 <div class="mut" id="lfLinkInfo" style="margin-top:4px" aria-live="polite"></div>
 <label for="lfDesc" style="margin-top:10px">Nội dung, ghi chú của bài</label>
 <textarea id="lfDesc" rows="3" placeholder="Nội dung chính, từ vựng, việc cần chuẩn bị...">${esc(cur.desc || "")}</textarea>
 <label style="margin-top:10px;display:block">Bài luyện tập sau bài giảng (không bắt buộc)</label>
 <div class="mut" style="font-size:12.5px;margin:0 0 6px">Học sinh làm ngay dưới video, nộp là được chấm điểm tức thì. Không có hạn nộp.</div>
 <div id="lfPrac"></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn ghost sm" type="button" id="lfPracAddC">Thêm câu trắc nghiệm</button><button class="btn ghost sm" type="button" id="lfPracAddT">Thêm câu điền đáp án</button></div>
 <label style="display:flex;align-items:center;gap:8px;margin-top:10px;cursor:pointer"><input type="checkbox" id="lfTrial" style="width:auto" ${getLessonTrialFlag(cur) ? "checked" : ""}> Bài học thử: ai cũng xem được, kể cả khách (mỗi cấp HSK một bài)</label>
 <div id="lfErr" class="auth-err"></div>
 <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
 <button class="btn ghost sm" type="button" id="lfCancel">Hủy</button>
 <button class="btn sm" type="submit">${lesson ? "Lưu thay đổi" : "Thêm bài giảng"}</button>
 </div>
 </form>`);

  const fillClasses = selected => {
    const list = store.classes.filter(c => courseIdOf(c) === $("lfCourse").value);
    $("lfCls").innerHTML = `<option value="">Cả khóa (mọi lớp của khóa)</option>` + list.map(c => `<option value="${esc(c.id)}">Chỉ ${esc(c.name)}</option>`).join("");
    // Bài riêng của lớp đã xóa: giữ nguyên, không tự mở ra cho cả khóa.
    if (classGone(selected)) $("lfCls").innerHTML += `<option value="${esc(selected)}">Lớp đã xóa (học sinh không thấy)</option>`;
    $("lfCls").value = selected && [...$("lfCls").options].some(o => o.value === selected) ? selected : "";
  };
  fillClasses(cur.classId);
  $("lfCourse").onchange = () => fillClasses($("lfCls").value);

  const linkOk = () => {
    const link = $("lfLink").value.trim(), kind = videoKind(link);
    $("lfLinkInfo").textContent = !link ? "Có thể để trống và thêm video sau."
      : kind === "youtube" ? "Video YouTube. Học sinh xem ngay trong trang bài học."
      : kind === "drive" ? "Video Google Drive. Nhớ cấp quyền xem cho học sinh trong Drive."
      : kind === "direct" ? "File video trực tiếp."
      : "Link này chưa dùng được. Hãy dán link một video YouTube hoặc một file video trên Google Drive (không phải link thư mục hay danh sách phát).";
    return !link || Boolean(kind);
  };
  $("lfLink").oninput = linkOk;
  linkOk();

  let pracSeq = 0;
  const addPrac = (x = { t: "choice" }) => {
    const row = document.createElement("div");
    row.className = "prac-edit";
    row.dataset.t = x.t;
    const name = `pr${++pracSeq}`;
    const optRow = (v = "", checked = false) => `<label class="po-row"><input type="radio" name="${name}" class="pr"${checked ? " checked" : ""} title="Đáp án đúng"><input class="po" maxlength="300" placeholder="Lựa chọn"></label>`;
    row.innerHTML = `
 <div class="prac-head"><b>${x.t === "choice" ? "Trắc nghiệm" : "Điền đáp án"}</b><button class="btn danger sm" type="button" data-rm>Xóa câu</button></div>
 <textarea class="pq" rows="2" maxlength="2000" placeholder="Đề / câu hỏi"></textarea>
 ${x.t === "choice"
    ? `<div class="po-list"></div><button class="btn ghost sm" type="button" data-addopt>Thêm lựa chọn</button><div class="mut" style="font-size:12.5px">Chọn nút tròn ở lựa chọn đúng.</div>`
    : `<textarea class="pa" rows="2" maxlength="1500" placeholder="Đáp án đúng, mỗi dòng một đáp án được chấp nhận (không phân biệt hoa thường, bỏ qua dấu cách và dấu câu)"></textarea>`}
 <input class="pe" maxlength="2000" placeholder="Giải thích, hiện sau khi chấm (không bắt buộc)">`;
    row.querySelector(".pq").value = x.q || "";
    row.querySelector(".pe").value = x.exp || "";
    if (x.t === "choice") {
      const list = row.querySelector(".po-list");
      const add = (v = "", ok = false) => {
        list.insertAdjacentHTML("beforeend", optRow());
        const last = list.lastElementChild;
        last.querySelector(".po").value = v;
        last.querySelector(".pr").checked = ok;
      };
      const opts = x.opts && x.opts.length ? x.opts : ["", "", "", ""];
      opts.forEach((o, i) => add(o, i === x.ans));
      row.querySelector("[data-addopt]").onclick = () => { if (list.children.length >= 6) { toast("Tối đa 6 lựa chọn."); return; } add(); };
    } else row.querySelector(".pa").value = (x.ans || []).join("\n");
    row.querySelector("[data-rm]").onclick = () => row.remove();
    $("lfPrac").appendChild(row);
  };
  (cur.practice || []).forEach(addPrac);
  const addMore = t => { if ($("lfPrac").children.length >= 30) { toast("Tối đa 30 câu."); return; } addPrac({ t }); };
  $("lfPracAddC").onclick = () => addMore("choice");
  $("lfPracAddT").onclick = () => addMore("text");

  /** Đọc các câu luyện trong form; trả về { list } hoặc { error }. Câu để trống hoàn toàn thì bỏ qua. */
  const readPractice = () => {
    const list = [];
    for (const [i, r] of [...$("lfPrac").children].entries()) {
      const q = r.querySelector(".pq").value.trim(), exp = r.querySelector(".pe").value.trim(), n = `Câu ${i + 1}: `;
      if (r.dataset.t === "choice") {
        const rows = [...r.querySelectorAll(".po-row")].map(o => ({ v: o.querySelector(".po").value.trim(), ok: o.querySelector(".pr").checked }));
        const used = rows.filter(o => o.v);
        if (!q && !used.length) continue;
        if (!q) return { error: n + "chưa nhập đề." };
        if (used.length < 2) return { error: n + "cần ít nhất 2 lựa chọn." };
        const ans = used.findIndex(o => o.ok);
        if (ans < 0) return { error: n + "hãy chọn lựa chọn đúng." };
        list.push({ t: "choice", q, opts: used.map(o => o.v), ans, exp });
      } else {
        const ans = r.querySelector(".pa").value.split("\n").map(x => x.trim()).filter(Boolean);
        if (!q && !ans.length) continue;
        if (!q) return { error: n + "chưa nhập đề." };
        if (!ans.length) return { error: n + "cần ít nhất một đáp án đúng." };
        list.push({ t: "text", q, ans, exp });
      }
    }
    return { list };
  };

  $("lfCancel").onclick = closeModal;
  $("lfForm").onsubmit = e => {
    e.preventDefault();
    const title = $("lfTitle").value.trim();
    if (!title) { setAuthErr("lfErr", "Hãy nhập tên bài giảng."); return; }
    const pr = readPractice();
    if (pr.error) { setAuthErr("lfErr", pr.error); return; }
    const practice = pr.list;
    if (!linkOk()) { setAuthErr("lfErr", "Link video chưa đúng."); return; }
    const course = getCourse($("lfCourse").value);
    if (!course) { setAuthErr("lfErr", "Khóa học này vừa bị xóa, hãy chọn khóa khác."); return; }
    const link = $("lfLink").value.trim();
    const siblings = store.lessons.filter(l => courseIdOf(l) === course.id && (!lesson || l.id !== lesson.id));
    const order = Number($("lfOrder").value) || Math.max(0, ...siblings.map(l => Number(l.order) || 0)) + 1;
    const fields = { title, courseId: course.id, hsk: Number(course.hsk), classId: $("lfCls").value, order, link, desc: $("lfDesc").value.trim(), practice };
    const trial = $("lfTrial").checked;

    // Lấy lại bản ghi theo id: dữ liệu có thể vừa được làm mới từ máy chủ trong lúc mở form.
    let target = lesson && store.lessons.find(l => l.id === lesson.id);
    if (lesson && !target) { closeModal(); toast("Bài giảng này vừa bị xóa."); renderMain(); return; }
    if (target) {
      if (link !== (target.link || "")) Object.assign(target, { idbKey: "", fileName: "", fileSize: 0, videoType: "" });
      Object.assign(target, fields);
    } else {
      target = { id: genId(), isTrial: false, isPublic: false, seoSlug: slugifyVi(title), createdAt: Date.now(), ...fields };
      store.lessons.unshift(target);
    }
    if (trial) setSingleTrialLesson(target.id);
    else { target.isTrial = false; target.isPublic = false; saveStore(); }
    closeModal();
    toast(lesson ? "Đã lưu bài giảng." : "Đã thêm bài giảng.");
    renderMain();
  };
}

function deleteLesson(id) {
  const l = store.lessons.find(x => x.id === id);
  if (!l || !confirm(`Xóa bài giảng "${l.title}"? Học sinh sẽ không xem được nữa.`)) return false;
  if (l.idbKey) idbDelVideo(l.idbKey);
  store.lessons = store.lessons.filter(x => x.id !== id);
  saveStore();
  toast("Đã xóa bài giảng.");
  return true;
}

const emptyClassNote = () => `
 <div class="card">
 <b>Bạn chưa được xếp vào lớp nào.</b>
 <div class="mut" style="margin-top:6px">Giảng viên sẽ xếp bạn vào lớp. Sau đó bài giảng và bài tập của lớp tự hiện ở đây. Trong lúc chờ, bạn xem được các bài học thử.</div>
 </div>`;

Object.assign(Views, {
  lessons() {
    const teacher = isTeacher();
    const cls = getClassById(window._lesCls);
    const courseFlt = cls ? courseIdOf(cls) : getCourse(window._lesCourse) ? window._lesCourse : "";
    const list = store.lessons.filter(l => (cls ? lessonInClass(l, cls) : !courseFlt || courseIdOf(l) === courseFlt));

    /* Nhóm theo khóa, trong khóa xếp theo thứ tự bài. */
    const groups = new Map(sortedCourses().map(c => [c.id, []]));
    for (const l of list) {
      const k = courseIdOf(l);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(l);
    }

    const row = (l, i) => {
      const done = !teacher && isLessonDone(l.id);
      return `
 <div class="item les-row">
 <button type="button" class="les-open" data-open="${esc(l.id)}">
 <span class="les-no${done ? " is-done" : ""}" aria-hidden="true">${done ? "✓" : i + 1}</span>
 <span><b>${esc(l.title)}</b>
 <span class="les-tags">${getLessonTrialFlag(l) ? '<span class="tag pub-on">Học thử</span>' : ""}${teacher ? videoTag(l) + (l.classId ? classBadge(l.classId) : "") : done ? '<span class="tag paid">Đã học xong</span>' : ""}</span>
 ${l.desc ? `<span class="mut les-desc">${esc(l.desc)}</span>` : ""}</span>
 </button>
 ${teacher ? `<div class="les-acts">
 <button class="btn ghost sm" type="button" data-edit="${esc(l.id)}">Sửa</button>
 <button class="btn danger sm" type="button" data-del="${esc(l.id)}">Xóa</button>
 </div>` : ""}
 </div>`;
    };

    const classes = teacher ? store.classes : myClasses();
    const showFilters = teacher || classes.length > 1;
    $("main").innerHTML = `
 <div class="page-head">
 <h2>Bài giảng</h2>
 ${teacher ? `<div class="les-acts"><button class="btn ghost" id="seoHelpBtn" type="button">SEO Google &amp; Sitemap</button>
 <button class="btn" id="lesAdd" type="button">Thêm bài giảng</button></div>` : ""}
 </div>
 ${!teacher && !classes.length ? emptyClassNote() : ""}
 ${showFilters ? `<div class="row">
 <div><label for="lesClsFlt">Lớp</label><select id="lesClsFlt"><option value="all">Tất cả lớp</option>${classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></div>
 ${teacher ? `<div><label for="lesCourseFlt">Khóa học</label>${courseSel("lesCourseFlt", courseFlt, "Tất cả khóa")}</div>` : ""}
 </div>` : ""}
 ${[...groups].filter(([, ls]) => ls.length).map(([cid, ls]) => `
 <section class="card">
 <h3 style="margin-top:0">${esc(courseTitle(cid))} <span class="mut">(${ls.length} bài)</span></h3>
 ${sortLessons(ls).map(row).join("")}
 </section>`).join("") || `<div class="card mut">${teacher ? "Chưa có bài giảng nào. Bấm Thêm bài giảng để bắt đầu." : "Chưa có bài giảng nào."}</div>`}`;

    if ($("lesClsFlt")) {
      $("lesClsFlt").value = cls ? cls.id : "all";
      $("lesClsFlt").onchange = e => { window._lesCls = e.target.value; Views.lessons(); };
    }
    $("main").querySelectorAll("[data-open]").forEach(b => { b.onclick = () => openLesson(b.dataset.open); });
    if (!teacher) return;
    $("lesCourseFlt").onchange = e => { window._lesCourse = e.target.value; window._lesCls = "all"; Views.lessons(); };
    $("seoHelpBtn").onclick = openSeoSitemapModal;
    $("lesAdd").onclick = () => openLessonForm(null, { courseId: courseFlt, classId: cls ? cls.id : "" });
    $("main").querySelectorAll("[data-edit]").forEach(b => { b.onclick = () => openLessonForm(store.lessons.find(l => l.id === b.dataset.edit)); });
    $("main").querySelectorAll("[data-del]").forEach(b => { b.onclick = () => { if (deleteLesson(b.dataset.del)) Views.lessons(); }; });
  },

  /* ---------- Trang một bài học ---------- */
  lesson() {
    const l = store.lessons.find(x => x.id === window._lessonId);
    if (!l) { goTab("lessons"); return; }
    const teacher = isTeacher();
    const inMyClass = !teacher && myClasses().some(c => lessonInClass(l, c));
    const list = sortLessons(store.lessons.filter(x => courseIdOf(x) === courseIdOf(l)));
    const i = list.findIndex(x => x.id === l.id), prev = list[i - 1], next = list[i + 1];
    const done = !teacher && isLessonDone(l.id);
    const doneLabel = v => (v ? "Đã học xong (bấm để bỏ đánh dấu)" : "Đánh dấu đã học xong");

    $("main").innerHTML = `
 <button class="btn ghost sm" type="button" id="lsBack">Danh sách bài giảng</button>
 <article class="card" style="margin-top:12px">
 <div class="mut">${esc(courseTitle(courseIdOf(l)))} · Bài ${i + 1}/${list.length}</div>
 <h2 style="margin:4px 0 0">${esc(l.title)}</h2>
 ${renderVideoPlayerMarkup(l) || '<div class="seo-note" style="margin-top:12px">Bài này chưa có video. Giảng viên sẽ cập nhật sau.</div>'}
 ${l.desc ? `<div style="margin-top:14px;line-height:1.65;white-space:pre-line">${esc(l.desc)}</div>` : ""}
 <div class="les-foot">
 <button class="btn ghost sm" type="button" data-go-les="${esc(prev ? prev.id : "")}" ${prev ? "" : "disabled"}>Bài trước</button>
 ${teacher ? '<button class="btn sm" type="button" id="lsEdit">Sửa bài giảng</button>'
        : inMyClass ? `<button class="btn${done ? " ghost" : ""}" type="button" id="lsDone" aria-pressed="${done}">${doneLabel(done)}</button>` : ""}
 <button class="btn ghost sm" type="button" data-go-les="${esc(next ? next.id : "")}" ${next ? "" : "disabled"}>Bài tiếp theo</button>
 </div>
 </article>
 ${practiceBlock(l, teacher)}`;

    hydrateIdbVideos($("main"));
    bindPractice(l);
    $("lsBack").onclick = () => goTab("lessons");
    $("main").querySelectorAll("[data-go-les]").forEach(b => { b.onclick = () => openLesson(b.dataset.goLes); });
    if ($("lsEdit")) $("lsEdit").onclick = () => openLessonForm(store.lessons.find(x => x.id === l.id));
    if ($("lsDone")) $("lsDone").onclick = e => {
      // Chỉ đổi nút, không vẽ lại trang, để video đang xem không bị tải lại.
      const now = !isLessonDone(l.id), btn = e.currentTarget;
      setLessonDone(l.id, now);
      btn.classList.toggle("ghost", now);
      btn.setAttribute("aria-pressed", String(now));
      btn.textContent = doneLabel(now);
      toast(now ? "Đã đánh dấu học xong." : "Đã bỏ đánh dấu.");
    };
  },
});
