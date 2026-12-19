// Bài luyện nằm trong bài giảng: kiểm tra dạng dữ liệu và chấm điểm. Hàm thuần, không đụng DB.
//   { t: "choice", q, opts: [2-6 lựa chọn], ans: số thứ tự đúng, exp }
//   { t: "text",   q, ans: [các đáp án chấp nhận], exp }

export const MAX_PRACTICE = 30;
const str = (v, max) => typeof v === "string" && v.trim() !== "" && v.length <= max;

/** Trả về { error } hoặc { list } đã làm sạch. */
export function cleanPractice(pr) {
  if (!Array.isArray(pr) || pr.length > MAX_PRACTICE) return { error: `Bài luyện tối đa ${MAX_PRACTICE} câu.` };
  const list = [];
  for (const x of pr) {
    if (!x || typeof x !== "object" || !str(x.q, 2000)) return { error: "Mỗi câu luyện cần có đề (tối đa 2000 ký tự)." };
    const exp = typeof x.exp === "string" ? x.exp.slice(0, 2000) : "";
    if (x.t === "choice") {
      const ok = Array.isArray(x.opts) && x.opts.length >= 2 && x.opts.length <= 6 && x.opts.every(o => str(o, 300));
      if (!ok) return { error: "Câu trắc nghiệm cần từ 2 đến 6 lựa chọn, không để trống." };
      if (!Number.isInteger(x.ans) || x.ans < 0 || x.ans >= x.opts.length) return { error: "Câu trắc nghiệm cần chọn một đáp án đúng." };
      list.push({ t: "choice", q: x.q.trim(), opts: x.opts.map(o => o.trim()), ans: x.ans, exp });
    } else if (x.t === "text") {
      if (!Array.isArray(x.ans) || !x.ans.length || x.ans.length > 10 || !x.ans.every(a => str(a, 200))) return { error: "Câu điền đáp án cần ít nhất một đáp án đúng." };
      list.push({ t: "text", q: x.q.trim(), ans: x.ans.map(a => a.trim()), exp });
    } else return { error: "Dạng câu luyện không hợp lệ." };
  }
  return { list };
}

/** So đáp án gõ tay: bỏ khoảng trắng, dấu câu, không phân biệt hoa thường. */
export const normAnswer = s => String(s ?? "").normalize("NFC").toLowerCase().replace(/[\s.,;:!?'"“”‘’，。！？、；：()（）\-]/g, "");

export function gradePractice(practice, answers) {
  const given = Array.isArray(answers) ? answers : [];
  const marks = practice.map((x, i) => (x.t === "choice"
    ? given[i] === x.ans
    : typeof given[i] === "string" && x.ans.some(a => normAnswer(a) === normAnswer(given[i]) && normAnswer(a) !== "")));
  const correct = marks.filter(Boolean).length, total = practice.length;
  return { marks, correct, total, score: total ? Math.round((correct / total) * 100) : 0 };
}
