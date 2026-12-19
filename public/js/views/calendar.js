/* Trang: calendar */
Object.assign(Views, {
  cal() {
    const teacher = isTeacher();
    const clsFlt = normClassFilter(window._calCls || "all");
    const preCls = window._calPreCls !== undefined ? window._calPreCls : (clsFlt !== "all" && clsFlt !== "__global__" ? clsFlt : "");
    window._calPreCls = undefined;
    const list = store.cal.filter(c => canViewByClass(c.classId, clsFlt));

    /* Lịch tháng: thông báo của giảng viên và hạn nộp bài tập cùng nằm trên một lưới. */
    const now = new Date();
    const mon = window._calMonth || { y: now.getFullYear(), m: now.getMonth() };
    const pad = n => String(n).padStart(2, "0");
    const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
    const byDay = {};
    const put = (date, kind, text) => { if (date) (byDay[date] ||= []).push({ kind, text }); };
    list.forEach(c => put(c.date, "n", c.title));
    store.hw.filter(h => h.due && canViewByClass(h.classId, clsFlt)).forEach(h => put(h.due, "d", `Hạn: ${h.title}`));
    const first = new Date(mon.y, mon.m, 1);
    const lead = (first.getDay() + 6) % 7; // tuần bắt đầu từ Thứ 2
    const days = new Date(mon.y, mon.m + 1, 0).getDate();
    const rows = Math.ceil((lead + days) / 7);
    const today = todayStr();
    let cells = "";
    for (let i = 0; i < rows * 7; i++) {
      const d = new Date(mon.y, mon.m, 1 - lead + i);
      const k = key(d.getFullYear(), d.getMonth(), d.getDate());
      const out = d.getMonth() !== mon.m;
      const evs = byDay[k] || [];
      cells += `<div class="cal-cell${out ? " is-out" : ""}${i % 7 >= 5 ? " is-wk" : ""}" data-day="${k}">
        <span class="cal-num${k === today ? " is-today" : ""}">${d.getDate()}</span>
        ${evs.slice(0, 3).map(e => `<div class="cal-ev cal-ev--${e.kind}" title="${esc(e.text)}">${esc(e.text)}</div>`).join("")}
        ${evs.length > 3 ? `<div class="cal-more">+${evs.length - 3} mục nữa</div>` : ""}
      </div>`;
    }
    const heads = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"].map(x => `<div class="cal-head">${x}</div>`).join("");
    const todayLabel = now.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" });
    const upcoming = list.filter(c => c.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);

    $("main").innerHTML = `
 <section class="cal-banner">
 <div><div class="cal-today">Hôm nay · ${esc(todayLabel)}</div><h2>Lịch học & Thông báo lớp</h2>
 <p>${upcoming.length ? `Sắp tới: ${esc(upcoming[0].title)} (${esc(fmtDay(upcoming[0].date))}).` : "Chưa có sự kiện nào sắp tới."}</p></div>
 </section>
 <section class="card cal-card">
 <div class="cal-bar">
 <div class="cal-nav">
 <button class="btn ghost sm" id="calPrev" type="button" aria-label="Tháng trước">‹</button>
 <strong class="cal-title">Tháng ${mon.m + 1}, ${mon.y}</strong>
 <button class="btn ghost sm" id="calNext" type="button" aria-label="Tháng sau">›</button>
 <button class="btn ghost sm" id="calToday" type="button">Hôm nay</button>
 </div>
 <div class="cal-legend"><span><i class="cal-ev--n"></i>Thông báo, lịch</span><span><i class="cal-ev--d"></i>Hạn nộp bài</span></div>
 <div style="min-width:170px">${classFilterSel("calClsFlt")}</div>
 </div>
 <div class="cal-grid">${heads}${cells}</div>
 </section>
      ${teacher ? `
 <div class="card" id="calForm">
 <strong style="display:block;margin-bottom:8px">Đăng thông báo hoặc lịch học mới</strong>
 <div class="row">
 <div><label>Tiêu đề *</label><input id="cTitle" placeholder="vd: Lịch nghỉ lễ / Lịch kiểm tra giữa kỳ"></div>
 <div><label>Gửi đến lớp</label>${classSel("cCls", true)}</div>
 <div><label>Ngày (bấm vào ô trên lịch để chọn)</label><input id="cDate" type="date" value="${todayStr()}"></div>
 </div>
 <label>Nội dung chi tiết</label>
 <textarea id="cDesc" rows="2" placeholder="Nhập thông tin buổi học hoặc thông báo..."></textarea>
 <div style="margin-top:8px"><button class="btn sm" id="cAdd" type="button">Đăng thông báo</button></div>
 </div>
 ` : ""}

 <div class="card">
 <strong style="display:block;margin-bottom:6px">Thông báo & lịch học (${list.length})</strong>
        ${list.map(c => `
 <div class="item">
 <div>
 <b>${esc(c.title)}</b> <span class="tag">${esc(fmtDay(c.date))}</span> ${classBadge(c.classId)}
 <div class="mut" style="margin-top:4px">${esc(c.desc)}</div>
 </div>
            ${teacher ? `<button class="btn danger sm" data-del="${c.id}" type="button">Xóa</button>` : ""}
 </div>`).join("") || '<div class="mut">Chưa có thông báo nào phù hợp bộ lọc.</div>'}
 </div>
 `;

    const shift = n => { const d = new Date(mon.y, mon.m + n, 1); window._calMonth = { y: d.getFullYear(), m: d.getMonth() }; Views.cal(); };
    $("calPrev").onclick = () => shift(-1);
    $("calNext").onclick = () => shift(1);
    $("calToday").onclick = () => { window._calMonth = null; Views.cal(); };
    if (teacher) {
      $("main").querySelectorAll("[data-day]").forEach(c => {
        c.onclick = () => { $("cDate").value = c.dataset.day; $("calForm").scrollIntoView({ behavior: "smooth", block: "center" }); $("cTitle").focus(); };
      });
    }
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
