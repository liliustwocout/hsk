// Backend Supabase (Postgres) qua service_role key. Chỉ chạy phía server.
import { createClient } from "@supabase/supabase-js";
import { config } from "../config.js";

const PAGE = 1000; // giới hạn mặc định của PostgREST mỗi request

function check({ error }) {
  if (error) {
    const e = new Error(error.message);
    e.code = error.code === "23505" ? "DUPLICATE" : error.code;
    throw e;
  }
}

const fromAccount = r => r && { id: r.id, email: r.email, passHash: r.pass_hash, role: r.role, data: r.data || {}, createdAt: Number(r.created_at) };
const fromRecord = r => ({ collection: r.collection, id: r.id, ownerId: r.owner_id, data: r.data, createdAt: Number(r.created_at) });

export function createSupabaseRepo() {
  const c = config();
  const db = createClient(c.supabaseUrl, c.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });

  async function selectAll(build) {
    const out = [];
    for (let from = 0; ; from += PAGE) {
      const res = await build().range(from, from + PAGE - 1);
      check(res);
      out.push(...res.data);
      if (res.data.length < PAGE) break;
    }
    return out;
  }

  return {
    accounts: {
      async findByEmail(email) {
        const res = await db.from("accounts").select("*").eq("email", email).maybeSingle();
        check(res);
        return fromAccount(res.data);
      },
      async findById(id) {
        const res = await db.from("accounts").select("*").eq("id", id).maybeSingle();
        check(res);
        return fromAccount(res.data);
      },
      async insert(a) {
        check(await db.from("accounts").insert({ id: a.id, email: a.email, pass_hash: a.passHash, role: a.role, data: a.data, created_at: a.createdAt }));
      },
      async updateData(id, data) { check(await db.from("accounts").update({ data }).eq("id", id)); },
      async updateIdentity(id, { email, role }) {
        const res = await db.from("accounts").update({ email, role }).eq("id", id);
        if (res.error && res.error.code === "23505") { const e = new Error("duplicate"); e.code = "DUPLICATE"; throw e; }
        check(res);
      },
      async updatePassHash(id, passHash) { check(await db.from("accounts").update({ pass_hash: passHash }).eq("id", id)); },
      async remove(id) { check(await db.from("accounts").delete().eq("id", id)); },
      async list() {
        const rows = await selectAll(() => db.from("accounts").select("*").order("created_at", { ascending: false }));
        return rows.map(fromAccount);
      },
      async countByRole(role) {
        const res = await db.from("accounts").select("id", { count: "exact", head: true }).eq("role", role);
        check(res);
        return res.count || 0;
      },
    },
    records: {
      async list({ collections, ownerId }) {
        const rows = await selectAll(() => {
          let q = db.from("records").select("*").in("collection", collections);
          if (ownerId != null) q = q.eq("owner_id", ownerId);
          return q.order("created_at", { ascending: false }).order("id");
        });
        return rows.map(fromRecord);
      },
      async owners(collection, ids) {
        const m = new Map();
        for (let i = 0; i < ids.length; i += 200) {
          const res = await db.from("records").select("id,owner_id").eq("collection", collection).in("id", ids.slice(i, i + 200));
          check(res);
          for (const r of res.data) m.set(r.id, r.owner_id ?? null);
        }
        return m;
      },
      async upsertMany(rows) {
        if (!rows.length) return;
        // created_at không nằm trong payload ghi đè: giữ thứ tự gốc khi cập nhật.
        const payload = rows.map(r => ({ collection: r.collection, id: r.id, owner_id: r.ownerId ?? null, data: r.data, created_at: r.createdAt, updated_at: new Date().toISOString() }));
        const existing = new Map();
        const byCol = new Map();
        for (const r of rows) { if (!byCol.has(r.collection)) byCol.set(r.collection, []); byCol.get(r.collection).push(r.id); }
        for (const [col, ids] of byCol) {
          for (let i = 0; i < ids.length; i += 200) {
            const res = await db.from("records").select("id,created_at").eq("collection", col).in("id", ids.slice(i, i + 200));
            check(res);
            for (const r of res.data) existing.set(col + "\u0000" + r.id, r.created_at);
          }
        }
        for (const p of payload) {
          const prev = existing.get(p.collection + "\u0000" + p.id);
          if (prev != null) p.created_at = prev;
        }
        check(await db.from("records").upsert(payload, { onConflict: "collection,id" }));
      },
      async removeMany(collection, ids) {
        for (let i = 0; i < ids.length; i += 200) {
          check(await db.from("records").delete().eq("collection", collection).in("id", ids.slice(i, i + 200)));
        }
      },
      async count(collection) {
        const res = await db.from("records").select("id", { count: "exact", head: true }).eq("collection", collection);
        check(res);
        return res.count || 0;
      },
    },
  };
}
