/* Trang: exams */
Object.assign(Views, {
  exams() {
    if (activeExam) {
      const ex = activeExam.exam;
      const minsLeft = Math.floor(activeExam.sec / 60);
      const secsLeft = String(activeExam.sec % 60).padStart(2, "0");

      $("main").innerHTML = `
        <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;position:sticky;top:72px;z-index:20">
          <div>
            <b>${esc(ex.title)}</b> <span class="tag">HSK ${ex.hsk}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span id="exClock" style="font-weight:800;font-size:17px;color:var(--red)">⏱ ${minsLeft}:${secsLeft}</span>
            ${activeExam.submitted
              ? '<button class="btn ghost sm" id="exExit" type="button">← Quay lại danh sách đề</button>'
              : '<button class="btn sm" id="exSubmit" type="button">✔ Nộp bài</button><button class="btn ghost sm" id="exExit" type="button">Thoát</button>'}
          </div>
        </div>

        ${activeExam.submitted ? `
          <div class="card" style="background:var(--green-bg);border-color:#86efac">
            <h3 style="margin:0 0 4px;color:var(--green)">🎉 Kết quả bài thi: ${activeExam.score}/${ex.qs.length} câu đúng (${Math.round(activeExam.score / Math.max(1, ex.qs.length) * 100)}%)</h3>
            <div class="mut">Xem chi tiết đáp án và giải thích từng câu bên dưới.</div>
          </div>
        ` : ""}

        ${ex.qs.map((q, qi) => `
          <div class="card">
            <div style="font-weight:700;margin-bottom:8px">Câu ${qi + 1}: ${esc(q.q)}</div>
            ${q.opts.map((opt, oi) => {
              const picked = activeExam.ans[qi] === oi;
              let cls = "btn ghost opt";
              if (activeExam.submitted) {
                if (oi === q.ans) cls += " correct";
                else if (picked && oi !== q.ans) cls += " wrong";
              } else if (picked) {
                cls = "btn opt";
              }
              return `<button type="button" class="${cls}" data-q="${qi}" data-o="${oi}" ${activeExam.submitted ? "disabled" : ""}>${String.fromCharCode(65 + oi)}. ${esc(opt)}</button>`;
            }).join("")}
            ${activeExam.submitted && q.exp ? `<div class="mut" style="margin-top:8px">💡 Giải thích: ${esc(q.exp)}</div>` : ""}
          </div>
        `).join("")}
      `;

      $("main").querySelectorAll("[data-q]").forEach(b => {
        b.onclick = () => {
          activeExam.ans[Number(b.dataset.q)] = Number(b.dataset.o);
          Views.exams();
        };
      });
      if ($("exSubmit")) {
        $("exSubmit").onclick = () => finishExam();
      }
      if ($("exExit")) {
        $("exExit").onclick = () => {
          clearInterval(examTimer); examTimer = null; activeExam = null;
          Views.exams();
        };
      }
      return;
    }

    const teacher = isTeacher();
    const lv = Number(window._exLv || 0);
    const clsFlt = normClassFilter(window._exCls || "all");
    const preCls = window._exPreCls !== undefined ? window._exPreCls : (clsFlt !== "all" && clsFlt !== "__global__" ? clsFlt : "");
    window._exPreCls = undefined;
    const list = store.exams.filter(e => (!lv || Number(e.hsk) === lv) && canViewByClass(e.classId, clsFlt));
    const myRes = teacher ? store.examResults.slice(0, 8) : store.examResults.filter(r => r.userId === currentUser.id).slice(0, 8);

    $("main").innerHTML = `
      <h2>🎯 Phòng thi thử chuẩn HSK 3.0</h2>
      ${teacher ? `
        <div class="card">
          <strong style="display:block;margin-bottom:8px">＋ Giảng viên tạo đề thi trắc nghiệm mới</strong>
          <div class="row">
            <div><label>Tên đề thi *</label><input id="eTitle" placeholder="vd: Đề kiểm tra nhanh HSK 1 - Tuần 3"></div>
            <div><label>Giao cho lớp</label>${classSel("eCls", true)}</div>
            <div><label>Trình độ</label>${hskSel("eHsk", false)}</div>
            <div><label>Thời gian (phút)</label><input id="eMins" type="number" min="5" value="15"></div>
          </div>
          <label>Danh sách câu hỏi (mỗi dòng 1 câu theo định dạng: Câu hỏi | A | B | C | D | Vị trí đáp án đúng 1-4 | Giải thích)</label>
          <textarea id="eQs" rows="4" placeholder="“朋友” nghĩa là gì? | Gia đình | Bạn bè | Thầy cô | Học sinh | 2 | 朋友 (péngyou) = bạn bè."></textarea>
          <div style="margin-top:8px"><button class="btn sm" id="eAdd" type="button">＋ Đăng đề thi</button></div>
        </div>
      ` : ""}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <strong>Bộ đề HSK 3.0 (${list.length})</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <div style="min-width:170px">${classFilterSel("exClsFlt")}</div>
            <div style="width:140px">${hskSel("exFlt", true)}</div>
          </div>
        </div>
        <div class="grid-2">
          ${list.map(e => `
            <div class="card" style="margin:0;background:var(--bg)">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
                <div>
                  <span class="tag">HSK ${e.hsk}</span> <span class="tag" style="background:#ede9fe;color:#5b21b6">Chuẩn 3.0</span> ${classBadge(e.classId)}
                  <h4 style="margin:8px 0 4px">${esc(e.title)}</h4>
                  <div class="mut">⏱ ${e.mins} phút · ${e.qs.length} câu hỏi</div>
                </div>
                ${teacher ? `<button class="btn danger sm" data-del="${e.id}" type="button">Xóa</button>` : ""}
              </div>
              <div style="margin-top:12px">
                <button class="btn sm" data-start="${e.id}" type="button">▶ Bắt đầu làm bài</button>
              </div>
            </div>`).join("") || '<div class="mut">Chưa có đề thi nào phù hợp bộ lọc.</div>'}
        </div>
      </div>

      <div class="card">
        <strong>📊 Lịch sử thi thử gần đây</strong>
        ${myRes.map(r => `
          <div class="item">
            <div><b>${esc(r.examTitle)}</b> <span class="tag">HSK ${r.hsk}</span><div class="mut">${teacher ? esc(r.userName) + " · " : ""}${esc(r.doneAt)}</div></div>
            <b style="color:${r.pct >= 60 ? "var(--green)" : "var(--red)"}">${r.score}/${r.total} (${r.pct}%)</b>
          </div>`).join("") || '<div class="mut" style="margin-top:6px">Chưa có lượt thi nào.</div>'}
      </div>
    `;

    $("exFlt").value = String(lv);
    $("exClsFlt").value = clsFlt;
    $("exFlt").onchange = e => { window._exLv = e.target.value; Views.exams(); };
    $("exClsFlt").onchange = e => { window._exCls = e.target.value; Views.exams(); };
    $("main").querySelectorAll("[data-start]").forEach(b => {
      b.onclick = () => {
        const exam = store.exams.find(x => x.id === b.dataset.start);
        if (!exam || !exam.qs.length) return;
        activeExam = { exam, ans: {}, sec: (exam.mins || 15) * 60, submitted: false, score: 0 };
        clearInterval(examTimer);
        examTimer = setInterval(() => {
          if (!activeExam || activeExam.submitted) { clearInterval(examTimer); return; }
          activeExam.sec--;
          const clk = $("exClock");
          if (clk) clk.textContent = `⏱ ${Math.floor(activeExam.sec / 60)}:${String(activeExam.sec % 60).padStart(2, "0")}`;
          if (activeExam.sec <= 0) finishExam();
        }, 1000);
        Views.exams();
      };
    });

    if (teacher) {
      $("eCls").value = preCls;
      $("eAdd").onclick = () => {
        const title = $("eTitle").value.trim();
        const lines = $("eQs").value.trim().split("\n").map(l => l.trim()).filter(Boolean);
        const qs = [];
        for (const ln of lines) {
          const parts = ln.split("|").map(p => p.trim());
          if (parts.length >= 6) {
            const ansIdx = Math.max(0, Math.min(3, Number(parts[5]) - 1));
            qs.push({ q: parts[0], opts: [parts[1], parts[2], parts[3], parts[4]], ans: ansIdx, exp: parts[6] || "" });
          }
        }
        if (!title || !qs.length) { toast("Nhập tên đề và ít nhất 1 câu hỏi đúng định dạng dấu |."); return; }
        const classId = $("eCls").value;
        store.exams.unshift({ id: genId(), title, classId, hsk: Number($("eHsk").value), mins: Number($("eMins").value || 15), qs });
        if (clsFlt !== "all" && clsFlt !== (classId || "__global__")) window._exCls = classId || "__global__";
        saveStore();
        toast(`Đã tạo đề thi (${qs.length} câu) cho ${getClassName(classId)}!`);
        Views.exams();
      };
      $("main").querySelectorAll("[data-del]").forEach(b => {
        b.onclick = () => { store.exams = store.exams.filter(x => x.id !== b.dataset.del); saveStore(); Views.exams(); };
      });
    }
  },

});
