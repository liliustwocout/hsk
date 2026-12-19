/* Kho dữ liệu phía FE + đồng bộ với BE.
 *
 * - `store` là bản sao dữ liệu máy chủ cho vai trò hiện tại (khách / học sinh / giảng viên).
 * - Các màn hình cứ sửa `store` rồi gọi saveStore() như trước; ở đây tính phần khác biệt
 *   so với bản đã đồng bộ (baseline) và chỉ gửi phần đó lên /api/store.
 * - BE là nơi quyết định quyền; FE chỉ phản ánh kết quả (bản ghi bị từ chối sẽ được kéo về lại).
 */

const SYNC_COLS = [
 "courses", "classes", "fees", "lessons", "hw", "submissions", "vocab", "exams", "examResults",
 "grammar", "shadow", "dictation", "dictationResults", "bank", "cal", "plans", "lessonProgress", "practiceResults",
];

const emptyStore = () => ({
  accounts: [], courses: [], classes: [], _classesInit: false, fees: [],
  bankInfo: { bank: "", accNo: "", accName: "" },
  lessons: [], hw: [], submissions: [], vocab: [], exams: [], examResults: [], grammar: [],
  shadow: [], dictation: [], dictationResults: [], studioProgress: {}, bank: [], cal: [], plans: [], lessonProgress: [], practiceResults: [],
  progress: { l1: 0, l2: 0, l3: 0, l4: 0, l5: 0, l6: 0 },
  meta: { studentCount: 0, vocabCount: 0, features: [] },
});

let store = emptyStore();

/** Phần ngoài giai đoạn 1 có đang bật không (máy chủ quyết định qua biến FEATURES). */
const hasFeature = name => ((store.meta && store.meta.features) || []).includes(name);

const Sync = {
  status: "loading", // loading | ok | saving | error
  detail: "",
  base: {},          // { [col]: Map(id -> json) } đã đồng bộ với server
  baseAccounts: new Map(),
  baseProgress: new Map(),
  baseSettings: "",
  timer: null,
  inflight: false,
  again: false,
  lastSig: "",
  poller: null,
};

const settingsOf = s => ({ bankInfo: s.bankInfo || {}, progress: s.progress || {}, _classesInit: Boolean(s._classesInit), _trialInit: Boolean(s._trialInit) });
const mapOf = list => new Map((list || []).filter(x => x && x.id != null).map(x => [String(x.id), JSON.stringify(x)]));

function captureBaseline() {
  Sync.base = {};
  for (const c of SYNC_COLS) Sync.base[c] = mapOf(store[c]);
  Sync.baseAccounts = mapOf(store.accounts);
  Sync.baseProgress = new Map(Object.entries(store.studioProgress || {}).map(([k, v]) => [k, JSON.stringify(v || {})]));
  Sync.baseSettings = JSON.stringify(settingsOf(store));
}

/** Đánh dấu một tài khoản vừa được server tạo là "đã đồng bộ" để không bị gửi lại. */
function markAccountSynced(acc) {
  Sync.baseAccounts.set(String(acc.id), JSON.stringify(acc));
}

/* ---------------- Trạng thái hiển thị ---------------- */

function setSyncStatus(status, detail) {
  Sync.status = status;
  Sync.detail = detail || "";
  updateCloudPillUI();
}

function updateCloudPillUI() {
  const map = {
    loading: ["loading", "Đang kết nối…", "Đang tải dữ liệu từ máy chủ…"],
    ok: ["ok", "Đã đồng bộ", "Dữ liệu đang dùng chung trên mọi máy và điện thoại. Bấm để làm mới."],
    saving: ["loading", "Đang lưu…", "Đang gửi thay đổi lên máy chủ…"],
    error: ["err", "Mất kết nối", Sync.detail || "Không kết nối được máy chủ. Bấm để thử lại."],
  };
  const [cls, label, title] = map[Sync.status] || map.loading;
  for (const id of ["pubCloudBtn", "appCloudBtn"]) {
    const el = $(id);
    if (!el) continue;
    el.className = "cloud-pill " + cls;
    el.textContent = label;
    el.title = title;
  }
}

/** Dữ liệu luôn nằm ở máy chủ nên "cloud" luôn sẵn sàng; giữ tên cũ cho các màn hình đang dùng. */
const isCloudReady = () => true;

/* ---------------- Kéo dữ liệu từ server ---------------- */

function applyServerStore(data) {
  store = { ...emptyStore(), ...data };
  for (const c of SYNC_COLS) if (!Array.isArray(store[c])) store[c] = [];
  if (!store.studioProgress || typeof store.studioProgress !== "object") store.studioProgress = {};
  captureBaseline();
  applyCourses(store.courses);
  if (currentUser) {
    const fresh = store.accounts.find(a => a.id === currentUser.id);
    if (fresh) {
      currentUser = fresh;
      if ($("hdrName")) $("hdrName").textContent = fresh.name;
    }
  }
}

/**
 * @param {{ force?: boolean }} opt force: bỏ qua việc hoãn khi đang có thay đổi chưa gửi
 * @returns {Promise<boolean>} true nếu dữ liệu có thay đổi
 */
async function pullStore(opt = {}) {
  if (!opt.force && (Sync.timer || Sync.inflight)) return false;
  try {
    const data = await Api.loadStore();
    // Trong lúc chờ tải, người dùng có thể vừa sửa gì đó: giữ bản sửa, lần sau tải lại.
    if (!opt.force && (Sync.timer || Sync.inflight)) return false;
    const sig = JSON.stringify(data);
    const changed = sig !== Sync.lastSig;
    Sync.lastSig = sig;
    if (changed || opt.force) applyServerStore(data);
    if (Sync.status !== "ok") setSyncStatus("ok");
    return changed;
  } catch (err) {
    setSyncStatus("error", err.message);
    return false;
  }
}

function refreshVisibleView() {
  if (currentUser) {
    if (isSafeToRerenderMain()) renderMain();
  } else if ($("landingView") && $("landingView").style.display !== "none") {
    const ae = document.activeElement;
    if (!ae || !$("pubConsultForm")?.contains(ae)) renderLanding();
  }
}

function startPolling() {
  stopPolling();
  Sync.poller = setInterval(async () => {
    if (document.hidden || !currentUser) return;
    if (await pullStore()) refreshVisibleView();
  }, POLL_MS);
}

function stopPolling() {
  if (Sync.poller) clearInterval(Sync.poller);
  Sync.poller = null;
}

document.addEventListener("visibilitychange", async () => {
  if (!document.hidden && currentUser && (await pullStore())) refreshVisibleView();
});

/* ---------------- Đẩy thay đổi lên server ---------------- */

function computeChanges() {
  const upserts = {}, deletes = {}, nextBase = {};
  let count = 0;

  const diffList = (key, list, base, target) => {
    const cur = new Map();
    for (const item of list || []) {
      if (!item || item.id == null) continue;
      const id = String(item.id);
      const json = JSON.stringify(item);
      cur.set(id, json);
      if (base.get(id) !== json) { (upserts[key] ||= []).push(item); count++; }
    }
    for (const id of base.keys()) if (!cur.has(id)) { (deletes[key] ||= []).push(id); count++; }
    target.set(key, cur);
  };

  const nb = new Map();
  for (const c of SYNC_COLS) diffList(c, store[c], Sync.base[c] || new Map(), nb);
  diffList("accounts", store.accounts, Sync.baseAccounts, nb);

  const progress = {}, nextProg = new Map();
  for (const [k, v] of Object.entries(store.studioProgress || {})) {
    const json = JSON.stringify(v || {});
    nextProg.set(k, json);
    if (Sync.baseProgress.get(k) !== json) { progress[k] = v || {}; count++; }
  }

  let settings = null;
  const settingsJson = JSON.stringify(settingsOf(store));
  if (currentUser && (currentUser.role === "teacher" || currentUser.role === "admin") && settingsJson !== Sync.baseSettings) { settings = settingsOf(store); count++; }

  return { count, payload: { upserts, deletes, progress, settings }, next: { cols: nb, nextProg, settingsJson } };
}

function commitBaseline(next) {
  for (const c of SYNC_COLS) Sync.base[c] = next.cols.get(c);
  Sync.baseAccounts = next.cols.get("accounts");
  Sync.baseProgress = next.nextProg;
  Sync.baseSettings = next.settingsJson;
}

async function flushSync() {
  clearTimeout(Sync.timer);
  Sync.timer = null;
  if (!currentUser) return;
  if (Sync.inflight) { Sync.again = true; return; }

  const { count, payload, next } = computeChanges();
  if (!count) { if (Sync.status === "saving") setSyncStatus("ok"); return; }

  Sync.inflight = true;
  setSyncStatus("saving");
  try {
    const res = await Api.sync(payload);
    commitBaseline(next);
    if (res.rejected && res.rejected.length) {
      toast(`Máy chủ từ chối ${res.rejected.length} thay đổi: ${res.rejected[0].reason}`);
      Sync.inflight = false;
      await pullStore({ force: true });
      refreshVisibleView();
    }
    setSyncStatus("ok");
  } catch (err) {
    if (err.status === 401) {
      toast("Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.");
      forceLogoutLocal();
    } else {
      setSyncStatus("error", err.message);
      toast("Chưa lưu được lên máy chủ: " + err.message);
    }
  } finally {
    Sync.inflight = false;
    if (Sync.again) { Sync.again = false; scheduleSync(); }
  }
}

function scheduleSync() {
  clearTimeout(Sync.timer);
  Sync.timer = setTimeout(flushSync, SYNC_DEBOUNCE_MS);
}

/** Các màn hình gọi hàm này sau khi sửa `store`. */
function saveStore() {
  if (!currentUser) return; // khách không có quyền ghi
  scheduleSync();
}

/** Gửi nốt thay đổi đang chờ (dùng trước khi rời trang / đăng xuất). */
async function flushNow() {
  if (Sync.timer || Sync.again) await flushSync();
  while (Sync.inflight) await new Promise(r => setTimeout(r, 50));
}

window.addEventListener("pagehide", () => { if (Sync.timer) flushSync(); });
