/* Trang: ai */
Object.assign(Views, {
  ai() {
    $("main").innerHTML = `
      <h2>🤖 Chấm bài viết & Trợ lý AI tiếng Trung</h2>
      <div class="card">
        <div class="row">
          <div><label>Trình độ</label>${hskSel("aiLv", false)}</div>
          <div><label>Chế độ</label><select id="aiMode"><option value="fix">Chấm & sửa bài viết</option><option value="ask">Hỏi đáp ngữ pháp / từ vựng</option></select></div>
        </div>
        <label>Nhập bài làm tiếng Trung hoặc câu hỏi của bạn</label>
        <textarea id="aiIn" rows="4" placeholder="vd: 我很喜欢学习汉语，因为我觉得汉语很有意思。"></textarea>
        <div style="margin-top:8px"><button class="btn" id="aiGo" type="button">✨ Phân tích bằng AI</button></div>
        <div class="out" id="aiOut">Kết quả nhận xét và gợi ý sẽ hiển thị tại đây.</div>
      </div>
    `;
    $("aiGo").onclick = async () => {
      const txt = $("aiIn").value.trim();
      if (!txt) { toast("Vui lòng nhập nội dung cần phân tích."); return; }
      const lv = $("aiLv").value;
      const mode = $("aiMode").value;
      const out = $("aiOut");
      const btn = $("aiGo");
      out.textContent = "⏳ AI đang chấm và phân tích chi tiết...";
      btn.disabled = true;

      const sys = "Bạn là giảng viên tiếng Trung HSK giàu kinh nghiệm dạy người Việt. Trả lời bằng tiếng Việt rõ ràng, kèm chữ Hán và Pinyin.";
      const prompt = mode === "fix"
        ? `Chấm bài viết tiếng Trung trình độ HSK ${lv}:\n"${txt}"\nHãy: 1) Cho điểm /10; 2) Chỉ ra từng lỗi chữ Hán, từ vựng, ngữ pháp; 3) Viết lại phiên bản sửa tự nhiên hơn kèm Pinyin; 4) Lời khuyên ngắn gọn.`
        : `Trả lời câu hỏi tiếng Trung (trình độ HSK ${lv}):\n"${txt}"\nGiải thích dễ hiểu kèm công thức và 2 ví dụ song ngữ có Pinyin.`;

      const ans = await callGeminiAI(sys, prompt);
      if (ans) {
        out.textContent = ans;
      } else {
        const zhChars = (txt.match(/[\u4e00-\u9fff]/g) || []).length;
        const score = Math.min(10, Math.max(5, Math.round(6 + Math.min(4, zhChars / 8))));
        out.textContent =
          `📊 Đánh giá nhanh (ngoại tuyến – HSK ${lv}): ${score}/10 điểm\n` +
          `• Số lượng chữ Hán sử dụng: ${zhChars} chữ.\n` +
          `• Nhận xét: ${zhChars >= 10 ? "Câu văn có độ dài tốt. Hãy chú ý dấu câu tiếng Trung (。 ， ？) và trật tự trạng ngữ." : "Bài viết còn ngắn, hãy bổ sung liên từ như 因为…所以…, 虽然…但是… để nâng điểm."}`;
      }
      btn.disabled = false;
    };
  },

});
