begin;
alter table public.settings drop constraint if exists settings_sms_channel_check;
alter table public.settings add constraint settings_sms_channel_check check (sms_channel in ('telnyx','phone','manual'));
update public.settings s set sms_channel = 'manual' from public.shop_profiles p where s.shop_id = p.id and lower(trim(p.shop_name)) = 'alpha international auto center';
commit;
