// Lớp truy cập dữ liệu. Phần còn lại của BE chỉ nói chuyện qua `repo`, không biết Supabase hay RAM.
//
//   repo.accounts: findByEmail, findById, insert, updateData, updatePassHash, remove, list, countByRole
//   repo.records : list, owners, upsertMany, removeMany, count
//
// Account row : { id, email, passHash, role, data, createdAt }
// Record row  : { collection, id, ownerId, data, createdAt }
import { config } from "../config.js";
import { createSupabaseRepo } from "./supabase.js";
import { createMemoryRepo } from "./memory.js";

let instance = null;

function build() {
  return config().backend === "supabase" ? createSupabaseRepo() : createMemoryRepo();
}

// Proxy lười: khởi tạo ở lần dùng đầu tiên để test đổi được env trước đó.
export const repo = new Proxy({}, {
  get(_t, prop) {
    instance ||= build();
    return instance[prop];
  },
});

export function resetRepoForTests() {
  instance = null;
}
