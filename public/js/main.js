/* Điểm khởi động: chọn giao diện, hỏi BE "tôi là ai?", rồi hiện trang chủ hoặc vào app. */
async function boot() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme) document.documentElement.setAttribute("data-theme", savedTheme);
  } catch (_) {}

  bindAuthUI();
  updateCloudPillUI();

  let user = null;
  try {
    ({ user } = await Api.me());
    await pullStore({ force: true });
  } catch (err) {
    setSyncStatus("error", err.message);
  }

  if (user && Sync.status === "ok") {
    currentUser = user;
    enterApp(store.accounts.find(a => a.id === user.id) || user);
  } else {
    renderLanding();
    $("landingView").style.display = "block";
    LandingFx.start();
  }
}

window.addEventListener("DOMContentLoaded", boot);
