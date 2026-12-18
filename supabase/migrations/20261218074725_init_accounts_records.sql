-- stralightvn · schema cho Supabase (Postgres)
-- Chạy file này trong Supabase Dashboard → SQL Editor.
--
-- Mô hình: BE (Vercel functions) là nơi DUY NHẤT nói chuyện với DB bằng service_role key.
-- FE không bao giờ có key của Supabase. Bật RLS và KHÔNG tạo policy nào => anon key
-- (nếu lỡ lộ) không đọc/ghi được gì.

create table if not exists public.accounts (
  id          text primary key,
  email       text not null unique,
  pass_hash   text not null,
  role        text not null check (role in ('teacher', 'student')),
  data        jsonb not null default '{}'::jsonb,   -- name, hsk, note, classIds, unlockedHsk, streak, lastDaily...
  created_at  bigint not null default (extract(epoch from now()) * 1000)::bigint
);

create table if not exists public.records (
  collection  text not null,                         -- classes | fees | lessons | hw | submissions | vocab | exams | ...
  id          text not null,
  owner_id    text,                                  -- học sinh sở hữu bản ghi (fees, submissions, examResults, ...)
  data        jsonb not null,
  created_at  bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at  timestamptz not null default now(),
  primary key (collection, id)
);

create index if not exists records_collection_idx on public.records (collection, created_at desc);
create index if not exists records_owner_idx      on public.records (collection, owner_id);

alter table public.accounts enable row level security;
alter table public.records  enable row level security;
-- Cố ý không có policy: chỉ service_role (BE) mới truy cập được.
