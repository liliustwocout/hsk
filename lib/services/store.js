// Dựng "store" gửi cho FE theo vai trò, và áp dụng các thay đổi FE gửi lên (đã kiểm quyền).
import { HttpError } from "../errors.js";
import { repo } from "../repo/index.js";
import { toClientAccount } from "./accounts.js";
import { ensureSeeded } from "./seed.js";
import { ensureCourses } from "./courses.js";
import { logAudit } from "./audit.js";
import {
  COLLECTIONS, STUDENT_SHARED, OWNER_FIELD, ownerOf, isCollection,
  denyWrite, denyDelete, isStaff, canWriteProgress, progressOwner, accountPatchFor, canDeleteAccount,
} from "../permissions.js";
import { studentScope, canSee, isTrialLesson } from "../access.js";
import { enabledFeatures, featureOn, collectionOn } from "../features.js";
import { writeContext, prepareItem, denyDeleteReason } from "./rules.js";

const MAX_ITEMS_PER_SYNC = 400;
const MAX_ITEM_BYTES = 1_000_000;

const emptyStore = () => Object.fromEntries(COLLECTIONS.map(c => [c, []]));
const studioOn = () => featureOn("shadow") || featureOn("dictation");
const fromRow = r => ({ ...r.data, id: r.id });

/* ================= ĐỌC ================= */

/** Khách: chỉ thứ cần cho trang chủ. Link video bài khoá bị cắt. */
async function readPublicStore() {
  const rows = await repo.records.list({ collections: ["lessons", "exams", "grammar", "vocab", "courses"].filter(collectionOn) });
  const store = emptyStore();
  let vocabCount = 0;
  const allVocab = [];
  for (const r of rows) {
    const d = fromRow(r);
    if (r.collection === "lessons") {
      const trial = isTrialLesson(d);
      store.lessons.push(trial ? d : { ...d, link: "", idbKey: "", sentences: undefined, transcript: undefined });
    } else if (r.collection === "exams") {
      store.exams.push({ id: d.id, title: d.title, hsk: d.hsk, mins: d.mins, qs: [], qCount: Array.isArray(d.qs) ? d.qs.length : 0 });
    } else if (r.collection === "grammar") {
      store.grammar.push({ id: d.id, title: d.title, hsk: d.hsk, formula: d.formula });
    } else if (r.collection === "courses") {
      if (d.published !== false) store.courses.push(d);
    } else if (r.collection === "vocab") {
      vocabCount++;
      allVocab.push(d);
    }
  }
  /* Mẫu từ vựng cho màn học thử: tối đa 8 từ mỗi cấp HSK có bài học thử. */
  const trialLevels = new Set(store.lessons.filter(l => l.isTrial).map(l => Number(l.hsk)));
  for (const lv of trialLevels) store.vocab.push(...allVocab.filter(v => Number(v.hsk) === lv).slice(0, 8));
  return { ...store, accounts: [], studioProgress: {}, meta: { studentCount: await repo.accounts.countByRole("student"), vocabCount, public: true, features: enabledFeatures() } };
}

export async function readStore(user) {
  await ensureSeeded();
  await ensureCourses();
  if (!user) return readPublicStore();

  const teacher = isStaff(user);
  const store = emptyStore();
  store.studioProgress = {};

  const rows = await repo.records.list({ collections: (teacher ? COLLECTIONS : STUDENT_SHARED).filter(collectionOn) });
  const accounts = (await repo.accounts.list()).map(toClientAccount);
  const students = accounts.filter(a => a.role === "student");

  if (teacher) {
    for (const r of rows) store[r.collection].push(fromRow(r));
  } else {
    // Chỉ gửi nội dung của lớp mình: trình duyệt không bao giờ nhận dữ liệu lớp khác.
    const scope = studentScope(user, rows.filter(r => r.collection === "classes").map(fromRow));
    for (const r of rows) {
      const item = fromRow(r);
      if (!canSee(r.collection, item, scope)) continue;
      if (r.collection === "classes") item.studentCount = students.filter(a => (a.classIds || []).includes(item.id)).length;
      store[r.collection].push(item);
    }
    // dữ liệu thuộc về chính học sinh này
    const own = await repo.records.list({ collections: Object.keys(OWNER_FIELD).filter(collectionOn), ownerId: user.id });
    for (const r of own) store[r.collection].push(fromRow(r));
    // yêu cầu tư vấn từ trang chủ chứa SĐT khách → không đưa cho học sinh
    store.cal = store.cal.filter(x => x.kind !== "consult");
  }

  if (studioOn()) {
    const progRows = await repo.records.list({ collections: ["studioProgress"], ownerId: teacher ? undefined : user.id });
    for (const r of progRows) if (r.data && r.data.rawKey) store.studioProgress[r.data.rawKey] = r.data.payload || {};
  }

  const settings = (await repo.records.list({ collections: ["settings"] }))[0];
  const sd = settings ? settings.data : {};
  if (featureOn("fees")) store.bankInfo = sd.bankInfo || {};
  store.progress = sd.progress || {};
  store._classesInit = Boolean(sd._classesInit);
  store._trialInit = Boolean(sd._trialInit);

  store.accounts = teacher ? accounts : [user];
  store.meta = { studentCount: students.length, vocabCount: store.vocab.length, features: enabledFeatures() };
  return store;
}

/* ================= GHI ================= */

const isObj = v => v && typeof v === "object" && !Array.isArray(v);

function checkItem(item) {
  if (!isObj(item) || typeof item.id !== "string" && typeof item.id !== "number") return "Thiếu id.";
  const id = String(item.id);
  if (!id || id.length > 200) return "id không hợp lệ.";
  if (JSON.stringify(item).length > MAX_ITEM_BYTES) return "Bản ghi quá lớn.";
  return null;
}

/**
 * payload = {
 *   upserts:  { [collection]: [item, ...] },     // kể cả accounts (chỉ các trường cho phép)
 *   deletes:  { [collection]: [id, ...] },       // kể cả accounts (chỉ học sinh)
 *   progress: { [rawKey]: payload },             // studioProgress
 *   settings: { bankInfo?, progress?, _classesInit?, _trialInit? }
 * }
 */
export async function applySync(user, payload) {
  if (!user) throw new HttpError(401, "Bạn cần đăng nhập.", "unauthenticated");
  if (!isObj(payload)) throw new HttpError(400, "Dữ liệu đồng bộ không hợp lệ.");
  const { upserts = {}, deletes = {}, progress = {}, settings = null } = payload;
  const rejected = [];
  const reject = (collection, id, reason) => rejected.push({ collection, id: String(id), reason });

  const total = Object.values(upserts).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0)
    + Object.values(deletes).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0)
    + Object.keys(progress).length;
  if (total > MAX_ITEMS_PER_SYNC) throw new HttpError(413, "Quá nhiều thay đổi trong một lần đồng bộ.");

  const now = Date.now();
  const rows = [];
  const ctx = writeContext(user, isObj(upserts) ? upserts : {});

  for (const [collection, list] of Object.entries(upserts)) {
    if (!Array.isArray(list)) continue;

    if (collection === "accounts") {
      for (const item of list) {
        const bad = checkItem(item);
        if (bad) { reject(collection, item && item.id, bad); continue; }
        const target = await repo.accounts.findById(String(item.id));
        if (!target) { reject(collection, item.id, "Tài khoản không tồn tại (tạo qua /api/students)."); continue; }
        const { patch, error } = accountPatchFor(user, { id: target.id, role: target.role }, item);
        if (error) { reject(collection, item.id, error); continue; }
        if (Object.keys(patch).length) await repo.accounts.updateData(target.id, { ...target.data, ...patch });
      }
      continue;
    }

    if (!isCollection(collection)) { reject(collection, "*", "Bộ sưu tập không tồn tại."); continue; }
    if (!collectionOn(collection)) { for (const item of list) reject(collection, item && item.id, "Tính năng này đang tắt."); continue; }
    const accepted = [];
    for (const item of list) {
      const bad = checkItem(item) || denyWrite(user, collection, item);
      if (bad) { reject(collection, item && item.id, bad); continue; }
      accepted.push(item);
    }

    // Học sinh không được ghi đè bản ghi của người khác dù trùng id.
    let owners = new Map();
    if (!isStaff(user) && accepted.length) owners = await repo.records.owners(collection, accepted.map(i => String(i.id)));

    for (const item of accepted) {
      const id = String(item.id);
      if (!isStaff(user) && owners.has(id) && owners.get(id) !== user.id) { reject(collection, id, "Bản ghi thuộc người khác."); continue; }
      const { data: prepared, error } = await prepareItem(collection, item, ctx);
      if (error) { reject(collection, id, error); continue; }
      const data = { ...prepared, id, createdAt: prepared.createdAt ?? now };
      rows.push({ collection, id, ownerId: ownerOf(collection, data), data, createdAt: Number(data.createdAt) || now });
    }
  }

  for (const [rawKey, value] of Object.entries(progress)) {
    if (!studioOn()) { reject("studioProgress", rawKey, "Tính năng này đang tắt."); continue; }
    if (!canWriteProgress(user, rawKey)) { reject("studioProgress", rawKey, "Chỉ được ghi tiến độ của chính mình."); continue; }
    if (!isObj(value) || JSON.stringify(value).length > MAX_ITEM_BYTES) { reject("studioProgress", rawKey, "Tiến độ không hợp lệ."); continue; }
    rows.push({ collection: "studioProgress", id: rawKey, ownerId: progressOwner(rawKey), data: { rawKey, payload: value }, createdAt: now });
  }

  if (settings != null) {
    if (!isStaff(user)) reject("settings", "main", "Chỉ giảng viên được đổi cấu hình.");
    else if (!isObj(settings)) reject("settings", "main", "Cấu hình không hợp lệ.");
    else {
      const prev = (await repo.records.list({ collections: ["settings"] }))[0];
      const merged = { ...(prev ? prev.data : {}) };
      for (const k of ["bankInfo", "progress", "_classesInit", "_trialInit"]) if (k in settings && (k !== "bankInfo" || featureOn("fees"))) merged[k] = settings[k];
      rows.push({ collection: "settings", id: "main", ownerId: null, data: merged, createdAt: prev ? prev.createdAt : now });
    }
  }

  await repo.records.upsertMany(rows);
  if (isStaff(user)) {
    const by = {};
    for (const r of rows) if (r.collection !== "settings" && r.collection !== "studioProgress") (by[r.collection] ||= []).push(r.data.title || r.data.name || r.id);
    for (const [col, names] of Object.entries(by)) await logAudit(user, "save", `Lưu ${names.length} mục trong "${col}": ${names.slice(0, 3).join(", ")}${names.length > 3 ? "…" : ""}`, { collection: col, count: names.length });
  }

  for (const [collection, ids] of Object.entries(deletes)) {
    if (!Array.isArray(ids) || !ids.length) continue;
    if (collection === "accounts") {
      for (const id of ids) {
        const target = await repo.accounts.findById(String(id));
        if (!target) continue;
        if (!canDeleteAccount(user, { id: target.id, role: target.role })) { reject(collection, id, "Không được xoá tài khoản này."); continue; }
        await repo.accounts.remove(target.id);
        await logAudit(user, "delete_account", `Xoá tài khoản ${target.email} (${target.role})`, { id: target.id });
      }
      continue;
    }
    const deny = denyDelete(user, collection);
    if (deny) { for (const id of ids) reject(collection, id, deny); continue; }
    const ok = [];
    for (const id of ids.map(String)) {
      const why = await denyDeleteReason(collection, id);
      if (why) reject(collection, id, why); else ok.push(id);
    }
    if (!ok.length) continue;
    await repo.records.removeMany(collection, ok);
    await logAudit(user, "delete", `Xoá ${ok.length} mục trong "${collection}"`, { collection, ids: ok.slice(0, 20) });
  }

  return { ok: true, rejected };
}
