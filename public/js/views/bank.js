/* Trang: bank */
Object.assign(Views, {
  bank() {
    if (!isTeacher()) { goTab("home"); return; }
    const lv = Number(window._bkLv || 0);
    const list = store.bank.filter(x => !lv || Number(x.hsk) === lv);

    $("main").innerHTML = `
      <h2>🗂 Ngân hàng câu hỏi ôn tập</h2>
      <div class="card">
        <div class="row">
          <div><label>Câu hỏi *</label><input id="bQ" placeholder="vd: Điền từ thích hợp..."></div>
          <div><label>Đáp án *</label><input id="bA" placeholder="vd: 是"></div>
          <div><label>Cấp HSK</label>${hskSel("bHsk", false)}</div>
        </div>
        <button class="btn sm" id="bAdd" type="button">＋ Thêm vào ngân hàng đề</button>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong>Câu hỏi (${list.length})</strong>
          <div style="width:150px">${hskSel("bkFlt", true)}</div>
        </div>
        ${list.map(x => `
          <div class="item">
            <div><b>${esc(x.q)}</b> <span class="tag">HSK ${x.hsk}</span><div class="mut">Đáp án: ${esc(x.ans)}</div></div>
            <button class="btn danger sm" data-del="${x.id}" type="button">Xóa</button>
          </div>`).join("") || '<div class="mut">Chưa có câu hỏi nào.</div>'}
      </div>
    `;

    $("bkFlt").value = String(lv);
    $("bkFlt").onchange = e => { window._bkLv = e.target.value; Views.bank(); };
    $("bAdd").onclick = () => {
      const q = $("bQ").value.trim(), ans = $("bA").value.trim();
      if (!q || !ans) { toast("Nhập câu hỏi và đáp án."); return; }
      store.bank.unshift({ id: genId(), q, ans, hsk: Number($("bHsk").value) });
      saveStore();
      toast("Đã thêm câu hỏi!");
      Views.bank();
    };
    $("main").querySelectorAll("[data-del]").forEach(b => {
      b.onclick = () => { store.bank = store.bank.filter(x => x.id !== b.dataset.del); saveStore(); Views.bank(); };
    });
  },

});
