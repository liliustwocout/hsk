// Khởi tạo CSDL đúng một lần (khi chưa có bản ghi settings/main).
// SEED_DEMO=1: thêm lớp, bài giảng, học sinh mẫu để chạy thử. Bản chính thức để 0: chỉ có 6 khoá HSK (xem courses.js).
import { config } from "../config.js";
import { repo } from "../repo/index.js";
import { hashPassword } from "../passwords.js";
import { buildSeedStore } from "../seed-data.js";
import { COLLECTIONS, ownerOf } from "../permissions.js";

let seededThisProcess = false;

export async function ensureSeeded() {
  if (seededThisProcess) return;
  if ((await repo.records.count("settings")) > 0) { seededThisProcess = true; return; }

  const { seedDemo: wantDemo, seedDemoPassword } = config();
  if (wantDemo && !seedDemoPassword) console.warn("[seed] SEED_DEMO=1 nhưng thiếu SEED_DEMO_PASSWORD → bỏ qua tài khoản mẫu.");
  const seedDemo = wantDemo && Boolean(seedDemoPassword);
  const demoPassHash = seedDemo ? await hashPassword(seedDemoPassword) : "";
  const s = buildSeedStore({ demoPassHash });
  const base = Date.now();
  const rows = [];

  for (const col of COLLECTIONS) {
    const list = seedDemo && Array.isArray(s[col]) ? s[col] : [];
    list.forEach((item, i) => {
      const data = { ...item, createdAt: item.createdAt ?? base - i * 1000 };
      rows.push({ collection: col, id: String(item.id), ownerId: ownerOf(col, data), data, createdAt: data.createdAt });
    });
  }
  rows.push({
    collection: "settings", id: "main", ownerId: null, createdAt: base,
    data: { bankInfo: seedDemo ? s.bankInfo : {}, progress: {}, _classesInit: true, _trialInit: true },
  });
  await repo.records.upsertMany(rows);

  if (seedDemo) {
    for (const a of s.accounts || []) {
      const { id, email, role, passHash, ...data } = a;
      try { await repo.accounts.insert({ id, email, role, passHash, data, createdAt: a.createdAt || base }); } catch { /* đã có */ }
    }
  }
  seededThisProcess = true;
}
