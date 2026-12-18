/* Trang: lessons */
Object.assign(Views, {
  lessons() {
    const teacher = isTeacher();
    const lv = Number(window._lesLv || 0);
    const clsFlt = normClassFilter(window._lesCls || "all");
    const preCls = window._lesPreCls !== undefined ? window._lesPreCls : (clsFlt !== "all" && clsFlt !== "__global__" ? clsFlt : "");
    window._lesPreCls = undefined;
    const list = store.lessons.filter(x => (!lv || Number(x.hsk) === lv) && canViewByClass(x.classId, clsFlt));
    const trialCount = store.lessons.filter(x => getLessonTrialFlag(x)).length;

    $("main").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
        <h2 style="margin:0">🎬 Bài giảng online HSK 1–6</h2>
        ${teacher ? `<button class="btn ghost sm" id="seoHelpBtn" type="button">🚀 SEO Google &amp; Sitemap (${trialCount} bài học thử)</button>` : ""}
      </div>
      ${!teacher ? `
        <div class="seo-note" style="margin-bottom:12px">
          🎁 Mỗi khóa học chỉ mở <b>học thử miễn phí 1 bài duy nhất</b>. Các bài có nhãn <b>🔒 Khóa học</b> sẽ tự động mở khi khoản học phí khóa/lớp đó được giảng viên xác nhận <b>Đã thu</b>.
        </div>
      ` : ""}
      ${teacher ? `
        <div class="card">
          <strong style="display:block;margin-bottom:8px">＋ Đăng bài giảng mới (hỗ trợ video trực tiếp &amp; khóa thu phí)</strong>
          <div class="row">
            <div><label>Tên bài giảng *</label><input id="lTitle" placeholder="vd: Bài giảng HSK 1 – Thanh điệu & Pinyin"></div>
            <div><label>Áp dụng cho lớp</label>${classSel("lCls", true)}</div>
            <div><label>Trình độ</label>${hskSel("lHsk", false)}</div>
            <div>
              <label>Nguồn video</label>
              <select id="lSrcType">
                <option value="youtube">▶ Link YouTube / Web</option>
                <option value="direct">🌐 Link file video trực tiếp (.mp4/.webm)</option>
                <option value="upload">📤 Tải file video từ máy (lưu thử trên máy này)</option>
              </select>
            </div>
          </div>

          <div id="lLinkWrap" style="margin-bottom:8px">
            <label id="lLinkLabel">Link video YouTube hoặc tài liệu</label>
            <input id="lLink" placeholder="https://www.youtube.com/watch?v=... hoặc https://.../bai-giang-hsk1.mp4">
          </div>

          <div id="lUploadWrap" style="display:none;margin-bottom:8px">
            <label>Chọn file video MP4 / WebM từ máy tính hoặc điện thoại</label>
            <input id="lFile" type="file" accept="video/mp4,video/webm,video/ogg,video/*">
            <div id="lFileInfo" class="mut" style="margin-top:4px"></div>
            <div class="seo-note">
              ⚠️ <b>Lưu ý:</b> File tải từ máy chỉ lưu trên <b>trình duyệt này</b> (<code>IndexedDB</code>).
              Để <b>học sinh mọi máy đều xem được</b>, hãy up video lên <b>Cloudflare R2 / Bunny.net Stream</b> rồi chọn <b>“🌐 Link file video trực tiếp (.mp4/.webm)”</b>.
            </div>
          </div>

          <label>Mô tả bài giảng</label>
          <input id="lDesc" placeholder="vd: Bài giảng HSK 1 giúp nắm vững 4 thanh điệu và 300 từ vựng chuẩn 3.0...">

          <div style="margin-top:10px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <label style="display:inline-flex;align-items:center;gap:7px;margin:0;color:var(--ink);font-size:13.5px;cursor:pointer">
              <input type="checkbox" id="lTrial" style="width:auto;transform:scale(1.1);accent-color:var(--gold-dark)">
              🎁 Đặt làm bài học thử duy nhất của khóa HSK này (tự khóa bài học thử cũ cùng cấp)
            </label>
          </div>

          <details style="margin-top:8px">
            <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--gold-dark)">🔎 Tùy chọn SEO Google (dành cho bài học thử)</summary>
            <div class="row" style="margin-top:8px">
              <div><label>Từ khóa SEO (cách nhau dấu phẩy)</label><input id="lKw" placeholder="bài giảng HSK 1, học tiếng Trung HSK 1"></div>
              <div><label>Slug URL gợi ý (bỏ trống sẽ tự tạo)</label><input id="lSlug" placeholder="bai-giang-hsk-1-thanh-dieu"></div>
            </div>
          </details>

          <div style="margin-top:10px"><button class="btn sm" id="lAdd" type="button">＋ Đăng bài giảng</button></div>
        </div>
      ` : ""}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <strong>Danh sách bài giảng (${list.length})</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <div style="min-width:170px">${classFilterSel("lesClsFlt")}</div>
            <div style="width:140px">${hskSel("lesFlt", true)}</div>
          </div>
        </div>
        ${list.map(x => {
          const isTrial = getLessonTrialFlag(x);
          const unlocked = hasStudentUnlockedLesson(currentUser, x);
          const isUpload = x.videoType === "upload" && x.idbKey;
          const isDirect = x.videoType === "direct" || isDirectVideoUrl(x.link);
          const srcTag = isUpload
            ? `<span class="tag cls-tag">📤 Video máy (${esc(fmtFileSize(x.fileSize || 0))})</span>`
            : isDirect
              ? '<span class="tag cls-tag">🌐 MP4 trực tiếp</span>'
              : extractYtId(x.link)
                ? '<span class="tag" style="background:#fee2e2;color:#b91c1c">▶ YouTube</span>'
                : "";
          return `
            <div class="item" style="flex-direction:column;align-items:stretch">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap">
                <div>
                  <b>${esc(x.title)}</b> <span class="tag">HSK ${x.hsk}</span> ${classBadge(x.classId)} ${srcTag}
                  ${isTrial
                    ? '<span class="tag pub-on">🎁 Học thử (1 bài/khóa)</span>'
                    : unlocked && !teacher
                      ? '<span class="tag paid">✅ Đã mở khóa</span>'
                      : '<span class="tag lock-tag">🔒 Khóa học (Thu phí)</span>'}
                  <div class="mut" style="margin-top:4px">${esc(x.desc || "")}</div>
                  ${x.seoKeywords && teacher ? `<div class="mut" style="font-size:12px">SEO: ${esc(x.seoKeywords)} · <code>/bai-giang/${esc(x.seoSlug || slugifyVi(x.title))}</code></div>` : ""}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${unlocked
                    ? `<button class="btn ghost sm" data-watch="${esc(x.id)}" type="button">⤢ Xem phóng to</button>`
                    : `<button class="btn sm" data-watch="${esc(x.id)}" type="button">🔒 Mở khóa để xem</button>`}
                  ${teacher ? `
                    <button class="btn ghost sm" data-tog-trial="${esc(x.id)}" type="button">${isTrial ? "🔒 Khóa lại (bỏ học thử)" : "🎁 Đặt làm bài học thử"}</button>
                    <button class="btn danger sm" data-del="${esc(x.id)}" type="button">Xóa</button>
                  ` : ""}
                </div>
              </div>
              ${unlocked
                ? renderVideoPlayerMarkup(x)
                : `<div class="locked-box">
                     <div style="font-size:28px;line-height:1">🔒</div>
                     <b style="font-size:14.5px">Video bài giảng đang khóa (chỉ xem trước 1 bài học thử/khóa)</b>
                     <div class="mut" style="font-size:13px">Hoàn thành học phí khóa HSK ${esc(x.hsk)} để mở toàn bộ bài giảng và tài liệu.</div>
                     <button class="btn sm" data-watch="${esc(x.id)}" type="button">💳 Xem cách mở khóa</button>
                   </div>`}
            </div>`;
        }).join("") || '<div class="mut">Chưa có bài giảng nào phù hợp bộ lọc.</div>'}
      </div>
    `;

    hydrateIdbVideos($("main"));

    $("lesFlt").value = String(lv);
    $("lesClsFlt").value = clsFlt;
    $("lesFlt").onchange = e => { window._lesLv = e.target.value; Views.lessons(); };
    $("lesClsFlt").onchange = e => { window._lesCls = e.target.value; Views.lessons(); };
    $("main").querySelectorAll("[data-watch]").forEach(b => {
      b.onclick = () => {
        const les = store.lessons.find(x => x.id === b.dataset.watch);
        if (les) openPublicLessonModal(les);
      };
    });

    if (teacher) {
      $("lCls").value = preCls;
      if ($("seoHelpBtn")) $("seoHelpBtn").onclick = openSeoSitemapModal;

      const syncSrcUI = () => {
        const t = $("lSrcType").value;
        $("lLinkWrap").style.display = t === "upload" ? "none" : "block";
        $("lUploadWrap").style.display = t === "upload" ? "block" : "none";
        if (t === "direct") {
          $("lLinkLabel").textContent = "Link file video trực tiếp (.mp4 / .webm / .ogg từ Cloudflare R2, Bunny, Supabase...)";
          $("lLink").placeholder = "https://video.stralightvn.com/hsk1/bai-1.mp4";
        } else if (t === "youtube") {
          $("lLinkLabel").textContent = "Link video YouTube hoặc tài liệu";
          $("lLink").placeholder = "https://www.youtube.com/watch?v=...";
        }
      };
      $("lSrcType").onchange = syncSrcUI;
      syncSrcUI();

      $("lFile").onchange = e => {
        const f = e.target.files && e.target.files[0];
        if (!f) { $("lFileInfo").textContent = ""; return; }
        const warn = f.size > 150 * 1024 * 1024 ? " · File khá lớn, có thể bị giới hạn bộ nhớ trình duyệt." : "";
        $("lFileInfo").textContent = `Đã chọn: ${f.name} (${fmtFileSize(f.size)})${warn}`;
      };

      $("lAdd").onclick = async () => {
        const title = $("lTitle").value.trim();
        if (!title) { toast("Nhập tên bài giảng."); return; }
        const srcType = $("lSrcType").value;
        const classId = $("lCls").value;
        const hsk = Number($("lHsk").value || 1);
        const desc = $("lDesc").value.trim();
        const isTrial = $("lTrial").checked;
        const seoKeywords = $("lKw").value.trim();
        const seoSlug = $("lSlug").value.trim() ? slugifyVi($("lSlug").value.trim()) : slugifyVi(title);
        const btn = $("lAdd");

        const payload = {
          id: genId(), title, classId, hsk, desc, isTrial, isPublic: isTrial, seoKeywords, seoSlug,
          videoType: srcType, link: "", idbKey: "", fileName: "", fileSize: 0, createdAt: Date.now()
        };

        if (srcType === "upload") {
          const f = $("lFile").files && $("lFile").files[0];
          if (!f) { toast("Vui lòng chọn file video từ máy trước."); return; }
          btn.disabled = true;
          btn.textContent = "⏳ Đang lưu video...";
          try {
            const key = "vid_" + payload.id;
            await idbSaveVideo(key, f);
            payload.idbKey = key;
            payload.fileName = f.name;
            payload.fileSize = f.size;
          } catch (err) {
            btn.disabled = false;
            btn.textContent = "＋ Đăng bài giảng";
            toast("Không lưu được file video: " + (err && err.message || "Bộ nhớ đầy."));
            return;
          }
          btn.disabled = false;
          btn.textContent = "＋ Đăng bài giảng";
        } else {
          payload.link = $("lLink").value.trim();
          if (srcType === "youtube" && isDirectVideoUrl(payload.link)) payload.videoType = "direct";
        }

        store.lessons.unshift(payload);
        if (isTrial) setSingleTrialLesson(payload.id);
        else saveStore();
        if (clsFlt !== "all" && clsFlt !== (classId || "__global__")) window._lesCls = classId || "__global__";
        toast(isTrial ? `Đã đặt làm bài học thử duy nhất của HSK ${hsk}!` : `Đã đăng bài giảng (🔒 khóa thu phí) cho ${getClassName(classId)}!`);
        Views.lessons();
      };

      $("main").querySelectorAll("[data-tog-trial]").forEach(b => {
        b.onclick = () => {
          const les = store.lessons.find(x => x.id === b.dataset.togTrial);
          if (!les) return;
          if (getLessonTrialFlag(les)) {
            les.isTrial = false;
            les.isPublic = false;
            saveStore();
            toast(`Đã khóa lại "${les.title}".`);
          } else {
            setSingleTrialLesson(les.id);
            toast(`Đã chuyển bài học thử duy nhất của HSK ${les.hsk} sang "${les.title}"!`);
          }
          Views.lessons();
        };
      });

      $("main").querySelectorAll("[data-del]").forEach(b => {
        b.onclick = async () => {
          const target = store.lessons.find(x => x.id === b.dataset.del);
          if (target && target.idbKey) await idbDelVideo(target.idbKey);
          store.lessons = store.lessons.filter(x => x.id !== b.dataset.del);
          saveStore();
          toast("Đã xóa bài giảng.");
          Views.lessons();
        };
      });
    }
  },

});
