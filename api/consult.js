import crypto from "node:crypto";
import { route } from "../lib/http.js";
import { HttpError } from "../lib/errors.js";
import { repo } from "../lib/repo/index.js";

// POST /api/consult  { name, phone }  — công khai: khách để lại thông tin xin tư vấn ở trang chủ.
// Lưu vào lịch (cal) dưới dạng kind:"consult"; học sinh không nhìn thấy loại này.
export default route({
  async POST({ body }) {
    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    if (!name || !phone) throw new HttpError(400, "Vui lòng nhập họ tên và số điện thoại.");
    if (name.length > 100 || phone.length > 30 || !/^[0-9+().\s-]{6,30}$/.test(phone)) throw new HttpError(400, "Thông tin liên hệ không hợp lệ.");
    if ((await repo.records.count("cal")) > 5000) throw new HttpError(429, "Hệ thống đang quá tải, vui lòng thử lại sau.");

    const now = Date.now();
    const id = "cal_" + crypto.randomBytes(6).toString("hex");
    const data = {
      id, kind: "consult", classId: "", createdAt: now,
      title: `Tư vấn học viên mới: ${name}`,
      date: new Date(now).toISOString().slice(0, 10),
      desc: `SĐT/Zalo: ${phone} (Gửi từ trang chủ)`,
    };
    await repo.records.upsertMany([{ collection: "cal", id, ownerId: null, data, createdAt: now }]);
    return { status: 201, body: { ok: true } };
  },
});
