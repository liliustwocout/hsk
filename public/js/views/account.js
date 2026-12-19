/* Trang: account (Thông tin cá nhân + Đổi mật khẩu). Mở từ menu ở góc phải header. */
Object.assign(Views, {
  account() {
    const u = currentUser, teacher = isTeacher();
    const classes = teacher ? [] : getUserClassIds(u).map(getClassById).filter(Boolean);
    const joined = u.createdAt ? new Date(u.createdAt).toLocaleDateString("vi-VN") : "";
    const rows = [
      ["Họ và tên", esc(u.name)],
      ["Email đăng nhập", esc(u.email || "")],
      ["Vai trò", ROLE_LABEL[u.role] || "Học sinh"],
      ...(teacher ? [] : [
        ["Trình độ mục tiêu", `HSK ${esc(u.hsk || 1)}`],
        ["Lớp đang theo học", classes.length ? classes.map(c => `<span class="tag cls-tag">${esc(c.name)}</span>`).join(" ") : '<span class="mut">Chưa xếp lớp</span>'],
        ...(hasFeature("daily") ? [["Chuỗi học liên tiếp", `${esc(u.streak || 0)} ngày`]] : []),
      ]),
      ...(joined ? [["Tham gia từ", joined]] : []),
    ];
    $("main").innerHTML = `
      <h2>Tài khoản của tôi</h2>
      <div class="acct-grid">
        <aside class="acct-side">
          <div class="acct-avatar" aria-hidden="true">${esc(initialsOf(u.name))}</div>
          <b class="acct-name">${esc(u.name)}</b>
          <span class="mut">${esc(u.email || "")}</span>
          <div class="acct-links" role="navigation" aria-label="Mục trong tài khoản">
            <a href="#acctInfo" data-a="acctInfo">Thông tin cá nhân</a>
            <a href="#acctPw" data-a="acctPw">Đổi mật khẩu</a>
          </div>
        </aside>
        <div>
          <section class="card" id="acctInfo">
            <h3 style="margin-top:0">Thông tin cá nhân</h3>
            <dl class="acct-dl">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
          </section>
          <section class="card" id="acctPw">
            <h3 style="margin-top:0">Đổi mật khẩu</h3>
            <form id="pwForm" autocomplete="off" style="max-width:420px">
              <div style="margin-bottom:12px"><label for="pwCur">Mật khẩu hiện tại</label><input id="pwCur" type="password" autocomplete="current-password" required></div>
              <div style="margin-bottom:12px"><label for="pwNew">Mật khẩu mới</label><input id="pwNew" type="password" autocomplete="new-password" minlength="6" required placeholder="Ít nhất 6 ký tự"></div>
              <div style="margin-bottom:14px"><label for="pwNew2">Nhập lại mật khẩu mới</label><input id="pwNew2" type="password" autocomplete="new-password" minlength="6" required></div>
              <div id="pwErr" class="auth-err"></div>
              <button class="btn" type="submit">Lưu mật khẩu mới</button>
            </form>
          </section>
        </div>
      </div>`;

    $("main").querySelectorAll("[data-a]").forEach(a => {
      a.onclick = e => { e.preventDefault(); $(a.dataset.a).scrollIntoView({ behavior: "smooth", block: "start" }); };
    });
    $("pwForm").onsubmit = async e => {
      e.preventDefault();
      setAuthErr("pwErr", "");
      const cur = $("pwCur").value, n1 = $("pwNew").value, n2 = $("pwNew2").value;
      if (n1 !== n2) { setAuthErr("pwErr", "Hai mật khẩu mới chưa giống nhau."); return; }
      if (n1 === cur) { setAuthErr("pwErr", "Mật khẩu mới cần khác mật khẩu hiện tại."); return; }
      const btn = e.submitter || $("pwForm").querySelector("[type=submit]");
      btn.disabled = true;
      try {
        await Api.changePassword(cur, n1);
        $("pwForm").reset();
        toast("Đã đổi mật khẩu.");
      } catch (err) {
        setAuthErr("pwErr", esc(err.message));
      } finally { btn.disabled = false; }
    };
    if (window._acctAnchor === "pw") {
      window._acctAnchor = "";
      setTimeout(() => $("acctPw").scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  },
});
