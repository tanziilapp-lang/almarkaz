-- المركز المالي — قاعدة بيانات المزامنة المشفّرة
-- شغّل هذا الملف مرة وحدة من Supabase ← SQL Editor ← New query ← Run
--
-- كل مستخدم إله صف واحد يحتوي بياناته مشفّرة (AES-GCM) بمفتاح ما يطلع من جهازه.
-- السيرفر يحفظ نص مشفّر فقط، وما يكدر يقرأ أي رقم أو اسم.

create table if not exists public.vaults (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  ciphertext text        not null check (length(ciphertext) <= 15000000),
  iv         text        not null check (length(iv) <= 64),
  version    bigint      not null default 1,
  device     text        check (length(device) <= 200),
  updated_at timestamptz not null default now()
);

alter table public.vaults enable row level security;

-- كل مستخدم يشوف ويعدّل صفّه بس
drop policy if exists "vault_select_own" on public.vaults;
drop policy if exists "vault_insert_own" on public.vaults;
drop policy if exists "vault_update_own" on public.vaults;
drop policy if exists "vault_delete_own" on public.vaults;
create policy "vault_select_own" on public.vaults for select to authenticated using ((select auth.uid()) = user_id);
create policy "vault_insert_own" on public.vaults for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "vault_update_own" on public.vaults for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "vault_delete_own" on public.vaults for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.vaults from anon;
grant select, insert, update, delete on public.vaults to authenticated;

-- حذف الحساب من داخل التطبيق (شرط Apple وGoogle): يحذف المستخدم وصفّه نهائياً
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from public.vaults where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
