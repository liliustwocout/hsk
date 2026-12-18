/* Mật khẩu, thông tin đăng nhập học sinh, sao lưu */
/* ================= TIỆN ÍCH MẬT KHẨU, CHIA SẺ TÀI KHOẢN & SAO LƯU ================= */
function genTempPass(len) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const n = Math.max(6, Number(len) || 8);
  let out = "";
  try {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(n);
      window.crypto.getRandomValues(arr);
      for (let i = 0; i < n; i++) out += chars[arr[i] % chars.length];
      return out;
    }
  } catch (_) {}
  for (let i = 0; i < n; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function bindPwToggle(btnId, inputId) {
  const btn = $(btnId), inp = $(inputId);
  if (!btn || !inp) return;
  const sync = () => { btn.textContent = inp.type === "password" ? "👁" : "🙈"; };
  sync();
  btn.onclick = () => {
    inp.type = inp.type === "password" ? "text" : "password";
    sync();
  };
}


/* ---------- Sao lưu / khôi phục dữ liệu lớp học (không gồm tài khoản & mật khẩu) ---------- */

function exportAllDataJson() {
  const { accounts, meta, ...data } = store;
  downloadTextFile(`stralightvn-backup-${todayStr()}.json`, JSON.stringify(data, null, 2), "application/json");
}

function importAllDataJson(file, onDone) {
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const parsed = JSON.parse(String(rd.result || ""));
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.lessons)) {
        toast("File JSON không đúng định dạng dữ liệu stralightvn.");
        return;
      }
      // Tài khoản/mật khẩu không bao giờ nhập từ file: học sinh tạo qua form hoặc tự đăng ký.
      delete parsed.accounts;
      delete parsed.meta;
      store = { ...store, ...parsed };
      saveStore();
      toast("Đã nhập dữ liệu lớp học (tài khoản được giữ nguyên).");
      if (typeof onDone === "function") onDone();
    } catch (_) {
      toast("Không đọc được file JSON. Hãy kiểm tra lại file.");
    }
  };
  rd.readAsText(file, "utf-8");
}

/* ---------- Thông tin tài khoản gửi cho học sinh ---------- */

function openStudentCredModal(studentAcc, plainPass) {
  if (!studentAcc) return;
  const clsNames = getUserClassIds(studentAcc).map(getClassById).filter(Boolean).map(c => c.name);
  const loginUrl = window.location.origin + window.location.pathname;
  const msg =
    `🎓 Tài khoản học tập stralightvn\n` +
    `• Học viên: ${studentAcc.name}\n` +
    `• Lớp: ${clsNames.length ? clsNames.join(", ") : "Chưa xếp lớp"} (HSK ${studentAcc.hsk || 1})\n` +
    `• Email đăng nhập: ${studentAcc.email}\n` +
    (plainPass ? `• Mật khẩu: ${plainPass}\n` : `• Mật khẩu: (dùng mật khẩu đã cấp hoặc nhờ giảng viên đặt lại)\n`) +
    `• Địa chỉ đăng nhập: ${loginUrl}\n(Đăng nhập được trên mọi điện thoại & trình duyệt)`;

  openModal("🔑 Thông tin tài khoản & Gửi cho học sinh", `
    <div style="background:var(--bg);border:1px dashed var(--gold);border-radius:12px;padding:12px;margin-bottom:10px">
      <div class="item"><span>Học viên</span><b>${esc(studentAcc.name)}</b></div>
      <div class="item"><span>Email đăng nhập</span><b style="word-break:break-all">${esc(studentAcc.email)}</b></div>
      <div class="item">
        <span>Mật khẩu</span>
        ${plainPass
          ? `<b style="color:var(--green);font-family:ui-monospace,monospace;font-size:15px">${esc(plainPass)}</b>`
          : '<span class="mut">Đã mã hóa (không hiển thị lại)</span>'}
      </div>
      <div class="item"><span>Lớp / Trình độ</span><span>${esc(clsNames.length ? clsNames.join(", ") : "Chưa xếp lớp")} · HSK ${esc(studentAcc.hsk || 1)}</span></div>
    </div>
    <div class="cloud-banner ok" style="margin-bottom:10px">
      ☁️ Học sinh chỉ cần nhập đúng <b>Email + Mật khẩu</b> ở trên tại <b>${esc(loginUrl)}</b> trên bất kỳ máy tính hay điện thoại nào là vào học được ngay.
      ${plainPass ? "<br><b>Mật khẩu chỉ hiện một lần này</b> — hãy sao chép gửi cho học sinh." : ""}
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="btn sm" type="button" id="mCopyMsg">📋 Copy tin nhắn gửi Zalo</button>
      ${!plainPass ? `<button class="btn ghost sm" type="button" id="mDoReset">🔄 Đặt mật khẩu mới</button>` : ""}
    </div>
  `);

  $("mCopyMsg").onclick = () => copyTextSafe(msg, "Đã sao chép thông tin tài khoản để gửi Zalo!");
  if ($("mDoReset")) $("mDoReset").onclick = () => openResetPasswordModal(studentAcc.id);
}

function openResetPasswordModal(studentId, onDone) {
  const stu = store.accounts.find(a => a.id === studentId);
  if (!stu) return;
  openModal(`🔑 Đặt lại mật khẩu: ${stu.name}`, `
    <div class="mut" style="margin-bottom:8px">Email đăng nhập: <b>${esc(stu.email)}</b></div>
    <label>Mật khẩu mới (ít nhất 6 ký tự)</label>
    <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap">
      <div class="pw-wrap" style="flex:1;min-width:180px">
        <input id="mNewPass" type="text" value="${esc(genTempPass(8))}" placeholder="Nhập mật khẩu mới">
        <button type="button" class="pw-eye" id="mNewPassEye" title="Hiện/ẩn mật khẩu">🙈</button>
      </div>
      <button class="btn ghost sm" type="button" id="mNewPassRand">🎲 Tạo khác</button>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap">
      <button class="btn sm" type="button" id="mSavePass">💾 Lưu mật khẩu mới</button>
    </div>
  `);
  bindPwToggle("mNewPassEye", "mNewPass");
  $("mNewPassRand").onclick = () => { $("mNewPass").value = genTempPass(8); };
  $("mSavePass").onclick = async () => {
    const np = $("mNewPass").value;
    if (np.length < 6) { toast("Mật khẩu mới cần ít nhất 6 ký tự."); return; }
    try {
      await Api.resetPassword(stu.id, np); // máy chủ băm bcrypt, trình duyệt không giữ hash
    } catch (err) {
      toast(err.message);
      return;
    }
    if (typeof onDone === "function") onDone();
    toast(`Đã đặt mật khẩu mới cho ${stu.name}!`);
    openStudentCredModal(stu, np);
  };
}
