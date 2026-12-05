-- Staff explicitly start approved work. A row lock makes simultaneous requests return the same order.
create or replace function public.start_estimate_job(p_shop uuid, p_document uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  estimate public.documents%rowtype;
  job uuid;
begin
  select * into strict estimate from public.documents
    where shop_id = p_shop and id = p_document for update;
  if estimate.job_id is not null then return estimate.job_id; end if;
  if estimate.type is distinct from 'Estimate' or estimate.status is distinct from 'Approved' then
    raise exception 'An approved estimate is required' using errcode = '22023';
  end if;
  insert into public.jobs(shop_id, customer_id, customer_name, concern, status,
      vehicle_year, vehicle_make, vehicle_model, vehicle_vin, vehicle_plate, vehicle_mileage, parts, labors)
    values(p_shop, estimate.customer_id, estimate.customer_name, 'Approved estimate ' || estimate.doc_number, 'Approved',
      estimate.vehicle_year, estimate.vehicle_make, estimate.vehicle_model, estimate.vehicle_vin,
      estimate.vehicle_plate, estimate.vehicle_mileage, estimate.parts, estimate.labors)
    returning id into job;
  update public.documents set job_id = job, updated_at = now()
    where id = p_document and shop_id = p_shop;
  return job;
end $$;
revoke all on function public.start_estimate_job(uuid,uuid) from public, anon, authenticated;
grant execute on function public.start_estimate_job(uuid,uuid) to service_role;
