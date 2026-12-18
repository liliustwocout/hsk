// Test BE end-to-end ở mức handler (backend RAM). Chạy: npm test
import test from "node:test";
import assert from "node:assert/strict";

import crypto from "node:crypto";

// Mọi bí mật trong test đều sinh ngẫu nhiên mỗi lần chạy – không có giá trị cố định nào trong mã nguồn.
const rnd = (n = 8) => crypto.randomBytes(n).toString("hex");
const PW = rnd(6), PW_TEACHER = rnd(6), PW_WRONG = rnd(6), PW_NEW = rnd(6), PW_SHORT = "ab";
const TEACHER_CODE = rnd(4);

process.env.DATA_BACKEND = "memory";
process.env.JWT_SECRET = rnd(32);
process.env.TEACHER_REG_CODE = TEACHER_CODE;
process.env.SEED_DEMO = "1";
process.env.SEED_DEMO_PASSWORD = rnd(6);

const load = async p => (await import(p)).default;
const H = {
  register: await load("../api/auth/register.js"),
  login: await load("../api/auth/login.js"),
  me: await load("../api/auth/me.js"),
  logout: await load("../api/auth/logout.js"),
  store: await load("../api/store.js"),
  students: await load("../api/students/index.js"),
  password: await load("../api/students/password.js"),
  consult: await load("../api/consult.js"),
};

async function call(handler, { method = "GET", body, cookie, origin } = {}) {
  const req = { method, body, query: {}, headers: { host: "localhost", ...(cookie ? { cookie } : {}), ...(origin ? { origin } : {}) } };
  const headers = {};
  let resolve;
  const done = new Promise(r => (resolve = r));
  const res = {
    statusCode: 200, writableEnded: false,
    setHeader: (k, v) => { headers[k.toLowerCase()] = v; },
    end(txt) { this.writableEnded = true; resolve(txt); },
  };
  await handler(req, res);
  const text = await Promise.race([done, new Promise(r => setTimeout(() => r(""), 50))]);
  const setCookie = headers["set-cookie"];
  return { status: res.statusCode, json: text ? JSON.parse(text) : null, cookie: setCookie ? setCookie.split(";")[0] : null, raw: text };
}

let teacher, student, other;

test("đăng ký giảng viên cần đúng mã", async () => {
  let r = await call(H.register, { method: "POST", body: { name: "Cô Lan", email: "lan@x.vn", password: PW_TEACHER, role: "teacher", teacherCode: "sai" } });
  assert.equal(r.status, 403);
  r = await call(H.register, { method: "POST", body: { name: "Cô Lan", email: "lan@x.vn", password: PW_TEACHER, role: "teacher", teacherCode: TEACHER_CODE } });
  assert.equal(r.status, 201);
  assert.equal(r.json.user.role, "teacher");
  assert.ok(!("passHash" in r.json.user));
  teacher = { cookie: r.cookie, id: r.json.user.id };
});

test("đăng ký học sinh, email trùng bị chặn, mật khẩu ngắn bị chặn", async () => {
  let r = await call(H.register, { method: "POST", body: { name: "Minh", email: "minh@x.vn", password: PW, role: "student", hsk: 2 } });
  assert.equal(r.status, 201);
  student = { cookie: r.cookie, id: r.json.user.id };
  r = await call(H.register, { method: "POST", body: { name: "Minh 2", email: "MINH@x.vn", password: PW, role: "student" } });
  assert.equal(r.status, 409);
  r = await call(H.register, { method: "POST", body: { name: "An", email: "an@x.vn", password: PW_SHORT, role: "student" } });
  assert.equal(r.status, 400);
  r = await call(H.register, { method: "POST", body: { name: "Bình", email: "binh@x.vn", password: PW, role: "student" } });
  other = { cookie: r.cookie, id: r.json.user.id };
});

test("đăng nhập: sai mật khẩu / đúng mật khẩu / me / logout", async () => {
  let r = await call(H.login, { method: "POST", body: { email: "minh@x.vn", password: PW_WRONG } });
  assert.equal(r.status, 401);
  r = await call(H.login, { method: "POST", body: { email: "ghost@x.vn", password: PW_WRONG } });
  assert.equal(r.status, 401);
  r = await call(H.login, { method: "POST", body: { email: "MINH@x.vn", password: PW } });
  assert.equal(r.status, 200);
  assert.match(r.cookie, /^sl_session=/);
  const me = await call(H.me, { cookie: r.cookie });
  assert.equal(me.json.user.email, "minh@x.vn");
  assert.equal((await call(H.me)).json.user, null);
  const out = await call(H.logout, { method: "POST" });
  assert.equal(out.status, 200);
});

test("chặn POST từ origin lạ", async () => {
  const r = await call(H.login, { method: "POST", origin: "https://evil.example", body: { email: "minh@x.vn", password: PW } });
  assert.equal(r.status, 403);
});

test("khách chỉ thấy bản công khai, không có tài khoản, link bài khoá bị cắt", async () => {
  const r = await call(H.store);
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.accounts, []);
  assert.ok(r.json.meta.studentCount >= 2);
  assert.ok(r.json.lessons.length > 0);
  for (const l of r.json.lessons) if (!l.isTrial) assert.equal(l.link || "", "");
  assert.ok(r.json.exams.every(e => e.qs.length === 0 && e.qCount >= 0));
  assert.ok(!/passHash|pass_hash/i.test(r.raw));
});

test("giảng viên tạo học sinh: tự sinh mật khẩu, học sinh đăng nhập được", async () => {
  let r = await call(H.students, { method: "POST", cookie: student.cookie, body: { name: "X", email: "x@x.vn" } });
  assert.equal(r.status, 403);
  r = await call(H.students, { method: "POST", cookie: teacher.cookie, body: { name: "Hoa", email: "hoa@x.vn", hsk: 3 } });
  assert.equal(r.status, 201);
  assert.ok(r.json.password.length >= 8);
  assert.ok(!("passHash" in r.json.student));
  const l = await call(H.login, { method: "POST", body: { email: "hoa@x.vn", password: r.json.password } });
  assert.equal(l.status, 200);
  // đặt lại mật khẩu
  const rp = await call(H.password, { method: "POST", cookie: teacher.cookie, body: { studentId: r.json.student.id, password: PW_NEW } });
  assert.equal(rp.status, 200);
  assert.equal((await call(H.login, { method: "POST", body: { email: "hoa@x.vn", password: PW_NEW } })).status, 200);
  assert.equal((await call(H.login, { method: "POST", body: { email: "hoa@x.vn", password: r.json.password } })).status, 401);
});

test("giảng viên tạo học phí; học sinh chỉ thấy học phí của mình", async () => {
  const fees = [
    { id: "fee_a", studentId: student.id, amount: 100, status: "unpaid" },
    { id: "fee_b", studentId: other.id, amount: 200, status: "unpaid" },
  ];
  let r = await call(H.store, { method: "POST", cookie: teacher.cookie, body: { upserts: { fees } } });
  assert.deepEqual(r.json.rejected, []);
  r = await call(H.store, { cookie: student.cookie });
  assert.deepEqual(r.json.fees.map(f => f.id), ["fee_a"]);
  assert.equal(r.json.accounts.length, 1);
  assert.deepEqual(r.json.bank, []);      // sổ câu hỏi: chỉ giảng viên
  assert.deepEqual(r.json.plans, []);
  assert.ok(r.json.bankInfo.accNo);       // thông tin chuyển khoản thì học sinh cần
  const t = await call(H.store, { cookie: teacher.cookie });
  assert.ok(t.json.accounts.length >= 4);
  assert.ok(!/passHash|pass_hash/i.test(t.raw));
});

test("học sinh không sửa được học phí/bài giảng, nhưng nộp bài của mình được", async () => {
  let r = await call(H.store, { method: "POST", cookie: student.cookie, body: { upserts: { fees: [{ id: "fee_a", studentId: student.id, status: "paid" }], lessons: [{ id: "les_x", title: "hack" }] } } });
  assert.equal(r.json.rejected.length, 2);
  r = await call(H.store, { method: "POST", cookie: student.cookie, body: { upserts: { submissions: [{ id: "sub1", hwId: "hw_1", studentId: student.id, note: "xong" }] } } });
  assert.deepEqual(r.json.rejected, []);
  // giả mạo bài nộp của người khác
  r = await call(H.store, { method: "POST", cookie: student.cookie, body: { upserts: { submissions: [{ id: "sub2", studentId: other.id }] } } });
  assert.equal(r.json.rejected.length, 1);
  // ghi đè bài nộp của người khác bằng id trùng
  r = await call(H.store, { method: "POST", cookie: other.cookie, body: { upserts: { submissions: [{ id: "sub1", studentId: other.id, note: "chiếm" }] } } });
  assert.equal(r.json.rejected.length, 1);
  // người khác không thấy bài nộp của mình
  const o = await call(H.store, { cookie: other.cookie });
  assert.equal(o.json.submissions.length, 0);
});

test("học sinh chỉ sửa được streak của mình; không đổi vai trò/email/xoá ai", async () => {
  let r = await call(H.store, { method: "POST", cookie: student.cookie, body: { upserts: { accounts: [{ id: student.id, streak: 5, lastDaily: "2026-12-18", role: "teacher", email: "x@y.z", hsk: 6 }] } } });
  assert.deepEqual(r.json.rejected, []);
  let s = await call(H.store, { cookie: student.cookie });
  assert.equal(s.json.accounts[0].streak, 5);
  assert.equal(s.json.accounts[0].role, "student");
  assert.equal(s.json.accounts[0].email, "minh@x.vn");
  assert.equal(s.json.accounts[0].hsk, 2);
  r = await call(H.store, { method: "POST", cookie: student.cookie, body: { upserts: { accounts: [{ id: other.id, streak: 9 }] }, deletes: { accounts: [other.id], lessons: ["les_1"] } } });
  assert.equal(r.json.rejected.length, 3);
});

test("tiến độ studio: chỉ ghi khoá của mình", async () => {
  let r = await call(H.store, { method: "POST", cookie: student.cookie, body: { progress: { [`${student.id}::dictation::dic1`]: { s1: { status: "done" } }, [`${other.id}::dictation::dic1`]: {} } } });
  assert.equal(r.json.rejected.length, 1);
  const s = await call(H.store, { cookie: student.cookie });
  assert.deepEqual(Object.keys(s.json.studioProgress), [`${student.id}::dictation::dic1`]);
});

test("tư vấn công khai: giảng viên thấy, học sinh không thấy", async () => {
  let r = await call(H.consult, { method: "POST", body: { name: "Khách", phone: "0901234567" } });
  assert.equal(r.status, 201);
  r = await call(H.consult, { method: "POST", body: { name: "Khách", phone: "<script>" } });
  assert.equal(r.status, 400);
  const t = await call(H.store, { cookie: teacher.cookie });
  assert.ok(t.json.cal.some(c => c.kind === "consult"));
  const s = await call(H.store, { cookie: student.cookie });
  assert.ok(!s.json.cal.some(c => c.kind === "consult"));
});

test("giảng viên xoá học sinh; xoá giảng viên/chính mình bị từ chối", async () => {
  let r = await call(H.store, { method: "POST", cookie: teacher.cookie, body: { deletes: { accounts: [other.id, teacher.id] } } });
  assert.equal(r.json.rejected.length, 1);
  assert.equal((await call(H.me, { cookie: other.cookie })).json.user, null);
});
