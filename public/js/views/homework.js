/* Trang: homework */
Object.assign(Views, {
  hw() {
    const teacher = isTeacher();
    const lv = Number(window._hwLv || 0);
    const clsFlt = normClassFilter(window._hwCls || "all");
    const preCls = window._hwPreCls !== undefined ? window._hwPreCls : (clsFlt !== "all" && clsFlt !== "__global__" ? clsFlt : "");
    window._hwPreCls = undefined;
    if (!Array.isArray(store.submissions)) store.submissions = [];
    const list = store.hw.filter(x => (!lv || Number(x.hsk) === lv) && canViewByClass(x.classId, clsFlt));

    $("main").innerHTML = `
      <h2>📝 ${teacher ? "Giao bài tập & Theo dõi nộp bài" : "Bài tập về nhà của tôi"}</h2>
      ${teacher ? `
        <div class="card">
          <strong style="display:block;margin-bottom:8px">＋ Giao bài tập mới</strong>
          <div class="row">
            <div><label>Tên bài tập *</label><input id="hwTitle" placeholder="vd: Viết 20 chữ Hán bài 4"></div>
            <div><label>Giao cho lớp</label>${classSel("hwCls", true)}</div>
            <div><label>Trình độ</label>${hskSel("hwHsk", false)}</div>
            <div><label>Hạn nộp</label><input id="hwDue" type="date" value="${todayStr()}"></div>
          </div>
          <label>Yêu cầu chi tiết</label>
          <textarea id="hwDesc" rows="2" placeholder="Nhập yêu cầu bài tập, cách nộp..."></textarea>
          <div style="margin-top:8px"><button class="btn sm" id="hwAdd" type="button">＋ Giao bài tập</button></div>
        </div>
      ` : ""}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <strong>Danh sách bài tập (${list.length})</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <div style="min-width:170px">${classFilterSel("hwClsFlt")}</div>
            <div style="width:140px">${hskSel("hwFlt", true)}</div>
          </div>
        </div>
        ${list.map(x => {
          const subs = store.submissions.filter(s => s.hwId === x.id);
          const mySub = !teacher ? subs.find(s => s.studentId === currentUser.id) : null;
          const targetCount = x.classId && getClassById(x.classId)
            ? getStudentsInClass(x.classId).length
            : store.accounts.filter(a => a.role === "student").length;
          return `
            <div class="item" style="flex-direction:column;align-items:stretch">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap">
                <div>
                  <b>${esc(x.title)}</b> <span class="tag">HSK ${esc(x.hsk || 1)}</span> ${classBadge(x.classId)}
                  ${!teacher ? (mySub ? '<span class="tag paid">✅ Đã nộp</span>' : '<span class="tag unpaid">⏳ Chưa nộp</span>') : `<span class="tag cls-tag">📥 ${subs.length}/${targetCount} HS đã nộp</span>`}
                  <div class="mut" style="margin-top:4px">Hạn nộp: <b>${esc(x.due || "Không giới hạn")}</b></div>
                  ${x.desc ? `<div style="margin-top:4px">${esc(x.desc)}</div>` : ""}
                  ${mySub && mySub.note ? `<div class="mut" style="margin-top:4px">Bài nộp của bạn: <i>${esc(mySub.note)}</i> (${esc(mySub.submittedAt)})</div>` : ""}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${teacher ? `
                    <button class="btn ghost sm" data-hw-view="${esc(x.id)}" type="button">👥 Xem nộp bài (${subs.length})</button>
                    <button class="btn danger sm" data-hw-del="${esc(x.id)}" type="button">Xóa</button>
                  ` : `
                    <button class="btn sm ${mySub ? "ghost" : ""}" data-hw-sub="${esc(x.id)}" type="button">${mySub ? "✏️ Cập nhật bài nộp" : "📤 Nộp bài"}</button>
                  `}
                </div>
              </div>
            </div>`;
        }).join("") || '<div class="mut">Chưa có bài tập nào phù hợp bộ lọc.</div>'}
      </div>
    `;

    $("hwFlt").value = String(lv);
    $("hwClsFlt").value = clsFlt;
    $("hwFlt").onchange = e => { window._hwLv = e.target.value; Views.hw(); };
    $("hwClsFlt").onchange = e => { window._hwCls = e.target.value; Views.hw(); };

    if (teacher) {
      $("hwCls").value = preCls;
      $("hwAdd").onclick = () => {
        const title = $("hwTitle").value.trim();
        if (!title) { toast("Vui lòng nhập tên bài tập."); return; }
        const classId = $("hwCls").value;
        store.hw.unshift({
          id: genId(), title, classId, hsk: Number($("hwHsk").value || 1),
          due: $("hwDue").value || "", desc: $("hwDesc").value.trim(), createdAt: Date.now()
        });
        if (clsFlt !== "all" && clsFlt !== (classId || "__global__")) window._hwCls = classId || "__global__";
        saveStore();
        toast(`Đã giao bài tập cho ${getClassName(classId)}!`);
        Views.hw();
      };
      $("main").querySelectorAll("[data-hw-view]").forEach(b => {
        b.onclick = () => {
          const hw = store.hw.find(h => h.id === b.dataset.hwView);
          if (!hw) return;
          const subs = store.submissions.filter(s => s.hwId === hw.id);
          const targetStudents = hw.classId && getClassById(hw.classId)
            ? getStudentsInClass(hw.classId)
            : store.accounts.filter(a => a.role === "student");
          openModal(`📥 Tình hình nộp bài: ${hw.title}`, `
            <div class="mut" style="margin-bottom:8px">Đã nộp: <b>${subs.length}/${targetStudents.length}</b> học sinh · ${esc(getClassName(hw.classId))}</div>
            ${targetStudents.map(stu => {
              const s = subs.find(item => item.studentId === stu.id);
              return `
                <div class="item">
                  <div>
                    <b>${esc(stu.name)}</b> <span class="tag ${s ? "paid" : "unpaid"}">${s ? "✅ Đã nộp" : "⏳ Chưa nộp"}</span>
                    ${s ? `<div class="mut">Ngày nộp: ${esc(s.submittedAt)}${s.note ? " · " + esc(s.note) : ""}</div>` : `<div class="mut">${esc(stu.email)}</div>`}
                  </div>
                </div>`;
            }).join("") || '<div class="mut">Chưa có học sinh nào trong lớp này.</div>'}
          `);
        };
      });
      $("main").querySelectorAll("[data-hw-del]").forEach(b => {
        b.onclick = () => {
          const id = b.dataset.hwDel;
          store.hw = store.hw.filter(x => x.id !== id);
          store.submissions = store.submissions.filter(s => s.hwId !== id);
          saveStore();
          toast("Đã xóa bài tập.");
          Views.hw();
        };
      });
    } else {
      $("main").querySelectorAll("[data-hw-sub]").forEach(b => {
        b.onclick = () => {
          const hw = store.hw.find(h => h.id === b.dataset.hwSub);
          if (!hw) return;
          const existing = store.submissions.find(s => s.hwId === hw.id && s.studentId === currentUser.id);
          openModal(`📤 Nộp bài: ${hw.title}`, `
            <div class="mut" style="margin-bottom:8px">Hạn nộp: <b>${esc(hw.due || "Không giới hạn")}</b><br>${esc(hw.desc || "")}</div>
            <label>Nội dung bài làm hoặc link ảnh/tài liệu</label>
            <textarea id="hwSubNote" rows="4" placeholder="Gõ bài làm tiếng Trung, ghi chú hoặc dán link Google Drive / ảnh bài viết...">${esc(existing ? existing.note || "" : "")}</textarea>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px">
              <button class="btn ghost sm" type="button" id="hwSubCancel">Hủy</button>
              <button class="btn sm" type="button" id="hwSubOk">✔ Xác nhận nộp bài</button>
            </div>
          `);
          $("hwSubCancel").onclick = closeModal;
          $("hwSubOk").onclick = () => {
            const note = $("hwSubNote").value.trim();
            if (existing) {
              existing.note = note;
              existing.submittedAt = todayStr();
            } else {
              store.submissions.unshift({
                id: genId(), hwId: hw.id, studentId: currentUser.id,
                studentName: currentUser.name, note, submittedAt: todayStr()
              });
            }
            saveStore();
            closeModal();
            toast("🎉 Đã nộp bài tập thành công!");
            Views.hw();
          };
        };
      });
    }
  },

});
