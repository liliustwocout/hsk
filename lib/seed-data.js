// Dữ liệu mẫu cho lần chạy đầu tiên (lớp, bài giảng, từ vựng, đề thi...).
// Tách từ file HTML cũ. Hàm trả về một "store" thuần dữ liệu, không đụng DB.

export function buildSeedStore({ demoPassHash = "" } = {}) {
  const demoPass = demoPassHash;
  const store = {
    bankInfo: { bank: "Vietcombank (VCB)", accNo: "0123456789", accName: "STRALIGHTVN EDUCATION" },
    progress: { l1: 100, l2: 65, l3: 35, l4: 10, l5: 0, l6: 0 },
  };
    store.classes = [
      { id: "cls_hsk1_a", name: "HSK 1 – Tối T2-T4", hsk: 1, schedule: "19:00 – 20:30 · T2 & T4", note: "Lớp sơ cấp cơ bản", createdAt: Date.now() },
      { id: "cls_hsk2_a", name: "HSK 2 – Sáng T3-T5", hsk: 2, schedule: "09:00 – 10:30 · T3 & T5", note: "Giao tiếp sơ cấp", createdAt: Date.now() - 1000 },
      { id: "cls_hsk4_a", name: "HSK 4 – Luyện thi cấp tốc", hsk: 4, schedule: "20:00 – 21:30 · T2-T4-T6", note: "Mục tiêu 240+", createdAt: Date.now() - 2000 }
    ];
    store._classesInit = true;
    // Khởi tạo danh sách tài khoản mẫu với đầy đủ khai báo mảng
    store.accounts = [
      { id: "acc_stu1", name: "Nguyễn Minh Anh", email: "hocsinh@starlight.edu.vn", passHash: demoPass, role: "student", hsk: 2, note: "Lớp tối T2–T4", classIds: ["cls_hsk1_a", "cls_hsk2_a"], streak: 3, lastDaily: "", createdAt: Date.now() - 1000 },
      { id: "acc_stu2", name: "Trần Quốc Bảo", email: "baotran@starlight.edu.vn", passHash: demoPass, role: "student", hsk: 4, note: "Luyện thi HSK 4", classIds: ["cls_hsk4_a"], streak: 1, lastDaily: "", createdAt: Date.now() - 2000 }
    ];
    store.fees = [
      { id: "fee_1", studentId: "acc_stu1", studentName: "Nguyễn Minh Anh", classId: "cls_hsk1_a", course: "Khóa HSK 1 – Sơ cấp 1", amount: 5000000, due: "2026-12-20", status: "paid", note: "Chuyển khoản VCB", createdAt: Date.now() },
      { id: "fee_2", studentId: "acc_stu1", studentName: "Nguyễn Minh Anh", classId: "cls_hsk2_a", course: "Khóa HSK 2 – Tháng 12", amount: 2500000, due: "2026-12-28", status: "unpaid", note: "Đóng đợt 1", createdAt: Date.now() - 1000 },
      { id: "fee_3", studentId: "acc_stu2", studentName: "Trần Quốc Bảo", classId: "cls_hsk4_a", course: "Khóa HSK 4 – Luyện thi cấp tốc", amount: 8800000, due: "2026-12-25", status: "unpaid", note: "", createdAt: Date.now() - 2000 }
    ];
    store._trialInit = true;
    store.lessons = [
      { id: "les_1", title: "Bài giảng HSK 1 (Bài 1): Thanh điệu & Pinyin chuẩn HSK 3.0", hsk: 1, classId: "cls_hsk1_a", videoType: "youtube", link: "https://www.youtube.com/results?search_query=hoc+pinyin+tieng+trung", desc: "Bài học thử miễn phí: làm chủ 4 thanh điệu, thanh nhẹ và cách phát âm tiếng Trung chuẩn từ con số 0.", isTrial: true, isPublic: true, seoSlug: "bai-giang-hsk-1-thanh-dieu-pinyin", seoKeywords: "bài giảng HSK 1, pinyin, thanh điệu tiếng Trung" },
      { id: "les_1b", title: "Bài giảng HSK 1 (Bài 2): Chào hỏi & giới thiệu bản thân", hsk: 1, classId: "cls_hsk1_a", videoType: "youtube", link: "", desc: "Mẫu câu 你好, 我叫..., 我是越南人 và hội thoại cơ bản (thuộc khóa chính thức).", isTrial: false, isPublic: false, seoSlug: "bai-giang-hsk-1-bai-2-chao-hoi", seoKeywords: "bài giảng HSK 1 bài 2" },
      { id: "les_2", title: "Bài giảng HSK 2 (Bài 1): Giao tiếp mua sắm & hỏi giá", hsk: 2, classId: "cls_hsk2_a", videoType: "youtube", link: "https://www.youtube.com/results?search_query=giao+tiep+tieng+trung+hsk+2", desc: "Bài học thử miễn phí: mẫu câu 多少钱, 太贵了, 便宜一点儿 kèm hội thoại đời thường.", isTrial: true, isPublic: true, seoSlug: "bai-giang-hsk-2-mua-sam-hoi-gia", seoKeywords: "bài giảng HSK 2, giao tiếp mua sắm tiếng Trung" },
      { id: "les_2b", title: "Bài giảng HSK 2 (Bài 2): So sánh với 比 & hỏi đường", hsk: 2, classId: "cls_hsk2_a", videoType: "youtube", link: "", desc: "Cách dùng câu so sánh 比 và từ vựng phương hướng (thuộc khóa chính thức).", isTrial: false, isPublic: false, seoSlug: "bai-giang-hsk-2-bai-2-cau-so-sanh-bi", seoKeywords: "bài giảng HSK 2 câu so sánh" },
      { id: "les_3", title: "Bài giảng HSK 3 (Bài 1): Cấu trúc câu chữ 把", hsk: 3, classId: "", videoType: "youtube", link: "", desc: "Bài học thử miễn phí: cách đặt tân ngữ và bổ ngữ kết quả thường gặp trong đề thi HSK.", isTrial: true, isPublic: true, seoSlug: "bai-giang-hsk-3-cau-chu-ba", seoKeywords: "bài giảng HSK 3, câu chữ ba" },
      { id: "les_3b", title: "Bài giảng HSK 3 (Bài 2): Câu chữ 被 & bổ ngữ kết quả", hsk: 3, classId: "", videoType: "youtube", link: "", desc: "Phân biệt câu chủ động 把 và bị động 被 trong đề thi HSK 3 (thuộc khóa chính thức).", isTrial: false, isPublic: false, seoSlug: "bai-giang-hsk-3-bai-2-cau-chu-bei", seoKeywords: "bài giảng HSK 3 câu chữ bei" }
    ];
    store.hw = [
      { id: "hw_1", title: "Viết 15 chữ Hán bài 3", hsk: 1, classId: "cls_hsk1_a", due: "2026-12-25", desc: "Luyện viết trên bảng Tập viết rồi đánh dấu đã nộp." },
      { id: "hw_2", title: "Đặt 5 câu với 因为…所以…", hsk: 2, classId: "cls_hsk2_a", due: "2026-12-28", desc: "Ghi rõ chữ Hán, pinyin và nghĩa tiếng Việt." }
    ];
    store.vocab = [
      { id: "v1", hz: "你好", py: "nǐ hǎo", vi: "xin chào", hsk: 1 },
      { id: "v2", hz: "谢谢", py: "xièxie", vi: "cảm ơn", hsk: 1 },
      { id: "v3", hz: "学校", py: "xuéxiào", vi: "trường học", hsk: 1 },
      { id: "v4", hz: "老师", py: "lǎoshī", vi: "giáo viên", hsk: 1 },
      { id: "v5", hz: "学生", py: "xuésheng", vi: "học sinh", hsk: 1 },
      { id: "v6", hz: "朋友", py: "péngyou", vi: "bạn bè", hsk: 2 },
      { id: "v7", hz: "准备", py: "zhǔnbèi", vi: "chuẩn bị", hsk: 2 },
      { id: "v8", hz: "希望", py: "xīwàng", vi: "hy vọng", hsk: 2 },
      { id: "v9", hz: "旅游", py: "lǚyóu", vi: "du lịch", hsk: 3 },
      { id: "v10", hz: "解决", py: "jiějué", vi: "giải quyết", hsk: 3 },
      { id: "v11", hz: "经验", py: "jīngyàn", vi: "kinh nghiệm", hsk: 4 },
      { id: "v12", hz: "环境", py: "huánjìng", vi: "môi trường", hsk: 5 },
      { id: "v13", hz: "尽管", py: "jǐnguǎn", vi: "mặc dù", hsk: 6 }
    ];
    store.exams = [
      {
        id: "ex_1", title: "Đề mẫu HSK 3.0 – Thử sức HSK 1 (Đề số 1)", hsk: 1, mins: 15,
        qs: [
          { q: "Từ “谢谢” (xièxie) có nghĩa là gì?", opts: ["Xin lỗi", "Cảm ơn", "Tạm biệt", "Không có gì"], ans: 1, exp: "谢谢 (xièxie) = Cảm ơn." },
          { q: "Điền từ thích hợp: 我___学生。", opts: ["有", "在", "是", "去"], ans: 2, exp: "Cấu trúc A 是 B: Tôi là học sinh." },
          { q: "Pinyin đúng của từ “学校” là gì?", opts: ["xuéxiào", "xuéxí", "xuéshēng", "xiǎoxué"], ans: 0, exp: "学校 (xuéxiào) = trường học." },
          { q: "Câu “你叫什么名字？” dùng để hỏi gì?", opts: ["Bạn bao nhiêu tuổi?", "Bạn tên là gì?", "Bạn ở đâu?", "Bạn khỏe không?"], ans: 1, exp: "叫什么名字 = tên là gì." }
        ]
      },
      {
        id: "ex_2", title: "Đề mẫu HSK 3.0 – Thử sức HSK 2–3", hsk: 2, mins: 20,
        qs: [
          { q: "Chọn từ đúng: 因为下雨，___我没去公园。", opts: ["但是", "所以", "而且", "虽然"], ans: 1, exp: "Cặp liên từ 因为…所以… (Bởi vì… cho nên…)." },
          { q: "Từ “准备” (zhǔnbèi) nghĩa là gì?", opts: ["Chuẩn bị", "Hy vọng", "Quyết định", "Thay đổi"], ans: 0, exp: "准备 = chuẩn bị." },
          { q: "Điền trợ từ đúng: 他跑___很快。", opts: ["的", "地", "得", "了"], ans: 2, exp: "Động từ + 得 + bổ ngữ trình độ (跑得很快)." }
        ]
      }
    ];
    store.grammar = [
      { id: "g1", title: "Phân biệt 的, 地, 得 — Tam 'de' đại chiến", hsk: 2, formula: "Định ngữ + 的 + Danh từ | Trạng ngữ + 地 + Động từ | Động từ + 得 + Bổ ngữ", ex: "我的书 (sách của tôi) · 高兴地说 (vui vẻ nói) · 说得很好 (nói rất hay)", quizQ: "Chọn chữ đúng: 她唱___非常好听。", quizOpts: ["的", "地", "得"], quizAns: 2 },
      { id: "g2", title: "Trợ từ động thái 了, 着, 过", hsk: 2, formula: "V + 了 (hoàn thành) | V + 着 (trạng thái tiếp diễn) | V + 过 (từng trải qua)", ex: "我去过北京 (Tôi từng đi Bắc Kinh) · 门开着 (Cửa đang mở)", quizQ: "Diễn tả từng làm gì trong quá khứ dùng:", quizOpts: ["了", "着", "过"], quizAns: 2 },
      { id: "g3", title: "Câu chữ 把 (HSK 3–4)", hsk: 3, formula: "Chủ ngữ + 把 + Tân ngữ + Động từ + Thành phần khác", ex: "请把书放在桌子上 (Hãy đặt sách lên bàn)", quizQ: "Câu nào đúng ngữ pháp?", quizOpts: ["我把作业写完了。", "我写完把作业了。", "把作业我写了。"], quizAns: 0 }
    ];
    store.shadow = [
      {
        id: "sh1", title: "Hội thoại: Đi công viên giải trí cùng mẹ | HSK 1–2",
        hz: "今天 天气 很 好！", py: "jīntiān tiānqì hěn hǎo!", vi: "Thời tiết hôm nay thật tuyệt!",
        hsk: 1, ytUrl: "https://www.youtube.com/watch?v=McZW0iQafiA", classId: "",
        sentences: [
          { id: "sh1_s1", start: 0, end: 5, hz: "今天 天气 很 好！", py: "jīntiān tiānqì hěn hǎo!", vi: "Thời tiết hôm nay thật tuyệt!" },
          { id: "sh1_s2", start: 5, end: 9, hz: "是 的 ， 妈妈 ！", py: "shì de, māma!", vi: "Vâng, mẹ ơi!" },
          { id: "sh1_s3", start: 9, end: 14, hz: "我们 今天 去 游乐场 吧 ！", py: "wǒmen jīntiān qù yóulèchǎng ba!", vi: "Hôm nay chúng ta đi công viên giải trí nhé!" },
          { id: "sh1_s4", start: 14, end: 18, hz: "太 好 了 ！ 我 很 开心 ！", py: "tài hǎo le! wǒ hěn kāixīn!", vi: "Tuyệt quá! Con vui lắm!" },
          { id: "sh1_s5", start: 18, end: 23, hz: "请问 ， 去 火车站 怎么 走 ？", py: "qǐngwèn, qù huǒchēzhàn zěnme zǒu?", vi: "Xin hỏi, đi ra ga tàu hỏa đi đường nào?" },
          { id: "sh1_s6", start: 23, end: 29, hz: "每天 坚持 学习 ， 汉语 一定 会 越来越 好 。", py: "měitiān jiānchí xuéxí, Hànyǔ yídìng huì yuè lái yuè hǎo.", vi: "Mỗi ngày kiên trì học tập, tiếng Trung nhất định sẽ ngày càng tiến bộ." }
        ]
      },
      {
        id: "sh2", title: "Hỏi đường đi ga tàu | HSK 2",
        hz: "请问，去火车站怎么走？离这里远吗？", py: "Qǐngwèn, qù huǒchēzhàn zěnme zǒu? Lí zhèlǐ yuǎn ma?", vi: "Xin hỏi, đi ra ga tàu hỏa đi đường nào? Có xa đây không?",
        hsk: 2, ytUrl: "", classId: "",
        sentences: [
          { id: "sh2_s1", start: null, end: null, hz: "请问 ， 去 火车站 怎么 走 ？", py: "qǐngwèn, qù huǒchēzhàn zěnme zǒu?", vi: "Xin hỏi, đi ra ga tàu hỏa đi đường nào?" },
          { id: "sh2_s2", start: null, end: null, hz: "离 这里 远 吗 ？", py: "lí zhèlǐ yuǎn ma?", vi: "Có xa chỗ này không?" },
          { id: "sh2_s3", start: null, end: null, hz: "不 远 ， 往前 走 五分钟 就 到 了 。", py: "bù yuǎn, wǎng qián zǒu wǔ fēnzhōng jiù dào le.", vi: "Không xa đâu, đi thẳng 5 phút là tới." }
        ]
      }
    ];
    store.dictation = [
      {
        id: "dic1", title: "Nghe chép HSK 1–2: Hội thoại công viên & giới thiệu", hsk: 1, ytUrl: "https://www.youtube.com/watch?v=McZW0iQafiA", classId: "",
        text: "今天天气很好！是的，妈妈！我们今天去游乐场吧！", py: "jīntiān tiānqì hěn hǎo! shì de, māma! wǒmen jīntiān qù yóulèchǎng ba!", vi: "Thời tiết hôm nay thật tuyệt! Vâng, mẹ ơi! Hôm nay chúng ta đi công viên giải trí nhé!",
        sentences: [
          { id: "dic1_s1", start: 0, end: 5, hz: "今天 天气 很 好！", py: "jīntiān tiānqì hěn hǎo!", vi: "Thời tiết hôm nay thật tuyệt!" },
          { id: "dic1_s2", start: 5, end: 9, hz: "是 的 ， 妈妈 ！", py: "shì de, māma!", vi: "Vâng, mẹ ơi!" },
          { id: "dic1_s3", start: 9, end: 14, hz: "我们 今天 去 游乐场 吧 ！", py: "wǒmen jīntiān qù yóulèchǎng ba!", vi: "Hôm nay chúng ta đi công viên giải trí nhé!" },
          { id: "dic1_s4", start: 14, end: 20, hz: "我 叫 明英 ， 我 是 越南人 。", py: "wǒ jiào Míngyīng, wǒ shì Yuènán rén.", vi: "Tôi tên là Minh Anh, tôi là người Việt Nam." },
          { id: "dic1_s5", start: 20, end: 26, hz: "我 很 喜欢 学习 汉语 。", py: "wǒ hěn xǐhuan xuéxí Hànyǔ.", vi: "Tôi rất thích học tiếng Trung." }
        ]
      },
      {
        id: "dic2", title: "Nghe chép HSK 2 – Thời tiết cuối tuần", hsk: 2, ytUrl: "", classId: "",
        text: "今天天气非常好，我想和朋友一起去公园散步。", py: "Jīntiān tiānqì fēicháng hǎo, wǒ xiǎng hé péngyou yìqǐ qù gōngyuán sànbù.", vi: "Hôm nay thời tiết rất đẹp, tôi muốn đi dạo công viên cùng bạn bè.",
        sentences: [
          { id: "dic2_s1", start: null, end: null, hz: "今天 天气 非常 好 。", py: "jīntiān tiānqì fēicháng hǎo.", vi: "Hôm nay thời tiết rất đẹp." },
          { id: "dic2_s2", start: null, end: null, hz: "我 想 和 朋友 一起 去 公园 散步 。", py: "wǒ xiǎng hé péngyou yìqǐ qù gōngyuán sànbù.", vi: "Tôi muốn đi dạo công viên cùng bạn bè." }
        ]
      },
      {
        id: "dic3", title: "Nghe chép HSK 3 – Kế hoạch du lịch", hsk: 3, ytUrl: "", classId: "",
        text: "如果下个月有时间，我打算去北京旅游，顺便看看长城。", py: "Rúguǒ xià ge yuè yǒu shíjiān, wǒ dǎsuàn qù Běijīng lǚyóu, shùnbiàn kànkan Chángchéng.", vi: "Nếu tháng sau có thời gian, tôi dự định đi Bắc Kinh du lịch, tiện thể thăm Vạn Lý Trường Thành.",
        sentences: [
          { id: "dic3_s1", start: null, end: null, hz: "如果 下 个 月 有 时间 ，", py: "rúguǒ xià ge yuè yǒu shíjiān,", vi: "Nếu tháng sau có thời gian," },
          { id: "dic3_s2", start: null, end: null, hz: "我 打算 去 北京 旅游 ，", py: "wǒ dǎsuàn qù Běijīng lǚyóu,", vi: "Tôi dự định đi Bắc Kinh du lịch," },
          { id: "dic3_s3", start: null, end: null, hz: "顺便 看看 长城 。", py: "shùnbiàn kànkan Chángchéng.", vi: "Tiện thể thăm Vạn Lý Trường Thành." }
        ]
      }
    ];
    store.dictationResults = [];
    store.bank = [
      { id: "bk1", q: "“老师” nghĩa là gì?", hsk: 1, ans: "Giáo viên" },
      { id: "bk2", q: "Điền từ: 我___去过中国。(没/不)", hsk: 2, ans: "没" }
    ];
    store.cal = [
      { id: "cal1", title: "Lớp HSK 1 – Thứ Hai & Thứ Tư", date: "2026-12-21", classId: "cls_hsk1_a", desc: "19:00 – 20:30 · Phòng học online stralightvn" },
      { id: "cal2", title: "Nhắc hạn hoàn thành học phí Tháng 12", date: "2026-12-25", classId: "", desc: "Học sinh kiểm tra mục Học phí và đối chiếu biên lai." }
    ];
    store.plans = [];

  return store;
}
