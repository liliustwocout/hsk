/* Trang: students */
Object.assign(Views, {
  students() {
    if (!isTeacher()) { goTab("home"); return; }
    const lv = Number(window._stuLv || 0);
    const clsFlt = (window._stuCls === "__none__" || normClassFilter(window._stuCls) === window._stuCls) ? (window._stuCls || "all") : "all";

    $("main").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <h2 style="margin:0">👥 Quản lý học sinh</h2>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn ghost sm" id="stuExpJson" type="button">⬇ Xuất dữ liệu (.JSON)</button>
          <label class="btn ghost sm" style="margin:0;cursor:pointer">⬆ Nhập dữ liệu<input type="file" id="stuImpJson" accept=".json" style="display:none"></label>
        </div>
      </div>
      <div class="seo-note" style="margin-bottom:12px">
        ${"☁️ <b>Đã bật đồng bộ Cloud:</b> Tài khoản học sinh bạn tạo sẽ đồng bộ ngay lập tức và đăng nhập được trên <b>mọi hồ sơ trình duyệt, máy tính và điện thoại</b>."}
      </div>
      <div class="card">
        <strong style="display:block;margin-bottom:8px">＋ Tạo tài khoản học sinh mới</strong>
        <div class="row">
          <div><label>Họ và tên *</label><input id="sName" placeholder="Nguyễn Văn B"></div>
          <div><label>Email đăng nhập *</label><input id="sEmail" type="email" placeholder="ten@example.com"></div>
          <div>
            <label>Mật khẩu (tối thiểu 6 ký tự)</label>
            <div style="display:flex;gap:5px">
              <div class="pw-wrap" style="flex:1">
                <input id="sPass" type="text" placeholder="Để trống = tự tạo ngẫu nhiên">
                <button type="button" class="pw-eye" id="sPassEye" title="Hiện/ẩn mật khẩu">🙈</button>
              </div>
              <button class="btn ghost sm" id="sPassGen" type="button" title="Tạo mật khẩu ngẫu nhiên">🎲</button>
            </div>
          </div>
          <div><label>Trình độ</label>${hskSel("sHsk", false)}</div>
          <div><label>Xếp vào lớp</label>${classSel("sCls", true, "Chưa xếp lớp")}</div>
          <div><label>Ghi chú</label><input id="sNote" placeholder="vd: SĐT / ghi chú"></div>
        </div>
        <button class="btn" id="sAdd" type="button">＋ Tạo tài khoản học sinh</button>
      </div>

      <div class="card">
        <div class="row">
          <div><label>Tìm kiếm tên / email</label><input id="sSearch" value="${esc(window._stuQ || "")}" placeholder="Nhập tên hoặc email..."></div>
          <div>
            <label>Lọc theo lớp học</label>
            <select id="sClsFlt">
              <option value="all">Tất cả lớp</option>
              <option value="__none__">Chưa xếp lớp</option>
              ${store.classes.map(c => `<option value="${esc(c.id)}">🏫 ${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div><label>Lọc trình độ</label>${hskSel("sFlt", true)}</div>
        </div>
        <div id="stuListWrap"></div>
      </div>
    `;

    const renderStuList = () => {
      const q = (window._stuQ || "").toLowerCase();
      const curLv = Number(window._stuLv || 0);
      const curCls = window._stuCls || "all";
      const list = store.accounts.filter(a => {
        if (a.role !== "student") return false;
        if (curLv && Number(a.hsk) !== curLv) return false;
        if (q && !a.name.toLowerCase().includes(q) && !normEmail(a).includes(q)) return false;
        const cIds = getUserClassIds(a);
        if (curCls === "__none__" && cIds.length) return false;
        if (curCls !== "all" && curCls !== "__none__" && !cIds.includes(curCls)) return false;
        return true;
      });
      $("stuListWrap").innerHTML = list.map(s => {
        const sClasses = getUserClassIds(s).map(getClassById).filter(Boolean);
        const sUnk = Array.isArray(s.unlockedHsk) ? s.unlockedHsk.map(Number) : [];
        return `
          <div class="item">
            <div>
              <b>${esc(s.name)}</b> <span class="tag">HSK ${esc(s.hsk || 1)}</span>
              <div style="margin-top:4px">
                ${sClasses.length ? sClasses.map(c => `<span class="tag cls-tag" style="margin:0 4px 2px 0">🏫 ${esc(c.name)}</span>`).join("") : '<span class="tag cls-all">Chưa xếp lớp</span>'}
                ${sUnk.map(lv => `<span class="tag paid" style="margin:0 4px 2px 0">🔓 HSK ${lv}</span>`).join("")}
              </div>
              <div class="mut">${esc(s.email)} · ${esc(s.note || "Chưa có ghi chú")}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn ghost sm" data-pw="${esc(s.id)}" type="button">🔑 MK / Gửi HS</button>
              <button class="btn ghost sm" data-cls="${esc(s.id)}" type="button">🏫 Xếp lớp</button>
              <button class="btn ghost sm" data-unk="${esc(s.id)}" type="button">🔓 Mở khóa</button>
              <button class="btn danger sm" data-del="${esc(s.id)}" type="button">Xóa</button>
            </div>
          </div>`;
      }).join("") || '<div class="mut">Không tìm thấy học sinh nào.</div>';
      $("stuListWrap").querySelectorAll("[data-pw]").forEach(b => {
        b.onclick = () => openResetPasswordModal(b.dataset.pw, renderStuList);
      });
      $("stuListWrap").querySelectorAll("[data-cls]").forEach(b => {
        b.onclick = () => openStudentClassesModal(b.dataset.cls, renderStuList);
      });
      $("stuListWrap").querySelectorAll("[data-unk]").forEach(b => {
        b.onclick = () => openStudentUnlockModal(b.dataset.unk, renderStuList);
      });
      $("stuListWrap").querySelectorAll("[data-del]").forEach(b => {
        b.onclick = () => {
          store.accounts = store.accounts.filter(a => a.id !== b.dataset.del);
          saveStore();
          toast("Đã xóa học sinh.");
          renderStuList();
        };
      });
    };

    bindPwToggle("sPassEye", "sPass");
    $("sPassGen").onclick = () => {
      $("sPass").value = genTempPass(8);
      $("sPass").type = "text";
      $("sPassEye").textContent = "🙈";
    };
    $("stuExpJson").onclick = exportAllDataJson;
    $("stuImpJson").onchange = e => {
      const f = e.target.files && e.target.files[0];
      importAllDataJson(f, () => Views.students());
      e.target.value = "";
    };
    $("sFlt").value = String(lv);
    $("sClsFlt").value = clsFlt;
    renderStuList();
    $("sSearch").oninput = e => { window._stuQ = e.target.value; renderStuList(); };
    $("sClsFlt").onchange = e => { window._stuCls = e.target.value; renderStuList(); };
    $("sFlt").onchange = e => { window._stuLv = e.target.value; renderStuList(); };
    $("sAdd").onclick = async () => {
      const name = $("sName").value.trim(), email = $("sEmail").value.trim().toLowerCase();
      if (!name || !email) { toast("Vui lòng nhập họ tên và email."); return; }
      if (store.accounts.some(a => normEmail(a) === email)) { toast("Email này đã tồn tại."); return; }
      const rawPass = $("sPass").value;
      if (rawPass.length && rawPass.length < 6) { toast("Mật khẩu cần ít nhất 6 ký tự."); return; }
      const chosenCls = $("sCls").value;
      const btn = $("sAdd");
      btn.disabled = true;
      try {
        // Máy chủ băm mật khẩu và tạo tài khoản; để trống mật khẩu = máy chủ tự sinh mật khẩu ngẫu nhiên.
        const { student, password } = await Api.createStudent({
          name, email, password: rawPass, hsk: Number($("sHsk").value),
          classIds: chosenCls ? [chosenCls] : [], note: $("sNote").value.trim(),
        });
        store.accounts.unshift(student);
        markAccountSynced(student);
        toast("Đã tạo tài khoản học sinh!");
        Views.students();
        openStudentCredModal(student, password);
      } catch (err) {
        toast(err.message);
      } finally {
        btn.disabled = false;
      }
    };
  },

});
