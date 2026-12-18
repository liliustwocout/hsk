/* Hanzi Writer, ghi âm Shadowing, trợ lý AI */
function calcZhAccuracy(target, spoken) {
  const tChars = String(target || "").replace(/[^\u4e00-\u9fff]/g, "").split("");
  const sChars = String(spoken || "").replace(/[^\u4e00-\u9fff]/g, "").split("");
  if (!tChars.length) return { pct: 0, match: 0, total: 0, missed: [] };
  const freq = {};
  for (const ch of sChars) freq[ch] = (freq[ch] || 0) + 1;
  let match = 0;
  const missed = [];
  for (const ch of tChars) {
    if (freq[ch] > 0) { match++; freq[ch]--; }
    else missed.push(ch);
  }
  return { pct: Math.round((match / tChars.length) * 100), match, total: tChars.length, missed };
}

window._strokeCache = window._strokeCache || {};
let _hwScriptPromise = null;
function ensureHanziWriter() {
  if (window.HanziWriter) return Promise.resolve(true);
  if (_hwScriptPromise) return _hwScriptPromise;
  _hwScriptPromise = new Promise(resolve => {
    let done = false;
    const finish = ok => { if (!done) { done = true; resolve(ok); } };
    const timer = setTimeout(() => finish(Boolean(window.HanziWriter)), 4500);
    const existing = document.querySelector('script[src*="hanzi-writer"]');
    if (existing) {
      existing.addEventListener("load", () => { clearTimeout(timer); finish(Boolean(window.HanziWriter)); });
      existing.addEventListener("error", () => { clearTimeout(timer); finish(false); });
      if (window.HanziWriter) { clearTimeout(timer); finish(true); }
      return;
    }
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/hanzi-writer@3.5/dist/hanzi-writer.min.js";
    sc.async = true;
    sc.onload = () => { clearTimeout(timer); finish(Boolean(window.HanziWriter)); };
    sc.onerror = () => { clearTimeout(timer); finish(false); };
    document.head.appendChild(sc);
  });
  return _hwScriptPromise;
}

async function loadStrokeData(ch) {
  if (window._strokeCache[ch]) return window._strokeCache[ch];
  const ok = await ensureHanziWriter();
  if (ok && window.HanziWriter && typeof window.HanziWriter.loadCharacterData === "function") {
    try {
      const d = await window.HanziWriter.loadCharacterData(ch);
      if (d && Array.isArray(d.strokes) && d.strokes.length) {
        window._strokeCache[ch] = d;
        return d;
      }
    } catch (_) {}
  }
  try {
    const res = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(ch)}.json`);
    if (res.ok) {
      const d = await res.json();
      if (d && Array.isArray(d.strokes) && d.strokes.length) {
        window._strokeCache[ch] = d;
        return d;
      }
    }
  } catch (_) {}
  return null;
}

function tianzigeSvg() {
  return `<svg class="tz-bg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <line x1="50" y1="0" x2="50" y2="100" stroke="#e9c866" stroke-width="1" stroke-dasharray="3,3"/>
    <line x1="0" y1="50" x2="100" y2="50" stroke="#e9c866" stroke-width="1" stroke-dasharray="3,3"/>
    <line x1="0" y1="0" x2="100" y2="100" stroke="#f5e2a3" stroke-width="0.9" stroke-dasharray="3,3"/>
    <line x1="100" y1="0" x2="0" y2="100" stroke="#f5e2a3" stroke-width="0.9" stroke-dasharray="3,3"/>
  </svg>`;
}

let _recState = { key: null, sr: null, mr: null, stream: null, chunks: [] };

function stopActiveRecording() {
  const prevKey = _recState.key;
  if (_recState.sr) {
    try { _recState.sr.onend = null; _recState.sr.stop(); } catch (_) {}
  }
  if (_recState.mr && _recState.mr.state !== "inactive") {
    try { _recState.mr.stop(); } catch (_) {}
  }
  if (_recState.stream) {
    try { _recState.stream.getTracks().forEach(t => t.stop()); } catch (_) {}
  }
  if (prevKey !== null) {
    const btn = $("shRecBtn_" + prevKey);
    if (btn) {
      btn.classList.remove("recording");
      btn.textContent = "🎤 Ghi âm giọng nói";
    }
  }
  _recState = { key: null, sr: null, mr: null, stream: null, chunks: [] };
}

async function toggleShadowRecord(key, getTargetText) {
  if (_recState.key === key) {
    stopActiveRecording();
    const out = $("shRes_" + key);
    if (out && !out.innerHTML.includes("Độ khớp")) {
      out.textContent = "⏹ Đã dừng ghi âm. Bạn có thể nghe lại hoặc bấm AI Chấm & Chữa!";
    }
    return;
  }
  stopActiveRecording();

  const btn = $("shRecBtn_" + key);
  const out = $("shRes_" + key);
  const inp = $("shSpoken_" + key);
  const audioWrap = $("shAudio_" + key);
  if (!btn || !out || !inp) return;

  _recState.key = key;
  let srStarted = false;
  let mrStarted = false;
  let finalBuf = "";

  const updateMatchStatus = text => {
    const target = (getTargetText() || "").trim();
    if (key === "quick") window._shQuickSpoken = text;
    else { window._shSpokenMap = window._shSpokenMap || {}; window._shSpokenMap[key] = text; }

    if (target && text) {
      const r = calcZhAccuracy(target, text);
      const html = `Độ khớp mặt chữ: <b style="color:${r.pct >= 75 ? "var(--green)" : "var(--red)"}">${r.pct}%</b> (${r.match}/${r.total} chữ) — Bấm <b>🤖 AI Chấm & Chữa phát âm</b> để xem phân tích chi tiết!`;
      out.innerHTML = html;
      if (key === "quick") window._shQuickRes = html;
      else { window._shResMap = window._shResMap || {}; window._shResMap[key] = html; }
    } else if (text) {
      const msg = "Đã nhận diện giọng nói! Bấm <b>🤖 AI Chấm & Chữa phát âm</b> để nhận góp ý.";
      out.innerHTML = msg;
      if (key === "quick") window._shQuickRes = msg;
      else { window._shResMap = window._shResMap || {}; window._shResMap[key] = msg; }
    }
  };

  // 1) Thu âm thanh thật (MediaRecorder) để học sinh nghe lại
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined") {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (_recState.key !== key) { stream.getTracks().forEach(t => t.stop()); return; }
      const mr = new MediaRecorder(stream);
      const chunks = [];
      _recState.stream = stream;
      _recState.mr = mr;
      _recState.chunks = chunks;
      mr.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      mr.onstop = () => {
        try {
          if (!chunks.length) return;
          const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
          const url = URL.createObjectURL(blob);
          if (key === "quick") {
            if (window._shQuickAudioUrl) URL.revokeObjectURL(window._shQuickAudioUrl);
            window._shQuickAudioUrl = url;
          } else {
            window._shAudioMap = window._shAudioMap || {};
            if (window._shAudioMap[key]) URL.revokeObjectURL(window._shAudioMap[key]);
            window._shAudioMap[key] = url;
          }
          const wrap = $("shAudio_" + key);
          if (wrap) {
            wrap.innerHTML = `<span class="mut" style="font-size:12.5px">▶ Bản ghi của bạn:</span><audio controls src="${url}"></audio>`;
          }
        } catch (_) {}
      };
      mr.start();
      mrStarted = true;
    } catch (_) {
      mrStarted = false;
    }
  }

  // 2) Chuyển giọng nói tiếng Trung sang chữ (SpeechRecognition)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    try {
      const sr = new SR();
      sr.lang = "zh-CN";
      sr.interimResults = true;
      sr.continuous = true;
      _recState.sr = sr;
      sr.onresult = ev => {
        let interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const piece = ev.results[i][0].transcript || "";
          if (ev.results[i].isFinal) finalBuf += piece;
          else interim += piece;
        }
        const combined = (finalBuf + interim).trim();
        inp.value = combined;
        updateMatchStatus(combined);
      };
      sr.onerror = ev => {
        if (ev && ev.error === "not-allowed") {
          out.textContent = "⚠️ Trình duyệt đang chặn quyền Micro. Hãy cấp quyền Micro cho trang hoặc gõ câu đã đọc vào ô bên dưới để AI chấm.";
        }
      };
      sr.onend = () => {
        if (_recState.key === key && !mrStarted) {
          stopActiveRecording();
        }
      };
      sr.start();
      srStarted = true;
    } catch (_) {
      srStarted = false;
    }
  }

  if (srStarted || mrStarted) {
    btn.classList.add("recording");
    btn.textContent = "⏹ Dừng ghi âm";
    if (audioWrap && !mrStarted) audioWrap.innerHTML = "";
    out.textContent = mrStarted && srStarted
      ? "🎤 Đang ghi âm & nhận diện tiếng Trung... Hãy đọc to câu mẫu, xong bấm '⏹ Dừng ghi âm'."
      : mrStarted
        ? "🎤 Đang ghi âm giọng nói... (Trình duyệt chưa hỗ trợ tự chuyển giọng sang chữ, bạn có thể nghe lại và gõ câu đã đọc để AI chấm)."
        : "🎤 Đang nghe & chuyển giọng nói tiếng Trung thành chữ... Xong bấm '⏹ Dừng ghi âm'.";
  } else {
    _recState = { key: null, sr: null, mr: null, stream: null, chunks: [] };
    out.textContent = "⚠️ Không mở được Micro (có thể trình duyệt chưa cấp quyền hoặc đang chặn trong khung xem trước). Bạn hãy gõ câu vừa đọc vào ô bên dưới rồi bấm '🤖 AI Chấm & Chữa phát âm' nhé!";
  }
}

async function runShadowAI(key, item, spoken, btn) {
  const box = $("shAi_" + key);
  if (!box) return;
  const cleanSpoken = String(spoken || "").trim();
  const target = String(item.hz || "").trim();
  if (!cleanSpoken) {
    toast("Hãy ghi âm hoặc nhập câu bạn vừa đọc trước khi chấm AI.");
    return;
  }
  box.style.display = "block";
  box.textContent = "⏳ AI đang phân tích phát âm, thanh điệu và độ khớp của bạn...";
  if (btn) btn.disabled = true;

  const sys = "Bạn là giáo viên luyện phát âm tiếng Trung HSK chuyên nghiệp cho người Việt. Chấm ngắn gọn, rõ ràng, khích lệ.";
  const prompt = target
    ? `Câu gốc (HSK ${item.hsk || 1}): ${target}${item.py ? ` (${item.py})` : ""}${item.vi ? ` - Nghĩa: ${item.vi}` : ""}\nHọc sinh đọc nhận diện được: ${cleanSpoken}\nHãy: 1) Chấm điểm độ chính xác /100; 2) Chỉ ra các chữ đọc sai, thiếu hoặc dễ nhầm thanh điệu/âm đầu (z/zh, c/ch, s/sh, n/l...); 3) Hướng dẫn khẩu hình & cách nhấn ngắt nghỉ tự nhiên như người bản xứ.`
    : `Học sinh đang luyện nói Shadowing theo một video YouTube tiếng Trung và nói câu sau:\n"${cleanSpoken}"\nHãy: 1) Nhận xét độ tự nhiên & chấm điểm /100; 2) Ghi lại Pinyin chuẩn & dịch nghĩa tiếng Việt; 3) Sửa lỗi ngữ pháp/từ vựng nếu có; 4) Gợi ý các thanh điệu & âm đầu (z/zh, c/ch, s/sh, j/q/x) cần chú ý khi đọc câu này.`;

  const ans = await callGeminiAI(sys, prompt);
  let textOut = ans;
  if (!textOut) {
    if (target) {
      const r = calcZhAccuracy(target, cleanSpoken);
      textOut = `📊 Chấm nhanh (chế độ ngoại tuyến): ${r.pct}/100 điểm\n• Câu mẫu: ${target}${item.py ? ` (${item.py})` : ""}\n• Câu bạn đọc: ${cleanSpoken}\n• Chữ cần luyện lại: ${r.missed.length ? r.missed.join("、") : "Tuyệt vời, bạn đọc khớp toàn bộ câu!"}\n• Mẹo: Hãy chuyển tốc độ sang 0.7x để nghe rõ thanh điệu rồi đọc lại.`;
    } else {
      const zhCount = (cleanSpoken.match(/[\u4e00-\u9fff]/g) || []).length;
      textOut = `📊 Đánh giá nhanh (chế độ ngoại tuyến)\n• Câu bạn nói: ${cleanSpoken}\n• Số chữ Hán ghi nhận: ${zhCount} chữ.\n• Gợi ý: Bạn có thể nhập thêm câu mẫu trong video vào ô "Câu mẫu/phụ đề" ở trên để hệ thống đối chiếu % chính xác từng chữ.`;
    }
  }
  box.textContent = textOut;
  if (key === "quick") window._shQuickAi = textOut;
  else { window._shAiMap = window._shAiMap || {}; window._shAiMap[key] = textOut; }
  if (btn) btn.disabled = false;
}

// Gọi qua BE (/api/ai): key Gemini nằm trên server. Trả về null nếu AI không dùng được.
async function callGeminiAI(systemPrompt, userPrompt) {
  try {
    const { text } = await Api.ai(systemPrompt, userPrompt);
    return text || null;
  } catch (err) {
    if (err.code === "ai_disabled") toast("Tính năng AI chưa được bật trên máy chủ.");
    return null;
  }
}

function stripTone(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function hskSel(id, includeAll) {
  return `<select id="${id}">${includeAll ? '<option value="0">Tất cả HSK</option>' : ""}${LV.map(l => `<option value="${l}">HSK ${l}</option>`).join("")}</select>`;
}
