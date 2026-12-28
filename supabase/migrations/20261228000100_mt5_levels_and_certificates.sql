alter table public.mt5_deals add column if not exists sl numeric not null default 0;
alter table public.mt5_deals add column if not exists tp numeric not null default 0;
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']::text[] where id='trade-screenshots';
