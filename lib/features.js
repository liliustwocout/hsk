// Bật tắt các phần ngoài giai đoạn 1 bằng biến môi trường FEATURES.
//   để trống          → chỉ chạy giai đoạn 1
//   "fees,flashcard"  → bật thêm đúng các phần đó
//   "all"             → bật hết
// Phần đang tắt: máy chủ không gửi, không nhận dữ liệu; giao diện không hiện. Dữ liệu cũ vẫn nằm yên trong CSDL.

/** Tính năng → bộ sưu tập nó cần. */
const FEATURE_COLLECTIONS = {
  exams: ["exams", "examResults"],
  flashcard: ["vocab"],
  daily: ["vocab"],
  write: ["vocab"],
  shadow: ["shadow"],
  dictation: ["dictation", "dictationResults"],
  grammar: ["grammar"],
  ai: [],
  fees: ["fees"],
  plan: ["plans"],
  bank: ["bank"],
};

const ALL = Object.keys(FEATURE_COLLECTIONS);

export function enabledFeatures() {
  const want = String(process.env.FEATURES || "").split(",").map(s => s.trim()).filter(Boolean);
  return want.includes("all") ? [...ALL] : ALL.filter(f => want.includes(f));
}

export const featureOn = name => enabledFeatures().includes(name);

/** Bộ sưu tập dùng được: không thuộc tính năng nào (lõi), hoặc thuộc ít nhất một tính năng đang bật. */
export function collectionOn(collection) {
  const owners = ALL.filter(f => FEATURE_COLLECTIONS[f].includes(collection));
  return !owners.length || owners.some(featureOn);
}
