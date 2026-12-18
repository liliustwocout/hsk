/* Trang: calendar */
Object.assign(Views, {
  cal() {
    const teacher = isTeacher();
    const clsFlt = normClassFilter(window._calCls || "all");
    const preCls = window._calPreCls !== undefined ? window._calPreCls : (clsFlt !== "all" && clsFlt !== "__global__" ? clsFlt : "");
    window._calPreCls = undefined;
    const list = store.cal.filter(c => canViewByClass(c.classId, clsFlt));

    $("main").innerHTML = `
      <h2>🔔 Lịch học & Thông báo lớp</h2>
      ${teacher ? `
        <div class="card">
          <strong style="display:block;margin-bottom:8px">＋ Đăng thông báo / lịch học mới</strong>
          <div class="row">
            <div><label>Tiêu đề *</label><input id="cTitle" placeholder="vd: Lịch nghỉ lễ / Lịch kiểm tra giữa kỳ"></div>
            <div><label>Gửi đến lớp</label>${classSel("cCls", true)}</div>
            <div><label>Ngày</label><input id="cDate" type="date" value="${todayStr()}"></div>
          </div>
          <label>Nội dung chi tiết</label>
          <textarea id="cDesc" rows="2" placeholder="Nhập thông tin buổi học hoặc thông báo..."></textarea>
          <div style="margin-top:8px"><button class="btn sm" id="cAdd" type="button">＋ Đăng thông báo</button></div>
        </div>
      ` : ""}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <strong>Thông báo & lịch học (${list.length})</strong>
          <div style="min-width:170px">${classFilterSel("calClsFlt")}</div>
        </div>
        ${list.map(c => `
          <div class="item">
            <div>
              <b>🔔 ${esc(c.title)}</b> <span class="tag">${esc(c.date)}</span> ${classBadge(c.classId)}
              <div class="mut" style="margin-top:4px">${esc(c.desc)}</div>
            </div>
            ${teacher ? `<button class="btn danger sm" data-del="${c.id}" type="button">Xóa</button>` : ""}
          </div>`).join("") || '<div class="mut">Chưa có thông báo nào phù hợp bộ lọc.</div>'}
      </div>
    `;

    $("calClsFlt").value = clsFlt;
    $("calClsFlt").onchange = e => { window._calCls = e.target.value; Views.cal(); };
    if (teacher) {
      $("cCls").value = preCls;
      $("cAdd").onclick = () => {
        const title = $("cTitle").value.trim();
        if (!title) { toast("Nhập tiêu đề thông báo."); return; }
        const classId = $("cCls").value;
        store.cal.unshift({ id: genId(), title, classId, date: $("cDate").value || todayStr(), desc: $("cDesc").value.trim() });
        if (clsFlt !== "all" && clsFlt !== (classId || "__global__")) window._calCls = classId || "__global__";
        saveStore();
        toast(`Đã đăng thông báo cho ${getClassName(classId)}!`);
        Views.cal();
      };
      $("main").querySelectorAll("[data-del]").forEach(b => {
        b.onclick = () => { store.cal = store.cal.filter(x => x.id !== b.dataset.del); saveStore(); Views.cal(); };
      });
    }
  },

});
