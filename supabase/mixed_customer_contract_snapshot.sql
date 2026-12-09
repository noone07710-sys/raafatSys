-- Preserve historical mixed-category contract details without changing legacy keys or booking guards.
create or replace function raafat_internal.snapshot_mixed_customer_contract()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare n integer; names text; dims text; specs text; total_area numeric; roof_area numeric;
begin
  if new.campaign_id is null then return new; end if;
  with boards as (
    select p.code, p.name, p.pricing_mode, p.width_m, p.height_m, p.specifications,
      case when p.pricing_mode='sqm_month' then coalesce(nullif(r.area_m2,0),r.width_m*r.height_m,0)
      else coalesce(p.area_m2,p.width_m*p.height_m,0) end as area
    from public.campaign_sites cs
    join public.ad_sites s on s.id=cs.site_id
    join public.packages p on p.id=s.package_id
    left join public.properties r on r.id=s.rooftop_property_id
    where cs.campaign_id=new.campaign_id
  ), groups as (
    select code,name,pricing_mode,width_m,height_m,specifications,count(*) as qty,sum(area) as area
    from boards group by code,name,pricing_mode,width_m,height_m,specifications
  )
  select count(*)::integer,
    string_agg(code,' + ' order by code),
    string_agg(code || ': ' || case when pricing_mode='sqm_month' then area::text || ' م²' else coalesce(width_m::text || ' × ' || height_m::text || ' م','غير مسجل') end || ' (' || qty::text || ' قطعة)', '؛ ' order by code),
    string_agg(code || ': ' || coalesce(nullif(specifications,''),'') || case when pricing_mode='sqm_month' then ' — تسعير مساحة' else ' — ' || case when new.ad_faces=1 then 'وجه واحد' else 'وجهان' end end, E'\n' order by code),
    sum(area),sum(area) filter(where pricing_mode='sqm_month')
  into n,names,dims,specs,total_area,roof_area from groups;
  if n>1 then
    new.package_name_snapshot:=names;
    new.package_dimensions_snapshot:=dims;
    new.package_specifications_snapshot:=specs;
    new.package_area_snapshot:=nullif(total_area,0);
    new.rented_area_m2:=nullif(roof_area,0);
  end if;
  return new;
end;
$$;
revoke all on function raafat_internal.snapshot_mixed_customer_contract() from public, anon, authenticated;
drop trigger if exists raafat_zzz_mixed_contract_snapshot on public.customer_contracts;
create trigger raafat_zzz_mixed_contract_snapshot before insert on public.customer_contracts
for each row execute function raafat_internal.snapshot_mixed_customer_contract();
