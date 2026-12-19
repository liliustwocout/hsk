/* Tiện ích dùng chung: escape, toast, modal, hằng số */
const normEmail = a => String((typeof a === "string" ? a : (a && a.email)) || "").trim().toLowerCase();

function isSafeToRerenderMain() {
  if (!currentUser) return false;
  if ($("modalBg")?.classList.contains("show")) return false;
  if (activeExam) return false;
  if (_recState && _recState.key) return false;
  const activeEl = document.activeElement;
  if (activeEl && $("main")?.contains(activeEl) && /^(INPUT|TEXTAREA|SELECT)$/.test(activeEl.tagName)) return false;
  // Đang nhập dở trong trang thì không vẽ lại, kẻo mất chữ vừa gõ.
  const dirty = el => (el.type === "checkbox" || el.type === "radio" ? el.checked !== el.defaultChecked : el.value !== el.defaultValue);
  if ([...($("main")?.querySelectorAll("input,textarea") || [])].some(dirty)) return false;
  const liveTabs = ["home", "classes", "students", "fees", "lessons", "hw", "exams", "flashcard", "grammar", "cal", "bank", "prog"];
  return liveTabs.includes(curTab);
}

const LV = [1, 2, 3, 4, 5, 6];
const WORDS_TARGET = [300, 500, 1000, 2000, 3600, 5400];

const COURSES = [
  { hsk: 1, title: "HSK 1 – Sơ cấp 1", desc: "Bắt đầu từ con số 0, phát âm Pinyin và 300 từ vựng chuẩn 3.0.", fee: "5.000.000đ" },
  { hsk: 2, title: "HSK 2 – Sơ cấp 2", desc: "Giao tiếp đời thường tự tin với 500 từ vựng cốt lõi.", fee: "5.000.000đ" },
  { hsk: 3, title: "HSK 3 – Trung cấp 1", desc: "Nắm vững 1.000 từ, đọc viết đoạn văn tiếng Trung cơ bản.", fee: "5.400.000đ" },
  { hsk: 4, title: "HSK 4 – Trung cấp 2", desc: "2.000 từ vựng, giao tiếp & làm việc chuyên nghiệp.", fee: "8.800.000đ" },
  { hsk: 5, title: "HSK 5 – Cao cấp 1", desc: "3.600 từ, đọc báo chí và xem phim không cần phụ đề.", fee: "12.800.000đ" },
  { hsk: 6, title: "HSK 6 – Cao cấp 2", desc: "5.400 từ, sử dụng tiếng Trung linh hoạt như người bản xứ.", fee: "Liên hệ" }
];

/** Khóa học do admin quản lý nằm trong store; cập nhật danh sách COURSES dùng chung cho mọi màn hình. */
function applyCourses(list) {
  if (!Array.isArray(list) || !list.length) return;
  const sorted = [...list].filter(c => c.published !== false).sort((a, b) => (a.order ?? a.hsk) - (b.order ?? b.hsk));
  if (sorted.length) COURSES.splice(0, COURSES.length, ...sorted);
}

/** Giá khóa học: giá gốc, % giảm (còn hạn hay không) và giá sau giảm. price = 0 hoặc thiếu → dùng chữ trong "fee". */
function coursePrice(c) {
  const parsed = Number(String(c.fee || "").replace(/\D/g, "")) || 0;
  const price = Number(c.price) > 0 ? Number(c.price) : (/\d/.test(String(c.fee || "")) ? parsed : 0);
  const pct = Math.min(90, Math.max(0, Number(c.discountPct) || 0));
  const ends = c.discountEnds || "";
  const today = todayStr();
  const active = price > 0 && pct > 0 && (!ends || ends >= today);
  return { price, pct, ends, active, final: active ? Math.round(price * (100 - pct) / 100) : price };
}

/** HTML hiển thị giá: gạch giá gốc + giá sau giảm + nhãn %. */
function priceHtml(c) {
  const p = coursePrice(c);
  if (!p.price) return `<b class="price-now">${esc(c.fee || "Liên hệ")}</b>`;
  if (!p.active) return `<b class="price-now">${fmtVnd(p.price)}</b>`;
  return `<s class="price-old">${fmtVnd(p.price)}</s> <b class="price-now">${fmtVnd(p.final)}</b> <span class="tag disc">Giảm ${p.pct}%</span>`;
}

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const genId = () => "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
const fmtVnd = n => Number(n || 0).toLocaleString("vi-VN") + "đ";
/** Ngày hôm nay theo giờ máy người dùng (toISOString là giờ UTC: ở Việt Nam trước 7 giờ sáng sẽ ra hôm qua). */
const todayStr = () => {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** "2026-12-20" → "20/12/2026" */
const fmtDay = d => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || "")) ? d.split("-").reverse().join("/") : String(d || ""));
const fmtTime = ts => new Date(ts).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });

let _toastTimer = null;
function toast(msg) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => { el.style.display = "none"; }, 3200);
}

function openModal(title, html) {
  $("modalTitle").textContent = title;
  $("modalBody").innerHTML = html;
  $("modalBg").classList.add("show");
}

function closeModal() {
  $("modalBg").classList.remove("show");
  $("modalBody").innerHTML = "";
}


function speakZh(text, rate) {
  try {
    if (!("speechSynthesis" in window)) { toast("Trình duyệt chưa hỗ trợ đọc giọng nói."); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = Number(rate) || 0.88;
    window.speechSynthesis.speak(u);
  } catch (_) { toast("Không phát được âm thanh."); }
}

function extractYtId(url) {
  if (!url) return "";
  const s = String(url).trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
}
