// Test các hàm tính toán của giao diện (script thường, nạp vào vm như trình duyệt nạp).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const ctx = vm.createContext({ URL, document: {}, window: {} });
for (const f of ["core/utils.js", "core/learning.js"]) {
  const file = new URL(`../public/js/${f}`, import.meta.url);
  if (fs.existsSync(file)) vm.runInContext(fs.readFileSync(file, "utf8"), ctx);
}
const run = code => JSON.parse(JSON.stringify(vm.runInContext(code, ctx) ?? null));
const fn = (name, ...args) => run(`${name}(...${JSON.stringify(args)})`);
const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz_-12345";

test("nhận các dạng link file Google Drive và chuyển sang khung xem trước", () => {
  for (const link of [
    `https://drive.google.com/file/d/${ID}/view?usp=sharing`,
    `https://drive.google.com/file/u/1/d/${ID}/edit`,
    `https://drive.google.com/open?id=${ID}`,
    `https://drive.google.com/uc?export=download&id=${ID}`,
    `drive.google.com/file/d/${ID}`,
  ]) assert.equal(fn("driveEmbedUrl", link), `https://drive.google.com/file/d/${ID}/preview`, link);
  assert.equal(fn("driveEmbedUrl", `https://drive.google.com/file/d/${ID}/view?resourcekey=0-abc_D`), `https://drive.google.com/file/d/${ID}/preview?resourcekey=0-abc_D`);
});

test("không nhận thư mục Drive, trang giả mạo, link rác", () => {
  for (const link of [
    `https://drive.google.com/drive/folders/${ID}`, `https://drive.google.com.evil.example/file/d/${ID}/view`,
    `https://evil.example/?x=drive.google.com/file/d/${ID}`, "https://drive.google.com/", "javascript:alert(1)", "", null,
  ]) assert.equal(fn("driveEmbedUrl", link), "", String(link));
});

test("phân loại link video", () => {
  assert.equal(fn("videoKind", "https://www.youtube.com/watch?v=BNquwPK6Nrc"), "youtube");
  assert.equal(fn("videoKind", "https://youtu.be/BNquwPK6Nrc?t=3"), "youtube");
  assert.equal(fn("videoKind", `https://drive.google.com/file/d/${ID}/view`), "drive");
  assert.equal(fn("videoKind", "https://cdn.x.vn/bai-1.mp4"), "direct");
  for (const bad of ["https://www.youtube.com/playlist?list=PL123", "https://x.vn/trang", `https://drive.google.com/drive/folders/${ID}`, "abc"]) assert.equal(fn("videoKind", bad), "", bad);
});

const A = { id: "A", hsk: 1, courseId: "k1" }, OLD = { id: "OLD", hsk: 2 };

test("bài giảng thuộc lớp nào: chung của khóa, riêng lớp, dữ liệu cũ", () => {
  assert.equal(fn("lessonInClass", { courseId: "k1", classId: "" }, A), true);
  assert.equal(fn("lessonInClass", { courseId: "k1", classId: "A" }, A), true);
  assert.equal(fn("lessonInClass", { courseId: "k1", classId: "khac" }, A), false);
  assert.equal(fn("lessonInClass", { courseId: "k2", classId: "" }, A), false);
  assert.equal(fn("lessonInClass", { hsk: 2, classId: "" }, OLD), true);
});

test("tiến độ: đếm đúng bài của lớp, đúng học sinh, bỏ bài đã bỏ đánh dấu", () => {
  const data = {
    lessons: [{ id: "l1", courseId: "k1" }, { id: "l2", courseId: "k1" }, { id: "l3", courseId: "k1", classId: "khac" }],
    hw: [{ id: "h1", classId: "A" }, { id: "h2", classId: "A" }, { id: "h3", classId: "khac" }],
    lessonProgress: [
      { userId: "u", lessonId: "l1", done: true }, { userId: "u", lessonId: "l2", done: false },
      { userId: "u", lessonId: "l3", done: true }, { userId: "v", lessonId: "l2", done: true },
    ],
    submissions: [{ studentId: "u", hwId: "h1" }, { studentId: "u", hwId: "h3" }, { studentId: "v", hwId: "h2" }],
  };
  const p = fn("studentProgress", data, "u", A);
  assert.deepEqual([p.lessonsDone, p.lessonsTotal, p.hwDone, p.hwTotal, p.pct], [1, 2, 1, 2, 50]);
  const none = fn("studentProgress", { lessons: [], hw: [], lessonProgress: [], submissions: [] }, "u", A);
  assert.equal(none.pct, 0);
});

test("bài giảng xếp theo thứ tự, bài cũ chưa có thứ tự xếp sau theo tên", () => {
  const out = fn("sortLessons", [{ id: "c", title: "Bài 10" }, { id: "b", title: "Bài 2" }, { id: "a", title: "Z", order: 1 }]);
  assert.deepEqual(out.map(l => l.id), ["a", "b", "c"]);
});

test("ngày hôm nay lấy theo giờ máy người dùng, không theo UTC", () => {
  const got = run(`(() => { const D = Date; const real = new D(2026, 11, 20, 1, 30); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [real.getTime()])); } }; try { return todayStr(); } finally { globalThis.Date = D; } })()`);
  assert.equal(got, "2026-12-20");
});
