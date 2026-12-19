/* Trang: classes */
Object.assign(Views, {
  classes() {
    const teacher = isTeacher();
    if (!teacher) {
      const mine = myClasses();
      const NUM = ["", "一", "二", "三", "四", "五", "六"];
      const enrolled = new Set(mine.map(courseIdOf));
      const others = COURSES.filter(c => !enrolled.has(c.id));
      $("main").innerHTML = `
 <h2>Khóa học của tôi</h2>
        ${mine.length ? `
 <div class="course-grid">
            ${mine.map((c, i) => {
              const p = studentProgress(store, currentUser.id, c);
              return `
 <article class="course-card">
 <div class="course-top course-top--${i % 3}">
 <span class="course-num" aria-hidden="true">${NUM[Number(c.hsk)] || ""}</span>
 <span class="course-state">Đang học</span>
 </div>
 <div class="course-body">
 <span class="tag">HSK ${c.hsk}</span>
 <h3>${esc(courseTitle(courseIdOf(c)))}</h3>
 <div class="mut">${esc(c.name)}</div>
 <div class="mut">${esc(c.schedule || "Chưa cập nhật lịch học")}</div>
 <div class="mut">${c.studentCount || 1} học viên${c.note ? " · " + esc(c.note) : ""}</div>
 </div>
 <div class="course-acts">
 <button class="btn sm" type="button" data-jump="lessons" data-cid="${esc(c.id)}">Vào học (${p.lessonsDone}/${p.lessonsTotal} bài)</button>
 <button class="btn ghost sm" type="button" data-jump="hw" data-cid="${esc(c.id)}">Bài tập (${p.hwDone}/${p.hwTotal})</button>
 ${tabOn("exams") ? `<button class="btn ghost sm" type="button" data-jump="exams" data-cid="${esc(c.id)}">Đề thi</button>` : ""}
 <button class="btn ghost sm" type="button" data-jump="cal" data-cid="${esc(c.id)}">Thông báo</button>
 </div>
 </article>`;
            }).join("")}
 </div>
 ` : emptyClassNote()}
 <h3>Xem thêm các khóa học khác</h3>
 <div class="course-more">
        ${others.map(c => `
 <div class="course-mini">
 <span class="course-mini-num" aria-hidden="true">${NUM[c.hsk] || ""}</span>
 <div><b>${esc(c.title)}</b><div class="mut">Học phí: ${priceHtml(c)}</div>${(c.roadmap || []).length ? `<details class="course-road"><summary>Lộ trình</summary><ol>${c.roadmap.map(r => `<li><b>${esc(r.title)}</b><span class="mut"> – ${esc(r.detail)}</span></li>`).join("")}</ol></details>` : ""}</div>
 </div>`).join("") || '<div class="mut">Bạn đã tham gia mọi khóa.</div>'}
 </div>
 `;
      $("main").querySelectorAll("[data-jump]").forEach(b => {
        b.onclick = () => {
          const mod = b.dataset.jump, cid = b.dataset.cid;
          if (mod === "hw") window._hwCls = cid;
          if (mod === "lessons") window._lesCls = cid;
          if (mod === "exams") window._exCls = cid;
          if (mod === "cal") window._calCls = cid;
          goTab(mod);
        };
      });
      return;
    }

    $("main").innerHTML = `
 <h2>Quản lý lớp học & Xếp học sinh</h2>
 <div class="card">
 <strong style="display:block;margin-bottom:8px">＋ Tạo lớp học mới</strong>
 <div class="row">
 <div><label>Tên lớp học *</label><input id="clsName" placeholder="vd: HSK 3 – Tối T3-T5"></div>
 <div><label>Khóa học *</label>${courseSel("clsCourse")}</div>
 <div><label>Lịch học</label><input id="clsSched" placeholder="vd: 19:30 – 21:00 · T3 & T5"></div>
 <div><label>Ghi chú</label><input id="clsNote" placeholder="vd: Phòng Zoom / mục tiêu khóa"></div>
 </div>
 <button class="btn" id="clsAdd" type="button">＋ Tạo lớp học</button>
 </div>

 <div class="grid-2">
        ${store.classes.map(c => {
          const members = getStudentsInClass(c.id);
          const hwCount = store.hw.filter(x => x.classId === c.id).length;
          const lesCount = store.lessons.filter(x => lessonInClass(x, c)).length;
          return `
 <div class="card" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:10px">
 <div>
 <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
 <div>
 <span class="tag">${esc(courseTitle(courseIdOf(c)))}</span>
 <span class="tag cls-tag">${members.length} học sinh</span>
 <h3 style="margin:8px 0 4px">${esc(c.name)}</h3>
 <div class="mut">${esc(c.schedule || "Chưa đặt lịch học")}</div>
                    ${c.note ? `<div class="mut" style="margin-top:2px">${esc(c.note)}</div>` : ""}
 </div>
 <div style="display:flex;gap:4px">
 <button class="btn ghost sm" data-edit-cls="${esc(c.id)}" type="button" title="Sửa lớp">Sửa</button>
 <button class="btn danger sm" data-del-cls="${esc(c.id)}" type="button" title="Xóa lớp">Xóa</button>
 </div>
 </div>

 <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--line)">
 <div class="mut" style="font-size:12px;margin-bottom:4px">Học sinh trong lớp (${members.length}):</div>
                  ${members.length
                    ? members.map(s => `<span class="cls-chip">${esc(s.name)} <button type="button" data-unassign-stu="${esc(s.id)}" data-unassign-cls="${esc(c.id)}" title="Bỏ khỏi lớp">×</button></span>`).join("")
                    : '<span class="mut" style="font-size:12.5px">Chưa có học sinh nào — bấm <b>Xếp học sinh</b> bên dưới.</span>'}
 </div>
 </div>

 <div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--line)">
 <button class="btn sm" data-assign-cls="${esc(c.id)}" type="button">Xếp học sinh</button>
 <button class="btn ghost sm" data-jump="hw" data-cid="${esc(c.id)}" type="button">Bài tập (${hwCount})</button>
 <button class="btn ghost sm" data-jump="lessons" data-cid="${esc(c.id)}" type="button">Bài giảng (${lesCount})</button>
 <button class="btn ghost sm" data-jump="prog" data-cid="${esc(c.id)}" type="button">Tiến độ</button>
 <button class="btn ghost sm" data-jump="cal" data-cid="${esc(c.id)}" type="button">Thông báo</button>
 </div>
 </div>`;
        }).join("") || '<div class="card mut">Chưa có lớp học nào. Hãy tạo lớp đầu tiên ở trên!</div>'}
 </div>
 `;

    $("clsAdd").onclick = () => {
      const name = $("clsName").value.trim();
      if (!name) { toast("Vui lòng nhập tên lớp học."); return; }
      const course = getCourse($("clsCourse").value);
      if (!course) { toast("Hãy tạo khóa học trước, rồi chọn khóa cho lớp."); return; }
      store.classes.unshift({
        id: genId(), name, courseId: course.id, hsk: Number(course.hsk),
        schedule: $("clsSched").value.trim(), note: $("clsNote").value.trim(), createdAt: Date.now()
      });
      store._classesInit = true;
      saveStore();
      toast(`Đã tạo lớp "${name}"!`);
      Views.classes();
    };
    $("main").querySelectorAll("[data-assign-cls]").forEach(b => {
      b.onclick = () => openAssignStudentsModal(b.dataset.assignCls, () => Views.classes());
    });
    $("main").querySelectorAll("[data-edit-cls]").forEach(b => {
      b.onclick = () => openEditClassModal(b.dataset.editCls, () => Views.classes());
    });
    $("main").querySelectorAll("[data-del-cls]").forEach(b => {
      b.onclick = () => confirmDeleteClass(b.dataset.delCls, () => Views.classes());
    });
    $("main").querySelectorAll("[data-unassign-stu]").forEach(b => {
      b.onclick = () => {
        assignStudentToClass(b.dataset.unassignStu, b.dataset.unassignCls, false);
        toast("Đã gỡ học sinh khỏi lớp.");
        Views.classes();
      };
    });
    $("main").querySelectorAll("[data-jump]").forEach(b => {
      b.onclick = () => {
        const mod = b.dataset.jump, cid = b.dataset.cid;
        if (mod === "hw") window._hwCls = cid;
        if (mod === "lessons") window._lesCls = cid;
        if (mod === "prog") window._progCls = cid;
        if (mod === "cal") { window._calCls = cid; window._calPreCls = cid; }
        goTab(mod);
      };
    });
  },

});
