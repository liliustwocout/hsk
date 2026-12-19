/* Trang: fees */
Object.assign(Views, {
  fees() {
    const teacher = isTeacher();
    const students = store.accounts.filter(a => a.role === "student");
    const statusFlt = window._feeStatus || "all";
    const clsFlt = normClassFilter(window._feeCls || "all");
    const feeMatchesCls = f => {
      if (!teacher || clsFlt === "all") return true;
      if (clsFlt === "__global__") return !f.classId;
      if (f.classId === clsFlt) return true;
      const stu = store.accounts.find(a => a.id === f.studentId);
      return Boolean(stu && getUserClassIds(stu).includes(clsFlt));
    };
    const baseList = (teacher ? store.fees : store.fees.filter(f => f.studentId === currentUser.id)).filter(feeMatchesCls);
    const list = baseList.filter(f => statusFlt === "all" || f.status === statusFlt);
    const totalPaid = baseList.filter(f => f.status === "paid").reduce((s, f) => s + Number(f.amount || 0), 0);
    const totalUnpaid = baseList.filter(f => f.status !== "paid").reduce((s, f) => s + Number(f.amount || 0), 0);
    const bk = store.bankInfo || { bank: "Vietcombank", accNo: "0123456789", accName: "STRALIGHTVN" };

    $("main").innerHTML = `
 <h2>${teacher ? "Quản lý & Thu học phí" : "Học phí & Biên lai của tôi"}</h2>

 <div class="grid">
 <div class="card stat"><b style="color:var(--green)">${fmtVnd(totalPaid)}</b><span>${teacher ? "Tổng đã thu" : "Đã thanh toán"}</span></div>
 <div class="card stat"><b style="color:var(--red)">${fmtVnd(totalUnpaid)}</b><span>${teacher ? "Còn phải thu" : "Cần thanh toán"}</span></div>
 <div class="card stat"><b>${baseList.length}</b><span>Tổng số khoản thu</span></div>
 </div>

      ${teacher ? `
 <div class="card">
 <strong style="display:block;margin-bottom:8px">＋ Tạo khoản thu học phí mới</strong>
 <div class="row">
 <div>
 <label>Đối tượng tạo thu</label>
 <select id="fTarget">
 <option value="one">Từng học sinh</option>
 <option value="class">Cả lớp học</option>
 </select>
 </div>
 <div id="fStuWrap">
 <label>Chọn học sinh</label>
 <select id="fStu">${students.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (HSK ${s.hsk || 1})</option>`).join("")}</select>
 </div>
 <div id="fClsWrap" style="display:none">
 <label>Chọn lớp áp dụng</label>
 <select id="fClsPick">${store.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${getStudentsInClass(c.id).length} HS)</option>`).join("")}</select>
 </div>
 <div><label>Lấy giá từ khóa học</label><select id="fPick"><option value="">Tự nhập</option>${COURSES.map(c => `<option value="${c.hsk}">${esc(c.title)}${coursePrice(c).active ? " (đang giảm " + coursePrice(c).pct + "%)" : ""}</option>`).join("")}</select></div>
 <div><label>Nội dung / Khóa học</label><input id="fCourse" placeholder="vd: Khóa HSK 2 – Tháng 1"></div>
 <div><label>Giá gốc (VNĐ)</label><input id="fAmt" type="number" min="0" step="50000" value="2500000"></div>
 <div><label>Giảm giá</label><div style="display:flex;gap:6px"><input id="fDisc" type="number" min="0" value="0"><select id="fDiscU" style="width:auto"><option value="pct">%</option><option value="vnd">VNĐ</option></select></div></div>
 <div><label>Lý do giảm (tùy chọn)</label><input id="fDiscWhy" placeholder="vd: Đăng ký sớm, học viên cũ"></div>
 <div><label>Thành tiền</label><div id="fFinal" class="price-now" style="padding:10px 0"></div></div>
 <div><label>Hạn đóng</label><input id="fDue" type="date" value="${todayStr()}"></div>
 </div>
 <div class="row">
 <div><label>Trạng thái</label><select id="fStat"><option value="unpaid">Chưa đóng</option><option value="paid">Đã đóng</option></select></div>
 <div><label>Ghi chú</label><input id="fNote" placeholder="vd: Đóng tiền mặt / CK"></div>
 </div>
 <button class="btn sm" id="fAdd" type="button">＋ Lưu khoản thu</button>
 </div>

 <div class="card">
 <strong style="display:block;margin-bottom:8px">Thông tin tài khoản nhận chuyển khoản (hiển thị cho học sinh)</strong>
 <div class="row">
 <div><label>Ngân hàng</label><input id="bkName" value="${esc(bk.bank)}"></div>
 <div><label>Số tài khoản</label><input id="bkNo" value="${esc(bk.accNo)}"></div>
 <div><label>Chủ tài khoản</label><input id="bkAcc" value="${esc(bk.accName)}"></div>
 </div>
 <button class="btn ghost sm" id="bkSave" type="button">Cập nhật thông tin ngân hàng</button>
 </div>
 ` : `
 <div class="card" style="background:var(--bg2)">
 <strong style="display:block;margin-bottom:6px">Thông tin chuyển khoản học phí stralightvn</strong>
 <div class="grid-2" style="align-items:center">
 <div>
 <div>Ngân hàng: <b>${esc(bk.bank)}</b></div>
 <div>Số tài khoản: <b>${esc(bk.accNo)}</b></div>
 <div>Chủ tài khoản: <b>${esc(bk.accName)}</b></div>
 <div style="margin-top:6px">Nội dung CK gợi ý: <span class="tag">${esc(stripTone(currentUser.name).replace(/\s+/g, "").toUpperCase())} HOCPHI HSK${currentUser.hsk || 1}</span></div>
 </div>
 <div style="text-align:center">
 <div style="display:inline-block;padding:10px 14px;border:2px dashed var(--gold);border-radius:12px;background:#fff;color:#11213a;font-size:12px">
 <b>QR Chuyển khoản</b><br>${esc(bk.bank)}<br>${esc(bk.accNo)}
 </div>
 </div>
 </div>
 </div>
 `}

 <div class="card">
 <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
 <strong>Danh sách khoản thu (${list.length})</strong>
 <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            ${teacher ? `<div style="min-width:170px">${classFilterSel("feeClsFlt")}</div>` : ""}
 <button class="btn sm ${statusFlt === "all" ? "" : "ghost"}" data-ff="all" type="button">Tất cả</button>
 <button class="btn sm ${statusFlt === "unpaid" ? "" : "ghost"}" data-ff="unpaid" type="button">Chưa đóng</button>
 <button class="btn sm ${statusFlt === "paid" ? "" : "ghost"}" data-ff="paid" type="button">Đã đóng</button>
 </div>
 </div>
        ${list.map(f => `
 <div class="item">
 <div>
 <b>${esc(f.course)}</b>
 <span class="tag ${f.status === "paid" ? "paid" : "unpaid"}">${f.status === "paid" ? "Đã đóng" : "Chưa đóng"}</span>
              ${f.classId && getClassById(f.classId) ? classBadge(f.classId) : ""}
 <div class="mut">${teacher ? `Học sinh: <b>${esc(f.studentName)}</b> · ` : ""}Số tiền: ${f.discount > 0 ? `<s class="price-old">${fmtVnd(f.originalAmount)}</s> ` : ""}<b style="color:var(--ink)">${fmtVnd(f.amount)}</b>${f.discount > 0 ? ` <span class="tag disc">Giảm ${fmtVnd(f.discount)}</span>` : ""} · Hạn: ${esc(f.due || "—")}</div>
              ${f.note ? `<div class="mut">Ghi chú: ${esc(f.note)}</div>` : ""}
 </div>
 <div style="display:flex;gap:6px;flex-wrap:wrap">
 <button class="btn ghost sm" data-rcp="${f.id}" type="button">Biên lai</button>
              ${teacher ? `
 <button class="btn sm ${f.status === "paid" ? "ghost" : "ok"}" data-tog="${f.id}" type="button">${f.status === "paid" ? "Đánh dấu chưa đóng" : "Xác nhận đã thu"}</button>
 <button class="btn danger sm" data-del="${f.id}" type="button">Xóa</button>
 ` : ""}
 </div>
 </div>`).join("") || '<div class="mut">Chưa có khoản học phí nào.</div>'}
 </div>
 `;

    $("main").querySelectorAll("[data-ff]").forEach(b => {
      b.onclick = () => { window._feeStatus = b.dataset.ff; Views.fees(); };
    });
    $("main").querySelectorAll("[data-rcp]").forEach(b => {
      b.onclick = () => {
        const f = store.fees.find(x => x.id === b.dataset.rcp);
        if (!f) return;
        openModal("Biên lai học phí stralightvn", `
 <div style="border:1px dashed var(--gold);border-radius:12px;padding:14px;background:var(--bg)">
 <div style="text-align:center;margin-bottom:10px">
 <b style="font-size:18px">stralightvn</b>
 <div class="mut">BIÊN LAI THU HỌC PHÍ ĐIỆN TỬ</div>
 </div>
 <div class="item"><span>Mã biên lai</span><b>${esc(f.id.toUpperCase())}</b></div>
 <div class="item"><span>Học viên</span><b>${esc(f.studentName)}</b></div>
 <div class="item"><span>Khóa học</span><b>${esc(f.course)}</b></div>
 ${f.discount > 0 ? `<div class="item"><span>Giá gốc</span><b>${fmtVnd(f.originalAmount)}</b></div><div class="item"><span>Giảm giá${f.discountWhy ? " (" + esc(f.discountWhy) + ")" : ""}</span><b>- ${fmtVnd(f.discount)}</b></div>` : ""}
 <div class="item"><span>Số tiền cần đóng</span><b style="color:var(--red);font-size:17px">${fmtVnd(f.amount)}</b></div>
 <div class="item"><span>Hạn / Ngày</span><b>${esc(f.due || todayStr())}</b></div>
 <div class="item"><span>Trạng thái</span><span class="tag ${f.status === "paid" ? "paid" : "unpaid"}">${f.status === "paid" ? "ĐÃ THANH TOÁN" : "CHƯA THANH TOÁN"}</span></div>
 <div class="item"><span>Ghi chú</span><span>${esc(f.note || "—")}</span></div>
 </div>
 <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px">
 <button class="btn sm" type="button" onclick="window.print()">In biên lai</button>
 </div>
 `);
      };
    });

    if (teacher) {
      $("feeClsFlt").value = clsFlt;
      $("feeClsFlt").onchange = e => { window._feeCls = e.target.value; Views.fees(); };
      $("fTarget").onchange = () => {
        const isCls = $("fTarget").value === "class";
        $("fStuWrap").style.display = isCls ? "none" : "block";
        $("fClsWrap").style.display = isCls ? "block" : "none";
      };
      const calcDisc = () => {
        const orig = Number($("fAmt").value || 0), v = Math.max(0, Number($("fDisc").value || 0));
        const disc = Math.min(orig, $("fDiscU").value === "pct" ? Math.round(orig * Math.min(100, v) / 100) : v);
        return { orig, disc, final: Math.max(0, orig - disc) };
      };
      const showFinal = () => { const d = calcDisc(); $("fFinal").textContent = d.disc ? `${fmtVnd(d.final)} (giảm ${fmtVnd(d.disc)})` : fmtVnd(d.final); };
      ["fAmt", "fDisc", "fDiscU"].forEach(id => { $(id).oninput = showFinal; });
      $("fPick").onchange = () => {
        const c = COURSES.find(x => String(x.hsk) === $("fPick").value);
        if (!c) return;
        const p = coursePrice(c);
        $("fCourse").value = c.title;
        if (p.price) $("fAmt").value = p.price;
        $("fDisc").value = p.active ? p.pct : 0; $("fDiscU").value = "pct";
        $("fDiscWhy").value = p.active ? "Ưu đãi khóa học" : "";
        showFinal();
      };
      showFinal();
      $("fAdd").onclick = () => {
        const course = $("fCourse").value.trim();
        const { orig, disc, final: amount } = calcDisc();
        const dExtra = { originalAmount: orig, discount: disc, discountWhy: $("fDiscWhy").value.trim() };
        if (!course || orig <= 0) { toast("Vui lòng nhập khóa học và số tiền hợp lệ."); return; }
        const due = $("fDue").value, status = $("fStat").value, note = $("fNote").value.trim();
        if ($("fTarget").value === "class") {
          const cid = $("fClsPick")?.value;
          const cls = getClassById(cid);
          const members = cid ? getStudentsInClass(cid) : [];
          if (!cls || !members.length) { toast("Lớp đã chọn chưa có học sinh nào."); return; }
          for (const stu of members) {
            store.fees.unshift({
              id: genId(), studentId: stu.id, studentName: stu.name, classId: cid, course, amount,
              due, status, note, ...dExtra, createdAt: Date.now()
            });
          }
          saveStore();
          toast(`Đã tạo ${members.length} khoản thu cho lớp ${cls.name}!`);
          Views.fees();
          return;
        }
        const sid = $("fStu")?.value;
        const stu = students.find(s => s.id === sid);
        if (!stu) { toast("Vui lòng chọn học sinh."); return; }
        const stuFirstCls = getUserClassIds(stu)[0] || "";
        store.fees.unshift({
          id: genId(), studentId: stu.id, studentName: stu.name, classId: stuFirstCls, course, amount,
          due, status, note, ...dExtra, createdAt: Date.now()
        });
        saveStore();
        toast("Đã thêm khoản thu học phí!");
        Views.fees();
      };
      $("bkSave").onclick = () => {
        store.bankInfo = { bank: $("bkName").value.trim(), accNo: $("bkNo").value.trim(), accName: $("bkAcc").value.trim() };
        saveStore();
        toast("Đã lưu thông tin ngân hàng!");
      };
      $("main").querySelectorAll("[data-tog]").forEach(b => {
        b.onclick = () => {
          const f = store.fees.find(x => x.id === b.dataset.tog);
          if (f) {
            f.status = f.status === "paid" ? "unpaid" : "paid";
            saveStore();
            toast(f.status === "paid" ? "Đã xác nhận đã thu & tự động mở khóa video khóa học cho học viên!" : "Đã chuyển trạng thái về chưa đóng.");
            Views.fees();
          }
        };
      });
      $("main").querySelectorAll("[data-del]").forEach(b => {
        b.onclick = () => { store.fees = store.fees.filter(x => x.id !== b.dataset.del); saveStore(); Views.fees(); };
      });
    }
  },

});
