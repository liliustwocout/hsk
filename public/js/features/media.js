/* Video bài giảng, IndexedDB, SEO, khoá/mở bài học */
/* ================= LƯU & PHÁT VIDEO TRỰC TIẾP + HỖ TRỢ SEO ================= */
function isDirectVideoUrl(url) {
  if (!url) return false;
  const s = String(url).trim();
  return /^https?:\/\/.+\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(s) || /^blob:/i.test(s);
}

function fmtFileSize(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}

function slugifyVi(str) {
  return stripTone(String(str || ""))
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "bai-giang";
}

// Lưu trữ tạm file video tải từ máy trên trình duyệt bằng IndexedDB
const IDB_NAME = "stralightvn_media_db";
const IDB_STORE = "videos";
window._idbVidUrls = window._idbVidUrls || {};

function openMediaDb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("Trình duyệt không hỗ trợ IndexedDB"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = () => reject(req.error || new Error("Không mở được bộ nhớ trình duyệt"));
  });
}

async function idbSaveVideo(key, blob) {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(blob, key);
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error("Lưu video thất bại")); };
  });
}

async function idbGetVideo(key) {
  try {
    const db = await openMediaDb();
    return await new Promise(resolve => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); resolve(null); };
    });
  } catch (_) {
    return null;
  }
}

async function idbDelVideo(key) {
  try {
    if (window._idbVidUrls && window._idbVidUrls[key]) {
      URL.revokeObjectURL(window._idbVidUrls[key]);
      delete window._idbVidUrls[key];
    }
    const db = await openMediaDb();
    await new Promise(resolve => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    });
  } catch (_) {}
}

function renderVideoPlayerMarkup(lesson) {
  if (!lesson) return "";
  if (lesson.videoType === "upload" && lesson.idbKey) {
    return `<div class="yt-box"><video data-idb-key="${esc(lesson.idbKey)}" controls playsinline preload="metadata"></video></div>`;
  }
  const link = String(lesson.link || "").trim();
  const vid = extractYtId(link);
  if (vid) {
    return `<div class="yt-box"><iframe src="https://www.youtube.com/embed/${vid}?rel=0" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
  }
  if ((lesson.videoType === "direct" || isDirectVideoUrl(link)) && (/^https?:\/\//i.test(link) || /^blob:/i.test(link))) {
    return `<div class="yt-box"><video src="${esc(link)}" controls playsinline preload="metadata"></video></div>`;
  }
  if (/^https?:\/\//i.test(link)) {
    return `<div style="margin-top:8px"><a class="btn ghost sm" href="${esc(link)}" target="_blank" rel="noopener">↗ Mở liên kết bài giảng</a></div>`;
  }
  return "";
}

async function hydrateIdbVideos(root) {
  const scope = root || document;
  const videos = scope.querySelectorAll("video[data-idb-key]");
  for (const v of videos) {
    const key = v.dataset.idbKey;
    if (!key) continue;
    try {
      let url = window._idbVidUrls[key];
      if (!url) {
        const blob = await idbGetVideo(key);
        if (!blob) {
          const box = v.parentElement;
          if (box && !box.querySelector(".idb-miss-note")) {
            const note = document.createElement("div");
            note.className = "idb-miss-note";
            note.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;color:#fff;font-size:13px;background:#1e293b";
            note.textContent = "Video này được lưu tạm trên trình duyệt/máy đã tải lên.";
            box.appendChild(note);
          }
          continue;
        }
        url = URL.createObjectURL(blob);
        window._idbVidUrls[key] = url;
      }
      if (v.src !== url) v.src = url;
    } catch (_) {}
  }
}

function copyTextSafe(text, okMsg) {
  try {
    const ta = document.createElement("textarea");
    ta.value = String(text || "");
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:-9999px;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    toast(ok ? (okMsg || "Đã sao chép!") : "Không sao chép tự động được, bạn hãy copy thủ công.");
  } catch (_) {
    toast("Không sao chép tự động được, bạn hãy copy thủ công.");
  }
}

function downloadTextFile(filename, content, mime) {
  try {
    const blob = new Blob([String(content || "")], { type: (mime || "text/plain") + ";charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Đã tải xuống ${filename}!`);
  } catch (_) {
    toast("Không tải xuống được file lúc này.");
  }
}

function getLessonTrialFlag(lesson) {
  if (!lesson) return false;
  return typeof lesson.isTrial === "boolean" ? lesson.isTrial : Boolean(lesson.isPublic);
}

// Đảm bảo mỗi cấp HSK (khóa học) chỉ có DUY NHẤT 1 bài học thử miễn phí
function setSingleTrialLesson(lessonId) {
  const target = store.lessons.find(l => l.id === lessonId);
  if (!target) return;
  const hskLv = Number(target.hsk || 1);
  for (const l of store.lessons) {
    if (Number(l.hsk || 1) === hskLv) {
      const active = l.id === lessonId;
      l.isTrial = active;
      l.isPublic = active;
    }
  }
  saveStore();
}

// Kiểm tra quyền xem bài giảng: Giảng viên xem hết; Khách/HS chưa đóng phí chỉ xem 1 bài học thử/khóa
function hasStudentUnlockedLesson(user, lesson) {
  if (!lesson) return false;
  if (user && user.role === "teacher") return true;
  if (getLessonTrialFlag(lesson)) return true;
  if (!user) return false;
  const acc = store.accounts.find(a => a.id === user.id) || user;
  const hskLv = Number(lesson.hsk || 1);
  if (Array.isArray(acc.unlockedHsk) && acc.unlockedHsk.map(Number).includes(hskLv)) return true;
  const paidFees = store.fees.filter(f => f.studentId === user.id && f.status === "paid");
  if (lesson.classId && paidFees.some(f => f.classId && f.classId === lesson.classId)) return true;
  const rx = new RegExp("hsk\\s*" + hskLv + "(?![0-9])", "i");
  return paidFees.some(f => rx.test(String(f.course || "")));
}

function openLockedLessonModal(lesson) {
  const hskLv = Number(lesson.hsk || 1);
  const course = COURSES.find(c => c.hsk === hskLv);
  const trialLesson = store.lessons.find(l => Number(l.hsk || 1) === hskLv && getLessonTrialFlag(l) && l.id !== lesson.id);
  const bk = store.bankInfo || { bank: "Vietcombank", accNo: "0123456789", accName: "STRALIGHTVN" };

  openModal("🔒 Bài giảng thuộc khóa học có phí", `
    <div style="text-align:center;padding:8px 0 12px">
      <div style="font-size:44px;line-height:1.1">🔒</div>
      <h3 style="margin:8px 0 4px">${esc(lesson.title)}</h3>
      <div><span class="tag">HSK ${hskLv}</span> ${classBadge(lesson.classId)} <span class="tag lock-tag">Cần mở khóa</span></div>
    </div>
    <div class="seo-note">
      Mỗi khóa học tại <b>stralightvn</b> chỉ mở <b>học thử miễn phí 1 bài duy nhất</b>.
      Bài giảng này thuộc nội dung đầy đủ của khóa <b>${esc(course ? course.title : "HSK " + hskLv)}</b>
      ${course ? `(học phí tham khảo: <b style="color:var(--red)">${esc(course.fee)}</b>)` : ""}.
    </div>
    ${currentUser ? `
      <div style="background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:13px;margin:10px 0">
        Để mở khóa tự động toàn bộ video khóa HSK ${hskLv}, bạn hãy hoàn thành học phí và chờ giảng viên xác nhận <b>Đã thu</b>:<br>
        • Ngân hàng: <b>${esc(bk.bank)}</b> · STK: <b>${esc(bk.accNo)}</b> (${esc(bk.accName)})
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:12px">
        ${trialLesson ? `<button class="btn ghost sm" type="button" id="lkTrialBtn">🎁 Xem bài học thử HSK ${hskLv}</button>` : ""}
        <button class="btn sm" type="button" id="lkFeeBtn">💳 Tới mục Học phí</button>
      </div>
    ` : `
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:14px">
        ${trialLesson ? `<button class="btn ghost sm" type="button" id="lkTrialBtn">🎁 Xem bài học thử HSK ${hskLv}</button>` : ""}
        <button class="btn ghost sm" type="button" id="lkLoginBtn">🔑 Đăng nhập học viên</button>
        <button class="btn sm" type="button" id="lkConsultBtn">📞 Đăng ký khóa học</button>
      </div>
    `}
  `);

  if ($("lkTrialBtn") && trialLesson) {
    $("lkTrialBtn").onclick = () => { closeModal(); openPublicLessonModal(trialLesson); };
  }
  if ($("lkFeeBtn")) {
    $("lkFeeBtn").onclick = () => { closeModal(); goTab("fees"); };
  }
  if ($("lkLoginBtn")) {
    $("lkLoginBtn").onclick = () => { closeModal(); openAuthModal("login"); };
  }
  if ($("lkConsultBtn")) {
    $("lkConsultBtn").onclick = () => {
      closeModal();
      const form = $("pubConsultForm");
      if (form) {
        form.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => $("cName")?.focus(), 400);
      }
    };
  }
}

function openStudentUnlockModal(studentId, onDone) {
  const stu = store.accounts.find(a => a.id === studentId);
  if (!stu) return;
  const curUnlocked = Array.isArray(stu.unlockedHsk) ? stu.unlockedHsk.map(Number) : [];
  openModal(`🔓 Mở khóa khóa học cho: ${stu.name}`, `
    <div class="mut" style="margin-bottom:8px">
      Tích chọn cấp HSK muốn mở khóa thủ công (ngoài việc tự mở khi khoản học phí chuyển sang <b>Đã thu</b>):
    </div>
    <div class="stu-pick-list" id="mUnkList">
      ${LV.map(l => `
        <label class="stu-pick-row">
          <input type="checkbox" data-hsk="${l}" ${curUnlocked.includes(l) ? "checked" : ""}>
          <div><b>Khóa HSK ${l}</b><div class="mut" style="font-size:12px">Mở toàn bộ bài giảng HSK ${l} cho học viên này</div></div>
        </label>`).join("")}
    </div>
    <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px">
      <button class="btn sm" id="mUnkDone" type="button">✔ Lưu &amp; Đóng</button>
    </div>
  `);
  $("mUnkList").querySelectorAll("input[type='checkbox']").forEach(cb => {
    cb.onchange = () => {
      const lv = Number(cb.dataset.hsk);
      const set = new Set(Array.isArray(stu.unlockedHsk) ? stu.unlockedHsk.map(Number) : []);
      if (cb.checked) set.add(lv); else set.delete(lv);
      stu.unlockedHsk = Array.from(set).sort((a, b) => a - b);
      saveStore();
    };
  });
  $("mUnkDone").onclick = () => {
    closeModal();
    if (typeof onDone === "function") onDone();
    toast(`Đã cập nhật quyền xem bài giảng cho ${stu.name}!`);
  };
}

function openPublicLessonModal(lesson) {
  if (!lesson) return;
  if (!hasStudentUnlockedLesson(currentUser, lesson)) {
    openLockedLessonModal(lesson);
    return;
  }
  const isTrial = getLessonTrialFlag(lesson);
  const player = renderVideoPlayerMarkup(lesson);
  const slug = lesson.seoSlug || slugifyVi(lesson.title);
  openModal(`🎬 ${lesson.title}`, `
    <div style="margin-bottom:8px">
      <span class="tag">HSK ${esc(lesson.hsk || 1)}</span>
      ${isTrial ? '<span class="tag pub-on">🎁 Bài học thử miễn phí (1 bài/khóa)</span>' : '<span class="tag paid">✅ Đã mở khóa đầy đủ</span>'}
      ${lesson.fileName ? `<span class="tag cls-tag">📁 ${esc(lesson.fileName)}</span>` : ""}
    </div>
    ${player || '<div class="seo-note">Bài giảng này chưa gắn video phát trực tiếp. Giảng viên sẽ cập nhật video sớm!</div>'}
    <div style="margin-top:10px;line-height:1.6">${esc(lesson.desc || "")}</div>
    ${lesson.seoKeywords ? `<div class="mut" style="margin-top:8px;font-size:12px">Từ khóa: ${esc(lesson.seoKeywords)}</div>` : ""}
    <div class="mut" style="margin-top:6px;font-size:12px">Đường dẫn SEO gợi ý: <code>/bai-giang/${esc(slug)}</code></div>
    ${!currentUser ? `
      <div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="mut" style="font-size:12.5px">Muốn mở toàn bộ khóa học &amp; làm bài tập HSK?</span>
        <button class="btn sm" type="button" id="pubModReg">Đăng ký học ngay</button>
      </div>
    ` : ""}
  `);
  hydrateIdbVideos($("modalBody"));
  if ($("pubModReg")) {
    $("pubModReg").onclick = () => { closeModal(); openAuthModal("reg"); };
  }
}

function openSeoSitemapModal() {
  const defaultDomain = /^https?:\/\//.test(window.location.origin) ? window.location.origin : "https://stralightvn.com";
  const buildFiles = domainRaw => {
    const domain = String(domainRaw || defaultDomain).trim().replace(/\/+$/, "");
    const pubLessons = store.lessons.filter(l => getLessonTrialFlag(l));
    const urlEntries = [
      `  <url>\n    <loc>${domain}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      ...pubLessons.map(l => {
        const slug = l.seoSlug || slugifyVi(l.title);
        return `  <url>\n    <loc>${domain}/bai-giang/${esc(slug)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
      })
    ].join("\n");
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>`;
    const robots = `User-agent: *\nAllow: /\nSitemap: ${domain}/sitemap.xml\n`;
    return { sitemap, robots, pubCount: pubLessons.length };
  };

  const init = buildFiles(defaultDomain);
  openModal("🚀 Đưa trang chủ & bài học thử lên Google (SEO)", `
    <div class="seo-note">
      <b>Mỗi khóa chỉ đưa đúng 1 bài học thử lên Google (các bài trả phí giữ khóa riêng):</b><br>
      1. Lưu video thật lên <b>Cloudflare R2 / Bunny.net Stream</b> rồi dán link trực tiếp.<br>
      2. Tích <b>🎁 Đặt làm bài học thử duy nhất</b> cho 1 bài mỗi khóa HSK (hiện có <b>${init.pubCount}</b> bài học thử mở công khai).<br>
      3. Đưa web lên hosting gắn <b>tên miền riêng</b> và tải 2 file <code>sitemap.xml</code>, <code>robots.txt</code> bên dưới lên thư mục gốc.<br>
      4. Xác minh tên miền trong <b>Google Search Console</b> → gửi <code>/sitemap.xml</code>.
    </div>
    <div style="margin-bottom:8px">
      <label>Tên miền web của bạn</label>
      <input id="seoDomain" value="${esc(defaultDomain)}" placeholder="https://stralightvn.com">
    </div>
    <label>Nội dung <code>sitemap.xml</code></label>
    <textarea id="seoSitemap" rows="6" readonly style="font-size:12px;font-family:ui-monospace,monospace"></textarea>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px">
      <button class="btn ghost sm" type="button" id="copySm">📋 Copy sitemap.xml</button>
      <button class="btn sm" type="button" id="dlSm">⬇ Tải sitemap.xml</button>
    </div>
    <label>Nội dung <code>robots.txt</code></label>
    <textarea id="seoRobots" rows="3" readonly style="font-size:12px;font-family:ui-monospace,monospace"></textarea>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
      <button class="btn ghost sm" type="button" id="copyRb">📋 Copy robots.txt</button>
      <button class="btn sm" type="button" id="dlRb">⬇ Tải robots.txt</button>
    </div>
  `);

  const sync = () => {
    const f = buildFiles($("seoDomain").value);
    $("seoSitemap").value = f.sitemap;
    $("seoRobots").value = f.robots;
  };
  sync();
  $("seoDomain").oninput = sync;
  $("copySm").onclick = () => copyTextSafe($("seoSitemap").value, "Đã sao chép sitemap.xml!");
  $("dlSm").onclick = () => downloadTextFile("sitemap.xml", $("seoSitemap").value, "application/xml");
  $("copyRb").onclick = () => copyTextSafe($("seoRobots").value, "Đã sao chép robots.txt!");
  $("dlRb").onclick = () => downloadTextFile("robots.txt", $("seoRobots").value, "text/plain");
}
