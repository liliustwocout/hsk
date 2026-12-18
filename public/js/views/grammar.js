/* Trang: grammar */
Object.assign(Views, {
  grammar() {
    const teacher = isTeacher();
    const lv = Number(window._grLv || 0);
    const list = store.grammar.filter(g => !lv || Number(g.hsk) === lv);

    $("main").innerHTML = `
      <h2>📖 Ngữ pháp tiếng Trung trọng tâm</h2>
      ${teacher ? `
        <div class="card">
          <strong style="display:block;margin-bottom:8px">＋ Giảng viên đăng bài ngữ pháp mới</strong>
          <div class="row">
            <div><label>Tiêu đề điểm ngữ pháp *</label><input id="gTitle" placeholder="vd: Câu so sánh với 比"></div>
            <div><label>Cấp HSK</label>${hskSel("gHsk", false)}</div>
          </div>
          <label>Công thức *</label>
          <input id="gForm" placeholder="A + 比 + B + Tính từ">
          <label style="margin-top:8px">Ví dụ song ngữ</label>
          <input id="gEx" placeholder="他比我高 (Anh ấy cao hơn tôi)">
          <div class="row" style="margin-top:8px">
            <div><label>Mini-quiz câu hỏi</label><input id="gQ" placeholder="Điền từ: 今天___昨天冷。"></div>
            <div><label>3 đáp án (cách nhau bởi dấu |)</label><input id="gOpts" placeholder="比 | 和 | 在"></div>
            <div><label>Vị trí đáp án đúng (1-3)</label><input id="gAns" type="number" min="1" max="3" value="1"></div>
          </div>
          <button class="btn sm" id="gAdd" type="button">＋ Đăng ngữ pháp</button>
        </div>
      ` : ""}

      <div class="card" style="display:flex;justify-content:space-between;align-items:center">
        <strong>Điểm ngữ pháp (${list.length})</strong>
        <div style="width:150px">${hskSel("grFlt", true)}</div>
      </div>

      ${list.map((g, gi) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div>
              <span class="tag">HSK ${g.hsk}</span>
              <h3 style="margin:6px 0 4px">${esc(g.title)}</h3>
              <div><b>Công thức:</b> ${esc(g.formula)}</div>
              <div class="mut" style="margin-top:4px"><b>Ví dụ:</b> ${esc(g.ex)}</div>
            </div>
            ${teacher ? `<button class="btn danger sm" data-del="${g.id}" type="button">Xóa</button>` : ""}
          </div>
          ${g.quizQ && g.quizOpts && g.quizOpts.length ? `
            <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)">
              <div style="font-size:13.5px;font-weight:700;margin-bottom:6px">🧩 Mini-quiz: ${esc(g.quizQ)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${g.quizOpts.map((o, oi) => `<button class="btn ghost sm" data-gq="${gi}" data-go="${oi}" type="button">${esc(o)}</button>`).join("")}
              </div>
              <div id="gFb_${gi}" class="mut" style="margin-top:6px"></div>
            </div>
          ` : ""}
        </div>
      `).join("") || '<div class="card mut">Chưa có bài ngữ pháp ở cấp độ này.</div>'}
    `;

    $("grFlt").value = String(lv);
    $("grFlt").onchange = e => { window._grLv = e.target.value; Views.grammar(); };
    $("main").querySelectorAll("[data-gq]").forEach(b => {
      b.onclick = () => {
        const gi = Number(b.dataset.gq), oi = Number(b.dataset.go);
        const ok = oi === list[gi].quizAns;
        $("gFb_" + gi).innerHTML = ok ? '<span style="color:var(--green);font-weight:700">🎉 Chính xác!</span>' : '<span style="color:var(--red);font-weight:700">Chưa đúng, thử lại nhé!</span>';
      };
    });
    if (teacher) {
      $("gAdd").onclick = () => {
        const title = $("gTitle").value.trim(), formula = $("gForm").value.trim();
        if (!title || !formula) { toast("Nhập tiêu đề và công thức ngữ pháp."); return; }
        const opts = $("gOpts").value.split("|").map(x => x.trim()).filter(Boolean);
        store.grammar.unshift({
          id: genId(), title, hsk: Number($("gHsk").value), formula, ex: $("gEx").value.trim(),
          quizQ: $("gQ").value.trim(), quizOpts: opts, quizAns: Math.max(0, Number($("gAns").value || 1) - 1)
        });
        saveStore();
        toast("Đã đăng bài ngữ pháp mới!");
        Views.grammar();
      };
      $("main").querySelectorAll("[data-del]").forEach(b => {
        b.onclick = () => { store.grammar = store.grammar.filter(x => x.id !== b.dataset.del); saveStore(); Views.grammar(); };
      });
    }
  },

});
