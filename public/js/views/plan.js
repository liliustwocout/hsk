/* Trang: plan */
Object.assign(Views, {
  plan() {
    if (!isTeacher()) { goTab("home"); return; }
    $("main").innerHTML = `
      <h2>📑 Soạn giáo án tiếng Trung</h2>
      <div class="card">
        <div class="row">
          <div><label>Trình độ</label>${hskSel("pHsk", false)}</div>
          <div><label>Thời lượng (phút)</label><input id="pDur" type="number" value="90"></div>
        </div>
        <label>Chủ đề bài học *</label>
        <input id="pTopic" placeholder="vd: Hỏi đường, Câu chữ 把, Giao tiếp nhà hàng...">
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <button class="btn sm" id="pGen" type="button">✨ AI Soạn giáo án</button>
          <button class="btn ghost sm" id="pSave" type="button">💾 Lưu giáo án</button>
        </div>
        <div class="out" id="pOut">Giáo án chi tiết sẽ hiển thị ở đây.</div>
      </div>

      <div class="card">
        <strong>Giáo án đã lưu (${store.plans.length})</strong>
        ${store.plans.map(p => `
          <details class="item" style="display:block">
            <summary style="cursor:pointer;font-weight:700">${esc(p.title)} <button class="btn danger sm" style="float:right" data-del="${p.id}" type="button">Xóa</button></summary>
            <div class="out">${esc(p.body)}</div>
          </details>`).join("") || '<div class="mut" style="margin-top:6px">Chưa có giáo án nào được lưu.</div>'}
      </div>
    `;

    $("pGen").onclick = async () => {
      const topic = $("pTopic").value.trim(), lv = $("pHsk").value, dur = $("pDur").value || 90;
      if (!topic) { toast("Nhập chủ đề bài học trước."); return; }
      const out = $("pOut"), btn = $("pGen");
      out.textContent = "⏳ AI đang soạn giáo án chi tiết...";
      btn.disabled = true;
      const ans = await callGeminiAI(
        "Bạn là chuyên gia đào tạo giáo viên tiếng Trung HSK cho người Việt. Soạn giáo án mạch lạc, thực tế.",
        `Soạn giáo án tiếng Trung HSK ${lv}, chủ đề "${topic}", thời lượng ${dur} phút. Gồm: 1) Mục tiêu bài học; 2) Từ vựng trọng tâm (Hán tự - Pinyin - Nghĩa); 3) Ngữ pháp chính; 4) Tiến trình dạy học theo từng mốc phút; 5) Bài tập về nhà.`
      );
      out.textContent = ans || `GIÁO ÁN HSK ${lv} – CHỦ ĐỀ: ${topic.toUpperCase()} (${dur} PHÚT)\n\n1. Mục tiêu: Học viên nắm vững từ vựng và mẫu câu chủ đề "${topic}".\n2. Khởi động (10 phút): Ôn bài cũ bằng Flashcard.\n3. Từ vựng & Ngữ pháp (35 phút): Giảng giải, luyện đọc đồng thanh và đặt câu.\n4. Thực hành giao tiếp & Shadowing (35 phút): Đóng vai theo cặp.\n5. Tổng kết & Giao bài tập (10 phút): Luyện viết chữ Hán & nghe chép Dictation.`;
      btn.disabled = false;
    };
    $("pSave").onclick = () => {
      const topic = $("pTopic").value.trim(), body = $("pOut").textContent.trim();
      if (!topic || body.length < 40) { toast("Hãy soạn giáo án trước khi lưu."); return; }
      store.plans.unshift({ id: genId(), title: `HSK ${$("pHsk").value} – ${topic}`, body });
      saveStore();
      toast("Đã lưu giáo án!");
      Views.plan();
    };
    $("main").querySelectorAll("[data-del]").forEach(b => {
      b.onclick = e => { e.preventDefault(); store.plans = store.plans.filter(x => x.id !== b.dataset.del); saveStore(); Views.plan(); };
    });
  },

});
