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
  $("authView").style.display = "flex";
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

function renderLanding() {
  const stuCount = (store.meta && store.meta.studentCount) || 0;
  const trialLessons = store.lessons.filter(l => getLessonTrialFlag(l));
  const pubLesLv = Number(window._pubLesLv || 0);
  const shownLessons = store.lessons
    .filter(l => {
      if (!pubLesLv) return true;
      if (pubLesLv === 3) return Number(l.hsk) >= 3;
      return Number(l.hsk) === pubLesLv;
    })
    .sort((a, b) => Number(a.hsk || 1) - Number(b.hsk || 1) || (getLessonTrialFlag(b) - getLessonTrialFlag(a)));

  $("pubStats").innerHTML = `
    <div>👥 <b>${stuCount}</b> học viên đang học tại stralightvn</div>
    <div>🎁 <b>${trialLessons.length}</b> bài học thử (${store.lessons.length} bài trong khóa)</div>
    <div>📝 <b>${store.exams.length}</b> bộ đề chuẩn HSK 3.0</div>
    <div>🃏 <b>${(store.meta && store.meta.vocabCount) || store.vocab.length}</b> thẻ từ vựng Flashcard</div>
  `;

  if ($("pubLesTabs")) {
    $("pubLesTabs").querySelectorAll("[data-pub-lv]").forEach(b => {
      const lv = Number(b.dataset.pubLv);
      b.className = "btn sm" + (lv === pubLesLv ? "" : " ghost");
      b.onclick = () => { window._pubLesLv = lv; renderLanding(); };
    });
  }

  if ($("pubLessonList")) {
    $("pubLessonList").innerHTML = shownLessons.map(l => {
      const isTrial = getLessonTrialFlag(l);
      const isUpload = l.videoType === "upload" && l.idbKey;
      const isDirect = l.videoType === "direct" || isDirectVideoUrl(l.link);
      const isYt = Boolean(extractYtId(l.link));
      const thumbCls = !isTrial ? "locked" : isUpload ? "local" : isDirect ? "mp4" : isYt ? "yt" : "";
      const thumbIcon = isTrial ? "▶" : "🔒";
      const thumbLabel = isTrial ? "Học thử miễn phí (1 bài/khóa)" : "Nội dung khóa học · Cần đăng ký";
      return `
        <article class="card pub-les-card" ${isTrial ? 'itemscope itemtype="https://schema.org/VideoObject"' : ""}>
          <div>
            <div class="pub-les-thumb ${thumbCls}" data-pub-watch="${esc(l.id)}">
              <div style="font-size:28px;line-height:1">${thumbIcon}</div>
              <span>${thumbLabel}</span>
            </div>
            <div style="margin-top:10px">
              <span class="tag">HSK ${esc(l.hsk || 1)}</span>
              ${isTrial ? '<span class="tag pub-on">🎁 Học thử miễn phí</span>' : '<span class="tag lock-tag">🔒 Khóa học</span>'}
            </div>
            <h4 style="margin:8px 0 4px" ${isTrial ? 'itemprop="name"' : ""}>${esc(l.title)}</h4>
            <p class="mut" style="margin:0;font-size:13px" ${isTrial ? 'itemprop="description"' : ""}>${esc(l.desc || "Bài giảng tiếng Trung HSK chuẩn 3.0 tại stralightvn.")}</p>
          </div>
          <button class="btn ${isTrial ? "" : "ghost"} sm" type="button" data-pub-watch="${esc(l.id)}">${isTrial ? "▶ Học thử ngay" : "🔒 Mở khóa để xem"}</button>
        </article>`;
    }).join("") || '<div class="card mut" style="grid-column:1/-1">Chưa có bài giảng ở cấp độ này.</div>';

    $("pubLessonList").querySelectorAll("[data-pub-watch]").forEach(el => {
      el.onclick = () => {
        const les = store.lessons.find(x => x.id === el.dataset.pubWatch);
        if (les) openPublicLessonModal(les);
      };
    });
  }

  $("pubExamList").innerHTML = store.exams.slice(0, 6).map(e => `
    <div class="card" style="margin:0;cursor:pointer" data-pub-act="login">
      <span class="tag">HSK ${e.hsk}</span> <span class="tag" style="background:#ede9fe;color:#5b21b6">Chuẩn 3.0</span>
      <h4 style="margin:10px 0 6px">${esc(e.title)}</h4>
      <div class="mut">⏱ ${e.mins} phút · ${e.qCount ?? e.qs.length} câu hỏi</div>
    </div>`).join("") || '<div class="mut">Đang cập nhật đề thi...</div>';

  $("pubCourseList").innerHTML = COURSES.map(c => `
    <div class="card" style="margin:0">
      <span class="tag">HSK ${c.hsk}</span>
      <h4 style="margin:8px 0 4px">${esc(c.title)}</h4>
      <div class="mut" style="margin-bottom:8px">${esc(c.desc)}</div>
      <div style="font-weight:700;color:var(--red)">💳 Học phí trọn khóa: ${esc(c.fee)}</div>
    </div>`).join("");

  $("pubGrammarList").innerHTML = store.grammar.slice(0, 4).map(g => `
    <div class="card" style="margin:0;cursor:pointer" data-pub-act="login">
      <b>${esc(g.title)}</b>
      <div class="mut" style="margin-top:4px">HSK ${g.hsk} · ${esc(g.formula)}</div>
    </div>`).join("");

  $("landingView").querySelectorAll("[data-pub-act]").forEach(el => {
    el.onclick = () => openAuthModal(el.dataset.pubAct === "reg" ? "reg" : "login");
  });
}

function toggleTheme() {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("stralightvn_theme", next); } catch (_) {}
}

/* ---------- Vào / ra ứng dụng ---------- */

function enterApp(user) {
  currentUser = user;
  $("landingView").style.display = "none";
  $("authView").style.display = "none";
  $("appView").style.display = "block";
  $("hdrName").textContent = user.name;
  $("hdrRole").textContent = user.role === "teacher" ? "👩‍🏫 Giảng viên" : "🎓 Học sinh";
  $("hdrRole").className = "role-badge" + (user.role === "teacher" ? "" : " stu");
  curTab = "home";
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
  $("appView").style.display = "none";
  $("authView").style.display = "none";
  await pullStore({ force: true });
  renderLanding();
  $("landingView").style.display = "block";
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
  $("pubCloudBtn").onclick = refresh;
  $("appCloudBtn").onclick = refresh;
  $("pubLoginBtn").onclick = () => openAuthModal("login");
  $("pubRegBtn").onclick = () => openAuthModal("reg");
  $("pubStartRegBtn").onclick = () => openAuthModal("reg");
  $("pubTryBtn").onclick = () => openAuthModal("login");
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
    return withBusy($("loginForm"), "⏳ Đang kiểm tra…", async () => {
      try {
        const { user } = await Api.login($("lEmail").value, $("lPass").value);
        await startSessionFor(user);
        toast("Đăng nhập thành công!");
      } catch (err) {
        setAuthErr("loginErrBox", `<b>${esc(err.message)}</b>` + (err.code === "bad_credentials"
          ? "<br>Bấm biểu tượng <b>👁</b> để kiểm tra lại mật khẩu (phân biệt chữ HOA / thường). Quên mật khẩu? Nhờ giảng viên đặt lại."
          : ""));
        toast("Đăng nhập không thành công.");
      }
    });
  };

  $("regForm").onsubmit = e => {
    e.preventDefault();
    setAuthErr("regErrBox", "");
    return withBusy($("regForm"), "⏳ Đang tạo tài khoản…", async () => {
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
  $("brandHome").onclick = () => goTab("home");
  $("modalClose").onclick = closeModal;
  $("modalBg").onclick = e => { if (e.target === $("modalBg")) closeModal(); };
  $("themeBtn").onclick = toggleTheme;
}
