-- Preserve the source document in the same transaction that changes its type and number.
create table public.converted_estimates (
  document_id uuid primary key,
  shop_id uuid not null references public.shop_profiles(id) on delete cascade,
  estimate_number text not null,
  invoice_number text not null,
  estimate jsonb not null,
  converted_at timestamptz not null default now()
);
alter table public.converted_estimates enable row level security;
revoke all on public.converted_estimates from public, anon, authenticated;
grant select on public.converted_estimates to authenticated;
grant select, insert on public.converted_estimates to service_role;
create policy read_own_shop on public.converted_estimates for select to authenticated
  using (private.user_has_shop_access(shop_id));
create policy archive_conversion on public.converted_estimates for insert to service_role with check (true);
create function private.archive_converted_estimate() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.converted_estimates(document_id,shop_id,estimate_number,invoice_number,estimate)
    values(old.id,old.shop_id,old.doc_number,new.doc_number,to_jsonb(old));
  return new;
end $$;
create trigger archive_estimate_conversion after update of type on public.documents
  for each row when (old.type = 'Estimate' and new.type = 'Invoice')
  execute function private.archive_converted_estimate();
