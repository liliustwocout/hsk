/* Bảng các trang + render chính */
const Views = {};

function renderMain() {
  const fn = Views[curTab] || Views.home;
  fn();
}

function finishExam() {
  if (!activeExam || activeExam.submitted) return;
  clearInterval(examTimer);
  examTimer = null;
  const ex = activeExam.exam;
  let score = 0;
  ex.qs.forEach((q, i) => { if (activeExam.ans[i] === q.ans) score++; });
  activeExam.score = score;
  activeExam.submitted = true;
  const pct = Math.round((score / Math.max(1, ex.qs.length)) * 100);
  store.examResults.unshift({
    id: genId(), userId: currentUser.id, userName: currentUser.name,
    examTitle: ex.title, hsk: ex.hsk, score, total: ex.qs.length, pct, doneAt: todayStr()
  });
  saveStore();
  toast(`Hoàn thành bài thi: ${score}/${ex.qs.length} câu đúng!`);
  Views.exams();
}
