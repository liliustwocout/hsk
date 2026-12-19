// Nhật ký hoạt động: ghi từ phía máy chủ, chỉ admin được đọc. Lưu ở bảng records, collection "audit".
import crypto from "node:crypto";
import { repo } from "../repo/index.js";

export const AUDIT = "audit";

/** Không bao giờ làm hỏng yêu cầu chính vì ghi log lỗi. */
export async function logAudit(actor, action, summary, meta = {}) {
  try {
    const now = Date.now();
    const id = "au_" + now.toString(36) + crypto.randomBytes(3).toString("hex");
    const data = {
      id, at: now, action, summary: String(summary).slice(0, 300),
      actorId: actor ? actor.id : null,
      actorName: actor ? actor.name || actor.email || "" : "Khách",
      actorRole: actor ? actor.role : "guest",
      meta,
    };
    await repo.records.upsertMany([{ collection: AUDIT, id, ownerId: null, data, createdAt: now }]);
  } catch (err) {
    console.warn("[audit] ghi log lỗi:", err && err.message);
  }
}

export async function listAudit(limit = 300) {
  const rows = await repo.records.list({ collections: [AUDIT] });
  return rows.slice(0, limit).map(r => r.data);
}
