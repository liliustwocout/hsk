// Test nghiệm thu giai đoạn 1 ở mức API: FEATURES để trống, dữ liệu mẫu tắt (giống bản chính thức).
import test, { before } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { call } from "./helpers.js";

const rnd = (n = 8) => crypto.randomBytes(n).toString("hex");
const PW = rnd(6), CODE = rnd(4);
process.env.DATA_BACKEND = "memory";
process.env.JWT_SECRET = rnd(32);
process.env.TEACHER_REG_CODE = CODE;
process.env.SEED_DEMO = "0";
delete process.env.FEATURES;

const load = async p => (await import(p)).default;
const H = {
  register: await load("../api/auth/register.js"),
  login: await load("../api/auth/login.js"),
  store: await load("../api/store.js"),
  ai: await load("../api/ai.js"),
};
const { repo } = await import("../lib/repo/index.js");

const reg = async (name, role = "student") => {
  const r = await call(H.register, { method: "POST", body: { name, email: `${name}@x.vn`, password: PW, role, teacherCode: CODE } });
  assert.equal(r.status, 201, r.raw);
  return { cookie: r.cookie, id: r.json.user.id, name };
};
const read = async who => (await call(H.store, { cookie: who && who.cookie })).json;
const write = async (who, body) => (await call(H.store, { method: "POST", cookie: who.cookie, body })).json.rejected;
const up = (who, upserts) => write(who, { upserts });
const ids = list => list.map(x => x.id).sort();

let gv, a, b, none;
before(async () => {
  gv = await reg("gv", "teacher"); a = await reg("hsa"); b = await reg("hsb"); none = await reg("hsmoi");
  await read(gv); // khởi tạo
  assert.deepEqual(await up(gv, {
    classes: [
      { id: "A", name: "Lớp A", hsk: 1, courseId: "course_hsk1" },
      { id: "A2", name: "Lớp A2", hsk: 1, courseId: "course_hsk1" },
      { id: "B", name: "Lớp B", hsk: 2 }, // lớp cũ chưa có courseId → suy ra từ cấp HSK
    ],
  }), []);
  assert.deepEqual(await up(gv, {
    lessons: [
      { id: "l1", title: "Bài 1", hsk: 1, courseId: "course_hsk1", classId: "", link: "https://youtu.be/aaaaaaaaaaa" },
      { id: "l1a2", title: "Riêng A2", hsk: 1, courseId: "course_hsk1", classId: "A2", link: "https://youtu.be/bbbbbbbbbbb" },
      { id: "l2", title: "Bài HSK2 cũ", hsk: 2, classId: "", link: "https://youtu.be/ccccccccccc" },
      { id: "thu", title: "Học thử HSK3", hsk: 3, courseId: "course_hsk3", classId: "", isTrial: true, link: "https://youtu.be/ddddddddddd" },
    ],
    hw: [
      { id: "hwA", title: "BT A", classId: "A", hsk: 1, due: "2099-01-01" },
      { id: "hwB", title: "BT B", classId: "B", hsk: 2, due: "2020-01-01" },
    ],
    cal: [{ id: "calA", title: "Lịch A", classId: "A" }, { id: "calAll", title: "Nghỉ lễ", classId: "" }],
    accounts: [{ id: a.id, classIds: ["A"] }, { id: b.id, classIds: ["B"] }],
  }), []);
});

test("bản chính thức không có lớp, bài giảng, số tài khoản ngân hàng giả", async () => {
  const s = await read(gv);
  assert.equal(s.courses.length, 6);
  assert.deepEqual(ids(s.classes), ["A", "A2", "B"]);
  assert.deepEqual(ids(s.lessons), ["l1", "l1a2", "l2", "thu"]);
  assert.equal(s.vocab.length, 0);
  const settings = (await repo.records.list({ collections: ["settings"] }))[0];
  assert.deepEqual(settings.data.bankInfo, {});
});

/* ---------- Phân quyền theo lớp ---------- */

test("học sinh chỉ nhận dữ liệu của lớp mình và bài học thử", async () => {
  const s = await read(a);
  assert.deepEqual(ids(s.classes), ["A"]);
  assert.deepEqual(ids(s.lessons), ["l1", "thu"]);
  assert.deepEqual(ids(s.hw), ["hwA"]);
  assert.deepEqual(ids(s.cal), ["calA", "calAll"]);
  assert.equal(s.classes[0].studentCount, 1);
  const s2 = await read(b);
  assert.deepEqual(ids(s2.lessons), ["l2", "thu"]);
  assert.deepEqual(ids(s2.hw), ["hwB"]);
});

test("học sinh chưa xếp lớp chỉ thấy bài học thử, không nhận thông báo chung của các lớp", async () => {
  const s = await read(none);
  assert.deepEqual(s.classes, []);
  assert.deepEqual(ids(s.lessons), ["thu"]);
  assert.deepEqual(s.hw, []);
  assert.deepEqual(ids(s.cal), []);
});

test("đưa ra khỏi lớp thì mất quyền xem; lớp đã xoá không biến thành nội dung chung", async () => {
  const c = await reg("hsc");
  await up(gv, { classes: [{ id: "TAM", name: "Tạm", hsk: 4 }], accounts: [{ id: c.id, classIds: ["TAM"] }] });
  await up(gv, { hw: [{ id: "hwT", title: "BT tạm", classId: "TAM" }] });
  assert.deepEqual(ids((await read(c)).hw), ["hwT"]);
  await up(gv, { accounts: [{ id: c.id, classIds: [] }] });
  assert.deepEqual((await read(c)).hw, []);
  await up(gv, { accounts: [{ id: c.id, classIds: ["TAM"] }] });
  await write(gv, { deletes: { classes: ["TAM"] } });
  for (const who of [a, b, c, none]) assert.ok(!(await read(who)).hw.some(h => h.id === "hwT"));
  assert.ok((await read(gv)).hw.some(h => h.id === "hwT"));
});

test("khoá ẩn vẫn hiện với học sinh đang học, không hiện với người khác", async () => {
  const c1 = (await read(gv)).courses.find(c => c.id === "course_hsk1");
  assert.deepEqual(await up(gv, { courses: [{ ...c1, published: false }] }), []);
  assert.ok((await read(a)).courses.some(c => c.id === "course_hsk1"));
  assert.ok(!(await read(b)).courses.some(c => c.id === "course_hsk1"));
  await up(gv, { courses: [{ ...c1, published: true }] });
});

/* ---------- Bật tắt tính năng ---------- */

test("phần ngoài giai đoạn 1: không gửi, không nhận, AI từ chối", async () => {
  assert.deepEqual((await read(gv)).meta.features, []);
  assert.deepEqual((await read(null)).meta.features, []);
  const rej = await up(gv, { exams: [{ id: "e1", title: "Đề" }], fees: [{ id: "f1", studentId: a.id }] });
  assert.equal(rej.length, 2);
  assert.equal((await call(H.ai, { method: "POST", cookie: a.cookie, body: { userPrompt: "x" } })).status, 404);
  assert.equal((await read(a)).bankInfo, undefined);
});

test("học phí tắt: đồng bộ cấu hình không xoá mất thông tin ngân hàng đã lưu", async () => {
  const old = (await repo.records.list({ collections: ["settings"] }))[0];
  await repo.records.upsertMany([{ ...old, data: { ...old.data, bankInfo: { bank: "VCB", accNo: "1" } } }]);
  await write(gv, { settings: { bankInfo: {}, _classesInit: true } });
  assert.equal((await repo.records.list({ collections: ["settings"] }))[0].data.bankInfo.bank, "VCB");
});

/* ---------- Khoá học & bài học ---------- */

test("giảng viên tạo, sửa, xoá khoá; giá vẫn do quản trị viên giữ", async () => {
  assert.deepEqual(await up(gv, { courses: [{ id: "k9", title: "HSK 3 cấp tốc", hsk: 3, price: 999, discountPct: 50 }] }), []);
  let k = (await read(gv)).courses.find(c => c.id === "k9");
  assert.equal(k.title, "HSK 3 cấp tốc");
  assert.equal(k.price, 0);
  assert.equal(k.discountPct, 0);
  const c2 = (await read(gv)).courses.find(c => c.id === "course_hsk2");
  await up(gv, { courses: [{ ...c2, title: "Đổi tên", fee: "1đ" }] });
  const after = (await read(gv)).courses.find(c => c.id === "course_hsk2");
  assert.equal(after.title, "Đổi tên");
  assert.equal(after.fee, c2.fee);
  assert.deepEqual(await write(gv, { deletes: { courses: ["k9"] } }), []);
  assert.ok(!(await read(gv)).courses.some(c => c.id === "k9"));
});

test("không xoá được khoá còn lớp hoặc bài giảng; học sinh không sửa được khoá", async () => {
  const rej = await write(gv, { deletes: { courses: ["course_hsk1", "course_hsk2"] } });
  assert.equal(rej.length, 2);
  assert.match(rej[0].reason, /2 lớp.*2 bài giảng/);
  assert.equal((await up(a, { courses: [{ id: "course_hsk1", title: "hack", hsk: 1 }] })).length, 1);
  assert.equal((await up(gv, { courses: [{ id: "k0", title: " ", hsk: 1 }] })).length, 1);
});

/* ---------- Bài tập ---------- */

test("giao bài phải chọn lớp có thật và có tên", async () => {
  assert.equal((await up(gv, { hw: [{ id: "h1", title: "x", classId: "" }] })).length, 1);
  assert.equal((await up(gv, { hw: [{ id: "h1", title: "x", classId: "khong-co" }] })).length, 1);
  assert.equal((await up(gv, { hw: [{ id: "h1", title: "", classId: "A" }] })).length, 1);
  assert.deepEqual(await up(gv, { classes: [{ id: "Moi", name: "Mới", hsk: 5 }], hw: [{ id: "hm", title: "x", classId: "Moi" }] }), []);
});

const PRAC = [
  { t: "choice", q: "“你好” nghĩa là gì?", opts: ["Tạm biệt", "Xin chào", "Cảm ơn"], ans: 1, exp: "你好 = xin chào" },
  { t: "text", q: "Viết pinyin của 谢谢", ans: ["xièxie", "xie xie"], exp: "" },
];
const pl = extra => ({ id: "lp", title: "Bài có luyện", hsk: 1, courseId: "course_hsk1", classId: "A", link: "", practice: PRAC, ...extra });

test("bài luyện trong bài giảng: giảng viên lưu đúng dạng; dạng sai bị từ chối; học sinh không sửa", async () => {
  assert.deepEqual(await up(gv, { lessons: [pl()] }), []);
  assert.deepEqual((await read(a)).lessons.find(l => l.id === "lp").practice, PRAC);
  const bad = [
    "x", [{ t: "choice", q: "", opts: ["a", "b"], ans: 0 }], [{ t: "choice", q: "q", opts: ["a"], ans: 0 }],
    [{ t: "choice", q: "q", opts: ["a", "b"], ans: 2 }], [{ t: "text", q: "q", ans: [] }], [{ t: "text", q: "q", ans: [" "] }],
    [{ t: "khac", q: "q" }], Array.from({ length: 31 }, () => PRAC[1]), [{ t: "text", q: "q".repeat(2001), ans: ["a"] }],
  ];
  for (const practice of bad) assert.equal((await up(gv, { lessons: [pl({ practice })] })).length, 1, JSON.stringify(practice).slice(0, 60));
  assert.equal((await up(a, { lessons: [pl({ practice: [] })] })).length, 1);
});

test("nộp bài luyện: máy chủ tự chấm, ghi điểm, đếm lần làm; không giả điểm; chỉ học sinh của lớp", async () => {
  const send = (who, answers, extra = {}) => up(who, { practiceResults: [{ id: `${who.id}::lp`, userId: who.id, lessonId: "lp", answers, ...extra }] });
  assert.deepEqual(await send(a, [1, " Xièxie "]), []);
  let r = (await read(a)).practiceResults.find(x => x.lessonId === "lp");
  assert.deepEqual([r.correct, r.total, r.score, r.attempts, r.best], [2, 2, 100, 1, 100]);
  assert.deepEqual(await send(a, [0, "sai"], { score: 100, correct: 2, best: 100 }), []); // gửi kèm điểm giả
  r = (await read(a)).practiceResults.find(x => x.lessonId === "lp");
  assert.deepEqual([r.correct, r.score, r.attempts, r.best], [0, 0, 2, 100]);
  assert.equal((await send(b, [1, "xie xie"])).length, 1); // lớp B không có bài này
  assert.equal((await up(a, { practiceResults: [{ id: "id-la", userId: a.id, lessonId: "lp", answers: [1, "x"] }] })).length, 1);
  assert.equal((await send(gv, [1, "x"])).length, 1); // giảng viên không nộp hộ
  assert.equal((await read(b)).practiceResults.length, 0);
  assert.equal((await read(gv)).practiceResults.some(x => x.userId === a.id), true);
});

test("nộp bài: chỉ bài của lớp mình, không trống, mỗi bài một lần; máy chủ ghi tên và giờ", async () => {
  const sub = (id, hwId, note, who = a) => ({ id, hwId, studentId: who.id, studentName: "Giả mạo", note, submittedAt: "1999-01-01", late: true });
  assert.equal((await up(a, { submissions: [sub("s1", "hwB", "x")] })).length, 1);
  assert.equal((await up(a, { submissions: [sub("s1", "khong-co", "x")] })).length, 1);
  assert.equal((await up(a, { submissions: [sub("s1", "hwA", "   ")] })).length, 1);
  assert.deepEqual(await up(a, { submissions: [sub("s1", "hwA", "bài làm")] }), []);
  assert.equal((await up(a, { submissions: [sub("s2", "hwA", "nộp trùng")] })).length, 1);
  assert.deepEqual(await up(a, { submissions: [sub("s1", "hwA", "sửa lại")] }), []);
  const s = (await read(gv)).submissions.find(x => x.id === "s1");
  assert.equal(s.note, "sửa lại");
  assert.equal(s.studentName, "hsa");
  assert.notEqual(s.submittedAt, "1999-01-01");
  assert.equal(s.late, false);
  assert.ok(s.submittedTs > 0);
  await up(b, { submissions: [sub("s3", "hwB", "trễ", b)] });
  assert.equal((await read(gv)).submissions.find(x => x.id === "s3").late, true);
  assert.deepEqual(ids((await read(a)).submissions), ["s1"]);
});

/* ---------- Tiến độ ---------- */

test("đánh dấu đã học: chỉ của mình, chỉ bài mình được xem, bỏ đánh dấu được", async () => {
  const lp = (lessonId, done, who = a) => ({ id: `${who.id}::${lessonId}`, userId: who.id, lessonId, done });
  assert.deepEqual(await up(a, { lessonProgress: [lp("l1", true)] }), []);
  assert.equal((await up(a, { lessonProgress: [lp("l2", true)] })).length, 1);
  assert.equal((await up(a, { lessonProgress: [lp("khong-co", true)] })).length, 1);
  assert.equal((await up(a, { lessonProgress: [lp("l2", true, b)] })).length, 1);
  assert.equal((await up(a, { lessonProgress: [{ ...lp("l1", true), id: "id-tuy-y" }] })).length, 1);
  assert.equal((await up(gv, { lessonProgress: [lp("l1", false)] })).length, 1);
  let t = (await read(gv)).lessonProgress;
  assert.deepEqual(t.map(x => [x.userId, x.lessonId, x.done]), [[a.id, "l1", true]]);
  assert.ok(t[0].doneAt > 0);
  assert.deepEqual((await read(b)).lessonProgress, []);
  assert.deepEqual(await up(a, { lessonProgress: [lp("l1", false)] }), []);
  assert.equal((await read(a)).lessonProgress[0].done, false);
});

test("tiến độ khoá của lớp: giảng viên chỉnh 0-100, ngoài khoảng bị từ chối", async () => {
  const cls = (await read(gv)).classes.find(c => c.id === "A");
  assert.deepEqual(await up(gv, { classes: [{ ...cls, progressPct: 40 }] }), []);
  assert.equal((await read(a)).classes[0].progressPct, 40);
  assert.equal((await up(gv, { classes: [{ ...cls, progressPct: 140 }] })).length, 1);
  assert.equal((await up(a, { classes: [{ ...cls, progressPct: 100 }] })).length, 1);
});

/* ---------- Đăng nhập ---------- */

test("sai mật khẩu 10 lần thì tạm chặn theo email và IP; người khác không bị ảnh hưởng", async () => {
  const tryLogin = (password, ip, email = "hsmoi@x.vn") => call(H.login, { method: "POST", headers: { "x-forwarded-for": ip }, body: { email, password } });
  for (let i = 0; i < 10; i++) assert.equal((await tryLogin("sai-mat-khau", "1.1.1.1")).status, 401);
  assert.equal((await tryLogin(PW, "1.1.1.1")).status, 429);
  assert.equal((await tryLogin(PW, "2.2.2.2")).status, 200);
  assert.equal((await tryLogin(PW, "1.1.1.1", "hsa@x.vn")).status, 200);
});
