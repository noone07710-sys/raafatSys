-- Retain exact entered package tariff and currency alongside legacy USD reference.
alter table public.package_rates
 add column if not exists input_amount numeric(16,2),
 add column if not exists input_currency text;
alter table public.package_rates drop constraint if exists package_rates_input_pair_check;
alter table public.package_rates add constraint package_rates_input_pair_check
 check ((input_amount is null and input_currency is null) or
 (input_amount is not null and input_currency in ('IQD','USD') and input_amount>=0
 and (input_currency<>'IQD' or input_amount=trunc(input_amount))));
update public.package_rates r
 set input_amount=p.price,input_currency=p.currency
 from public.packages p cross join public.settings s
 where r.package_id=p.id and r.months=p.default_months and s.id=1
 and r.input_amount is null and p.currency='IQD' and p.price=trunc(p.price)
 and s.usd_iqd>0 and round(p.price/s.usd_iqd,2)=r.usd_price;
