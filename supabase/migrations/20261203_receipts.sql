-- Receipts / daily expense tracking
-- Follows the existing RLS pattern: membership via organization_members,
-- suspension via is_org_suspended(org_id), policy names "<table>_<verb>" and
-- "block_<verb>_when_suspended".

create table if not exists public.receipts (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations(id) on delete cascade,
  receipt_date  date not null default current_date,
  vendor_name   text,
  category      text,
  description   text,
  total         numeric(12,2) not null default 0,
  tax           numeric(12,2) not null default 0,   -- GST portion included in total
  payment_method text,                              -- Cash/Cheque/EFT/Credit Card/Debit
  notes         text,
  image_path    text,                               -- path in the 'receipts' storage bucket
  created_by    uuid default auth.uid() references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists receipts_org_date_idx
  on public.receipts (org_id, receipt_date desc);

alter table public.receipts enable row level security;

-- Membership policies
create policy receipts_select on public.receipts for select
  using (org_id in (select org_id from public.organization_members where user_id = auth.uid()));

create policy receipts_insert on public.receipts for insert
  with check (org_id in (select org_id from public.organization_members where user_id = auth.uid()));

create policy receipts_update on public.receipts for update
  using (org_id in (select org_id from public.organization_members where user_id = auth.uid()))
  with check (org_id in (select org_id from public.organization_members where user_id = auth.uid()));

create policy receipts_delete on public.receipts for delete
  using (org_id in (select org_id from public.organization_members where user_id = auth.uid()));

-- Suspension blocks
create policy block_insert_when_suspended on public.receipts as restrictive for insert
  with check (not public.is_org_suspended(org_id));

create policy block_update_when_suspended on public.receipts as restrictive for update
  using (not public.is_org_suspended(org_id));

create policy block_delete_when_suspended on public.receipts as restrictive for delete
  using (not public.is_org_suspended(org_id));

-- Private storage bucket for receipt photos. Files live at <org_id>/<file>.
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

create policy receipts_files_select on storage.objects for select
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1]::uuid in
        (select org_id from public.organization_members where user_id = auth.uid())
  );

create policy receipts_files_insert on storage.objects for insert
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1]::uuid in
        (select org_id from public.organization_members where user_id = auth.uid())
  );

create policy receipts_files_delete on storage.objects for delete
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1]::uuid in
        (select org_id from public.organization_members where user_id = auth.uid())
  );
