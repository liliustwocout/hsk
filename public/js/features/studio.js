/* Studio Dictation & Shadowing (YouTube) */
/* ================= STUDIO DICTATION & SHADOWING (YOUTUBE) ================= */
let _st = {
  mode: "dictation",     // "dictation" | "shadow"
  lessonId: null,
  quickLesson: null,     // Bài học tạm khi học sinh dán link YouTube bất kỳ
  idx: 0,
  speed: 1,
  loop: false,
  maskSub: false,        // Che dải phụ đề gốc trên video
  hideList: false,       // Ẩn danh sách câu (Alt+U)
  hideListSub: false,    // Ẩn nội dung sub trong danh sách bên phải
  listenOnly: false,     // Chỉ nghe (tự chuyển câu)
  muted: false,
  filter: "all",         // "all" | "wrong" | "todo"
  showHint: false,
  showShadowRef: true,
  clsFilter: "all",
  hskFilter: 0,
  lastCheck: null,       // { sid, html, pct, status, aiText }
  draftMap: {},
  spokenMap: {},
  audioMap: {},
  aiMap: {},
  showCreate: false,
  showQuick: false
};

let _stYT = null;
let _stYTVid = "";
let _stPollTimer = null;
let _stPlayingSent = false;
let _stLoopTtsTimer = null;
let _ytApiPromise = null;
let _stKeyBound = false;

function ensureYouTubeAPI() {
  if (window.YT && window.YT.Player) return Promise.resolve(true);
  if (_ytApiPromise) return _ytApiPromise;
  _ytApiPromise = new Promise(resolve => {
    let done = false;
    const finish = ok => { if (!done) { done = true; resolve(ok); } };
    const timer = setTimeout(() => finish(Boolean(window.YT && window.YT.Player)), 4500);
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") try { prevReady(); } catch (_) {}
      clearTimeout(timer);
      finish(true);
    };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => { clearTimeout(timer); finish(false); };
      document.head.appendChild(s);
    }
  });
  return _ytApiPromise;
}

function fmtTs(sec) {
  if (sec === null || sec === undefined || isNaN(sec)) return "00:00";
  const s = Math.max(0, Math.floor(Number(sec)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function parseTs(str) {
  if (!str) return null;
  const clean = String(str).trim().replace(",", ".");
  const parts = clean.split(":").map(Number);
  if (parts.some(n => isNaN(n) || n < 0)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return null;
}

// Tự động nhận diện 3 định dạng: file phụ đề SRT, dòng phân cách dấu | (có/không mốc thời gian), hoặc dòng chữ Hán thuần
function parseTranscript(raw, prefix) {
  const txt = String(raw || "").replace(/\r\n/g, "\n").trim();
  if (!txt) return [];
  const pfx = prefix || genId();
  const out = [];

  if (txt.includes("-->")) {
    const blocks = txt.split(/\n{2,}/);
    blocks.forEach((blk, bi) => {
      const lines = blk.split("\n").map(l => l.trim()).filter(Boolean);
      const tsIdx = lines.findIndex(l => l.includes("-->"));
      if (tsIdx < 0) return;
      const m = lines[tsIdx].split("-->");
      const start = parseTs(m[0]);
      const end = parseTs(m[1]);
      const body = lines.slice(tsIdx + 1).filter(Boolean);
      if (!body.length) return;
      const hz = body[0];
      let py = "", vi = "";
      if (body.length >= 3) { py = body[1]; vi = body.slice(2).join(" "); }
      else if (body.length === 2) {
        if (/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]|^[a-zA-Z0-9\s,.!?'"-]+$/.test(body[1])) py = body[1];
        else vi = body[1];
      }
      out.push({ id: `${pfx}_s${bi + 1}`, start, end, hz, py, vi });
    });
    return out;
  }

  const lines = txt.split("\n").map(l => l.trim()).filter(Boolean);
  lines.forEach((ln, li) => {
    const cols = ln.split("|").map(c => c.trim());
    let start = null, end = null, hz = "", py = "", vi = "";
    if (cols.length >= 2 && /^\d{1,2}(:\d{2}){1,2}(\s*-\s*\d{1,2}(:\d{2}){1,2})?$/.test(cols[0])) {
      const ts = cols[0].split("-").map(x => parseTs(x));
      start = ts[0];
      end = ts.length > 1 ? ts[1] : null;
      hz = cols[1] || "";
      py = cols[2] || "";
      vi = cols[3] || "";
    } else if (cols.length >= 2) {
      hz = cols[0] || "";
      py = cols[1] || "";
      vi = cols[2] || "";
    } else {
      hz = cols[0];
    }
    if (hz) out.push({ id: `${pfx}_s${li + 1}`, start, end, hz, py, vi });
  });

  // Tự gán mốc kết thúc cho dòng chỉ có mốc bắt đầu
  for (let i = 0; i < out.length; i++) {
    if (out[i].start !== null && out[i].end === null) {
      const nextStart = out[i + 1] && out[i + 1].start !== null ? out[i + 1].start : null;
      out[i].end = nextStart !== null && nextStart > out[i].start ? nextStart : out[i].start + 5;
    }
  }
  return out;
}

function formatSentencesToText(sentences) {
  return (sentences || []).map(s => {
    const ts = s.start !== null && s.start !== undefined
      ? `${fmtTs(s.start)}${s.end !== null && s.end !== undefined ? " - " + fmtTs(s.end) : ""} | `
      : "";
    return `${ts}${s.hz || ""} | ${s.py || ""} | ${s.vi || ""}`;
  }).join("\n");
}

function getLessonSentences(lesson) {
  if (!lesson) return [];
  if (Array.isArray(lesson.sentences) && lesson.sentences.length) return lesson.sentences;
  const raw = String(lesson.text || lesson.hz || "").trim();
  if (!raw) return [];
  const parts = raw.split(/(?<=[。！？；!?])/).map(x => x.trim()).filter(Boolean);
  if (parts.length <= 1) {
    return [{ id: `${lesson.id}_s1`, start: null, end: null, hz: raw, py: lesson.py || "", vi: lesson.vi || "" }];
  }
  return parts.map((p, i) => ({
    id: `${lesson.id}_s${i + 1}`, start: null, end: null, hz: p,
    py: i === 0 ? (lesson.py || "") : "", vi: i === 0 ? (lesson.vi || "") : ""
  }));
}

function getStudioProgKey(lessonId, mode) {
  const uid = currentUser ? currentUser.id : "guest";
  return `${uid}::${mode}::${lessonId}`;
}

function getStudioProg(lessonId, mode) {
  if (!store.studioProgress || typeof store.studioProgress !== "object") store.studioProgress = {};
  const k = getStudioProgKey(lessonId, mode);
  if (!store.studioProgress[k]) store.studioProgress[k] = {};
  return store.studioProgress[k];
}

function setSentenceProg(lessonId, mode, sid, status, extra) {
  const p = getStudioProg(lessonId, mode);
  p[sid] = { ...(p[sid] || {}), status, ...(extra || {}), updatedAt: Date.now() };
  saveStore();
}

function getStudioList(mode) {
  const pool = mode === "shadow" ? store.shadow : store.dictation;
  return (pool || []).filter(item =>
    (!_st.hskFilter || Number(item.hsk) === Number(_st.hskFilter)) &&
    canViewByClass(item.classId, _st.clsFilter)
  );
}

function getActiveLesson() {
  if (_st.quickLesson && _st.lessonId === _st.quickLesson.id) return _st.quickLesson;
  const list = getStudioList(_st.mode);
  if (!_st.lessonId || !list.some(x => x.id === _st.lessonId)) {
    const otherPool = _st.mode === "shadow" ? store.dictation : store.shadow;
    const cross = _st.lessonId && otherPool.find(x => x.id === _st.lessonId);
    if (cross) return cross;
    _st.lessonId = list[0] ? list[0].id : null;
  }
  return list.find(x => x.id === _st.lessonId) || null;
}

// So sánh LCS (Longest Common Subsequence) để tô màu chính xác kể cả khi thiếu/dư chữ
function diffZhLCS(targetRaw, typedRaw) {
  const t = String(targetRaw || "").replace(/[^\u4e00-\u9fff]/g, "").split("");
  const u = String(typedRaw || "").replace(/[^\u4e00-\u9fff]/g, "").split("");
  const n = t.length, m = u.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = t[i] === u[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  let i = 0, j = 0, correct = 0, html = "";
  while (i < n && j < m) {
    if (t[i] === u[j]) {
      correct++;
      html += `<span class="diff-ok">${esc(t[i])}</span>`;
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      html += `<span class="diff-miss" title="Thiếu chữ">${esc(t[i])}</span>`;
      i++;
    } else {
      html += `<span class="diff-err" title="Dư/sai chữ">${esc(u[j])}</span>`;
      j++;
    }
  }
  while (i < n) { html += `<span class="diff-miss" title="Thiếu chữ">${esc(t[i])}</span>`; i++; }
  while (j < m) { html += `<span class="diff-err" title="Dư chữ">${esc(u[j])}</span>`; j++; }
  const pct = n ? Math.round((correct / n) * 100) : 0;
  return { correct, total: n, pct, html };
}

function renderRubyLine(hz, py) {
  const cleanHz = String(hz || "").trim();
  const cleanPy = String(py || "").trim();
  if (!cleanPy) return `<div style="font-size:16.5px;font-weight:700;color:var(--ink)">${esc(cleanHz)}</div>`;
  const hzTokens = cleanHz.split(/\s+/).filter(Boolean);
  const pyTokens = cleanPy.split(/\s+/).filter(Boolean);
  // Căn từng từ khi cả chữ Hán và Pinyin đều được tách khoảng trắng tương ứng
  if (hzTokens.length > 1 && hzTokens.length === pyTokens.length) {
    return `<div class="st-ruby-line">${hzTokens.map((h, i) => `
      <span class="st-ruby-tok"><small>${esc(pyTokens[i])}</small><span>${esc(h)}</span></span>
    `).join("")}</div>`;
  }
  return `
    <div style="font-size:11.5px;color:var(--mut);line-height:1.2;margin-bottom:2px">${esc(cleanPy)}</div>
    <div style="font-size:16.5px;font-weight:700;color:var(--ink);line-height:1.35">${esc(cleanHz.replace(/\s+/g, ""))}</div>
  `;
}

function stopStudioEngine() {
  if (_stPollTimer) { clearInterval(_stPollTimer); _stPollTimer = null; }
  if (_stLoopTtsTimer) { clearTimeout(_stLoopTtsTimer); _stLoopTtsTimer = null; }
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (_) {}
  if (_stYT && typeof _stYT.destroy === "function") {
    try { _stYT.destroy(); } catch (_) {}
  }
  _stYT = null;
  _stYTVid = "";
  _stPlayingSent = false;
  if (_stKeyBound) {
    document.removeEventListener("keydown", handleStudioKeydown);
    _stKeyBound = false;
  }
}

function playStudioSentence(forceTts) {
  const lesson = getActiveLesson();
  if (!lesson) return;
  const sents = getLessonSentences(lesson);
  const s = sents[_st.idx];
  if (!s) return;
  if (_stLoopTtsTimer) { clearTimeout(_stLoopTtsTimer); _stLoopTtsTimer = null; }

  const canYtSeek = !forceTts && _stYT && typeof _stYT.seekTo === "function" && s.start !== null && s.start !== undefined;
  if (canYtSeek) {
    try {
      window.speechSynthesis && window.speechSynthesis.cancel();
      _stPlayingSent = true;
      _stYT.setPlaybackRate(_st.speed);
      if (_st.muted) _stYT.mute(); else _stYT.unMute();
      _stYT.seekTo(Number(s.start), true);
      _stYT.playVideo();
      return;
    } catch (_) {}
  }

  // Fallback sang giọng đọc chuẩn Bắc Kinh (TTS) khi không có mốc thời gian hoặc người dùng chọn TTS
  const cleanHz = String(s.hz || "").replace(/\s+/g, "");
  try {
    if (!("speechSynthesis" in window)) { toast("Trình duyệt chưa hỗ trợ đọc giọng nói."); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cleanHz);
    u.lang = "zh-CN";
    u.rate = _st.speed;
    u.onend = () => {
      if (curTab !== "shadow" && curTab !== "dictation") return;
      if (_st.loop) {
        _stLoopTtsTimer = setTimeout(() => playStudioSentence(true), 550);
      } else if (_st.listenOnly) {
        _stLoopTtsTimer = setTimeout(() => {
          const all = getLessonSentences(getActiveLesson());
          if (_st.idx < all.length - 1) {
            _st.idx++;
            updateStudioPractice();
            updateStudioSidebar();
            updateStudioTimeBadge();
            playStudioSentence(true);
          }
        }, 650);
      }
    };
    window.speechSynthesis.speak(u);
  } catch (_) {
    toast("Không phát được âm thanh câu này.");
  }
}

function updateStudioTimeBadge() {
  const lesson = getActiveLesson();
  const sents = getLessonSentences(lesson);
  const badge = $("stSentBadge");
  if (badge) badge.textContent = sents.length ? `Câu ${_st.idx + 1}/${sents.length}` : "Câu 0/0";
  const timeEl = $("stTimeText");
  if (timeEl) {
    let curT = 0, durT = 0;
    try {
      if (_stYT && typeof _stYT.getCurrentTime === "function") {
        curT = _stYT.getCurrentTime() || 0;
        durT = _stYT.getDuration() || 0;
      }
    } catch (_) {}
    timeEl.textContent = `🕒 ${fmtTs(curT)} / ${fmtTs(durT)}`;
  }
}

function startStudioPoll() {
  if (_stPollTimer) clearInterval(_stPollTimer);
  _stPollTimer = setInterval(() => {
    if (curTab !== "shadow" && curTab !== "dictation") { stopStudioEngine(); return; }
    updateStudioTimeBadge();
    if (!_stYT || typeof _stYT.getCurrentTime !== "function") return;
    const lesson = getActiveLesson();
    const sents = getLessonSentences(lesson);
    const s = sents[_st.idx];
    if (!s || s.end === null || s.end === undefined) return;
    try {
      const state = _stYT.getPlayerState ? _stYT.getPlayerState() : -1;
      if (state !== 1) return; // 1 = PLAYING
      const curT = _stYT.getCurrentTime() || 0;
      if (_stPlayingSent && curT >= Number(s.end) - 0.08) {
        if (_st.loop) {
          _stYT.seekTo(Number(s.start || 0), true);
          _stYT.playVideo();
        } else if (_st.listenOnly) {
          if (_st.idx < sents.length - 1) {
            _st.idx++;
            updateStudioPractice();
            updateStudioSidebar();
            updateStudioTimeBadge();
            playStudioSentence(false);
          } else {
            _stYT.pauseVideo();
            _stPlayingSent = false;
          }
        } else {
          _stYT.pauseVideo();
          _stPlayingSent = false;
        }
      }
    } catch (_) {}
  }, 200);
}

async function initStudioYTPlayer(vid) {
  const wrap = $("stYtHost");
  if (!wrap) return;
  if (_stYT && _stYTVid === vid) return;
  if (_stYT && typeof _stYT.destroy === "function") {
    try { _stYT.destroy(); } catch (_) {}
  }
  _stYT = null;
  _stYTVid = vid;
  if (!vid) {
    wrap.innerHTML = `<div class="st-yt-empty"><div style="font-size:36px;margin-bottom:6px">🎧</div><b>Bài luyện nghe giọng chuẩn Bắc Kinh (TTS)</b><div style="font-size:12.5px;opacity:.75;margin-top:4px">Bấm <b>🔊 Nghe câu</b> hoặc nhấn <span class="st-kbd" style="background:rgba(255,255,255,.15);color:#fff">Ctrl+Space</span> để phát từng câu.</div></div>`;
    return;
  }

  wrap.innerHTML = `<div id="stYtMount"></div>`;
  const ok = await ensureYouTubeAPI();
  if (curTab !== "shadow" && curTab !== "dictation") return;
  const mount = $("stYtMount");
  if (!mount) return;

  if (!ok || !window.YT || !window.YT.Player) {
    wrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${vid}?rel=0" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>`;
    return;
  }

  try {
    _stYT = new window.YT.Player("stYtMount", {
      videoId: vid,
      playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      events: {
        onReady: ev => {
          try {
            ev.target.setPlaybackRate(_st.speed);
            if (_st.muted) ev.target.mute();
          } catch (_) {}
          updateStudioTimeBadge();
          startStudioPoll();
        },
        onError: () => {
          toast("Video YouTube không cho nhúng trực tiếp — bạn vẫn nghe được bằng giọng đọc TTS!");
        }
      }
    });
  } catch (_) {
    wrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${vid}?rel=0" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>`;
  }
}

function handleStudioKeydown(e) {
  if (curTab !== "shadow" && curTab !== "dictation") return;
  if ($("modalBg")?.classList.contains("show")) return;
  if (e.ctrlKey && e.code === "Space") {
    e.preventDefault();
    playStudioSentence(false);
    return;
  }
  if (e.altKey && e.key.toLowerCase() === "u") {
    e.preventDefault();
    _st.hideList = !_st.hideList;
    updateStudioLayout();
    updateStudioControls();
    return;
  }
  if (e.altKey && e.key.toLowerCase() === "h") {
    e.preventDefault();
    _st.maskSub = !_st.maskSub;
    updateStudioSubMask();
    updateStudioControls();
    return;
  }
  if (e.altKey && e.key.toLowerCase() === "l") {
    e.preventDefault();
    _st.loop = !_st.loop;
    updateStudioControls();
    toast(_st.loop ? "🔁 Đã bật lặp câu hiện tại" : "Đã tắt lặp câu");
    return;
  }
  if (e.altKey && e.key.toLowerCase() === "m") {
    e.preventDefault();
    toggleStudioMute();
    return;
  }
  if (e.altKey && e.key === "ArrowRight") {
    e.preventDefault();
    stepStudioSent(1);
    return;
  }
  if (e.altKey && e.key === "ArrowLeft") {
    e.preventDefault();
    stepStudioSent(-1);
    return;
  }
  if (e.altKey && e.key.toLowerCase() === "r" && _st.mode === "shadow") {
    e.preventDefault();
    const lesson = getActiveLesson();
    const s = getLessonSentences(lesson)[_st.idx];
    if (s) toggleShadowRecord("st_" + s.id, () => String(s.hz || "").replace(/\s+/g, ""));
  }
}

function toggleStudioMute() {
  _st.muted = !_st.muted;
  try {
    if (_stYT && typeof _stYT.mute === "function") {
      if (_st.muted) _stYT.mute(); else _stYT.unMute();
    }
  } catch (_) {}
  updateStudioControls();
}

function stepStudioSent(delta, autoPlay) {
  const lesson = getActiveLesson();
  const sents = getLessonSentences(lesson);
  if (!sents.length) return;
  const next = Math.max(0, Math.min(sents.length - 1, _st.idx + delta));
  if (next === _st.idx && delta !== 0) return;
  stopActiveRecording();
  _st.idx = next;
  _st.showHint = false;
  updateStudioPractice();
  updateStudioSidebar();
  updateStudioTimeBadge();
  const activeEl = $("stSentList")?.querySelector(".st-sent-item.active");
  if (activeEl) activeEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
  if (autoPlay) playStudioSentence(false);
}

function jumpNextTodoSentence() {
  const lesson = getActiveLesson();
  const sents = getLessonSentences(lesson);
  if (!sents.length) return;
  const prog = getStudioProg(lesson.id, _st.mode);
  let target = -1;
  for (let i = _st.idx + 1; i < sents.length; i++) {
    if (!prog[sents[i].id]?.status) { target = i; break; }
  }
  if (target < 0) {
    for (let i = 0; i <= _st.idx; i++) {
      if (!prog[sents[i].id]?.status) { target = i; break; }
    }
  }
  if (target < 0) {
    toast("🎉 Bạn đã hoàn thành tất cả các câu trong bài này!");
    return;
  }
  stopActiveRecording();
  _st.idx = target;
  updateStudioPractice();
  updateStudioSidebar();
  updateStudioTimeBadge();
  const activeEl = $("stSentList")?.querySelector(".st-sent-item.active");
  if (activeEl) activeEl.scrollIntoView({ block: "center", behavior: "smooth" });
  playStudioSentence(false);
}

function openShortcutsModal() {
  openModal("⌨️ Phím tắt luyện nhanh", `
    <div class="st-shortcuts-tbl">
      <div class="item"><span>Phát lại / Nghe lại câu hiện tại</span><span class="st-kbd">Ctrl + Space</span></div>
      <div class="item"><span>Kiểm tra đáp án (trong ô gõ Dictation)</span><span class="st-kbd">Enter</span></div>
      <div class="item"><span>Bật / Tắt lặp câu đang học</span><span class="st-kbd">Alt + L</span></div>
      <div class="item"><span>Che / Hiện dải sub gốc trên video</span><span class="st-kbd">Alt + H</span></div>
      <div class="item"><span>Ẩn / Hiện danh sách câu bên phải</span><span class="st-kbd">Alt + U</span></div>
      <div class="item"><span>Bật / Tắt tiếng video</span><span class="st-kbd">Alt + M</span></div>
      <div class="item"><span>Chuyển câu trước / câu tiếp</span><span><span class="st-kbd">Alt + ←</span> <span class="st-kbd">Alt + →</span></span></div>
      <div class="item"><span>Bắt đầu / Dừng ghi âm (Shadowing)</span><span class="st-kbd">Alt + R</span></div>
    </div>
  `);
}

function openSentenceDictModal(s) {
  const teacher = isTeacher();
  const cleanHz = String(s.hz || "").replace(/\s+/g, "");
  openModal("📖 Chi tiết câu & Tra cứu nhanh", `
    <div style="text-align:center;padding:8px 0 12px;border-bottom:1px solid var(--line)">
      ${renderRubyLine(s.hz, s.py)}
      <div class="seo-note" style="margin-bottom:12px" id="stuSyncTip">
        ${"☁️ <b>Đã bật đồng bộ Cloud:</b> Tài khoản học sinh bạn tạo ra sẽ đồng bộ ngay lập tức và đăng nhập được trên <b>mọi hồ sơ trình duyệt, máy tính và điện thoại</b>."}
      </div>
    </div>
    ${teacher ? `
      <div style="margin-top:12px">
        <strong style="display:block;margin-bottom:6px;font-size:13.5px">＋ Thêm nhanh vào bộ Flashcard chung của lớp</strong>
        <div class="row">
          <div><label>Chữ Hán / Từ cần thêm</label><input id="mdFcHz" value="${esc(cleanHz.slice(0, 12))}"></div>
          <div><label>Pinyin</label><input id="mdFcPy" value="${esc(s.py || "")}"></div>
        </div>
        <div class="row">
          <div><label>Nghĩa tiếng Việt</label><input id="mdFcVi" value="${esc(s.vi || "")}"></div>
          <div><label>Cấp HSK</label>${hskSel("mdFcHsk", false)}</div>
        </div>
        <button class="btn sm" id="mdFcAdd" type="button">＋ Lưu vào Flashcard</button>
      </div>
    ` : `
      <div class="mut" style="margin-top:10px;font-size:12.5px">Mẹo: Bấm <b>✍️ Tập viết nét chữ Hán</b> để xem thứ tự từng nét trên khung chữ điền (田字格).</div>
    `}
  `);
  if ($("mdPlaySent")) $("mdPlaySent").onclick = () => speakZh(cleanHz, _st.speed);
  if ($("mdWriteSent")) $("mdWriteSent").onclick = () => {
    const first = (cleanHz.match(/[\u4e00-\u9fff]/) || ["好"])[0];
    window._writeWord = cleanHz;
    window._writeChar = first;
    closeModal();
    goTab("write");
  };
  if (teacher && $("mdFcAdd")) {
    $("mdFcAdd").onclick = () => {
      const hz = $("mdFcHz").value.trim(), vi = $("mdFcVi").value.trim();
      if (!hz || !vi) { toast("Vui lòng nhập chữ Hán và nghĩa."); return; }
      store.vocab.unshift({ id: genId(), hz, py: $("mdFcPy").value.trim(), vi, hsk: Number($("mdFcHsk").value || 1) });
      saveStore();
      toast(`Đã thêm "${hz}" vào Flashcard lớp!`);
      closeModal();
    };
  }
}

function openEditLessonModal(lesson, poolKey) {
  const txt = formatSentencesToText(getLessonSentences(lesson));
  openModal("✏️ Sửa bài & Danh sách câu", `
    <div style="margin-bottom:8px"><label>Tiêu đề bài *</label><input id="elTitle" value="${esc(lesson.title || "")}"></div>
    <div class="row">
      <div><label>Giao cho lớp</label>${classSel("elCls", true)}</div>
      <div><label>Cấp HSK</label>${hskSel("elHsk", false)}</div>
    </div>
    <div style="margin-bottom:8px"><label>Link video YouTube (tùy chọn)</label><input id="elYt" value="${esc(lesson.ytUrl || "")}"></div>
    <label>Danh sách câu (dạng <code>00:00 - 00:05 | Chữ Hán | Pinyin | Nghĩa</code> hoặc dán thẳng file .SRT)</label>
    <textarea id="elTrans" rows="8" style="font-size:12.5px;font-family:ui-monospace,monospace">${esc(txt)}</textarea>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px">
      <label class="btn ghost sm" style="margin:0;cursor:pointer">📂 Tải file .SRT/.TXT<input type="file" id="elFile" accept=".srt,.txt" style="display:none"></label>
      <div style="display:flex;gap:8px">
        <button class="btn ghost sm" type="button" id="elCancel">Hủy</button>
        <button class="btn sm" type="button" id="elSave">💾 Lưu thay đổi</button>
      </div>
    </div>
  `);
  $("elCls").value = lesson.classId || "";
  $("elHsk").value = String(lesson.hsk || 1);
  $("elFile").onchange = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { $("elTrans").value = String(rd.result || ""); toast(`Đã nạp ${f.name}!`); };
    rd.readAsText(f, "utf-8");
  };
  $("elCancel").onclick = closeModal;
  $("elSave").onclick = () => {
    const title = $("elTitle").value.trim();
    const sents = parseTranscript($("elTrans").value, lesson.id);
    if (!title || !sents.length) { toast("Cần có tiêu đề và ít nhất 1 câu hợp lệ."); return; }
    lesson.title = title;
    lesson.classId = $("elCls").value;
    lesson.hsk = Number($("elHsk").value || 1);
    lesson.ytUrl = $("elYt").value.trim();
    lesson.sentences = sents;
    if (poolKey === "dictation") lesson.text = sents.map(x => x.hz.replace(/\s+/g, "")).join("");
    else lesson.hz = sents[0].hz;
    lesson.py = sents[0].py || "";
    lesson.vi = sents[0].vi || "";
    saveStore();
    closeModal();
    _st.idx = 0;
    toast(`Đã lưu ${sents.length} câu!`);
    renderStudio(_st.mode, true);
  };
}

function updateStudioLayout() {
  const g = $("stGrid");
  if (g) g.classList.toggle("hide-list", Boolean(_st.hideList));
}

function updateStudioSubMask() {
  const m = $("stSubMask");
  if (m) m.classList.toggle("show", Boolean(_st.maskSub));
}

function updateStudioControls() {
  const box = $("stCtrlCard");
  if (!box) return;
  const speeds = [0.5, 0.75, 1, 1.25, 1.5];
  box.innerHTML = `
    <div class="st-speed-row">
      <span class="mut" style="font-size:12.5px;font-weight:700">Tốc độ:</span>
      ${speeds.map(sp => `<button type="button" class="st-speed-btn ${_st.speed === sp ? "on" : ""}" data-st-spd="${sp}">${sp}×</button>`).join("")}
    </div>
    <div class="st-action-row">
      <button type="button" class="st-chip-btn ${_st.loop ? "on-blue" : ""}" id="stLoopBtn">🔁 Lặp câu</button>
      <button type="button" class="st-chip-btn ${_st.maskSub ? "on" : ""}" id="stMaskBtn">👁 Che sub gốc</button>
      <button type="button" class="st-chip-btn ${_st.hideList ? "on" : ""}" id="stHideListBtn">${_st.hideList ? "👁 Hiện danh sách" : "👁 Ẩn danh sách"} <span class="st-kbd">Alt+U</span></button>
      <button type="button" class="st-chip-btn ${_st.listenOnly ? "on-blue" : ""}" id="stListenBtn">🎧 Chỉ nghe</button>
      <button type="button" class="st-chip-btn ${_st.muted ? "on-red" : ""}" id="stMuteBtn">${_st.muted ? "🔇 Đang tắt tiếng" : "🔊 Tắt tiếng"}</button>
      <button type="button" class="st-chip-btn" id="stShortcutBtn">⌨️ Phím tắt <span class="st-kbd">?</span></button>
    </div>
  `;
  box.querySelectorAll("[data-st-spd]").forEach(b => {
    b.onclick = () => {
      _st.speed = Number(b.dataset.stSpd);
      try { if (_stYT && typeof _stYT.setPlaybackRate === "function") _stYT.setPlaybackRate(_st.speed); } catch (_) {}
      updateStudioControls();
    };
  });
  $("stLoopBtn").onclick = () => {
    _st.loop = !_st.loop;
    updateStudioControls();
    toast(_st.loop ? "🔁 Đã bật lặp câu hiện tại" : "Đã tắt lặp câu");
  };
  $("stMaskBtn").onclick = () => { _st.maskSub = !_st.maskSub; updateStudioSubMask(); updateStudioControls(); };
  $("stHideListBtn").onclick = () => { _st.hideList = !_st.hideList; updateStudioLayout(); updateStudioControls(); };
  $("stListenBtn").onclick = () => {
    _st.listenOnly = !_st.listenOnly;
    if (_st.listenOnly) { _st.loop = false; playStudioSentence(false); }
    updateStudioControls();
    toast(_st.listenOnly ? "🎧 Chế độ chỉ nghe: tự động phát nối tiếp các câu." : "Đã tắt chế độ chỉ nghe.");
  };
  $("stMuteBtn").onclick = toggleStudioMute;
  $("stShortcutBtn").onclick = openShortcutsModal;
}

function updateStudioPractice() {
  const box = $("stPracticeCard");
  if (!box) return;
  const lesson = getActiveLesson();
  const sents = getLessonSentences(lesson);
  if (!lesson || !sents.length) {
    box.innerHTML = '<div class="mut">Hãy chọn một bài học ở trên để bắt đầu luyện tập.</div>';
    return;
  }
  if (_st.idx >= sents.length) _st.idx = 0;
  const s = sents[_st.idx];
  const prog = getStudioProg(lesson.id, _st.mode);
  const doneCount = sents.filter(x => Boolean(prog[x.id]?.status)).length;
  const sProg = prog[s.id] || {};
  const draftKey = `${lesson.id}::${s.id}`;
  const isDic = _st.mode === "dictation";

  box.innerHTML = `
    <div class="st-practice-head">
      <div>
        <b style="font-size:15px">Câu ${_st.idx + 1}/${sents.length}</b>
        <span class="mut" style="font-size:12.5px"> · Nhấn <span class="st-kbd">Ctrl+Space</span> để nghe lại nhanh khi đang gõ</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="st-mode-switch">
          <button type="button" data-st-mode="dictation" class="${isDic ? "on" : ""}">🎧 Dictation</button>
          <button type="button" data-st-mode="shadow" class="${!isDic ? "on" : ""}">🎙 Shadowing</button>
        </div>
        <span class="mut" style="font-size:12.5px;font-weight:700">${doneCount}/${sents.length} đã xong</span>
      </div>
    </div>

    ${isDic ? `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
        <button class="btn sm" type="button" id="stPlayCur">🔊 Nghe câu này ${s.start !== null && s.start !== undefined ? `(${fmtTs(s.start)})` : ""}</button>
        <button class="btn ghost sm" type="button" id="stPlayTts">🗣 Đọc chậm TTS</button>
        <button class="btn ghost sm" type="button" id="stHintBtn">${_st.showHint ? "🙈 Ẩn gợi ý" : "💡 Gợi ý Pinyin & Nghĩa"}</button>
        <button class="btn ghost sm" type="button" id="stSkipBtn">⏭ Bỏ qua</button>
      </div>
      ${_st.showHint ? `
        <div style="background:var(--bg2);border:1px solid var(--line);border-radius:10px;padding:9px 12px;margin-bottom:10px;font-size:13.5px">
          <div><b>Pinyin:</b> ${esc(s.py || "Chưa có gợi ý Pinyin")}</div>
          <div><b>Nghĩa:</b> ${esc(s.vi || "Chưa có dịch nghĩa")}</div>
        </div>
      ` : ""}
      <textarea id="stDicIn" rows="2" placeholder="Gõ lại chữ Hán bạn nghe được rồi nhấn Enter để kiểm tra...">${esc(_st.draftMap[draftKey] || sProg.typed || "")}</textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px">
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn sm" type="button" id="stCheckDic">✅ Kiểm tra đáp án</button>
          <button class="btn sm" style="background:#6d28d9;color:#fff" type="button" id="stAiDic">🤖 AI giải thích lỗi</button>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn ghost sm" type="button" id="stPrevBtn" ${_st.idx === 0 ? "disabled" : ""}>← Trước</button>
          <button class="btn ghost sm" type="button" id="stNextBtn" ${_st.idx >= sents.length - 1 ? "disabled" : ""}>Tiếp →</button>
        </div>
      </div>
      <div id="stDicOut" style="margin-top:10px">
        ${_st.lastCheck && _st.lastCheck.sid === draftKey && _st.lastCheck.mode === "dictation" ? _st.lastCheck.html : ""}
      </div>
      <div id="stAiBox" class="out" style="display:${_st.aiMap["dic_" + draftKey] ? "block" : "none"}">${esc(_st.aiMap["dic_" + draftKey] || "")}</div>
    ` : `
      <div style="background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <span class="mut" style="font-size:12px;font-weight:700">Câu mẫu để nhại theo:</span>
          <button class="btn ghost sm" type="button" id="stToggleRefBtn">${_st.showShadowRef ? "🙈 Ẩn chữ mẫu" : "👁 Hiện chữ mẫu"}</button>
        </div>
        <div class="${_st.showShadowRef ? "" : "st-sent-body masked"}">
          ${renderRubyLine(s.hz, s.py)}
          <div class="st-sent-vi">${esc(s.vi || "")}</div>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button class="btn sm" type="button" id="stPlayCur">🔊 Nghe câu gốc</button>
        <button class="btn ghost sm" type="button" id="stPlayTts">🗣 Đọc mẫu TTS</button>
        <button class="btn ghost sm mic-btn" id="shRecBtn_st_${esc(s.id)}" type="button">🎤 Ghi âm giọng nói</button>
        <button class="btn sm" style="background:#6d28d9;color:#fff" type="button" id="stAiSh">🤖 AI Chấm phát âm</button>
        <button class="btn ghost sm" type="button" id="stSkipBtn">⏭ Bỏ qua</button>
      </div>
      <div id="shAudio_st_${esc(s.id)}" class="audio-play-wrap">
        ${_st.audioMap["st_" + s.id] ? `<span class="mut" style="font-size:12.5px">▶ Bản ghi của bạn:</span><audio controls src="${_st.audioMap["st_" + s.id]}"></audio>` : ""}
      </div>
      <div style="margin-top:8px">
        <label>Câu bạn đọc (tự điền khi ghi âm, hoặc gõ/sửa lại)</label>
        <input id="shSpoken_st_${esc(s.id)}" value="${esc(_st.spokenMap[draftKey] || sProg.spoken || "")}" placeholder="Bấm '🎤 Ghi âm giọng nói' và đọc to câu mẫu...">
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button class="btn sm" type="button" id="stCheckSh">✅ Chấm độ khớp câu</button>
        <div style="display:flex;gap:6px">
          <button class="btn ghost sm" type="button" id="stPrevBtn" ${_st.idx === 0 ? "disabled" : ""}>← Trước</button>
          <button class="btn ghost sm" type="button" id="stNextBtn" ${_st.idx >= sents.length - 1 ? "disabled" : ""}>Tiếp →</button>
        </div>
      </div>
      <div id="shRes_st_${esc(s.id)}" class="mut" style="margin-top:8px">
        ${_st.lastCheck && _st.lastCheck.sid === draftKey && _st.lastCheck.mode === "shadow" ? _st.lastCheck.html : ""}
      </div>
      <div id="shAi_st_${esc(s.id)}" class="out" style="display:${_st.aiMap["sh_" + draftKey] ? "block" : "none"}">${esc(_st.aiMap["sh_" + draftKey] || "")}</div>
    `}
  `;

  box.querySelectorAll("[data-st-mode]").forEach(b => {
    b.onclick = () => {
      if (_st.mode === b.dataset.stMode) return;
      stopActiveRecording();
      _st.mode = b.dataset.stMode;
      _st.filter = "all";
      updateStudioPractice();
      updateStudioSidebar();
    };
  });

  $("stPlayCur").onclick = () => playStudioSentence(false);
  $("stPlayTts").onclick = () => playStudioSentence(true);
  $("stPrevBtn").onclick = () => stepStudioSent(-1, _st.listenOnly);
  $("stNextBtn").onclick = () => stepStudioSent(1, _st.listenOnly);
  $("stSkipBtn").onclick = () => {
    setSentenceProg(lesson.id, _st.mode, s.id, "skip");
    updateStudioSidebar();
    stepStudioSent(1, false);
  };

  if (isDic) {
    const inp = $("stDicIn");
    inp.oninput = e => { _st.draftMap[draftKey] = e.target.value; };
    const runDicCheck = () => {
      const typed = (inp.value || "").trim();
      if (!typed) { toast("Hãy gõ câu tiếng Trung bạn nghe được trước khi kiểm tra."); return; }
      const diff = diffZhLCS(s.hz, typed);
      const status = diff.pct >= 90 ? "correct" : diff.pct >= 60 ? "near" : "wrong";
      const label = status === "correct" ? "🎉 Chính xác!" : status === "near" ? "👍 Gần đúng rồi!" : "⚠️ Cần nghe lại kỹ hơn!";
      const color = status === "correct" ? "var(--green)" : status === "near" ? "#d97706" : "var(--red)";
      const html = `
        <div style="font-weight:700;color:${color}">${label} Độ chính xác: ${diff.pct}% (${diff.correct}/${diff.total} chữ)</div>
        <div class="diff-box">${diff.html}</div>
        <div class="mut" style="margin-top:6px"><b>Đáp án chuẩn:</b> ${esc(String(s.hz).replace(/\s+/g, ""))} ${s.py ? `(${esc(s.py)})` : ""} ${s.vi ? `— ${esc(s.vi)}` : ""}</div>
      `;
      _st.lastCheck = { sid: draftKey, mode: "dictation", html };
      setSentenceProg(lesson.id, "dictation", s.id, status, { pct: diff.pct, typed });
      if (lesson.id !== "_quick_") {
        store.dictationResults.unshift({
          id: genId(), userId: currentUser.id, userName: currentUser.name,
          title: `${lesson.title} (Câu ${_st.idx + 1})`, hsk: lesson.hsk || 1, pct: diff.pct, doneAt: todayStr()
        });
        saveStore();
      }
      $("stDicOut").innerHTML = html;
      updateStudioSidebar();
      const headDone = box.querySelector(".st-practice-head .mut[style*='font-weight']");
      if (headDone) {
        const done = sents.filter(x => Boolean(getStudioProg(lesson.id, _st.mode)[x.id]?.status)).length;
        headDone.textContent = `${done}/${sents.length} đã xong`;
      }
    };
    inp.onkeydown = e => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); runDicCheck(); }
    };
    $("stHintBtn").onclick = () => { _st.showHint = !_st.showHint; updateStudioPractice(); };
    $("stCheckDic").onclick = runDicCheck;
    $("stAiDic").onclick = async () => {
      const typed = (inp.value || "").trim();
      if (!typed) { toast("Hãy gõ bài nghe chép trước khi nhờ AI giải thích."); return; }
      const out = $("stAiBox");
      out.style.display = "block";
      out.textContent = "⏳ AI đang phân tích lỗi nghe – chép chính tả...";
      $("stAiDic").disabled = true;
      const ans = await callGeminiAI(
        "Bạn là giáo viên tiếng Trung chuyên luyện nghe chép chính tả (Dictation). Trả lời ngắn gọn bằng tiếng Việt.",
        `Câu gốc (HSK ${lesson.hsk || 1}): ${String(s.hz).replace(/\s+/g, "")} (${s.py || ""})\nNghĩa: ${s.vi || ""}\nHọc sinh chép: ${typed}\nHãy chỉ ra lỗi sai (đặc biệt âm gần nhau/từ đồng âm), giải thích ngắn gọn nghĩa và cách phân biệt.`
      );
      const txt = ans || "Không kết nối được AI lúc này. Bạn hãy xem phần tô màu chữ đúng/sai phía trên nhé!";
      _st.aiMap["dic_" + draftKey] = txt;
      out.textContent = txt;
      $("stAiDic").disabled = false;
    };
  } else {
    const spIn = $("shSpoken_st_" + s.id);
    spIn.oninput = e => { _st.spokenMap[draftKey] = e.target.value; };
    $("stToggleRefBtn").onclick = () => { _st.showShadowRef = !_st.showShadowRef; updateStudioPractice(); };
    $("shRecBtn_st_" + s.id).onclick = () => {
      toggleShadowRecord("st_" + s.id, () => String(s.hz || "").replace(/\s+/g, ""));
    };
    $("stCheckSh").onclick = () => {
      const spoken = (spIn.value || "").trim();
      if (!spoken) { toast("Hãy ghi âm hoặc nhập câu bạn vừa đọc."); return; }
      const diff = diffZhLCS(s.hz, spoken);
      const status = diff.pct >= 90 ? "correct" : diff.pct >= 60 ? "near" : "wrong";
      const label = status === "correct" ? "🎉 Đọc rất chuẩn!" : status === "near" ? "👍 Gần đúng rồi!" : "⚠️ Cần luyện lại thanh điệu!";
      const color = status === "correct" ? "var(--green)" : status === "near" ? "#d97706" : "var(--red)";
      const html = `<div style="font-weight:700;color:${color}">${label} Độ khớp mặt chữ: ${diff.pct}% (${diff.correct}/${diff.total} chữ)</div><div class="diff-box">${diff.html}</div>`;
      _st.lastCheck = { sid: draftKey, mode: "shadow", html };
      _st.spokenMap[draftKey] = spoken;
      setSentenceProg(lesson.id, "shadow", s.id, status, { pct: diff.pct, spoken });
      $("shRes_st_" + s.id).innerHTML = html;
      updateStudioSidebar();
    };
    $("stAiSh").onclick = async () => {
      const spoken = (spIn.value || "").trim();
      await runShadowAI("st_" + s.id, { hz: String(s.hz || "").replace(/\s+/g, ""), py: s.py || "", vi: s.vi || "", hsk: lesson.hsk || 1 }, spoken, $("stAiSh"));
      const txt = $("shAi_st_" + s.id)?.textContent || "";
      if (txt) _st.aiMap["sh_" + draftKey] = txt;
    };
  }
}

function updateStudioSidebar() {
  const side = $("stSideCard");
  if (!side) return;
  const lesson = getActiveLesson();
  const sents = getLessonSentences(lesson);
  if (!lesson || !sents.length) {
    side.innerHTML = '<div class="mut">Chưa có danh sách câu.</div>';
    return;
  }
  const prog = getStudioProg(lesson.id, _st.mode);
  const doneCnt = sents.filter(x => Boolean(prog[x.id]?.status)).length;
  const wrongCnt = sents.filter(x => prog[x.id]?.status === "wrong" || prog[x.id]?.status === "near").length;
  const todoCnt = sents.filter(x => !prog[x.id]?.status).length;

  const filtered = sents.map((s, i) => ({ s, i, st: prog[s.id]?.status || "none" })).filter(o => {
    if (_st.filter === "wrong") return o.st === "wrong" || o.st === "near";
    if (_st.filter === "todo") return o.st === "none";
    return true;
  });

  side.innerHTML = `
    <div class="st-side-head">
      <h3>Danh sách câu <span class="mut" style="font-weight:600;font-size:13px">${doneCnt}/${sents.length} đã xong</span></h3>
      <button type="button" class="st-chip-btn ${_st.hideListSub ? "on" : ""}" id="stHideSubBtn">${_st.hideListSub ? "👁 Hiện sub" : "🙈 Ẩn nội dung sub"}</button>
    </div>

    <div class="st-legend">
      <span><i class="st-dot correct"></i>Đúng</span>
      <span><i class="st-dot near"></i>Gần đúng</span>
      <span><i class="st-dot wrong"></i>Sai</span>
      <span><i class="st-dot skip"></i>Bỏ qua</span>
    </div>

    <div class="st-flt-tabs">
      <button type="button" data-st-flt="all" class="${_st.filter === "all" ? "on" : ""}">Tất cả ${sents.length}</button>
      <button type="button" data-st-flt="wrong" class="${_st.filter === "wrong" ? "on" : ""}">Câu sai ${wrongCnt}</button>
      <button type="button" data-st-flt="todo" class="${_st.filter === "todo" ? "on" : ""}">Chưa làm ${todoCnt}</button>
    </div>

    <button type="button" class="btn ghost sm" id="stJumpTodoBtn" style="width:100%">↓ Tới câu chưa làm tiếp theo</button>

    <div class="st-sent-list" id="stSentList">
      ${filtered.map(({ s, i, st }) => `
        <div class="st-sent-item ${i === _st.idx ? "active" : ""}" data-st-pick="${i}">
          <div class="st-sent-num">
            <span>${i + 1}</span>
            <i class="st-dot ${st}" style="margin:0"></i>
          </div>
          <div class="st-sent-body ${_st.hideListSub ? "masked" : ""}">
            ${renderRubyLine(s.hz, s.py)}
            ${s.vi ? `<div class="st-sent-vi">${esc(s.vi)}</div>` : ""}
            ${s.start !== null && s.start !== undefined ? `<div class="st-sent-ts">⏱ ${fmtTs(s.start)}${s.end !== null && s.end !== undefined ? " – " + fmtTs(s.end) : ""}</div>` : ""}
          </div>
          <div class="st-sent-acts">
            <button type="button" class="st-ico-btn play" data-st-act="play" data-i="${i}" title="Nghe lại câu này">🔊</button>
            <button type="button" class="st-ico-btn dict" data-st-act="dict" data-i="${i}" title="Tra từ / Tập viết / Flashcard">📖</button>
            <button type="button" class="st-ico-btn mic" data-st-act="mic" data-i="${i}" title="Ghi âm Shadowing câu này">🎤</button>
          </div>
        </div>
      `).join("") || '<div class="mut" style="text-align:center;padding:18px">Không có câu nào trong bộ lọc này.</div>'}
    </div>
  `;

  $("stHideSubBtn").onclick = () => { _st.hideListSub = !_st.hideListSub; updateStudioSidebar(); };
  $("stJumpTodoBtn").onclick = jumpNextTodoSentence;
  side.querySelectorAll("[data-st-flt]").forEach(b => {
    b.onclick = () => { _st.filter = b.dataset.stFlt; updateStudioSidebar(); };
  });
  side.querySelectorAll("[data-st-pick]").forEach(el => {
    el.onclick = e => {
      if (e.target.closest("[data-st-act]")) return;
      stopActiveRecording();
      _st.idx = Number(el.dataset.stPick);
      _st.showHint = false;
      updateStudioPractice();
      updateStudioSidebar();
      updateStudioTimeBadge();
      playStudioSentence(false);
    };
  });
  side.querySelectorAll("[data-st-act]").forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const idx = Number(btn.dataset.i);
      const act = btn.dataset.stAct;
      const targetSent = sents[idx];
      if (!targetSent) return;
      if (act === "dict") {
        openSentenceDictModal(targetSent);
        return;
      }
      stopActiveRecording();
      _st.idx = idx;
      if (act === "mic") {
        _st.mode = "shadow";
        updateStudioPractice();
        updateStudioSidebar();
        updateStudioTimeBadge();
        setTimeout(() => {
          toggleShadowRecord("st_" + targetSent.id, () => String(targetSent.hz || "").replace(/\s+/g, ""));
        }, 80);
        return;
      }
      if (act === "play") {
        updateStudioPractice();
        updateStudioSidebar();
        updateStudioTimeBadge();
        playStudioSentence(false);
      }
    };
  });
}

function renderStudio(mode, keepVideoIfSame) {
  if (_st.mode !== mode) {
    _st.mode = mode;
    _st.filter = "all";
    _st.idx = 0;
  }
  const teacher = isTeacher();
  const poolKey = mode === "shadow" ? "shadow" : "dictation";
  _st.clsFilter = normClassFilter(_st.clsFilter || "all");
  const list = getStudioList(mode);
  if (!_st.quickLesson || _st.lessonId !== _st.quickLesson.id) {
    if (!_st.lessonId || !list.some(x => x.id === _st.lessonId)) {
      _st.lessonId = list[0] ? list[0].id : null;
      _st.idx = 0;
    }
  }
  const lesson = getActiveLesson();
  const vid = lesson ? extractYtId(lesson.ytUrl) : "";
  const isCustomQuick = lesson && _st.quickLesson && lesson.id === _st.quickLesson.id;

  if (!keepVideoIfSame || _stYTVid !== vid) {
    stopStudioEngine();
  }
  if (!_stKeyBound) {
    document.addEventListener("keydown", handleStudioKeydown);
    _stKeyBound = true;
  }

  $("main").innerHTML = `
    <div class="st-top-bar">
      <h2 style="margin:0">${mode === "shadow" ? "🎙 Shadowing YouTube Studio" : "🎧 Dictation (Nghe chép chính tả) Studio"}</h2>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <div style="min-width:155px">${classFilterSel("stClsFlt")}</div>
        <div style="width:120px">${hskSel("stHskFlt", true)}</div>
        <button class="btn ghost sm" type="button" id="stToggleQuickBtn">▶️ Dán link YT</button>
        ${teacher ? `<button class="btn sm" type="button" id="stToggleCreateBtn">${_st.showCreate ? "✕ Đóng form" : "＋ Tạo bài mới"}</button>` : ""}
      </div>
    </div>

    ${_st.showQuick ? `
      <div class="card">
        <strong style="display:block;margin-bottom:6px">▶️ Tự mở bất kỳ video YouTube tiếng Trung nào vào Studio</strong>
        <div class="row">
          <div><label>Link video YouTube *</label><input id="sqYt" placeholder="https://www.youtube.com/watch?v=... hoặc youtu.be/..."></div>
          <div><label>Tiêu đề tạm</label><input id="sqTitle" placeholder="vd: Luyện nghe YouTube tự chọn"></div>
        </div>
        <label>Phụ đề / Danh sách câu tùy chọn (dán file .SRT, hoặc từng dòng <code>00:00 - 00:05 | Chữ Hán | Pinyin | Nghĩa</code>)</label>
        <textarea id="sqTrans" rows="3" placeholder="Nếu chưa có phụ đề, bạn vẫn mở được video và ghi âm/nhại tự do!"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center">
          <label class="btn ghost sm" style="margin:0;cursor:pointer">📂 Chọn file .SRT/.TXT<input type="file" id="sqFile" accept=".srt,.txt" style="display:none"></label>
          <button class="btn sm" type="button" id="sqGo">▶ Mở trong Studio</button>
        </div>
      </div>
    ` : ""}

    ${teacher && _st.showCreate ? `
      <div class="card">
        <strong style="display:block;margin-bottom:8px">＋ Giảng viên tạo bài học video nhiều câu (hỗ trợ nhập .SRT & tự tạo Pinyin bằng AI)</strong>
        <div class="row">
          <div><label>Tiêu đề bài *</label><input id="scTitle" placeholder="vd: Hội thoại đi công viên HSK 1–2"></div>
          <div><label>Giao cho lớp</label>${classSel("scCls", true)}</div>
          <div><label>Cấp HSK</label>${hskSel("scHsk", false)}</div>
          <div><label>Link video YouTube (tùy chọn)</label><input id="scYt" placeholder="https://www.youtube.com/watch?v=..."></div>
        </div>
        <label>Danh sách câu (dán file <b>.SRT</b> hoặc mỗi dòng <code>00:00 - 00:05 | Chữ Hán | Pinyin | Nghĩa</code> — tách khoảng trắng giữa các từ để Pinyin căn đúng trên từng chữ!)</label>
        <textarea id="scTrans" rows="5" placeholder="00:00 - 00:05 | 今天 天气 很 好！ | jīntiān tiānqì hěn hǎo! | Thời tiết hôm nay thật tuyệt!&#10;00:05 - 00:09 | 是 的 ， 妈妈 ！ | shì de, māma! | Vâng, mẹ ơi!"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center">
          <label class="btn ghost sm" style="margin:0;cursor:pointer">📂 Nhập file .SRT/.TXT<input type="file" id="scFile" accept=".srt,.txt" style="display:none"></label>
          <button class="btn ghost sm" type="button" id="scAiFill">✨ AI tự thêm Pinyin & Nghĩa</button>
          <label style="display:inline-flex;align-items:center;gap:6px;margin:0;color:var(--ink);font-size:13px;cursor:pointer">
            <input type="checkbox" id="scBoth" checked style="width:auto"> Đăng đồng thời cả Shadowing & Dictation
          </label>
          <button class="btn sm" type="button" id="scSave">＋ Đăng bài học</button>
        </div>
      </div>
    ` : ""}

    <div class="st-lesson-strip" id="stLessonStrip">
      ${list.map(it => {
        const cnt = getLessonSentences(it).length;
        return `
          <button type="button" class="st-lesson-pill ${lesson && lesson.id === it.id ? "on" : ""}" data-st-lesson="${esc(it.id)}">
            <b>${extractYtId(it.ytUrl) ? "▶ " : "🎧 "}${esc(it.title || it.hz)}</b>
            <span>HSK ${it.hsk} · ${cnt} câu · ${esc(getClassName(it.classId))}</span>
          </button>`;
      }).join("") || '<div class="mut">Chưa có bài học nào khớp bộ lọc.</div>'}
    </div>

    ${lesson ? `
      <div class="card" style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <b>${esc(lesson.title || lesson.hz)}</b>
          <span class="tag">HSK ${lesson.hsk}</span> ${classBadge(lesson.classId)}
          ${isCustomQuick ? '<span class="tag" style="background:#fef3c7;color:#92400e">Video tự chọn</span>' : ""}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${isCustomQuick ? '<button class="btn ghost sm" type="button" id="stExitQuick">Đóng video tự chọn</button>' : ""}
          ${teacher && !isCustomQuick ? `
            <button class="btn ghost sm" type="button" id="stEditLesson">✏️ Sửa câu / Sub</button>
            <button class="btn danger sm" type="button" id="stDelLesson">🗑 Xóa bài</button>
          ` : ""}
        </div>
      </div>

      <div class="st-grid ${_st.hideList ? "hide-list" : ""}" id="stGrid">
        <div class="st-left">
          <div class="card st-player-card">
            <div class="st-yt-wrap">
              <div id="stYtHost"></div>
              <div class="st-sub-mask ${_st.maskSub ? "show" : ""}" id="stSubMask">Đã che phụ đề gốc — nhấn Alt+H hoặc nút Che sub gốc để hiện</div>
            </div>
            <div class="st-time-row">
              <span id="stTimeText">🕒 00:00 / 00:00</span>
              <span class="st-sent-badge" id="stSentBadge">Câu ${_st.idx + 1}/${getLessonSentences(lesson).length}</span>
            </div>
          </div>

          <div class="card st-ctrl-card" id="stCtrlCard"></div>
          <div class="card st-practice-card" id="stPracticeCard"></div>
        </div>

        <aside class="st-side">
          <div class="card st-side-card" id="stSideCard"></div>
        </aside>
      </div>
    ` : '<div class="card mut">Hãy bấm <b>＋ Tạo bài mới</b> (Giảng viên) hoặc <b>▶️ Dán link YT</b> để bắt đầu luyện tập!</div>'}
  `;

  $("stClsFlt").value = _st.clsFilter;
  $("stHskFlt").value = String(_st.hskFilter || 0);
  $("stClsFlt").onchange = e => { _st.clsFilter = e.target.value; _st.lessonId = null; _st.idx = 0; renderStudio(_st.mode, false); };
  $("stHskFlt").onchange = e => { _st.hskFilter = Number(e.target.value); _st.lessonId = null; _st.idx = 0; renderStudio(_st.mode, false); };
  $("stToggleQuickBtn").onclick = () => { _st.showQuick = !_st.showQuick; renderStudio(_st.mode, true); };

  if (teacher && $("stToggleCreateBtn")) {
    $("stToggleCreateBtn").onclick = () => { _st.showCreate = !_st.showCreate; renderStudio(_st.mode, true); };
  }

  if (_st.showQuick && $("sqGo")) {
    $("sqFile").onchange = e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { $("sqTrans").value = String(rd.result || ""); toast(`Đã nạp ${f.name}!`); };
      rd.readAsText(f, "utf-8");
    };
    $("sqGo").onclick = () => {
      const url = $("sqYt").value.trim();
      if (!extractYtId(url)) { toast("Vui lòng dán link YouTube hợp lệ."); return; }
      const rawTrans = $("sqTrans").value.trim();
      const sents = rawTrans ? parseTranscript(rawTrans, "q") : [{ id: "q_s1", start: null, end: null, hz: "今天 天气 很 好！", py: "", vi: "Bạn có thể thêm phụ đề hoặc tự gõ câu mình nghe trong video." }];
      _st.quickLesson = {
        id: "_quick_", title: $("sqTitle").value.trim() || "Video YouTube tự chọn",
        hsk: 1, ytUrl: url, classId: "", sentences: sents
      };
      _st.lessonId = "_quick_";
      _st.idx = 0;
      _st.showQuick = false;
      renderStudio(_st.mode, false);
      toast("Đã mở video trong Studio!");
    };
  }

  if (teacher && _st.showCreate && $("scSave")) {
    $("scFile").onchange = e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { $("scTrans").value = String(rd.result || ""); toast(`Đã nạp file ${f.name}!`); };
      rd.readAsText(f, "utf-8");
    };
    $("scAiFill").onclick = async () => {
      const raw = $("scTrans").value.trim();
      if (!raw) { toast("Hãy dán các câu chữ Hán (mỗi dòng 1 câu) trước."); return; }
      $("scAiFill").disabled = true;
      $("scAiFill").textContent = "⏳ AI đang tạo...";
      const ans = await callGeminiAI(
        "Bạn là trợ lý biên tập phụ đề tiếng Trung cho người Việt. Chỉ trả về đúng định dạng dòng được yêu cầu, không giải thích thêm.",
        `Chuyển danh sách câu sau thành định dạng mỗi dòng: [mốc thời gian nếu có |] [chữ Hán tách theo từng từ cách nhau dấu cách] | [pinyin tách đúng số từ] | [nghĩa tiếng Việt ngắn].\nGiữ nguyên số dòng và mốc thời gian nếu có:\n${raw}`
      );
      if (ans) { $("scTrans").value = ans.trim(); toast("✨ AI đã thêm Pinyin & nghĩa tiếng Việt!"); }
      else toast("Không gọi được AI lúc này — bạn có thể tự nhập theo dấu |.");
      $("scAiFill").disabled = false;
      $("scAiFill").textContent = "✨ AI tự thêm Pinyin & Nghĩa";
    };
    $("scSave").onclick = () => {
      const title = $("scTitle").value.trim();
      const sents = parseTranscript($("scTrans").value, genId());
      if (!title || !sents.length) { toast("Vui lòng nhập tiêu đề và ít nhất 1 câu hợp lệ."); return; }
      const classId = $("scCls").value, hsk = Number($("scHsk").value || 1), ytUrl = $("scYt").value.trim();
      const both = $("scBoth").checked;
      const newId = genId();
      const base = { id: newId, title, classId, hsk, ytUrl, sentences: sents, py: sents[0].py || "", vi: sents[0].vi || "" };
      if (both || mode === "shadow") {
        store.shadow.unshift({ ...base, hz: sents[0].hz });
      }
      if (both || mode === "dictation") {
        store.dictation.unshift({ ...base, id: both ? newId : genId(), text: sents.map(x => x.hz.replace(/\s+/g, "")).join("") });
      }
      saveStore();
      _st.showCreate = false;
      _st.lessonId = base.id;
      _st.idx = 0;
      if (_st.clsFilter !== "all" && _st.clsFilter !== (classId || "__global__")) _st.clsFilter = classId || "__global__";
      toast(`Đã đăng bài (${sents.length} câu)${both ? " sang cả Shadowing & Dictation" : ""}!`);
      renderStudio(_st.mode, false);
    };
  }

  $("main").querySelectorAll("[data-st-lesson]").forEach(b => {
    b.onclick = () => {
      if (_st.lessonId === b.dataset.stLesson) return;
      stopActiveRecording();
      _st.lessonId = b.dataset.stLesson;
      _st.idx = 0;
      _st.filter = "all";
      _st.showHint = false;
      renderStudio(_st.mode, false);
    };
  });

  if (lesson) {
    if ($("stExitQuick")) {
      $("stExitQuick").onclick = () => { _st.quickLesson = null; _st.lessonId = null; _st.idx = 0; renderStudio(_st.mode, false); };
    }
    if (teacher && !isCustomQuick) {
      if ($("stEditLesson")) $("stEditLesson").onclick = () => openEditLessonModal(lesson, poolKey);
      if ($("stDelLesson")) $("stDelLesson").onclick = () => {
        store[poolKey] = store[poolKey].filter(x => x.id !== lesson.id);
        saveStore();
        _st.lessonId = null;
        _st.idx = 0;
        toast("Đã xóa bài học.");
        renderStudio(_st.mode, false);
      };
    }
    updateStudioControls();
    updateStudioPractice();
    updateStudioSidebar();
    initStudioYTPlayer(vid);
  }
}
