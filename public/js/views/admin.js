/* Trang quản trị (chỉ admin): tài khoản & phân quyền, khóa học / giá / lộ trình, nhật ký hoạt động. */
const ADM_ACTION = {
  login: "Đăng nhập", register: "Đăng ký", change_password: "Đổi mật khẩu", reset_password: "Đặt lại mật khẩu",
  create_account: "Tạo tài khoản", update_account: "Sửa tài khoản", delete_account: "Xoá tài khoản",
  save: "Lưu dữ liệu", delete: "Xoá dữ liệu",
};

const admDate = t => new Date(t).toLocaleString("vi-VN", { hour12: false });

function admGuard() {
  if (!isAdmin()) { goTab("home"); return false; }
  return true;
}

Object.assign(Views, {
  /* ---------- Tài khoản & phân quyền ---------- */
  admAccounts() {
    if (!admGuard()) return;
    const q = (window._admQ || "").toLowerCase(), roleF = window._admRole || "";
    const list = store.accounts
      .filter(a => (!roleF || a.role === roleF) && (!q || (a.name + " " + a.email).toLowerCase().includes(q)))
      .sort((a, b) => (a.role === b.role ? String(a.name).localeCompare(String(b.name), "vi") : a.role === "admin" ? -1 : b.role === "admin" ? 1 : a.role === "teacher" ? -1 : 1));
    const count = r => store.accounts.filter(a => a.role === r).length;
    $("main").innerHTML = `
      <h2>Tài khoản và phân quyền</h2>
      <div class="adm-stats">
        <div><b>${count("admin")}</b><span>Quản trị viên</span></div>
        <div><b>${count("teacher")}</b><span>Giảng viên</span></div>
        <div><b>${count("student")}</b><span>Học sinh</span></div>
      </div>
      <div class="card">
        <strong style="display:block;margin-bottom:8px">Tạo tài khoản mới</strong>
        <div class="row">
          <div><label for="nName">Họ tên *</label><input id="nName"></div>
          <div><label for="nEmail">Email *</label><input id="nEmail" type="email" autocomplete="off"></div>
          <div><label for="nRole">Vai trò</label><select id="nRole"><option value="student">Học sinh</option><option value="teacher">Giảng viên</option><option value="admin">Quản trị viên</option></select></div>
          <div><label for="nHsk">Trình độ (học sinh)</label>${hskSel("nHsk", false)}</div>
          <div><label for="nPass">Mật khẩu (để trống sẽ tự sinh)</label><input id="nPass" type="text" autocomplete="off" placeholder="Ít nhất 6 ký tự"></div>
        </div>
        <button class="btn" id="nAdd" type="button">Tạo tài khoản</button>
      </div>
      <div class="card">
        <div class="adm-bar">
          <input id="admQ" placeholder="Tìm theo tên hoặc email" value="${esc(window._admQ || "")}">
          <select id="admRole"><option value="">Mọi vai trò</option>${["admin", "teacher", "student"].map(r => `<option value="${r}"${roleF === r ? " selected" : ""}>${ROLE_LABEL[r]}</option>`).join("")}</select>
        </div>
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>HSK</th><th>Tham gia</th><th></th></tr></thead>
          <tbody>${list.map(a => `
            <tr>
              <td><b>${esc(a.name)}</b>${a.id === currentUser.id ? ' <span class="mut">(bạn)</span>' : ""}</td>
              <td>${esc(a.email)}</td>
              <td><span class="tag${a.role === "student" ? "" : " cls-tag"}">${ROLE_LABEL[a.role]}</span></td>
              <td>${a.role === "student" ? esc(a.hsk || 1) : "–"}</td>
              <td class="mut">${a.createdAt ? new Date(a.createdAt).toLocaleDateString("vi-VN") : ""}</td>
              <td class="adm-acts">
                <button class="btn ghost sm" type="button" data-e="${esc(a.id)}">Sửa</button>
                <button class="btn ghost sm" type="button" data-p="${esc(a.id)}">Mật khẩu</button>
                ${a.id === currentUser.id ? "" : `<button class="btn danger sm" type="button" data-d="${esc(a.id)}">Xóa</button>`}
              </td>
            </tr>`).join("") || '<tr><td colspan="6" class="mut">Không có tài khoản phù hợp.</td></tr>'}</tbody>
        </table></div>
      </div>`;

    const reload = async () => { await pullStore({ force: true }); Views.admAccounts(); };
    const byId = id => store.accounts.find(a => a.id === id);
    const call = async (payload, okMsg) => {
      try { const r = await Api.admin(payload); toast(okMsg); await reload(); return r; }
      catch (err) { toast(err.message); return null; }
    };

    $("admQ").oninput = e => { window._admQ = e.target.value; const pos = e.target.selectionStart; Views.admAccounts(); const i = $("admQ"); i.focus(); i.setSelectionRange(pos, pos); };
    $("admRole").onchange = e => { window._admRole = e.target.value; Views.admAccounts(); };

    $("nAdd").onclick = async () => {
      const body = { action: "create", name: $("nName").value, email: $("nEmail").value, role: $("nRole").value, hsk: $("nHsk").value, password: $("nPass").value.trim() };
      const r = await call(body, "Đã tạo tài khoản.");
      if (r) openModal("Tài khoản đã tạo", `<p>Gửi thông tin này cho người dùng. Mật khẩu chỉ hiện một lần.</p>
        <div class="card" style="margin:0"><div><b>Email:</b> ${esc(r.account.email)}</div><div><b>Mật khẩu:</b> <code>${esc(r.password)}</code></div><div><b>Vai trò:</b> ${ROLE_LABEL[r.account.role]}</div></div>`);
    };

    $("main").querySelectorAll("[data-e]").forEach(b => b.onclick = () => {
      const a = byId(b.dataset.e);
      openModal("Sửa tài khoản", `
        <div class="row">
          <div><label for="eName">Họ tên</label><input id="eName" value="${esc(a.name)}"></div>
          <div><label for="eEmail">Email</label><input id="eEmail" type="email" value="${esc(a.email)}"></div>
          <div><label for="eRole">Vai trò</label><select id="eRole" ${a.id === currentUser.id ? "disabled" : ""}>${["student", "teacher", "admin"].map(r => `<option value="${r}"${a.role === r ? " selected" : ""}>${ROLE_LABEL[r]}</option>`).join("")}</select></div>
          <div><label for="eHsk">Trình độ HSK</label>${hskSel("eHsk", false)}</div>
        </div>
        <button class="btn" id="eSave" type="button">Lưu thay đổi</button>`);
      $("eHsk").value = a.hsk || 1;
      $("eSave").onclick = async () => {
        const r = await call({ action: "update", id: a.id, name: $("eName").value, email: $("eEmail").value, role: $("eRole").value, hsk: $("eHsk").value }, "Đã lưu tài khoản.");
        if (r) closeModal();
      };
    });

    $("main").querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
      const a = byId(b.dataset.p);
      openModal("Đặt lại mật khẩu: " + a.name, `
        <label for="pNew">Mật khẩu mới (ít nhất 6 ký tự)</label><input id="pNew" type="text" autocomplete="off">
        <button class="btn" id="pSave" type="button" style="margin-top:12px">Đặt mật khẩu</button>`);
      $("pSave").onclick = async () => {
        const r = await call({ action: "resetPassword", id: a.id, password: $("pNew").value }, "Đã đặt lại mật khẩu.");
        if (r) closeModal();
      };
    });

    $("main").querySelectorAll("[data-d]").forEach(b => b.onclick = async () => {
      const a = byId(b.dataset.d);
      if (!confirm(`Xóa tài khoản "${a.name}" (${a.email})? Không thể hoàn tác.`)) return;
      await call({ action: "delete", id: a.id }, "Đã xóa tài khoản.");
    });
  },

  /* ---------- Khóa học, giá, lộ trình ---------- */
  admCourses() {
    if (!isTeacher()) { goTab("home"); return; }
    const admin = isAdmin(); // giá và giảm giá chỉ admin đổi được, máy chủ cũng chặn
    const list = sortedCourses();
    const used = id => ({ cls: store.classes.filter(x => courseIdOf(x) === id).length, les: store.lessons.filter(x => courseIdOf(x) === id).length });
    const roadRow = (r = {}) => `
      <div class="road-row">
        <input class="r-title" placeholder="Giai đoạn" value="${esc(r.title || "")}">
        <input class="r-detail" placeholder="Nội dung chính" value="${esc(r.detail || "")}">
        <button class="btn ghost sm" type="button" data-rdel aria-label="Xóa giai đoạn">Xóa</button>
      </div>`;
    $("main").innerHTML = `
      <h2>${admin ? "Khóa học, giá và lộ trình" : "Khóa học HSK"}</h2>
      <p class="mut">Thay đổi hiển thị ngay trên trang chủ và trang của học sinh. Bỏ chọn "Hiển thị" để ẩn một khóa với người chưa học khóa đó.${admin ? "" : " Học phí do quản trị viên đặt."}</p>
      <div class="card">
        <strong style="display:block;margin-bottom:8px">Thêm khóa học</strong>
        <div class="row">
          <div><label for="cTitle">Tên khóa *</label><input id="cTitle" placeholder="vd: HSK 3 cấp tốc"></div>
          <div><label for="cHsk">Trình độ</label>${hskSel("cHsk", false)}</div>
          ${admin ? `<div><label for="cFee">Học phí gốc (VNĐ)</label><input id="cFee" type="number" min="0" step="50000" placeholder="vd: 5400000"></div>` : ""}
        </div>
        <button class="btn" id="cAdd" type="button">Thêm khóa học</button>
      </div>
      ${list.map(c => `
        <section class="card" data-c="${esc(c.id)}">
          <div class="row">
            <div><label>Tên khóa</label><input class="c-title" value="${esc(c.title)}"></div>
            ${admin ? `<div><label>Học phí gốc (VNĐ, 0 = Liên hệ)</label><input class="c-price" type="number" min="0" step="50000" value="${esc(coursePrice(c).price)}"></div>
            <div><label>Giảm giá (%)</label><input class="c-dpct" type="number" min="0" max="90" value="${esc(c.discountPct || 0)}"></div>
            <div><label>Ưu đãi đến ngày (để trống = không hết hạn)</label><input class="c-dend" type="date" value="${esc(c.discountEnds || "")}"></div>` : ""}
            <div><label>Thứ tự</label><input class="c-order" type="number" value="${esc(c.order ?? c.hsk)}"></div>
            <div><label>Trình độ HSK</label><input class="c-hsk" type="number" min="1" max="6" value="${esc(c.hsk)}"></div>
          </div>
          <div class="mut price-preview" style="margin:6px 0">Hiển thị cho khách: ${priceHtml(c)}</div>
          <label>Mô tả ngắn</label><input class="c-desc" value="${esc(c.desc)}">
          <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input class="c-pub" type="checkbox" ${c.published === false ? "" : "checked"} style="width:auto"> Hiển thị cho khách và học sinh</label>
          <strong style="display:block;margin:14px 0 6px">Lộ trình</strong>
          <div class="road-list">${(c.roadmap || []).map(roadRow).join("")}</div>
          <div class="mut" style="margin-top:10px">${used(c.id).cls} lớp · ${used(c.id).les} bài giảng</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            <button class="btn ghost sm" type="button" data-les>Bài giảng của khóa</button>
            <button class="btn ghost sm" type="button" data-radd>Thêm giai đoạn</button>
            <button class="btn sm" type="button" data-save>Lưu khóa học</button>
            <button class="btn danger sm" type="button" data-del>Xóa khóa học</button>
          </div>
        </section>`).join("") || '<div class="card mut">Chưa có khóa học nào.</div>'}`;

    $("cAdd").onclick = () => {
      const title = $("cTitle").value.trim();
      if (!title) { toast("Nhập tên khóa học."); return; }
      const fee = $("cFee") ? Number($("cFee").value) || 0 : 0;
      store.courses.push({ id: genId(), hsk: Number($("cHsk").value) || 1, title, desc: "", price: fee || 0, fee: fee > 0 ? fmtVnd(fee) : "Liên hệ", discountPct: 0, discountEnds: "", published: true, order: store.courses.length + 1, roadmap: [] });
      saveStore(); toast("Đã thêm khóa học."); Views.admCourses();
    };
    $("main").querySelectorAll("[data-c]").forEach(sec => {
      const id = sec.dataset.c;
      sec.querySelector("[data-les]").onclick = () => { window._lesCourse = id; window._lesCls = "all"; goTab("lessons"); };
      sec.querySelector("[data-radd]").onclick = () => sec.querySelector(".road-list").insertAdjacentHTML("beforeend", roadRow());
      sec.onclick = e => { const d = e.target.closest("[data-rdel]"); if (d) d.closest(".road-row").remove(); };
      sec.querySelector("[data-save]").onclick = () => {
        const title = sec.querySelector(".c-title").value.trim();
        if (!title) { toast("Tên khóa không được để trống."); return; }
        const c = getCourse(id); // lấy lại theo id: dữ liệu được làm mới định kỳ từ máy chủ
        if (!c) { toast("Khóa học này vừa bị xóa."); Views.admCourses(); return; }
        Object.assign(c, {
          title, desc: sec.querySelector(".c-desc").value.trim(),
          order: Number(sec.querySelector(".c-order").value) || 0,
          hsk: Math.min(6, Math.max(1, Number(sec.querySelector(".c-hsk").value) || 1)),
          published: sec.querySelector(".c-pub").checked,
          roadmap: [...sec.querySelectorAll(".road-row")].map(r => ({ title: r.querySelector(".r-title").value.trim(), detail: r.querySelector(".r-detail").value.trim() })).filter(r => r.title),
        });
        if (admin) {
          Object.assign(c, {
            price: Math.max(0, Number(sec.querySelector(".c-price").value) || 0),
            discountPct: Math.min(90, Math.max(0, Number(sec.querySelector(".c-dpct").value) || 0)),
            discountEnds: sec.querySelector(".c-dend").value || "",
          });
          c.fee = c.price > 0 ? fmtVnd(c.price) : "Liên hệ";
        }
        saveStore(); applyCourses(store.courses); toast("Đã lưu khóa học.");
        sec.querySelector(".price-preview").innerHTML = "Hiển thị cho khách: " + priceHtml(c);
      };
      sec.querySelector("[data-del]").onclick = () => {
        const c = getCourse(id), n = used(id);
        if (!c) { Views.admCourses(); return; }
        if (n.cls || n.les) { toast(`Khóa còn ${n.cls} lớp và ${n.les} bài giảng, hãy chuyển hoặc xóa trước.`); return; }
        if (!confirm(`Xóa khóa học "${c.title}"?`)) return;
        store.courses = store.courses.filter(x => x.id !== id);
        saveStore(); toast("Đã xóa khóa học."); Views.admCourses();
      };
    });
  },

  /* ---------- Nhật ký hoạt động ---------- */
  async admLog() {
    if (!admGuard()) return;
    $("main").innerHTML = `<h2>Nhật ký hoạt động</h2><div class="card mut">Đang tải nhật ký…</div>`;
    let audit;
    try { audit = (await Api.adminAudit()).audit; }
    catch (err) { $("main").innerHTML = `<h2>Nhật ký hoạt động</h2><div class="card">${esc(err.message)}</div>`; return; }
    if (curTab !== "admLog") return;
    const f = window._admAct || "", q = (window._admLogQ || "").toLowerCase();
    const rows = audit.filter(x => (!f || x.action === f) && (!q || (x.actorName + " " + x.summary).toLowerCase().includes(q)));
    $("main").innerHTML = `
      <h2>Nhật ký hoạt động</h2>
      <div class="card">
        <div class="adm-bar">
          <input id="lgQ" placeholder="Tìm theo người thực hiện hoặc nội dung" value="${esc(window._admLogQ || "")}">
          <select id="lgAct"><option value="">Mọi hành động</option>${Object.entries(ADM_ACTION).map(([k, v]) => `<option value="${k}"${f === k ? " selected" : ""}>${v}</option>`).join("")}</select>
          <button class="btn ghost sm" id="lgReload" type="button">Tải lại</button>
          <button class="btn ghost sm" id="lgCsv" type="button">Tải CSV</button>
        </div>
        <div class="mut" style="margin-bottom:8px">${rows.length} dòng (hiển thị tối đa 400 dòng gần nhất)</div>
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Chi tiết</th></tr></thead>
          <tbody>${rows.map(x => `
            <tr>
              <td class="mut" style="white-space:nowrap">${esc(admDate(x.at))}</td>
              <td><b>${esc(x.actorName || "Khách")}</b><div class="mut">${esc(ROLE_LABEL[x.actorRole] || "Khách")}</div></td>
              <td><span class="tag">${esc(ADM_ACTION[x.action] || x.action)}</span></td>
              <td>${esc(x.summary)}</td>
            </tr>`).join("") || '<tr><td colspan="4" class="mut">Chưa có hoạt động nào.</td></tr>'}</tbody>
        </table></div>
      </div>`;
    $("lgQ").onchange = e => { window._admLogQ = e.target.value; Views.admLog(); };
    $("lgAct").onchange = e => { window._admAct = e.target.value; Views.admLog(); };
    $("lgReload").onclick = () => Views.admLog();
    $("lgCsv").onclick = () => {
      const cell = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const csv = "\ufeff" + ["Thời gian,Người thực hiện,Vai trò,Hành động,Chi tiết", ...rows.map(x => [admDate(x.at), x.actorName, ROLE_LABEL[x.actorRole] || "Khách", ADM_ACTION[x.action] || x.action, x.summary].map(cell).join(","))].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      a.download = "nhat-ky-hoat-dong.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    };
  },
});
