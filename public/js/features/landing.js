/* Trang chủ công khai: đổ dữ liệu vào khung HTML (renderLanding) và các hiệu ứng (LandingFx). */

const LP_NUM = ["", "一", "二", "三", "四", "五", "六"];

/* ================= Đổ dữ liệu ================= */

function lpMoveSegIndicator() {
  const seg = $("pubLesTabs");
  if (!seg) return;
  const on = seg.querySelector("button.is-on");
  const ind = seg.querySelector(".lp-seg-ind");
  if (!on || !ind || !on.offsetWidth) return;
  ind.style.width = on.offsetWidth + "px";
  ind.style.transform = `translateX(${on.offsetLeft}px)`;
}

function renderLanding() {
  const meta = store.meta || {};
  const trialLessons = store.lessons.filter(l => getLessonTrialFlag(l));
  const pubLesLv = Number(window._pubLesLv || 0);

  /* Phần thuộc tính năng đang tắt thì ẩn hẳn (máy chủ cũng không gửi dữ liệu của phần đó). */
  $("landingView").querySelectorAll("[data-feature]").forEach(el => {
    el.hidden = !el.dataset.feature.split(",").some(hasFeature);
  });

  $("pubStats").innerHTML = [
    meta.studentCount > 0 && `<div><b>${meta.studentCount}</b>học viên đang học</div>`,
    store.lessons.length > 0 && `<div><b>${trialLessons.length}</b>bài học thử, trong ${store.lessons.length} bài</div>`,
    hasFeature("exams") && `<div><b>${store.exams.length}</b>bộ đề HSK 3.0</div>`,
    hasFeature("flashcard") && `<div><b>${meta.vocabCount || store.vocab.length}</b>thẻ từ vựng</div>`,
    `<div><b>${store.courses.length}</b>khóa học HSK</div>`,
  ].filter(Boolean).join("");

  /* --- bộ lọc cấp --- */
  const seg = $("pubLesTabs");
  seg.querySelectorAll("[data-pub-lv]").forEach(b => {
    const on = Number(b.dataset.pubLv) === pubLesLv;
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-pressed", String(on));
    b.onclick = () => { window._pubLesLv = Number(b.dataset.pubLv); renderLanding(); };
  });
  lpMoveSegIndicator();

  /* --- bài giảng --- */
  const shown = store.lessons
    .filter(l => !pubLesLv || (pubLesLv === 3 ? Number(l.hsk) >= 3 : Number(l.hsk) === pubLesLv))
    .sort((a, b) => Number(a.hsk || 1) - Number(b.hsk || 1) || (getLessonTrialFlag(b) - getLessonTrialFlag(a)));

  $("pubLessonList").innerHTML = shown.map((l, i) => {
    const trial = getLessonTrialFlag(l);
    const micro = trial ? ' itemscope itemtype="https://schema.org/VideoObject"' : "";
    return `
      <article class="lp-lesson${trial ? "" : " is-locked"}" style="--i:${i}"${micro}>
        <span class="lp-lv">HSK ${esc(l.hsk || 1)}</span>
        <div>
          <h4${trial ? ' itemprop="name"' : ""}>${esc(l.title)}</h4>
          <p${trial ? ' itemprop="description"' : ""}>${esc(l.desc || "Bài giảng tiếng Trung HSK chuẩn 3.0 tại stralightvn.")}</p>
        </div>
        <span class="lp-state">${trial ? "Học thử miễn phí" : "Cần đăng ký lớp"}</span>
        <button class="lp-btn lp-btn--sm${trial ? " lp-btn--accent" : " lp-btn--ghost"}" type="button" data-pub-watch="${esc(l.id)}">${trial ? "Xem bài học thử" : "Cách mở khóa"}</button>
      </article>`;
  }).join("") || '<div class="lp-empty">Chưa có bài giảng ở cấp độ này.</div>';

  $("pubLessonList").querySelectorAll("[data-pub-watch]").forEach(el => {
    el.onclick = () => {
      const les = store.lessons.find(x => x.id === el.dataset.pubWatch);
      if (!les) return;
      if (getLessonTrialFlag(les)) openTrialLesson(les); else openPublicLessonModal(les);
    };
  });

  /* --- đề thi --- */
  $("pubExamList").innerHTML = store.exams.slice(0, 6).map(e => `
    <button class="lp-exam" type="button" data-pub-act="login">
      <span class="lp-num" aria-hidden="true">${LP_NUM[Number(e.hsk)] || esc(e.hsk)}</span>
      <span>
        <h4>${esc(e.title)}</h4>
        <span>HSK ${esc(e.hsk)} · ${esc(e.mins)} phút · ${e.qCount ?? (e.qs || []).length} câu hỏi</span>
      </span>
    </button>`).join("") || '<div class="lp-empty">Đề thi đang được cập nhật.</div>';

  /* --- khóa học: bậc thang --- */
  $("pubCourseList").innerHTML = COURSES.map(c => `
    <article class="lp-step" style="--lvl:${c.hsk}">
      <span class="lp-num" aria-hidden="true">${LP_NUM[c.hsk]}</span>
      <h4>${esc(c.title)}</h4>
      <p>${esc(c.desc)}</p>
      <div class="lp-words">${(WORDS_TARGET[c.hsk - 1] || 0).toLocaleString("vi-VN")} từ</div>
      <div class="lp-fee">${priceHtml(c)}</div>
      ${coursePrice(c).active && coursePrice(c).ends ? `<div class="lp-fee-end">Ưu đãi đến ${esc(coursePrice(c).ends.split("-").reverse().join("/"))}</div>` : ""}
    </article>`).join("");

  /* --- ngữ pháp --- */
  $("pubGrammarList").innerHTML = store.grammar.slice(0, 4).map(g => `
    <button class="lp-gram" type="button" data-pub-act="login">
      <b>${esc(g.title)}</b>
      <small>HSK ${esc(g.hsk)}</small>
      <span>${esc(g.formula)}</span>
    </button>`).join("");

  $("landingView").querySelectorAll("[data-pub-act]").forEach(el => {
    el.onclick = () => openAuthModal(el.dataset.pubAct === "reg" ? "reg" : "login");
  });
}

/* ================= Hiệu ứng ================= */

const LandingFx = {
  on: false,
  reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  chars: [
    { c: "学", py: "xué", vi: "học" },
    { c: "汉", py: "hàn", vi: "Hán" },
    { c: "语", py: "yǔ", vi: "ngôn ngữ" },
    { c: "你", py: "nǐ", vi: "bạn" },
    { c: "好", py: "hǎo", vi: "tốt" },
  ],
  idx: 0,
  mode: "idle",     // idle | demo | quiz
  auto: true,       // tự đổi chữ cho tới khi khách tự thao tác
  run: 0,           // mã phiên hoạt cảnh, để bỏ qua callback cũ
  writer: null,
  timers: [],
  observers: [],
  onScroll: null,
  onResize: null,

  start() {
    if (this.on) return;
    this.on = true;
    this.auto = !this.reduced;
    this.syncThemeLabel();
    this.bindScroll();
    this.observeSections();
    this.observeSteps();
    this.buildChars();
    this.mount();
    this.onResize = () => {
      clearTimeout(this._rz);
      this._rz = setTimeout(() => { lpMoveSegIndicator(); this.mount(); }, 200);
    };
    window.addEventListener("resize", this.onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lpMoveSegIndicator);
  },

  stop() {
    if (!this.on) return;
    this.on = false;
    this.run++;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.observers.forEach(o => o.disconnect());
    this.observers = [];
    if (this.writer) { try { this.writer.cancelQuiz(); } catch (_) {} }
    this.writer = null;
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("resize", this.onResize);
  },

  onThemeChange() {
    this.syncThemeLabel();
    if (this.on) this.mount();
  },

  syncThemeLabel() {
    const btn = $("pubThemeBtn");
    if (btn) btn.setAttribute("aria-pressed", String(document.documentElement.getAttribute("data-theme") === "dark"));
  },

  /* ---- cuộn: thanh tiến độ, trạng thái nav ---- */
  bindScroll() {
    const bar = $("lpProgress"), nav = $("lpNav");
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty("--p", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
      nav.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    this.onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", this.onScroll, { passive: true });
    update();
  },

  /* ---- scrollspy: đánh dấu mục đang xem ---- */
  observeSections() {
    const links = [...document.querySelectorAll(".lp-links a")];
    const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach(a => a.classList.toggle("is-active", a === map.get(e.target.id)));
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    map.forEach((_a, id) => { const el = $(id); if (el) io.observe(el); });
    this.observers.push(io);
  },

  /* ---- bậc thang HSK: hiện đúng một lần khi cuộn tới ---- */
  observeSteps() {
    const steps = $("pubCourseList");
    if (!steps) return;
    if (this.reduced) { steps.classList.add("in"); return; }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { steps.classList.add("in"); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(steps);
    this.observers.push(io);
  },

  /* ---- ô tập viết ---- */
  buildChars() {
    const box = $("lpChars");
    box.innerHTML = this.chars.map((ch, i) =>
      `<button class="lp-char" type="button" data-i="${i}" aria-pressed="${i === this.idx}" aria-label="${ch.c}, ${ch.vi}">${ch.c}</button>`).join("");
    box.onclick = e => {
      const b = e.target.closest(".lp-char");
      if (!b) return;
      this.auto = false;
      this.select(Number(b.dataset.i));
    };
    $("lpReplay").onclick = () => { this.auto = false; this.play(); };
    $("lpQuiz").onclick = () => { this.auto = false; this.quiz(); };
  },

  css(name) {
    return getComputedStyle($("landingView")).getPropertyValue(name).trim();
  },

  note(html, miss) {
    const el = $("lpBoardNote");
    el.innerHTML = html;
    el.classList.toggle("is-miss", Boolean(miss));
  },

  intro() {
    const ch = this.chars[this.idx];
    this.note(`<span class="hz">${ch.c}</span>${ch.py}, nghĩa là ${ch.vi}.`);
  },

  mount() {
    const host = $("lpWriter");
    if (!host) return;
    const size = Math.round(host.clientWidth);
    if (!size) return;
    this.run++;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    host.innerHTML = "";
    $("lpBoard").classList.remove("is-quiz");
    this.mode = "idle";

    if (!window.HanziWriter) { this.fallback(host); return; }
    const ch = this.chars[this.idx];
    try {
      this.writer = HanziWriter.create(host, ch.c, {
        width: size, height: size, padding: Math.round(size * 0.1),
        showOutline: true, showCharacter: false,
        strokeColor: this.css("--lp-ink"), outlineColor: this.css("--lp-grid"),
        highlightColor: this.css("--lp-accent"), drawingColor: this.css("--lp-ink"),
        drawingWidth: Math.max(8, Math.round(size * 0.03)),
        strokeAnimationSpeed: 1.25, delayBetweenStrokes: 220,
        onLoadCharDataError: () => this.fallback(host),
      });
    } catch (_) { this.fallback(host); return; }
    this.intro();
    this.play();
  },

  fallback(host) {
    host.innerHTML = `<div class="lp-fallback" aria-hidden="true">${this.chars[this.idx].c}</div>`;
    this.writer = null;
    this.intro();
  },

  select(i) {
    this.idx = i;
    document.querySelectorAll("#lpChars .lp-char").forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    this.run++;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    $("lpBoard").classList.remove("is-quiz");
    if (!this.writer) { this.fallback($("lpWriter")); return; }
    try { this.writer.cancelQuiz(); } catch (_) {}
    this.writer.setCharacter(this.chars[i].c);
    this.intro();
    this.play();
  },

  /* Viết lần lượt từng nét và báo "Nét x/n". */
  async play() {
    const w = this.writer;
    if (!w) return;
    const run = ++this.run;
    this.mode = "demo";
    $("lpBoard").classList.remove("is-quiz");
    try { w.cancelQuiz(); } catch (_) {}
    const total = await HanziWriter.loadCharacterData(this.chars[this.idx].c).then(d => d.strokes.length).catch(() => 0);
    if (run !== this.run || !total) return;
    w.hideCharacter();
    if (this.reduced) { w.showCharacter(); this.mode = "idle"; this.note(`${total} nét.`); return; }
    for (let n = 0; n < total; n++) {
      if (run !== this.run) return;
      this.note(`Nét ${n + 1} trên ${total}`);
      await new Promise(res => w.animateStroke(n, { onComplete: res }));
    }
    if (run !== this.run) return;
    this.mode = "idle";
    this.note(`Đủ ${total} nét. Bấm "Viết thử" để tự viết lại.`);
    if (this.auto && !document.hidden) {
      this.timers.push(setTimeout(() => { if (this.auto && this.on) this.select((this.idx + 1) % this.chars.length); }, 1700));
    }
  },

  /* Chế độ tự viết: vẽ bằng chuột hoặc ngón tay, báo đúng/sai từng nét. */
  quiz() {
    const w = this.writer;
    if (!w) { toast("Không tải được dữ liệu nét chữ, hãy kiểm tra mạng."); return; }
    this.run++;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.mode = "quiz";
    const board = $("lpBoard");
    board.classList.add("is-quiz");
    w.hideCharacter();
    this.note("Vẽ nét đầu tiên lên ô.");
    w.quiz({
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      onCorrectStroke: s => this.note(s.strokesRemaining ? `Đúng. Còn ${s.strokesRemaining} nét.` : "Đúng nét cuối."),
      onMistake: s => {
        this.note(`Chưa đúng nét ${s.strokeNum + 1}, thử lại.`, true);
        board.classList.remove("is-miss");
        void board.offsetWidth;
        board.classList.add("is-miss");
      },
      onComplete: s => {
        this.mode = "idle";
        board.classList.remove("is-quiz");
        this.note(s.totalMistakes ? `Xong, sai ${s.totalMistakes} lần. Thử lại để viết sạch hơn.` : "Xong, không sai nét nào.");
      },
    });
  },
};

/* ================= Giao diện học thử ================= */
/* Bấm "Học thử" trên landing mở thẳng màn học này: bài giảng, thẻ từ vựng, luyện tập nhanh.
   Không đưa khách sang link ngoài. Dữ liệu lấy từ store công khai (vocab, lessons). */

const LpTrial = {
  lesson: null, step: "learn", words: [], quiz: null, flipped: new Set(), seen: new Set(), prevFocus: null,

  open(lesson) {
    if (!lesson) return;
    this.lesson = lesson;
    this.step = "learn";
    this.flipped = new Set();
    this.seen = new Set();
    const lv = Number(lesson.hsk || 1);
    const same = store.vocab.filter(v => Number(v.hsk) === lv);
    const near = store.vocab.filter(v => Number(v.hsk) <= lv && Number(v.hsk) !== lv);
    this.words = (same.length >= 4 ? same : same.concat(near)).slice(0, 8);
    if (this.words.length < 4) this.words = store.vocab.slice(0, 8);
    this.quiz = null;
    this.prevFocus = document.activeElement;

    let root = $("lpTrial");
    if (!root) {
      root = document.createElement("div");
      root.id = "lpTrial";
      root.className = "lp-trial";
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      root.setAttribute("aria-labelledby", "lpTrialTitle");
      $("landingView").appendChild(root);
      root.addEventListener("click", e => this.onClick(e));
    }
    document.body.style.overflow = "hidden";
    this.render();
    root.classList.remove("is-closing");
    root.classList.add("is-open");
    this.placeInd();
    this._key = e => { if (e.key === "Escape") this.close(); };
    document.addEventListener("keydown", this._key);
    setTimeout(() => { const b = root.querySelector("[data-t=close]"); if (b) b.focus(); }, 60);
  },

  close() {
    const root = $("lpTrial");
    if (!root) return;
    try { speechSynthesis.cancel(); } catch (_) {}
    document.removeEventListener("keydown", this._key);
    root.classList.add("is-closing");
    document.body.style.overflow = "";
    setTimeout(() => { root.classList.remove("is-open", "is-closing"); root.innerHTML = ""; }, 260);
    if (this.prevFocus && this.prevFocus.focus) this.prevFocus.focus();
  },

  video() {
    const m = renderVideoPlayerMarkup(this.lesson);
    return m.indexOf('<div class="yt-box">') === 0 ? m : "";
  },

  steps() {
    return [["learn", "Bài giảng"], ...(this.words.length ? [["words", `Từ vựng (${this.words.length})`], ["quiz", "Luyện tập"]] : [])];
  },

  progress() {
    if (!this.words.length) return 3;
    const done = (this.step !== "learn" ? 1 : 0) + (this.seen.size >= this.words.length ? 1 : 0) + (this.quiz && this.quiz.done ? 1 : 0);
    return done;
  },

  render() {
    const l = this.lesson, root = $("lpTrial");
    const steps = this.steps();
    root.innerHTML = `
      <div class="lp-trial-bar">
        <div class="lp-wrap lp-trial-bar-in">
          <div class="lp-trial-head">
            <span class="lp-chip">Học thử miễn phí</span>
            <h2 id="lpTrialTitle">${esc(l.title)}</h2>
          </div>
          <button class="lp-btn lp-btn--ghost lp-btn--sm" type="button" data-t="close">Đóng</button>
        </div>
        <div class="lp-trial-prog" aria-hidden="true"><i style="transform:scaleX(${this.progress() / 3})"></i></div>
      </div>
      <div class="lp-wrap lp-trial-body">
        <div class="lp-seg lp-trial-steps"${steps.length < 2 ? " hidden" : ""} role="tablist" aria-label="Các phần của bài học thử">
          ${steps.map(([k, t]) => `<button type="button" role="tab" data-t="step" data-k="${k}" class="${this.step === k ? "is-on" : ""}" aria-selected="${this.step === k}">${t}</button>`).join("")}
          <span class="lp-seg-ind" aria-hidden="true"></span>
        </div>
        <div class="lp-trial-pane" id="lpTrialPane">${this.pane()}</div>
      </div>`;
    this.placeInd();
    if (this.step === "learn") hydrateIdbVideos(root);
  },

  placeInd() {
    const seg = document.querySelector(".lp-trial-steps");
    if (!seg) return;
    const on = seg.querySelector(".is-on"), ind = seg.querySelector(".lp-seg-ind");
    if (on && ind && on.offsetWidth) { ind.style.width = on.offsetWidth + "px"; ind.style.transform = `translateX(${on.offsetLeft}px)`; }
  },

  pane() {
    if (this.step === "words") return this.paneWords();
    if (this.step === "quiz") return this.paneQuiz();
    return this.paneLearn();
  },

  paneLearn() {
    const l = this.lesson, v = this.video();
    return `
      <div class="lp-trial-learn">
        <div class="lp-trial-media">${v || `<div class="lp-trial-novideo"><b>Video bài giảng đang được cập nhật</b><span>Bạn quay lại sau nhé.</span></div>`}</div>
        <div class="lp-trial-text">
          <p class="lp-trial-meta">HSK ${esc(l.hsk || 1)}</p>
          <p class="lp-trial-desc">${esc(l.desc || "Bài giảng tiếng Trung chuẩn HSK 3.0 của stralightvn.")}</p>
          ${this.words.length
            ? '<button class="lp-btn lp-btn--accent" type="button" data-t="step" data-k="words">Học từ vựng của bài</button>'
            : '<button class="lp-btn lp-btn--accent" type="button" data-t="reg">Đăng ký học tiếp</button>'}
        </div>
      </div>`;
  },

  paneWords() {
    return `
      <p class="lp-trial-hint">Bấm vào thẻ để lật. Bấm "Nghe" để nghe phát âm.</p>
      <div class="lp-cards">
        ${this.words.map((w, i) => `
          <div class="lp-card${this.flipped.has(i) ? " is-flipped" : ""}" style="--i:${i}">
            <button type="button" class="lp-card-face" data-t="flip" data-i="${i}" aria-label="Thẻ ${esc(w.hz)}, bấm để lật">
              <span class="lp-card-front">${esc(w.hz)}</span>
              <span class="lp-card-back"><b>${esc(w.py)}</b><span>${esc(w.vi)}</span></span>
            </button>
            <button type="button" class="lp-textbtn lp-card-say" data-t="say" data-i="${i}">Nghe</button>
          </div>`).join("")}
      </div>
      <div class="lp-trial-foot">
        <span class="lp-trial-count">Đã xem ${this.seen.size} trên ${this.words.length} thẻ</span>
        <button class="lp-btn lp-btn--accent" type="button" data-t="step" data-k="quiz">Làm bài luyện tập</button>
      </div>`;
  },

  startQuiz() {
    const pool = this.words.slice().sort(() => Math.random() - .5).slice(0, Math.min(5, this.words.length));
    const all = store.vocab;
    this.quiz = {
      i: 0, score: 0, done: false, picked: null,
      qs: pool.map(w => {
        const wrong = all.filter(x => x.vi !== w.vi).sort(() => Math.random() - .5).slice(0, 3).map(x => x.vi);
        const opts = wrong.concat(w.vi).sort(() => Math.random() - .5);
        return { w, opts, ans: opts.indexOf(w.vi) };
      }),
    };
  },

  paneQuiz() {
    if (!this.quiz) this.startQuiz();
    const q = this.quiz;
    if (q.done) {
      const total = q.qs.length;
      const msg = q.score === total ? "Bạn nhớ hết các từ của bài này." : q.score >= total / 2 ? "Khá tốt. Học thêm một lượt nữa là nhớ chắc." : "Chưa nhớ nhiều, hãy xem lại thẻ từ vựng rồi làm lại.";
      return `
        <div class="lp-result">
          <p class="lp-result-score"><b>${q.score}</b> / ${total}</p>
          <p class="lp-result-msg">${msg}</p>
          <p class="lp-trial-hint">Đăng ký tài khoản học sinh để học tiếp các bài còn lại và lưu tiến độ.</p>
          <div class="lp-cta">
            <button class="lp-btn lp-btn--accent" type="button" data-t="reg">Đăng ký học tiếp</button>
            <button class="lp-btn lp-btn--ghost" type="button" data-t="retry">Làm lại</button>
          </div>
        </div>`;
    }
    const cur = q.qs[q.i];
    const answered = q.picked !== null;
    return `
      <div class="lp-quiz">
        <p class="lp-trial-count">Câu ${q.i + 1} trên ${q.qs.length}</p>
        <div class="lp-quiz-q">
          <span class="lp-quiz-hz">${esc(cur.w.hz)}</span>
          <span class="lp-quiz-py">${esc(cur.w.py)}</span>
          <button type="button" class="lp-textbtn" data-t="sayq">Nghe</button>
        </div>
        <p class="lp-trial-hint">Từ này có nghĩa là gì?</p>
        <div class="lp-opts">
          ${cur.opts.map((o, k) => {
            const cls = !answered ? "" : k === cur.ans ? " is-right" : k === q.picked ? " is-wrong" : "";
            return `<button type="button" class="lp-opt${cls}" data-t="pick" data-k="${k}" ${answered ? "disabled" : ""}>${esc(o)}</button>`;
          }).join("")}
        </div>
        <div class="lp-trial-foot">
          <span class="lp-quiz-fb" aria-live="polite">${!answered ? "" : q.picked === cur.ans ? "Đúng." : `Chưa đúng. Đáp án: ${esc(cur.opts[cur.ans])}.`}</span>
          ${answered ? `<button class="lp-btn lp-btn--accent" type="button" data-t="next">${q.i + 1 >= q.qs.length ? "Xem kết quả" : "Câu tiếp theo"}</button>` : ""}
        </div>
      </div>`;
  },

  say(text) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-CN"; u.rate = .85;
      speechSynthesis.speak(u);
    } catch (_) {}
  },

  onClick(e) {
    const el = e.target.closest("[data-t]");
    if (!el) { if (e.target.id === "lpTrial") this.close(); return; }
    const t = el.dataset.t;
    if (t === "close") return this.close();
    if (t === "step") { this.step = el.dataset.k; return this.render(); }
    if (t === "flip") {
      const i = Number(el.dataset.i);
      this.flipped.has(i) ? this.flipped.delete(i) : this.flipped.add(i);
      this.seen.add(i);
      el.closest(".lp-card").classList.toggle("is-flipped", this.flipped.has(i));
      const c = document.querySelector(".lp-trial-count"); if (c) c.textContent = `Đã xem ${this.seen.size} trên ${this.words.length} thẻ`;
      const bar = document.querySelector(".lp-trial-prog i"); if (bar) bar.style.transform = `scaleX(${this.progress() / 3})`;
      return;
    }
    if (t === "say") return this.say(this.words[Number(el.dataset.i)].hz);
    if (t === "sayq") return this.say(this.quiz.qs[this.quiz.i].w.hz);
    if (t === "pick") {
      const q = this.quiz; if (q.picked !== null) return;
      q.picked = Number(el.dataset.k);
      if (q.picked === q.qs[q.i].ans) q.score++;
      return this.refreshPane();
    }
    if (t === "next") {
      const q = this.quiz; q.picked = null;
      if (q.i + 1 >= q.qs.length) q.done = true; else q.i++;
      this.refreshPane();
      const bar = document.querySelector(".lp-trial-prog i"); if (bar) bar.style.transform = `scaleX(${this.progress() / 3})`;
      return;
    }
    if (t === "retry") { this.quiz = null; return this.refreshPane(); }
    if (t === "reg") { this.close(); setTimeout(() => openAuthModal("reg"), 280); }
  },

  refreshPane() {
    const p = $("lpTrialPane");
    p.innerHTML = this.pane();
    p.classList.remove("is-swap"); void p.offsetWidth; p.classList.add("is-swap");
  },

  /** Bài học thử đầu tiên (HSK thấp nhất) cho nút "Học thử bài miễn phí". */
  first() {
    return store.lessons.filter(l => getLessonTrialFlag(l)).sort((a, b) => Number(a.hsk || 1) - Number(b.hsk || 1))[0] || null;
  },
};

function openTrialLesson(lesson) { LpTrial.open(lesson); }
