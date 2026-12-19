-- Thêm vai trò 'admin' (quản trị viên) cho bảng accounts.
alter table public.accounts drop constraint if exists accounts_role_check;
alter table public.accounts add constraint accounts_role_check check (role in ('admin', 'teacher', 'student'));
