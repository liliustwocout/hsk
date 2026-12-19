/* Đăng nhập / đăng ký / trang chủ công khai */
function setAuthErr(boxId, html) {
  const el = $(boxId);
  if (!el) return;
  if (!html) {
    el.innerHTML = "";
    el.classList.remove("show");
  } else {
    el.innerHTML = html;
    el.classList.add("show");
  }
}

function openAuthModal(mode) {
  setAuthErr("loginErrBox", "");
  setAuthErr("regErrBox", "");
  const av = $("authView");
  if (av.style.display !== "flex") { av.style.display = "flex"; av.classList.remove("show-anim"); void av.offsetWidth; av.classList.add("show-anim"); }
  $("authTabs").classList.toggle("is-reg", mode === "reg");
  updateCloudPillUI();
  if (mode === "reg") {
    $("tabReg").classList.add("on"); $("tabLogin").classList.remove("on");
    $("regForm").style.display = "block"; $("loginForm").style.display = "none";
  } else {
    $("tabLogin").classList.add("on"); $("tabReg").classList.remove("on");
    $("loginForm").style.display = "block"; $("regForm").style.display = "none";
  }
}

function closeAuthModal() {
  $("authView").style.display = "none";
}

function toggleTheme(ev) {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  const apply = () => {
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("stralightvn_theme", next); } catch (_) {}
    if (typeof LandingFx !== "undefined") LandingFx.onThemeChange();
  };
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || calm) { apply(); return; }

  /* Màu mới lan dần thành hình tròn, bắt đầu từ chỗ vừa bấm. */
  const r = ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect ? ev.currentTarget.getBoundingClientRect() : null;
  const x = r ? r.left + r.width / 2 : innerWidth - 40;
  const y = r ? r.top + r.height / 2 : 40;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(apply);
  vt.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
    );
  }).catch(() => {});
}

/* ---------- Vào / ra ứng dụng ---------- */

function enterApp(user) {
  LandingFx.stop();
  currentUser = user;
  $("landingView").style.display = "none";
  $("authView").style.display = "none";
  $("appView").style.display = "block";
  $("hdrName").textContent = user.name;
  $("hdrRole").textContent = ROLE_LABEL[user.role] || "Học sinh";
  $("hdrRole").className = "role-badge" + (user.role === "student" ? " stu" : "");
  $("hdrEmail").textContent = user.email || "";
  $("hdrInitial").textContent = initialsOf(user.name);
  renderUserMenu();
  curTab = resolveRoute();
  syncUrl(true);
  renderNav();
  renderMain();
  startPolling();
}

/** Dọn trạng thái phía trình duyệt sau khi phiên kết thúc, rồi hiện trang chủ công khai. */
async function showLandingAsGuest() {
  stopPolling();
  stopStudioEngine();
  stopActiveRecording();
  currentUser = null;
  resetToLandingUrl();
  $("appView").style.display = "none";
  $("authView").style.display = "none";
  await pullStore({ force: true });
  renderLanding();
  $("landingView").style.display = "block";
  LandingFx.start();
}

async function logout() {
  try { await flushNow(); } catch (_) {}
  try { await Api.logout(); } catch (_) {}
  await showLandingAsGuest();
  toast("Đã đăng xuất.");
}

function forceLogoutLocal() {
  showLandingAsGuest();
}

/** Sau khi server xác nhận đăng nhập/đăng ký: tải dữ liệu đúng vai trò rồi vào app. */
async function startSessionFor(user) {
  currentUser = user;
  await pullStore({ force: true });
  enterApp(store.accounts.find(a => a.id === user.id) || user);
}

/* ---------- Gắn sự kiện cho trang chủ, form đăng nhập/đăng ký ---------- */

function withBusy(form, busyText, fn) {
  const btn = form.querySelector("button[type='submit']");
  const prev = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.textContent = busyText; }
  return fn().finally(() => { if (btn) { btn.disabled = false; btn.textContent = prev; } });
}

function bindAuthUI() {
  const refresh = async () => {
    setSyncStatus("loading");
    if (await pullStore({ force: true })) refreshVisibleView();
  };
  if ($("pubCloudBtn")) $("pubCloudBtn").onclick = refresh;
  if ($("appCloudBtn")) $("appCloudBtn").onclick = refresh;
  $("pubLoginBtn").onclick = () => openAuthModal("login");
  $("pubRegBtn").onclick = () => openAuthModal("reg");
  $("pubStartRegBtn").onclick = () => openAuthModal("reg");
  $("pubTryBtn").onclick = () => {
    const les = LpTrial.first();
    if (les) openTrialLesson(les); else $("pubLessons").scrollIntoView({ behavior: "smooth" });
  };
  $("pubThemeBtn").onclick = toggleTheme;
  $("authCloseBtn").onclick = closeAuthModal;
  $("authView").onclick = e => { if (e.target === $("authView")) closeAuthModal(); };

  $("pubConsultForm").onsubmit = async e => {
    e.preventDefault();
    const name = $("cName").value.trim(), phone = $("cPhone").value.trim();
    if (!name || !phone) return;
    try {
      await Api.consult(name, phone);
      $("cName").value = ""; $("cPhone").value = "";
      toast("Đã gửi yêu cầu tư vấn! Giảng viên sẽ liên hệ bạn sớm.");
    } catch (err) {
      toast(err.message);
    }
  };

  $("tabLogin").onclick = () => openAuthModal("login");
  $("tabReg").onclick = () => openAuthModal("reg");
  bindPwToggle("lPassEye", "lPass");
  bindPwToggle("rPassEye", "rPass");
  for (const [id, box] of [["lEmail", "loginErrBox"], ["lPass", "loginErrBox"], ["rEmail", "regErrBox"], ["rPass", "regErrBox"], ["rCode", "regErrBox"]]) {
    $(id).oninput = () => setAuthErr(box, "");
  }
  $("rRole").onchange = () => {
    const isT = $("rRole").value === "teacher";
    $("rCodeWrap").style.display = isT ? "block" : "none";
    $("rHskWrap").style.display = isT ? "none" : "block";
    setAuthErr("regErrBox", "");
  };

  $("loginForm").onsubmit = e => {
    e.preventDefault();
    setAuthErr("loginErrBox", "");
    return withBusy($("loginForm"), "Đang kiểm tra…", async () => {
      try {
        const { user } = await Api.login($("lEmail").value, $("lPass").value);
        await startSessionFor(user);
        toast("Đăng nhập thành công!");
      } catch (err) {
        setAuthErr("loginErrBox", `<b>${esc(err.message)}</b>` + (err.code === "bad_credentials"
          ? "<br>Bấm <b>Hiện</b> để kiểm tra lại mật khẩu (phân biệt chữ HOA / thường). Quên mật khẩu? Nhờ giảng viên đặt lại."
          : ""));
        toast("Đăng nhập không thành công.");
      }
    });
  };

  $("regForm").onsubmit = e => {
    e.preventDefault();
    setAuthErr("regErrBox", "");
    return withBusy($("regForm"), "Đang tạo tài khoản…", async () => {
      try {
        const { user } = await Api.register({
          name: $("rName").value.trim(),
          email: $("rEmail").value,
          password: $("rPass").value,
          role: $("rRole").value,
          hsk: Number($("rHsk").value || 1),
          teacherCode: $("rCode").value,
        });
        await startSessionFor(user);
        toast("Đăng ký thành công!");
      } catch (err) {
        const taken = err.code === "email_taken" ? " Hãy chuyển sang tab <b>Đăng nhập</b> để vào lớp." : "";
        setAuthErr("regErrBox", `<b>${esc(err.message)}</b>${taken}`);
      }
    });
  };

  $("logoutBtn").onclick = logout;
  bindUserMenu();
  $("brandHome").onclick = () => goTab("home");
  $("modalClose").onclick = closeModal;
  $("modalBg").onclick = e => { if (e.target === $("modalBg")) closeModal(); };
  $("themeBtn").onclick = toggleTheme;
}
