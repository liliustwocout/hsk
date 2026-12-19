// Backend trong RAM: dùng cho dev local và test. Mất dữ liệu khi tắt tiến trình.

export function createMemoryRepo() {
  const accounts = new Map(); // id -> row
  const records = new Map();  // `${collection}\u0000${id}` -> row
  const key = (c, id) => `${c}\u0000${id}`;
  const clone = x => JSON.parse(JSON.stringify(x));

  return {
    accounts: {
      async findByEmail(email) {
        for (const a of accounts.values()) if (a.email === email) return clone(a);
        return null;
      },
      async findById(id) { return accounts.has(id) ? clone(accounts.get(id)) : null; },
      async insert(acc) {
        for (const a of accounts.values()) if (a.email === acc.email) { const e = new Error("duplicate"); e.code = "DUPLICATE"; throw e; }
        accounts.set(acc.id, clone(acc));
      },
      async updateData(id, data) { const a = accounts.get(id); if (a) a.data = clone(data); },
      async updateIdentity(id, { email, role }) {
        const a = accounts.get(id); if (!a) return;
        for (const o of accounts.values()) if (o.id !== id && o.email === email) { const e = new Error("duplicate"); e.code = "DUPLICATE"; throw e; }
        a.email = email; a.role = role;
      },
      async updatePassHash(id, passHash) { const a = accounts.get(id); if (a) a.passHash = passHash; },
      async remove(id) { accounts.delete(id); },
      async list() { return [...accounts.values()].map(clone); },
      async countByRole(role) { return [...accounts.values()].filter(a => a.role === role).length; },
    },
    records: {
      async list({ collections, ownerId }) {
        const set = new Set(collections);
        return [...records.values()]
          .filter(r => set.has(r.collection) && (ownerId == null || r.ownerId === ownerId))
          .sort((a, b) => b.createdAt - a.createdAt)
          .map(clone);
      },
      async owners(collection, ids) {
        const m = new Map();
        for (const id of ids) { const r = records.get(key(collection, id)); if (r) m.set(id, r.ownerId ?? null); }
        return m;
      },
      async upsertMany(rows) {
        for (const r of rows) {
          const prev = records.get(key(r.collection, r.id));
          records.set(key(r.collection, r.id), clone({ ...r, createdAt: prev ? prev.createdAt : r.createdAt }));
        }
      },
      async removeMany(collection, ids) { for (const id of ids) records.delete(key(collection, id)); },
      async count(collection) { return [...records.values()].filter(r => r.collection === collection).length; },
    },
  };
}
