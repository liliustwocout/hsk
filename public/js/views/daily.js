/* Trang: daily */
Object.assign(Views, {
  daily() {
    if (!window._dailyQ || window._dailyQ.date !== todayStr()) {
      const shuffled = [...store.vocab].sort(() => Math.random() - 0.5).slice(0, 5);
      window._dailyQ = { date: todayStr(), list: shuffled, idx: 0, score: 0, done: false };
    }
    const dq = window._dailyQ;
    const item = dq.list[dq.idx];

    if (dq.done || !item) {
      $("main").innerHTML = `
        <h2>⚡ Thử thách 5 câu hằng ngày</h2>
        <div class="card" style="text-align:center;padding:28px">
          <div style="font-size:48px">🏆</div>
          <h3>Bạn đã hoàn thành thử thách hôm nay!</h3>
          <div style="font-size:18px;font-weight:700;color:var(--green);margin-bottom:8px">Kết quả: ${dq.score}/${dq.list.length} câu đúng</div>
          <div class="mut">🔥 Chuỗi học liên tiếp hiện tại: <b>${currentUser.streak || 0} ngày</b></div>
          <div style="margin-top:16px">
            <button class="btn sm" id="dqReplay" type="button">🔄 Luyện lại bộ 5 câu mới</button>
          </div>
        </div>
      `;
      $("dqReplay").onclick = () => { window._dailyQ = null; Views.daily(); };
      return;
    }

    const others = store.vocab.filter(v => v.vi !== item.vi).sort(() => Math.random() - 0.5).slice(0, 3);
    const opts = [item, ...others].sort(() => Math.random() - 0.5);

    $("main").innerHTML = `
      <h2>⚡ Thử thách 5 câu hằng ngày</h2>
      <div class="card" style="text-align:center">
        <div class="mut">Câu ${dq.idx + 1} / ${dq.list.length} · Điểm: ${dq.score}</div>
        <div class="fc-hz" style="margin:12px 0 4px">${esc(item.hz)}</div>
        <div class="mut" style="margin-bottom:12px">${esc(item.py)} <button class="btn ghost sm" id="dqSp" type="button">🔊</button></div>
        <div style="max-width:420px;margin:0 auto">
          ${opts.map(o => `<button class="btn ghost opt" data-vi="${esc(o.vi)}" type="button">${esc(o.vi)}</button>`).join("")}
        </div>
        <div id="dqFb" style="margin-top:10px;font-weight:700"></div>
      </div>
    `;

    $("dqSp").onclick = () => speakZh(item.hz);
    $("main").querySelectorAll(".opt").forEach(b => {
      b.onclick = () => {
        const ok = b.dataset.vi === item.vi;
        b.classList.add(ok ? "correct" : "wrong");
        if (ok) dq.score++;
        $("main").querySelectorAll(".opt").forEach(x => { x.disabled = true; if (x.dataset.vi === item.vi) x.classList.add("correct"); });
        $("dqFb").innerHTML = (ok ? "🎉 Chính xác! " : `Đáp án đúng: ${esc(item.vi)}. `) + '<button class="btn sm" id="dqNext" type="button">Tiếp tục →</button>';
        $("dqNext").onclick = () => {
          dq.idx++;
          if (dq.idx >= dq.list.length) {
            dq.done = true;
            if (currentUser.lastDaily !== todayStr()) {
              currentUser.streak = (currentUser.streak || 0) + 1;
              currentUser.lastDaily = todayStr();
              const acc = store.accounts.find(a => a.id === currentUser.id);
              if (acc) { acc.streak = currentUser.streak; acc.lastDaily = currentUser.lastDaily; }
              saveStore();
            }
          }
          Views.daily();
        };
      };
    });
  },

});
