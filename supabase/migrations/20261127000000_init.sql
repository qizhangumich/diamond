-- =====================================================================
-- GCC Lab-Grown Diamonds — database schema (Supabase / PostgreSQL)
--
-- Security model
--   * Every table has Row Level Security enabled. Anonymous visitors have NO
--     table access at all.
--   * Visitors read only two views — public_diamonds and public_price_list —
--     which expose selling prices and never supplier prices.
--   * Visitors write only through submit_inquiry(), which validates input and
--     encrypts personal data (name, WhatsApp, email, message) with a key kept in
--     Supabase Vault.
--   * Admins (rows in admin_users) manage everything through RLS policies and
--     SECURITY DEFINER functions that check is_admin().
--   * The markup factor lives only in pricing_settings (set via the private seed,
--     never committed). Selling prices are computed by trigger from the ORIGINAL
--     supplier price, so the markup is applied exactly once.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function private.assert_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Confidential pricing settings (single row)
-- ---------------------------------------------------------------------
create table public.pricing_settings (
  id smallint primary key default 1 check (id = 1),
  markup_factor numeric(6, 4) not null check (markup_factor >= 1 and markup_factor <= 5),
  updated_at timestamptz not null default now()
);
alter table public.pricing_settings enable row level security;
revoke all on public.pricing_settings from anon;
create policy "admins read pricing settings" on public.pricing_settings
  for select to authenticated using ((select public.is_admin()));

create or replace function private.markup_factor() returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare f numeric;
begin
  select markup_factor into f from public.pricing_settings where id = 1;
  if f is null then
    raise exception 'pricing_settings.markup_factor is not configured (run the private seed)';
  end if;
  return f;
end $$;

create or replace function private.set_selling_price() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Always derived from the original supplier price → markup applied exactly once.
  new.selling_price := round(new.supplier_price * private.markup_factor(), 2);
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.availability as enum ('available', 'reserved', 'sold', 'on_request');
create type public.price_unit as enum ('per_carat', 'per_piece', 'per_carat_surcharge');

-- ---------------------------------------------------------------------
-- Imports log
-- ---------------------------------------------------------------------
create table public.price_imports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('price_list', 'inventory')),
  filename text,
  row_count int not null default 0,
  summary jsonb not null default '{}',
  imported_by uuid references auth.users (id),
  imported_at timestamptz not null default now()
);
alter table public.price_imports enable row level security;
revoke all on public.price_imports from anon;
create policy "admins read imports" on public.price_imports
  for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Individually certified diamonds
-- ---------------------------------------------------------------------
create table public.diamonds (
  id uuid primary key default gen_random_uuid(),
  certificate_number text not null unique,
  slug text not null unique,
  source_index int,
  production_method text not null default '',
  certificate_type text not null default '',
  lab text not null default '',
  lab_branch text,
  carat numeric(7, 3) not null check (carat > 0),
  measurements text,
  shape text not null default '',
  color text,
  clarity text,
  cut text,
  proportions text,
  finish text,
  polish text,
  symmetry text,
  availability public.availability not null default 'on_request',
  image_url text,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.diamonds enable row level security;
revoke all on public.diamonds from anon;
create policy "admins manage diamonds" on public.diamonds
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Confidential supplier quotation for an individual stone (optional).
create table public.diamond_prices (
  diamond_id uuid primary key references public.diamonds (id) on delete cascade,
  supplier_price numeric(14, 2) not null check (supplier_price >= 0),
  currency char(3) not null default 'CNY',
  unit public.price_unit not null,
  selling_price numeric(14, 2) not null default 0,
  quote_reference text,
  updated_at timestamptz not null default now()
);
alter table public.diamond_prices enable row level security;
revoke all on public.diamond_prices from anon;
create policy "admins manage diamond prices" on public.diamond_prices
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger diamond_prices_selling before insert or update on public.diamond_prices
  for each row execute function private.set_selling_price();

-- ---------------------------------------------------------------------
-- Standard price list (melee / calibrated fancy shapes)
-- ---------------------------------------------------------------------
create table public.price_list_items (
  id uuid primary key default gen_random_uuid(),
  item_key text not null unique,
  section text not null check (section in ('round', 'cvd_fancy', 'hpht_fancy', 'special', 'option')),
  method text not null default '',
  shape text not null default '',
  size_type text not null default 'dimensions' check (size_type in ('diameter', 'dimensions', 'length')),
  size_mm text not null default '',
  weight_label text not null default '',
  weight_min_ct numeric(8, 4),
  weight_max_ct numeric(8, 4),
  grade text not null default '',
  unit public.price_unit not null,
  currency char(3) not null,
  supplier_price numeric(14, 2) not null check (supplier_price >= 0),
  selling_price numeric(14, 2) not null default 0,
  sort_order int not null default 0,
  active boolean not null default true,
  import_id uuid references public.price_imports (id),
  updated_at timestamptz not null default now()
);
alter table public.price_list_items enable row level security;
revoke all on public.price_list_items from anon;
create policy "admins manage price list" on public.price_list_items
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger price_list_selling before insert or update on public.price_list_items
  for each row execute function private.set_selling_price();

-- Re-derive every selling price if the markup setting is ever changed.
create or replace function private.reprice_all() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.price_list_items set supplier_price = supplier_price where true;
  update public.diamond_prices set supplier_price = supplier_price where true;
  return null;
end $$;
create trigger pricing_settings_reprice after insert or update on public.pricing_settings
  for each statement execute function private.reprice_all();

-- ---------------------------------------------------------------------
-- PUBLIC views — selling prices only. Owned by postgres, so they read the
-- base tables on behalf of visitors while exposing only these columns.
-- ---------------------------------------------------------------------
create view public.public_diamonds as
select
  d.slug, d.source_index, d.certificate_number, d.production_method, d.certificate_type,
  d.lab, d.lab_branch, d.carat, d.measurements, d.shape, d.color, d.clarity, d.cut,
  d.proportions, d.finish, d.polish, d.symmetry, d.availability, d.image_url, d.sort_order,
  p.selling_price, p.currency as price_currency, p.unit as price_unit
from public.diamonds d
left join public.diamond_prices p on p.diamond_id = d.id
where d.is_published;

create view public.public_price_list as
select
  item_key, section, method, shape, size_type, size_mm, weight_label, weight_min_ct,
  weight_max_ct, grade, unit, currency, selling_price, sort_order, updated_at
from public.price_list_items
where active;

revoke all on public.public_diamonds, public.public_price_list from anon, authenticated;
grant select on public.public_diamonds, public.public_price_list to anon, authenticated;

-- ---------------------------------------------------------------------
-- Customer data — encrypted at column level with a Vault-held key
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'inquiry_encryption_key') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'base64'),
      'inquiry_encryption_key',
      'Encrypts customer personal data in inquiries and orders'
    );
  end if;
end $$;

create or replace function private.pii_key() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'inquiry_encryption_key' limit 1;
$$;

create or replace function private.enc(v text) returns bytea
language sql stable security definer set search_path = '' as $$
  select case when v is null or v = '' then null else extensions.pgp_sym_encrypt(v, private.pii_key()) end;
$$;

create or replace function private.dec(v bytea) returns text
language sql stable security definer set search_path = '' as $$
  select case when v is null then null else extensions.pgp_sym_decrypt(v, private.pii_key()) end;
$$;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  type text not null check (type in ('product', 'large_stone', 'general', 'price_list')),
  locale text not null check (locale in ('en', 'ar')),
  product_ref text,
  country text,
  details jsonb not null default '{}',
  name_enc bytea not null,
  whatsapp_enc bytea not null,
  email_enc bytea,
  message_enc bytea,
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'won', 'lost', 'spam')),
  admin_notes text
);
alter table public.inquiries enable row level security;
revoke all on public.inquiries from anon, authenticated; -- access only via functions below

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  inquiry_id uuid references public.inquiries (id) on delete set null,
  diamond_id uuid references public.diamonds (id) on delete set null,
  description text,
  amount numeric(14, 2),
  currency char(3),
  status text not null default 'pending' check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')),
  customer_name_enc bytea,
  whatsapp_enc bytea,
  email_enc bytea,
  shipping_address_enc bytea,
  notes text
);
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;

-- Public entry point for the website forms.
create or replace function public.submit_inquiry(
  p_type text, p_locale text, p_product_ref text, p_name text, p_whatsapp text,
  p_email text, p_country text, p_message text, p_details jsonb
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  clean jsonb := '{}';
  k text;
  allowed text[] := array['carat', 'shape', 'color', 'clarity', 'certification', 'budget'];
begin
  if p_type not in ('product', 'large_stone', 'general', 'price_list') then raise exception 'invalid type'; end if;
  if p_locale not in ('en', 'ar') then raise exception 'invalid locale'; end if;
  if coalesce(length(trim(p_name)), 0) not between 1 and 120 then raise exception 'invalid name'; end if;
  if p_whatsapp !~ '^\+?[0-9]{7,15}$' then raise exception 'invalid phone'; end if;
  if p_email is not null and p_email <> '' and (length(p_email) > 200 or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'invalid email';
  end if;
  if length(coalesce(p_message, '')) > 2000 or length(coalesce(p_product_ref, '')) > 80 then raise exception 'too long'; end if;
  if p_country is not null and p_country !~ '^[A-Za-z]{2,5}$' then raise exception 'invalid country'; end if;

  -- Keep only whitelisted, short, non-personal specification fields.
  if jsonb_typeof(p_details) = 'object' then
    foreach k in array allowed loop
      if jsonb_typeof(p_details -> k) = 'string' and length(p_details ->> k) <= 100 then
        clean := clean || jsonb_build_object(k, p_details ->> k);
      end if;
    end loop;
  end if;

  -- Basic flood protection.
  if (select count(*) from public.inquiries where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too many requests, please try again shortly';
  end if;

  insert into public.inquiries (type, locale, product_ref, country, details, name_enc, whatsapp_enc, email_enc, message_enc)
  values (p_type, p_locale, nullif(trim(p_product_ref), ''), upper(p_country), clean,
          private.enc(trim(p_name)), private.enc(p_whatsapp), private.enc(nullif(trim(p_email), '')),
          private.enc(nullif(trim(p_message), '')));
end $$;
revoke all on function public.submit_inquiry(text, text, text, text, text, text, text, text, jsonb) from public;
grant execute on function public.submit_inquiry(text, text, text, text, text, text, text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Admin functions
-- ---------------------------------------------------------------------
create or replace function public.admin_list_inquiries(p_limit int default 300)
returns table (
  id uuid, created_at timestamptz, type text, locale text, product_ref text, country text,
  details jsonb, name text, whatsapp text, email text, message text, status text, admin_notes text
)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return query
    select i.id, i.created_at, i.type, i.locale, i.product_ref, i.country, i.details,
           private.dec(i.name_enc), private.dec(i.whatsapp_enc), private.dec(i.email_enc), private.dec(i.message_enc),
           i.status, i.admin_notes
    from public.inquiries i
    order by i.created_at desc
    limit least(greatest(p_limit, 1), 2000);
end $$;

create or replace function public.admin_update_inquiry(p_id uuid, p_status text, p_notes text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.inquiries set status = p_status, admin_notes = p_notes where id = p_id;
end $$;

create or replace function public.admin_list_orders()
returns table (
  id uuid, created_at timestamptz, inquiry_id uuid, diamond_id uuid, description text, amount numeric,
  currency char(3), status text, customer_name text, whatsapp text, email text, shipping_address text, notes text
)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return query
    select o.id, o.created_at, o.inquiry_id, o.diamond_id, o.description, o.amount, o.currency, o.status,
           private.dec(o.customer_name_enc), private.dec(o.whatsapp_enc), private.dec(o.email_enc),
           private.dec(o.shipping_address_enc), o.notes
    from public.orders o order by o.created_at desc;
end $$;

create or replace function public.admin_save_order(
  p_id uuid, p_inquiry_id uuid, p_description text, p_amount numeric, p_currency text, p_status text,
  p_customer_name text, p_whatsapp text, p_email text, p_shipping_address text, p_notes text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  perform private.assert_admin();
  if p_id is null then
    insert into public.orders (inquiry_id, description, amount, currency, status, customer_name_enc, whatsapp_enc,
                               email_enc, shipping_address_enc, notes)
    values (p_inquiry_id, p_description, p_amount, upper(p_currency), coalesce(p_status, 'pending'),
            private.enc(p_customer_name), private.enc(p_whatsapp), private.enc(p_email), private.enc(p_shipping_address), p_notes)
    returning id into new_id;
    return new_id;
  end if;
  update public.orders set
    description = p_description, amount = p_amount, currency = upper(p_currency), status = p_status,
    customer_name_enc = private.enc(p_customer_name), whatsapp_enc = private.enc(p_whatsapp),
    email_enc = private.enc(p_email), shipping_address_enc = private.enc(p_shipping_address),
    notes = p_notes, updated_at = now()
  where id = p_id;
  return p_id;
end $$;

-- Price list import. Rows are the canonical template (see README). With p_replace,
-- items missing from the file are deactivated (hidden), not deleted.
create or replace function public.admin_import_price_list(p_rows jsonb, p_filename text, p_replace boolean default true)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  imp uuid;
  r jsonb;
  n int := 0;
  deactivated int := 0;
begin
  perform private.assert_admin();
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'no rows'; end if;
  insert into public.price_imports (kind, filename, row_count, imported_by)
  values ('price_list', p_filename, jsonb_array_length(p_rows), (select auth.uid())) returning id into imp;

  for r in select * from jsonb_array_elements(p_rows) loop
    insert into public.price_list_items as t (
      item_key, section, method, shape, size_type, size_mm, weight_label, weight_min_ct, weight_max_ct,
      grade, unit, currency, supplier_price, sort_order, active, import_id
    ) values (
      r ->> 'itemKey', r ->> 'section', coalesce(r ->> 'method', ''), coalesce(r ->> 'shape', ''),
      coalesce(r ->> 'sizeType', 'dimensions'), coalesce(r ->> 'size', ''), coalesce(r ->> 'weightLabel', ''),
      (r ->> 'weightMin')::numeric, (r ->> 'weightMax')::numeric, coalesce(r ->> 'grade', ''),
      (r ->> 'unit')::public.price_unit, upper(r ->> 'currency'), (r ->> 'supplierPrice')::numeric,
      coalesce((r ->> 'sortOrder')::int, 0), true, imp
    )
    on conflict (item_key) do update set
      section = excluded.section, method = excluded.method, shape = excluded.shape, size_type = excluded.size_type,
      size_mm = excluded.size_mm, weight_label = excluded.weight_label, weight_min_ct = excluded.weight_min_ct,
      weight_max_ct = excluded.weight_max_ct, grade = excluded.grade, unit = excluded.unit,
      currency = excluded.currency, supplier_price = excluded.supplier_price, sort_order = excluded.sort_order,
      active = true, import_id = imp;
    n := n + 1;
  end loop;

  if p_replace then
    update public.price_list_items set active = false where import_id is distinct from imp and active;
    get diagnostics deactivated = row_count;
  end if;
  update public.price_imports set summary = jsonb_build_object('upserted', n, 'deactivated', deactivated) where id = imp;
  return jsonb_build_object('upserted', n, 'deactivated', deactivated);
end $$;

-- Inventory import: upsert stones by certificate number. A supplier price is stored
-- only when the row has one with a valid unit; otherwise the stone stays "Request a Quote".
create or replace function public.admin_import_diamonds(p_rows jsonb, p_filename text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb;
  did uuid;
  n int := 0;
  priced int := 0;
begin
  perform private.assert_admin();
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'no rows'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into public.diamonds as d (
      certificate_number, slug, source_index, production_method, certificate_type, lab, lab_branch, carat,
      measurements, shape, color, clarity, cut, proportions, finish, polish, symmetry, availability, image_url, sort_order
    ) values (
      r ->> 'certificateNumber', r ->> 'slug', (r ->> 'sourceIndex')::int, coalesce(r ->> 'productionMethod', ''),
      coalesce(r ->> 'certificateType', ''), coalesce(r ->> 'lab', ''), r ->> 'labBranch', (r ->> 'carat')::numeric,
      r ->> 'measurements', coalesce(r ->> 'shape', ''), r ->> 'color', r ->> 'clarity', r ->> 'cut',
      r ->> 'proportions', r ->> 'finish', r ->> 'polish', r ->> 'symmetry',
      coalesce((r ->> 'availability')::public.availability, 'on_request'), r ->> 'imageUrl',
      coalesce((r ->> 'sourceIndex')::int, 0)
    )
    on conflict (certificate_number) do update set
      slug = excluded.slug, source_index = excluded.source_index, production_method = excluded.production_method,
      certificate_type = excluded.certificate_type, lab = excluded.lab, lab_branch = excluded.lab_branch,
      carat = excluded.carat, measurements = excluded.measurements, shape = excluded.shape, color = excluded.color,
      clarity = excluded.clarity, cut = excluded.cut, proportions = excluded.proportions, finish = excluded.finish,
      polish = excluded.polish, symmetry = excluded.symmetry,
      availability = case when r ? 'availability' and r ->> 'availability' is not null then excluded.availability else d.availability end,
      image_url = coalesce(excluded.image_url, d.image_url), updated_at = now()
    returning id into did;
    n := n + 1;

    if (r ->> 'supplierPrice') is not null and (r ->> 'supplierUnit') is not null then
      insert into public.diamond_prices (diamond_id, supplier_price, currency, unit)
      values (did, (r ->> 'supplierPrice')::numeric, upper(coalesce(r ->> 'supplierCurrency', 'CNY')), (r ->> 'supplierUnit')::public.price_unit)
      on conflict (diamond_id) do update set supplier_price = excluded.supplier_price, currency = excluded.currency, unit = excluded.unit;
      priced := priced + 1;
    end if;
  end loop;
  insert into public.price_imports (kind, filename, row_count, imported_by, summary)
  values ('inventory', p_filename, n, (select auth.uid()), jsonb_build_object('upserted', n, 'priced', priced));
  return jsonb_build_object('upserted', n, 'priced', priced);
end $$;

revoke all on function public.admin_list_inquiries(int) from public, anon;
revoke all on function public.admin_update_inquiry(uuid, text, text) from public, anon;
revoke all on function public.admin_list_orders() from public, anon;
revoke all on function public.admin_save_order(uuid, uuid, text, numeric, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.admin_import_price_list(jsonb, text, boolean) from public, anon;
revoke all on function public.admin_import_diamonds(jsonb, text) from public, anon;
grant execute on function public.admin_list_inquiries(int) to authenticated;
grant execute on function public.admin_update_inquiry(uuid, text, text) to authenticated;
grant execute on function public.admin_list_orders() to authenticated;
grant execute on function public.admin_save_order(uuid, uuid, text, numeric, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.admin_import_price_list(jsonb, text, boolean) to authenticated;
grant execute on function public.admin_import_diamonds(jsonb, text) to authenticated;

-- Private helpers are never callable through the API.
revoke all on all functions in schema private from public, anon, authenticated;
