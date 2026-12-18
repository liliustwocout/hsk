/* Trang: classes */
Object.assign(Views, {
  classes() {
    const teacher = isTeacher();
    if (!teacher) {
      const myClasses = getUserClassIds(currentUser).map(getClassById).filter(Boolean);
      $("main").innerHTML = `
        <h2>🏫 Lớp học của tôi</h2>
        ${myClasses.length ? `
          <div class="grid-2">
            ${myClasses.map(c => {
              const members = getStudentsInClass(c.id).length;
              const hwCount = store.hw.filter(x => x.classId === c.id).length;
              const lesCount = store.lessons.filter(x => x.classId === c.id).length;
              return `
                <div class="card" style="margin:0">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                    <div>
                      <span class="tag">HSK ${c.hsk}</span>
                      <span class="tag cls-tag">👥 ${members} học viên</span>
                      <h3 style="margin:8px 0 4px">${esc(c.name)}</h3>
                      <div class="mut">🗓 ${esc(c.schedule || "Chưa cập nhật lịch học")}</div>
                      ${c.note ? `<div class="mut" style="margin-top:3px">${esc(c.note)}</div>` : ""}
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">
                    <button class="btn sm" type="button" data-jump="hw" data-cid="${esc(c.id)}">📝 Bài tập (${hwCount})</button>
                    <button class="btn ghost sm" type="button" data-jump="lessons" data-cid="${esc(c.id)}">🎬 Bài giảng (${lesCount})</button>
                    <button class="btn ghost sm" type="button" data-jump="exams" data-cid="${esc(c.id)}">🎯 Đề thi</button>
                    <button class="btn ghost sm" type="button" data-jump="cal" data-cid="${esc(c.id)}">🔔 Thông báo</button>
                  </div>
                </div>`;
            }).join("")}
          </div>
        ` : `
          <div class="card">
            <b>Bạn chưa được xếp vào lớp học riêng nào.</b>
            <div class="mut" style="margin-top:6px">Hãy liên hệ Giảng viên để được xếp vào đúng lớp của bạn. Trong lúc chờ, bạn vẫn xem và luyện tập được toàn bộ nội dung <b>🌐 Tất cả lớp (Chung)</b>.</div>
          </div>
        `}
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
      <h2>🏫 Quản lý lớp học & Xếp học sinh</h2>
      <div class="card">
        <strong style="display:block;margin-bottom:8px">＋ Tạo lớp học mới</strong>
        <div class="row">
          <div><label>Tên lớp học *</label><input id="clsName" placeholder="vd: HSK 3 – Tối T3-T5"></div>
          <div><label>Trình độ HSK</label>${hskSel("clsHsk", false)}</div>
          <div><label>Lịch học</label><input id="clsSched" placeholder="vd: 19:30 – 21:00 · T3 & T5"></div>
          <div><label>Ghi chú</label><input id="clsNote" placeholder="vd: Phòng Zoom / mục tiêu khóa"></div>
        </div>
        <button class="btn" id="clsAdd" type="button">＋ Tạo lớp học</button>
      </div>

      <div class="grid-2">
        ${store.classes.map(c => {
          const members = getStudentsInClass(c.id);
          const hwCount = store.hw.filter(x => x.classId === c.id).length;
          const lesCount = store.lessons.filter(x => x.classId === c.id).length;
          return `
            <div class="card" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:10px">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                  <div>
                    <span class="tag">HSK ${c.hsk}</span>
                    <span class="tag cls-tag">👥 ${members.length} học sinh</span>
                    <h3 style="margin:8px 0 4px">${esc(c.name)}</h3>
                    <div class="mut">🗓 ${esc(c.schedule || "Chưa đặt lịch học")}</div>
                    ${c.note ? `<div class="mut" style="margin-top:2px">${esc(c.note)}</div>` : ""}
                  </div>
                  <div style="display:flex;gap:4px">
                    <button class="btn ghost sm" data-edit-cls="${esc(c.id)}" type="button" title="Sửa lớp">✏️</button>
                    <button class="btn danger sm" data-del-cls="${esc(c.id)}" type="button" title="Xóa lớp">🗑</button>
                  </div>
                </div>

                <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--line)">
                  <div class="mut" style="font-size:12px;margin-bottom:4px">Học sinh trong lớp (${members.length}):</div>
                  ${members.length
                    ? members.map(s => `<span class="cls-chip">${esc(s.name)} <button type="button" data-unassign-stu="${esc(s.id)}" data-unassign-cls="${esc(c.id)}" title="Bỏ khỏi lớp">×</button></span>`).join("")
                    : '<span class="mut" style="font-size:12.5px">Chưa có học sinh nào — bấm <b>👥 Xếp học sinh</b> bên dưới.</span>'}
                </div>
              </div>

              <div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--line)">
                <button class="btn sm" data-assign-cls="${esc(c.id)}" type="button">👥 Xếp học sinh</button>
                <button class="btn ghost sm" data-jump="hw" data-cid="${esc(c.id)}" type="button">📝 Giao bài (${hwCount})</button>
                <button class="btn ghost sm" data-jump="lessons" data-cid="${esc(c.id)}" type="button">🎬 Bài giảng (${lesCount})</button>
                <button class="btn ghost sm" data-jump="cal" data-cid="${esc(c.id)}" type="button">🔔 Thông báo</button>
              </div>
            </div>`;
        }).join("") || '<div class="card mut">Chưa có lớp học nào. Hãy tạo lớp đầu tiên ở trên!</div>'}
      </div>
    `;

    $("clsAdd").onclick = () => {
      const name = $("clsName").value.trim();
      if (!name) { toast("Vui lòng nhập tên lớp học."); return; }
      store.classes.unshift({
        id: genId(), name, hsk: Number($("clsHsk").value || 1),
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
        if (mod === "hw") { window._hwCls = cid; window._hwPreCls = cid; }
        if (mod === "lessons") { window._lesCls = cid; window._lesPreCls = cid; }
        if (mod === "cal") { window._calCls = cid; window._calPreCls = cid; }
        goTab(mod);
      };
    });
  },

});
