/* Trang: flashcard */
Object.assign(Views, {
  flashcard() {
    const teacher = isTeacher();
    const lv = Number(window._fcLv || 0);
    const pool = store.vocab.filter(v => !lv || Number(v.hsk) === lv);
    let idx = Number(window._fcIdx || 0);
    if (idx >= pool.length) idx = 0;
    window._fcIdx = idx;
    const flipped = Boolean(window._fcFlip);
    const card = pool[idx];

    $("main").innerHTML = `
      <h2>🃏 Flashcard từ vựng HSK 1–6</h2>
      ${teacher ? `
        <div class="card">
          <strong style="display:block;margin-bottom:8px">＋ Giảng viên thêm từ vựng mới (đồng bộ sang Từ điển & Thử thách)</strong>
          <div class="row">
            <div><label>Chữ Hán *</label><input id="vHz" placeholder="vd: 电脑"></div>
            <div><label>Pinyin *</label><input id="vPy" placeholder="diànnǎo"></div>
            <div><label>Nghĩa tiếng Việt *</label><input id="vVi" placeholder="máy tính"></div>
            <div><label>Cấp HSK</label>${hskSel("vHsk", false)}</div>
          </div>
          <button class="btn sm" id="vAdd" type="button">＋ Thêm 1 từ</button>
          <details style="margin-top:10px">
            <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--gold-dark)">📋 Nhập nhanh hàng loạt (nhiều từ cùng lúc)</summary>
            <div style="margin-top:8px">
              <label>Mỗi dòng 1 từ theo dạng: Chữ Hán | Pinyin | Nghĩa tiếng Việt | Cấp HSK (1-6)</label>
              <textarea id="vBulk" rows="3" placeholder="咖啡 | kāfēi | cà phê | 2&#10;手机 | shǒujī | điện thoại | 2"></textarea>
              <button class="btn ghost sm" id="vBulkAdd" type="button" style="margin-top:6px">＋ Nhập tất cả dòng</button>
            </div>
          </details>
        </div>
      ` : ""}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap">
          <strong>Bộ thẻ (${pool.length ? `${idx + 1}/${pool.length}` : "0"})</strong>
          <div style="width:150px">${hskSel("fcFlt", true)}</div>
        </div>
        ${card ? `
          <div class="fc-box" id="fcBox">
            <span class="tag" style="margin-bottom:8px">HSK ${card.hsk} · Bấm vào thẻ để lật</span>
            <div class="fc-hz">${esc(card.hz)}</div>
            ${flipped ? `<div class="fc-py">${esc(card.py)}</div><div class="fc-vi">${esc(card.vi)}</div>` : '<div class="mut" style="margin-top:10px">(Bấm để xem Pinyin & nghĩa tiếng Việt)</div>'}
          </div>
          <div style="display:flex;justify-content:center;gap:8px;margin-top:14px;flex-wrap:wrap">
            <button class="btn ghost sm" id="fcPrev" type="button">← Thẻ trước</button>
            <button class="btn sm" id="fcSpeak" type="button">🔊 Phát âm</button>
            <button class="btn ghost sm" id="fcNext" type="button">Thẻ tiếp →</button>
          </div>
        ` : '<div class="mut">Chưa có từ vựng ở cấp độ này.</div>'}
      </div>

      ${teacher ? `
        <div class="card">
          <strong>Quản lý danh sách từ (${pool.length})</strong>
          <div style="max-height:280px;overflow:auto;margin-top:6px">
            ${pool.map(v => `
              <div class="item">
                <div><b>${esc(v.hz)}</b> <span class="mut">(${esc(v.py)})</span> — ${esc(v.vi)} <span class="tag">HSK ${v.hsk}</span></div>
                <button class="btn danger sm" data-del="${v.id}" type="button">Xóa</button>
              </div>`).join("")}
          </div>
        </div>
      ` : ""}
    `;

    $("fcFlt").value = String(lv);
    $("fcFlt").onchange = e => { window._fcLv = e.target.value; window._fcIdx = 0; window._fcFlip = false; Views.flashcard(); };
    if (card) {
      $("fcBox").onclick = () => { window._fcFlip = !window._fcFlip; Views.flashcard(); };
      $("fcSpeak").onclick = () => speakZh(card.hz);
      $("fcPrev").onclick = () => { window._fcIdx = (idx - 1 + pool.length) % pool.length; window._fcFlip = false; Views.flashcard(); };
      $("fcNext").onclick = () => { window._fcIdx = (idx + 1) % pool.length; window._fcFlip = false; Views.flashcard(); };
    }
    if (teacher) {
      $("vAdd").onclick = () => {
        const hz = $("vHz").value.trim(), py = $("vPy").value.trim(), vi = $("vVi").value.trim();
        if (!hz || !vi) { toast("Nhập chữ Hán và nghĩa tiếng Việt."); return; }
        store.vocab.unshift({ id: genId(), hz, py, vi, hsk: Number($("vHsk").value) });
        saveStore();
        toast("Đã thêm từ vựng mới!");
        Views.flashcard();
      };
      $("vBulkAdd").onclick = () => {
        const lines = $("vBulk").value.trim().split("\n").map(l => l.trim()).filter(Boolean);
        let cnt = 0;
        for (const ln of lines) {
          const p = ln.split("|").map(x => x.trim());
          if (p.length >= 3) {
            store.vocab.unshift({ id: genId(), hz: p[0], py: p[1], vi: p[2], hsk: Number(p[3]) || 1 });
            cnt++;
          }
        }
        if (!cnt) { toast("Chưa có dòng nào đúng định dạng dấu |."); return; }
        saveStore();
        toast(`Đã nhập thêm ${cnt} từ vựng!`);
        Views.flashcard();
      };
      $("main").querySelectorAll("[data-del]").forEach(b => {
        b.onclick = () => { store.vocab = store.vocab.filter(x => x.id !== b.dataset.del); saveStore(); Views.flashcard(); };
      });
    }
  },

});
