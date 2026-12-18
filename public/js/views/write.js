/* Trang: write */
Object.assign(Views, {
  write() {
    if (!window._writeWord) {
      window._writeWord = store.vocab[0] ? store.vocab[0].hz : "你好";
    }
    const wordChars = Array.from(new Set((window._writeWord.match(/[\u4e00-\u9fff]/g) || ["好"]))).slice(0, 16);
    if (!window._writeChar || !wordChars.includes(window._writeChar)) {
      window._writeChar = wordChars[0];
    }
    const curChar = window._writeChar;
    const curMode = window._writeMode || "animate"; // animate | quiz | freehand
    const showOutline = window._writeOutline !== false;
    const animSpeed = Number(window._writeSpeed || 1);
    const matchedVocab = store.vocab.find(v => v.hz === window._writeWord) || store.vocab.find(v => v.hz.includes(curChar));

    $("main").innerHTML = `
      <h2>✍️ Từ điển Việt–Trung & Tập viết theo thứ tự nét</h2>
      <div class="grid-2" style="align-items:start">
        <div class="card">
          <strong>🔎 Tra từ nhanh (Hán tự / Pinyin không dấu / Tiếng Việt)</strong>
          <input id="dSearch" value="${esc(window._dictQ || "")}" placeholder="vd: xin chao, nihao, xue..." style="margin:8px 0">
          <div id="dictListWrap" style="max-height:430px;overflow:auto"></div>
        </div>

        <div class="card" style="text-align:center">
          <div style="display:flex;gap:6px;margin-bottom:10px">
            <input id="wCustomIn" value="${esc(window._writeWord)}" placeholder="Nhập chữ / từ tiếng Trung bất kỳ (vd: 学习)">
            <button class="btn sm" id="wCustomGo" type="button" style="white-space:nowrap">Tải nét</button>
          </div>

          <div class="char-tabs" id="wCharTabs">
            ${wordChars.map(ch => `<button type="button" class="char-tab ${ch === curChar ? "on" : ""}" data-ch="${esc(ch)}">${esc(ch)}</button>`).join("")}
          </div>

          <div class="mut" style="margin-bottom:8px">
            Chữ <b style="font-size:18px;color:var(--ink)">${esc(curChar)}</b>
            ${matchedVocab ? ` · ${esc(matchedVocab.py)} · <i>${esc(matchedVocab.vi)}</i>` : ""}
            · <b id="wStrokeCount" style="color:var(--gold-dark)">Đang tải số nét…</b>
          </div>

          <div class="mode-tabs" id="wModeTabs">
            <button type="button" data-mode="animate" class="${curMode === "animate" ? "on" : ""}">🎬 Xem thứ tự nét</button>
            <button type="button" data-mode="quiz" class="${curMode === "quiz" ? "on" : ""}">✍️ Tập viết theo nét</button>
            <button type="button" data-mode="freehand" class="${curMode === "freehand" ? "on" : ""}">🖌 Viết tự do</button>
          </div>

          <div class="pad-wrap" id="wPadBox">
            ${tianzigeSvg()}
            <div id="hwMount" class="hw-mount" style="display:${curMode === "freehand" ? "none" : "block"}"></div>
            <canvas id="wCanvas" style="display:${curMode === "freehand" ? "block" : "none"}"></canvas>
          </div>

          <div id="hwStatus" class="hw-status"></div>

          <div style="display:flex;justify-content:center;gap:6px;margin-top:10px;flex-wrap:wrap;align-items:center">
            ${curMode !== "freehand" ? `
              <button class="btn sm" id="wAnimBtn" type="button">▶ Chạy nét</button>
              <button class="btn ghost sm" id="wLoopBtn" type="button">🔁 Lặp lại</button>
              <button class="btn ghost sm" id="wQuizReset" type="button">↺ Viết lại</button>
              <button class="btn ghost sm" id="wOutlineBtn" type="button">${showOutline ? "👁 Ẩn chữ mờ" : "👁 Hiện chữ mờ"}</button>
              <div class="speed-bar">
                <button type="button" data-wspeed="0.6" class="${animSpeed === 0.6 ? "on" : ""}">Chậm</button>
                <button type="button" data-wspeed="1" class="${animSpeed === 1 ? "on" : ""}">Vừa</button>
                <button type="button" data-wspeed="2" class="${animSpeed === 2 ? "on" : ""}">Nhanh</button>
              </div>
            ` : `
              <button class="btn ghost sm" id="wUndo" type="button">↩ Xóa nét vừa vẽ</button>
              <button class="btn ghost sm" id="wClear" type="button">🗑 Xóa hết</button>
            `}
            <button class="btn sm" id="wSpeak" type="button">🔊 Đọc chữ</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <strong style="font-size:16px">📐 Các ô thứ tự từng nét của chữ「<span id="wStepTitleChar">${esc(curChar)}</span>」</strong>
            <div class="mut" style="font-size:12.5px">Màu đen = nét đã viết · <b style="color:#dc2626">Màu đỏ</b> = nét hiện tại · Chấm vàng = điểm đặt bút. Bấm vào từng ô để xem lại nét đó!</div>
          </div>
          <button class="btn ghost sm" id="wPlayFromSteps" type="button">▶ Xem hoạt ảnh từ nét 1</button>
        </div>
        <div id="wStrokeGrid" class="stroke-grid"><div class="mut">Đang tải thứ tự các nét…</div></div>
      </div>
    `;

    const renderDict = () => {
      const q = (window._dictQ || "").trim().toLowerCase();
      const matches = store.vocab.filter(v => !q || v.hz.includes(q) || stripTone(v.py).includes(stripTone(q)) || v.vi.toLowerCase().includes(q));
      $("dictListWrap").innerHTML = matches.map(v => `
        <div class="item">
          <div>
            <b style="font-size:18px">${esc(v.hz)}</b> <span class="mut">(${esc(v.py)})</span>
            <div>${esc(v.vi)} <span class="tag">HSK ${v.hsk}</span></div>
          </div>
          <div style="display:flex;gap:4px">
            <button class="btn ghost sm" data-sp="${esc(v.hz)}" type="button">🔊</button>
            <button class="btn sm" data-wr="${esc(v.hz)}" type="button">✍️</button>
          </div>
        </div>`).join("") || '<div class="mut">Không tìm thấy từ phù hợp.</div>';
      $("dictListWrap").querySelectorAll("[data-sp]").forEach(b => { b.onclick = () => speakZh(b.dataset.sp); });
      $("dictListWrap").querySelectorAll("[data-wr]").forEach(b => {
        b.onclick = () => {
          const w = b.dataset.wr;
          const first = (w.match(/[\u4e00-\u9fff]/) || [w[0]])[0];
          window._writeWord = w;
          window._writeChar = first;
          Views.write();
        };
      });
    };

    const renderStrokeSteps = data => {
      const grid = $("wStrokeGrid");
      const countEl = $("wStrokeCount");
      if (!grid) return;
      if (!data || !Array.isArray(data.strokes) || !data.strokes.length) {
        if (countEl) countEl.textContent = "Chưa có dữ liệu nét (ngoại tuyến)";
        grid.innerHTML = '<div class="mut" style="grid-column:1/-1">Không tải được dữ liệu thứ tự nét cho chữ này (hãy kiểm tra kết nối mạng). Bạn vẫn có thể luyện viết ở chế độ <b>🖌 Viết tự do</b>!</div>';
        return;
      }
      if (countEl) countEl.textContent = `${data.strokes.length} nét`;
      const pad = 8, size = 84, inner = size - pad * 2, sc = inner / 1024;
      const ty = pad + inner * (900 / 1024);
      const tf = `translate(${pad.toFixed(2)}, ${ty.toFixed(2)}) scale(${sc.toFixed(5)}, ${(-sc).toFixed(5)})`;

      grid.innerHTML = data.strokes.map((_, k) => {
        const paths = data.strokes.slice(0, k + 1).map((d, j) =>
          `<path d="${esc(d)}" fill="${j === k ? "#dc2626" : "#3b2f08"}"/>`
        ).join("");
        const startPt = data.medians && data.medians[k] && data.medians[k][0];
        const dot = startPt ? `<circle cx="${startPt[0]}" cy="${startPt[1]}" r="42" fill="#fef08a" stroke="#b91c1c" stroke-width="18"/>` : "";
        return `
          <div class="stroke-step" data-step="${k}" title="Bấm để xem nét số ${k + 1}">
            <span class="stroke-step-num">${k + 1}</span>
            ${tianzigeSvg()}
            <svg class="step-svg" viewBox="0 0 ${size} ${size}">
              <g transform="${tf}">${paths}${dot}</g>
            </svg>
          </div>`;
      }).join("");

      grid.querySelectorAll("[data-step]").forEach(el => {
        el.onclick = () => {
          grid.querySelectorAll(".stroke-step").forEach(x => x.classList.remove("active"));
          el.classList.add("active");
          const stepIdx = Number(el.dataset.step);
          const status = $("hwStatus");
          if (status) status.textContent = `Đang xem nét số ${stepIdx + 1}/${data.strokes.length}`;
          if (window._hwWriter && curMode !== "freehand") {
            try {
              if (typeof window._hwWriter.animateStroke === "function") {
                window._hwWriter.animateStroke(stepIdx);
              } else {
                window._hwWriter.animateCharacter();
              }
            } catch (_) {}
          }
        };
      });
    };

    const setupFreehandCanvas = () => {
      const canvas = $("wCanvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const paths = [];
      let activePath = null;

      const redraw = () => {
        const rect = canvas.parentElement.getBoundingClientRect();
        const w = Math.max(200, Math.round(rect.width));
        const h = Math.max(200, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        if (showOutline) {
          ctx.fillStyle = "rgba(180,160,110,0.22)";
          ctx.font = `${Math.round(w * 0.72)}px "KaiTi","STKaiti","Noto Serif SC",serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(curChar, w / 2, h / 2 + 4);
        }

        ctx.strokeStyle = "#2f2506";
        ctx.lineWidth = Math.max(6, Math.round(w * 0.03));
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const p of paths) {
          if (p.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(p[0].x * w, p[0].y * h);
          for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x * w, p[i].y * h);
          ctx.stroke();
        }
      };

      const normPos = e => {
        const r = canvas.getBoundingClientRect();
        return {
          x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
          y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)))
        };
      };

      canvas.onpointerdown = e => {
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        const p = normPos(e);
        activePath = [p, { x: p.x + 0.001, y: p.y + 0.001 }];
        paths.push(activePath);
        redraw();
      };
      canvas.onpointermove = e => {
        if (!activePath) return;
        e.preventDefault();
        activePath.push(normPos(e));
        redraw();
      };
      const endDraw = () => { activePath = null; };
      canvas.onpointerup = endDraw;
      canvas.onpointercancel = endDraw;

      if ($("wUndo")) $("wUndo").onclick = () => { paths.pop(); redraw(); };
      if ($("wClear")) $("wClear").onclick = () => { paths.length = 0; redraw(); };

      if (window._writeResizeHandler) window.removeEventListener("resize", window._writeResizeHandler);
      window._writeResizeHandler = () => { if (curTab === "write" && $("wCanvas")) redraw(); };
      window.addEventListener("resize", window._writeResizeHandler);

      redraw();
    };

    const startQuiz = (writer, totalStrokes) => {
      const status = $("hwStatus");
      if (status) status.textContent = `Bắt đầu viết nét số 1 / ${totalStrokes} theo đúng thứ tự nhé!`;
      writer.quiz({
        onMistake: info => {
          if (status) {
            status.innerHTML = `<span style="color:var(--red)">Chưa đúng thứ tự nét số ${info.strokeNum + 1}! (Sai ${info.totalMistakes} lần)</span>`;
          }
        },
        onCorrectStroke: info => {
          if (status) {
            const left = info.strokesRemaining;
            status.innerHTML = left > 0
              ? `<span style="color:var(--green)">✔ Đúng nét ${info.strokeNum + 1}! Còn ${left} nét nữa.</span>`
              : `<span style="color:var(--green)">🎉 Xuất sắc! Bạn đã viết xong chữ「${esc(curChar)}」!</span>`;
          }
          const grid = $("wStrokeGrid");
          if (grid) {
            grid.querySelectorAll(".stroke-step").forEach(x => x.classList.remove("active"));
            const stepEl = grid.querySelector(`[data-step="${info.strokeNum}"]`);
            if (stepEl) stepEl.classList.add("active");
          }
        },
        onComplete: info => {
          toast(`Hoàn thành chữ「${curChar}」(${info.totalMistakes} lần sai)!`);
        }
      });
    };

    const initWriter = async () => {
      const token = (window._hwLoadToken = (window._hwLoadToken || 0) + 1);
      const data = await loadStrokeData(curChar);
      if (token !== window._hwLoadToken || curTab !== "write") return;
      renderStrokeSteps(data);

      if (curMode === "freehand") {
        const status = $("hwStatus");
        if (status) status.textContent = "Chế độ viết tự do — kéo chuột hoặc chạm tay để luyện viết.";
        setupFreehandCanvas();
        return;
      }

      const mount = $("hwMount");
      const status = $("hwStatus");
      if (!mount) return;
      mount.innerHTML = "";
      window._hwWriter = null;

      if (!data || !window.HanziWriter) {
        if (status) status.textContent = "Không tải được khung hướng dẫn nét (mất kết nối mạng) — đã tự mở bảng viết tự do.";
        mount.style.display = "none";
        const cvs = $("wCanvas");
        if (cvs) { cvs.style.display = "block"; setupFreehandCanvas(); }
        return;
      }

      const rect = $("wPadBox").getBoundingClientRect();
      const boxSize = Math.max(200, Math.min(300, Math.round(rect.width || 280)));

      try {
        const writer = window.HanziWriter.create("hwMount", curChar, {
          width: boxSize,
          height: boxSize,
          padding: 14,
          showOutline,
          showCharacter: curMode === "animate",
          strokeAnimationSpeed: animSpeed,
          delayBetweenStrokes: Math.round(350 / animSpeed),
          strokeColor: "#2f2506",
          radicalColor: "#dc2626",
          outlineColor: "#d6c89a",
          drawingColor: "#2f2506",
          drawingWidth: 16,
          showHintAfterMisses: 2,
          highlightOnComplete: true,
          charDataLoader: (ch, onLoad, onError) => {
            loadStrokeData(ch).then(d => (d ? onLoad(d) : onError())).catch(onError);
          }
        });
        window._hwWriter = writer;

        if (curMode === "quiz") {
          startQuiz(writer, data.strokes.length);
        } else {
          if (status) status.textContent = `Tổng ${data.strokes.length} nét — bấm ▶ Chạy nét hoặc chọn từng ô phía dưới.`;
          writer.animateCharacter();
        }

        if ($("wAnimBtn")) $("wAnimBtn").onclick = () => {
          writer.cancelQuiz();
          writer.animateCharacter();
          if (status) status.textContent = `Đang chạy hoạt ảnh thứ tự ${data.strokes.length} nét…`;
        };
        if ($("wLoopBtn")) $("wLoopBtn").onclick = () => {
          writer.cancelQuiz();
          writer.loopCharacterAnimation();
          if (status) status.textContent = "Đang lặp lại hoạt ảnh thứ tự nét…";
        };
        if ($("wQuizReset")) $("wQuizReset").onclick = () => {
          window._writeMode = "quiz";
          writer.hideCharacter();
          startQuiz(writer, data.strokes.length);
        };
        if ($("wOutlineBtn")) $("wOutlineBtn").onclick = () => {
          window._writeOutline = !showOutline;
          Views.write();
        };
        if ($("wPlayFromSteps")) $("wPlayFromSteps").onclick = () => {
          if (curMode === "freehand") { window._writeMode = "animate"; Views.write(); }
          else { writer.cancelQuiz(); writer.animateCharacter(); }
        };
      } catch (_) {
        if (status) status.textContent = "Lỗi khởi tạo khung nét — chuyển sang viết tự do.";
        mount.style.display = "none";
        const cvs = $("wCanvas");
        if (cvs) { cvs.style.display = "block"; setupFreehandCanvas(); }
      }
    };

    const loadCustomWord = () => {
      const raw = ($("wCustomIn").value || "").trim();
      const chars = raw.match(/[\u4e00-\u9fff]/g) || [];
      if (!chars.length) { toast("Vui lòng nhập ít nhất 1 chữ Hán (ví dụ: 好, 学习)."); return; }
      window._writeWord = raw;
      window._writeChar = chars[0];
      Views.write();
    };

    renderDict();
    $("dSearch").oninput = e => { window._dictQ = e.target.value; renderDict(); };
    $("wSpeak").onclick = () => speakZh(curChar);
    $("wCustomGo").onclick = loadCustomWord;
    $("wCustomIn").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); loadCustomWord(); } };

    $("wCharTabs").querySelectorAll("[data-ch]").forEach(b => {
      b.onclick = () => { window._writeChar = b.dataset.ch; Views.write(); };
    });
    $("wModeTabs").querySelectorAll("[data-mode]").forEach(b => {
      b.onclick = () => { window._writeMode = b.dataset.mode; Views.write(); };
    });
    $("main").querySelectorAll("[data-wspeed]").forEach(b => {
      b.onclick = () => { window._writeSpeed = Number(b.dataset.wspeed); Views.write(); };
    });
    if ($("wPlayFromSteps") && curMode === "freehand") {
      $("wPlayFromSteps").onclick = () => { window._writeMode = "animate"; Views.write(); };
    }

    initWriter();
  },

});
