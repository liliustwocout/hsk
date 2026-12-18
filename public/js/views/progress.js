/* Trang: progress */
Object.assign(Views, {
  prog() {
    if (!isTeacher()) { goTab("home"); return; }
    $("main").innerHTML = `
      <h2>📈 Tiến độ giảng dạy HSK 1–6</h2>
      ${LV.map(l => {
        const v = Number(store.progress["l" + l] || 0);
        return `
          <div class="card">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px">
              <b>HSK ${l} <span class="mut">(~${WORDS_TARGET[l - 1]} từ chuẩn 3.0)</span></b>
              <b>${v}%</b>
            </div>
            <div class="bar"><i style="width:${v}%"></i></div>
            <div style="margin-top:10px;display:flex;gap:6px">
              <button class="btn ghost sm" data-l="${l}" data-d="-10" type="button">− 10%</button>
              <button class="btn sm" data-l="${l}" data-d="10" type="button">+ 10%</button>
            </div>
          </div>`;
      }).join("")}
    `;
    $("main").querySelectorAll("[data-l]").forEach(b => {
      b.onclick = () => {
        const key = "l" + b.dataset.l;
        store.progress[key] = Math.max(0, Math.min(100, Number(store.progress[key] || 0) + Number(b.dataset.d)));
        saveStore();
        Views.prog();
      };
    });
  }
});
