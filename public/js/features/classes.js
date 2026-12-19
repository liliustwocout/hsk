/* Lớp học & xếp lớp */
/* ================= TIỆN ÍCH LỚP HỌC & XẾP LỚP ================= */
function getUserClassIds(u) {
  if (!u) return [];
  const fresh = store.accounts.find(a => a.id === u.id);
  const ids = (fresh && Array.isArray(fresh.classIds)) ? fresh.classIds : (Array.isArray(u.classIds) ? u.classIds : []);
  return ids.filter(cid => store.classes.some(c => c.id === cid));
}

function getClassById(cid) {
  return cid ? store.classes.find(c => c.id === cid) || null : null;
}

const classGone = cid => Boolean(cid) && !getClassById(cid);

function getClassName(cid) {
  const c = getClassById(cid);
  return c ? c.name : classGone(cid) ? "Lớp đã xóa" : "Tất cả lớp (Chung)";
}

function classBadge(cid, commonLabel) {
  const c = getClassById(cid);
  if (!c) return classGone(cid) ? '<span class="tag unpaid">Lớp đã xóa</span>' : `<span class="tag cls-all">${esc(commonLabel || "Tất cả lớp")}</span>`;
  return `<span class="tag cls-tag">${esc(c.name)}</span>`;
}

/* ---------- Khóa học ---------- */

const getCourse = id => store.courses.find(c => c.id === id) || null;
const courseTitle = id => (getCourse(id) || {}).title || "Khóa đã xóa";
const sortedCourses = () => [...store.courses].sort((a, b) => (a.order ?? a.hsk) - (b.order ?? b.hsk));

function courseSel(id, selected, allLabel) {
  return `<select id="${id}">${allLabel ? `<option value="">${esc(allLabel)}</option>` : ""}${sortedCourses().map(c => `<option value="${esc(c.id)}"${c.id === selected ? " selected" : ""}>${esc(c.title)}</option>`).join("")}</select>`;
}

const myClasses = () => getUserClassIds(currentUser).map(getClassById).filter(Boolean);

function normClassFilter(val) {
  if (!val || val === "all" || val === "__global__") return val || "all";
  return store.classes.some(c => c.id === val) ? val : "all";
}

// Dropdown chọn lớp khi giảng viên tạo nội dung (giá trị "" = Tất cả lớp)
function classSel(id, includeAll, allLabel) {
  return `<select id="${id}">${includeAll ? `<option value="">${esc(allLabel || "Tất cả lớp (Chung)")}</option>` : ""}${store.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (HSK ${c.hsk})</option>`).join("")}</select>`;
}

// Dropdown lọc theo lớp (Giảng viên thấy mọi lớp; Học sinh chỉ thấy lớp của mình + chung)
function classFilterSel(id) {
  if (isTeacher()) {
    return `<select id="${id}">
 <option value="all">Tất cả lớp</option>
 <option value="__global__">Nội dung chung</option>
      ${store.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
 </select>`;
  }
  const myClasses = getUserClassIds(currentUser).map(getClassById).filter(Boolean);
  return `<select id="${id}">
 <option value="all">Tất cả lớp của tôi</option>
 <option value="__global__">Chung (tất cả lớp)</option>
    ${myClasses.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
 </select>`;
}

// Lọc theo lớp để hiển thị. Quyền xem do máy chủ quyết định: học sinh chỉ nhận được mục của lớp mình.
function canViewByClass(itemClassId, filterClassId) {
  const flt = normClassFilter(filterClassId);
  if (flt === "all") return true;
  if (flt === "__global__") return !itemClassId;
  return itemClassId === flt;
}

function getStudentsInClass(cid) {
  return store.accounts.filter(a => a.role === "student" && getUserClassIds(a).includes(cid));
}

function assignStudentToClass(studentId, classId, checked) {
  const acc = store.accounts.find(a => a.id === studentId);
  if (!acc) return;
  const set = new Set(Array.isArray(acc.classIds) ? acc.classIds : []);
  if (checked) set.add(classId);
  else set.delete(classId);
  acc.classIds = Array.from(set);
  if (currentUser && currentUser.id === acc.id) {
    currentUser.classIds = [...acc.classIds];
  }
  saveStore();
}

function openAssignStudentsModal(classId, onDone) {
  const cls = getClassById(classId);
  if (!cls) return;
  const allStudents = store.accounts.filter(a => a.role === "student");

  openModal(`Xếp học sinh vào lớp: ${cls.name}`, `
 <div class="mut" style="margin-bottom:8px">
      Tích chọn học sinh tham gia lớp <b>${esc(cls.name)}</b> (HSK ${cls.hsk}).
      Đang chọn: <b id="mStuCnt" style="color:var(--gold-dark)">${getStudentsInClass(classId).length}</b>/${allStudents.length} học sinh.
 </div>
 <input id="mStuSearch" placeholder="Tìm tên hoặc email học sinh..." style="margin-bottom:8px">
 <div class="stu-pick-list" id="mStuList"></div>
 <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px">
 <button class="btn sm" id="mStuDone" type="button">Hoàn tất</button>
 </div>
 `);

  const renderRows = () => {
    const q = ($("mStuSearch")?.value || "").trim().toLowerCase();
    const list = allStudents.filter(s => !q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
    $("mStuList").innerHTML = list.map(s => {
      const checked = getUserClassIds(s).includes(classId);
      return `
 <label class="stu-pick-row">
 <input type="checkbox" data-sid="${esc(s.id)}" ${checked ? "checked" : ""}>
 <div>
 <b>${esc(s.name)}</b> <span class="tag">HSK ${esc(s.hsk || 1)}</span>
 <div class="mut" style="font-size:12px">${esc(s.email)}</div>
 </div>
 </label>`;
    }).join("") || '<div class="mut" style="padding:10px">Chưa có học sinh nào khớp từ khóa.</div>';

    $("mStuList").querySelectorAll("input[type='checkbox']").forEach(cb => {
      cb.onchange = () => {
        assignStudentToClass(cb.dataset.sid, classId, cb.checked);
        const cntEl = $("mStuCnt");
        if (cntEl) cntEl.textContent = String(getStudentsInClass(classId).length);
      };
    });
  };

  renderRows();
  $("mStuSearch").oninput = renderRows;
  $("mStuDone").onclick = () => {
    closeModal();
    if (typeof onDone === "function") onDone();
    toast(`Đã cập nhật danh sách lớp ${cls.name}!`);
  };
}

function openStudentClassesModal(studentId, onDone) {
  const stu = store.accounts.find(a => a.id === studentId);
  if (!stu) return;
  openModal(`Xếp lớp cho: ${stu.name}`, `
    ${store.classes.length ? `
 <div class="mut" style="margin-bottom:8px">Chọn một hoặc nhiều lớp cho học sinh <b>${esc(stu.name)}</b>:</div>
 <div class="stu-pick-list" id="mClsList">
        ${store.classes.map(c => {
          const checked = getUserClassIds(stu).includes(c.id);
          return `
 <label class="stu-pick-row">
 <input type="checkbox" data-cid="${esc(c.id)}" ${checked ? "checked" : ""}>
 <div>
 <b>${esc(c.name)}</b> <span class="tag">HSK ${c.hsk}</span>
 <div class="mut" style="font-size:12px">${esc(c.schedule || "Chưa cập nhật lịch")}</div>
 </div>
 </label>`;
        }).join("")}
 </div>
 ` : '<div class="mut">Chưa có lớp học nào. Hãy vào mục <b>Lớp học & Xếp lớp</b> để tạo lớp trước.</div>'}
 <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px">
 <button class="btn sm" id="mClsDone" type="button">Lưu & Đóng</button>
 </div>
 `);

  const listEl = $("mClsList");
  if (listEl) {
    listEl.querySelectorAll("input[type='checkbox']").forEach(cb => {
      cb.onchange = () => assignStudentToClass(studentId, cb.dataset.cid, cb.checked);
    });
  }
  $("mClsDone").onclick = () => {
    closeModal();
    if (typeof onDone === "function") onDone();
    toast(`Đã cập nhật lớp học cho ${stu.name}!`);
  };
}

function openEditClassModal(classId, onDone) {
  const cls = getClassById(classId);
  if (!cls) return;
  openModal("Chỉnh sửa thông tin lớp học", `
 <div style="margin-bottom:8px"><label>Tên lớp học *</label><input id="ecName" value="${esc(cls.name)}"></div>
 <div class="row">
 <div><label>Khóa học</label>${courseSel("ecCourse", courseIdOf(cls))}</div>
 <div><label>Lịch học</label><input id="ecSched" value="${esc(cls.schedule || "")}" placeholder="vd: 19:00 – 20:30 · T2 & T4"></div>
 </div>
 <div style="margin-bottom:12px"><label>Ghi chú lớp</label><input id="ecNote" value="${esc(cls.note || "")}"></div>
 <div style="display:flex;justify-content:flex-end;gap:8px">
 <button class="btn ghost sm" type="button" id="ecCancel">Hủy</button>
 <button class="btn sm" type="button" id="ecSave">Lưu thay đổi</button>
 </div>
 `);
  $("ecCancel").onclick = closeModal;
  $("ecSave").onclick = () => {
    const name = $("ecName").value.trim();
    if (!name) { toast("Vui lòng nhập tên lớp học."); return; }
    const cls = getClassById(classId); // lấy lại: dữ liệu có thể vừa được làm mới từ máy chủ
    const course = getCourse($("ecCourse").value);
    if (!cls || !course) { toast("Hãy chọn khóa học."); return; }
    cls.name = name;
    cls.courseId = course.id;
    cls.hsk = Number(course.hsk);
    cls.schedule = $("ecSched").value.trim();
    cls.note = $("ecNote").value.trim();
    saveStore();
    closeModal();
    if (typeof onDone === "function") onDone();
    toast("Đã cập nhật thông tin lớp!");
  };
}

function confirmDeleteClass(classId, onDone) {
  const cls = getClassById(classId);
  if (!cls) return;
  const stuCount = getStudentsInClass(classId).length;
  openModal("Xác nhận xóa lớp học", `
 <p style="margin-top:0">Bạn có chắc muốn xóa lớp <b>${esc(cls.name)}</b>?</p>
 <div class="mut" style="margin-bottom:14px">
      • Lớp hiện có <b>${stuCount}</b> học sinh (tài khoản học sinh sẽ KHÔNG bị xóa).<br>
      • Bài tập, bài giảng riêng và thông báo của lớp vẫn còn trong phần quản lý với nhãn <b>Lớp đã xóa</b>, học sinh không thấy nữa.
 </div>
 <div style="display:flex;justify-content:flex-end;gap:8px">
 <button class="btn ghost sm" type="button" id="dcCancel">Hủy</button>
 <button class="btn danger sm" type="button" id="dcConfirm">Xác nhận xóa lớp</button>
 </div>
 `);
  $("dcCancel").onclick = closeModal;
  $("dcConfirm").onclick = () => {
    store.classes = store.classes.filter(c => c.id !== classId);
    for (const a of store.accounts) {
      if (Array.isArray(a.classIds)) a.classIds = a.classIds.filter(id => id !== classId);
    }
    saveStore();
    closeModal();
    if (typeof onDone === "function") onDone();
    toast(`Đã xóa lớp ${cls.name}.`);
  };
}
