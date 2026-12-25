-- ════════════════════════════════════════════════════════════════════════════
-- KELIGHTELECTRICAL ENTERPRISE — accounting schema
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- Safe to re-run: every object is created only if missing.
--
-- Mirrors the paper books:
--   jobs + invoice_items  = Job Book page + Invoice
--   payments              = Money in  (receipts KEE/R/YYYY/NNN, and refunds)
--   expenses              = Money out (materials, labour, transport, welfare…)
--   drawings              = money taken for personal use (NOT an expense)
--   transfers             = moving money between your own accounts (POS withdrawals)
--   pass_through          = "money that is not mine" (back pages of the job book)
--   siwes_students / certificates = Industrial Training
-- ════════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── Admin ──────────────────────────────────────────────────────────────────
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

drop policy if exists "admins read self" on public.admins;
create policy "admins read self" on public.admins
  for select using (user_id = auth.uid());

-- ─── Business details (single row) ─────────────────────────────────────────
create table if not exists public.business_settings (
  id             int primary key default 1 check (id = 1),
  business_name  text not null default '',
  tagline        text not null default '',
  street_address text not null default '',
  city_state     text not null default '',
  phone          text not null default '',
  email          text not null default '',
  cac_number     text not null default '',
  tax_id         text not null default '',
  bank_name      text not null default '',
  account_name   text not null default '',
  account_number text not null default '',
  payment_terms  text not null default '',
  invoice_note   text not null default '',
  updated_at     timestamptz not null default now()
);
insert into public.business_settings (id) values (1) on conflict do nothing;

-- ─── Lookup lists (the "Lists" tab) ────────────────────────────────────────
create table if not exists public.accounts (
  id          serial primary key,
  name        text not null unique,
  kind        text not null default 'bank' check (kind in ('bank', 'mobile', 'cash', 'other')),
  is_business boolean not null default false,
  active      boolean not null default true,
  sort        int not null default 0
);

create table if not exists public.expense_categories (
  id         serial primary key,
  name       text not null unique,
  -- groups drive the Job Summary lines
  group_name text not null default 'other'
             check (group_name in ('materials', 'labour', 'transport', 'welfare', 'overhead', 'other')),
  active     boolean not null default true,
  sort       int not null default 0
);

insert into public.accounts (name, kind, is_business, sort) values
  ('Business account',   'bank',   true,  1),
  ('GTBank (personal)',  'bank',   false, 2),
  ('OPay (personal)',    'mobile', false, 3),
  ('PalmPay (personal)', 'mobile', false, 4),
  ('Cash',               'cash',   false, 5),
  ('Other',              'other',  false, 6)
on conflict (name) do nothing;

insert into public.expense_categories (name, group_name, sort) values
  ('Materials - cable & wire',            'materials', 1),
  ('Materials - fittings & accessories',  'materials', 2),
  ('Materials - breakers & panels',       'materials', 3),
  ('Materials - conduit & trunking',      'materials', 4),
  ('Materials - other',                   'materials', 5),
  ('Labour - apprentice',                 'labour',    6),
  ('Labour - hired hands',                'labour',    7),
  ('Transport & fuel',                    'transport', 8),
  ('Staff welfare & site refreshments',   'welfare',   9),
  ('Equipment hire',                      'other',     10),
  ('Tools & equipment',                   'overhead',  11),
  ('Vehicle repairs',                     'overhead',  12),
  ('Rent - workshop/shop',                'overhead',  13),
  ('Phone, data & airtime',               'overhead',  14),
  ('Bank charges',                        'overhead',  15),
  ('CAC & regulatory fees',               'overhead',  16),
  ('Professional fees',                   'overhead',  17),
  ('Marketing & printing',                'overhead',  18),
  ('Insurance',                           'overhead',  19),
  ('Safety gear',                         'overhead',  20),
  ('Repairs & maintenance - equipment',   'overhead',  21),
  ('Petty cash - consumables & sundries', 'overhead',  22),
  ('Other business expense',              'other',     23)
on conflict (name) do nothing;

-- ─── Jobs (Job Book page + invoice header) ─────────────────────────────────
create table if not exists public.jobs (
  id                 uuid primary key default gen_random_uuid(),
  job_no             text not null unique,           -- KEE/2026/006 (also the invoice number)
  job_year           int  not null,
  job_seq            int  not null,
  customer_name      text not null,
  customer_phone     text,
  customer_email     text,
  customer_address   text,
  site_address       text,
  customer_reference text,
  work_description   text,
  quoted_on          date,
  agreed_price       numeric(14, 2),
  started_on         date,
  finished_on        date,
  status             text not null default 'quoted'
                     check (status in ('quoted', 'in_progress', 'completed', 'cancelled')),
  invoice_date       date,
  payment_due        date,
  service_charge     numeric(14, 2) not null default 0,
  discount           numeric(14, 2) not null default 0,
  expected_wht       numeric(14, 2) not null default 0,  -- "Less withholding tax" line on the invoice
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (job_year, job_seq)
);

create table if not exists public.invoice_items (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs (id) on delete cascade,
  position    int  not null default 0,
  description text not null,
  quantity    numeric(14, 3) not null default 1 check (quantity > 0),
  rate        numeric(14, 2) not null default 0 check (rate >= 0)
);
create index if not exists invoice_items_job_idx on public.invoice_items (job_id);

-- ─── Money in ───────────────────────────────────────────────────────────────
create table if not exists public.payments (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null default 'payment' check (kind in ('payment', 'refund')),
  receipt_no     text unique,                        -- KEE/R/2026/001 (payments only)
  receipt_year   int,
  receipt_seq    int,
  job_id         uuid references public.jobs (id) on delete set null,
  paid_on        date not null,
  payer_name     text,
  description    text,
  gross_amount   numeric(14, 2) not null check (gross_amount > 0),
  wht_amount     numeric(14, 2) not null default 0 check (wht_amount >= 0),
  account_id     int references public.accounts (id),  -- "Paid into" (null = not recorded)
  method         text,                                  -- Bank transfer / Cash / POS / Cheque / Other
  receipt_issued boolean not null default true,
  notes          text,
  voided         boolean not null default false,       -- receipts are never deleted, only voided
  void_reason    text,
  created_at     timestamptz not null default now(),
  unique (receipt_year, receipt_seq)
);
create index if not exists payments_job_idx  on public.payments (job_id);
create index if not exists payments_date_idx on public.payments (paid_on);

-- ─── Money out ──────────────────────────────────────────────────────────────
create table if not exists public.expenses (
  id             uuid primary key default gen_random_uuid(),
  spent_on       date not null,
  payee          text,
  description    text not null,
  category_id    int not null references public.expense_categories (id),
  job_id         uuid references public.jobs (id) on delete set null,
  amount         numeric(14, 2) not null check (amount > 0),
  business_share numeric(5, 2) not null default 100 check (business_share > 0 and business_share <= 100), -- "HALF BIZ" = 50
  account_id     int references public.accounts (id),  -- "Paid from" (null = not recorded)
  method         text,
  receipt_status text not null default 'no' check (receipt_status in ('yes', 'no', 'partial')),
  receipt_path   text,                                  -- photo in storage, later
  notes          text,
  created_at     timestamptz not null default now()
);
create index if not exists expenses_job_idx  on public.expenses (job_id);
create index if not exists expenses_date_idx on public.expenses (spent_on);

create table if not exists public.drawings (
  id         uuid primary key default gen_random_uuid(),
  taken_on   date not null,
  amount     numeric(14, 2) not null check (amount > 0),
  account_id int references public.accounts (id),
  purpose    text,
  notes      text,
  created_at timestamptz not null default now()
);

create table if not exists public.transfers (
  id              uuid primary key default gen_random_uuid(),
  moved_on        date not null,
  from_account_id int not null references public.accounts (id),
  to_account_id   int not null references public.accounts (id),
  amount          numeric(14, 2) not null check (amount > 0),
  description     text,              -- e.g. "POS withdrawal, Edega"
  created_at      timestamptz not null default now(),
  check (from_account_id <> to_account_id)
);

create table if not exists public.pass_through (
  id          uuid primary key default gen_random_uuid(),
  occurred_on date not null,
  direction   text not null check (direction in ('in', 'out')),
  amount      numeric(14, 2) not null check (amount > 0),
  party       text not null,         -- who it belongs to / who it came from
  matter      text not null,         -- groups the two halves: "Uche group money", "Loan - Bro Roland"
  account_id  int references public.accounts (id),
  description text,
  cleared     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ─── SIWES / Industrial Training ───────────────────────────────────────────
create table if not exists public.siwes_students (
  id           uuid primary key default gen_random_uuid(),
  full_name    text not null,
  email        text,
  phone        text not null,
  institution  text not null,
  course       text not null,
  level        text,
  matric_no    text,
  start_date   date,
  end_date     date,
  address      text,
  message      text,
  status       text not null default 'pending'
               check (status in ('pending', 'accepted', 'rejected', 'completed')),
  admin_notes  text,
  created_at   timestamptz not null default now()
);

create table if not exists public.certificates (
  id                uuid primary key default gen_random_uuid(),
  certificate_no    text not null unique,            -- KEE/IT/2027/001
  cert_year         int not null,
  cert_seq          int not null,
  verification_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 10)),
  student_id        uuid not null references public.siwes_students (id) on delete restrict,
  issued_on         date not null default current_date,
  start_date        date not null,
  end_date          date not null,
  remarks           text,
  revoked           boolean not null default false,
  created_at        timestamptz not null default now(),
  unique (cert_year, cert_seq)
);

-- ─── Automatic, unbroken numbering ─────────────────────────────────────────
create or replace function public.assign_job_no() returns trigger
language plpgsql as $$
begin
  if new.job_no is null or new.job_no = '' then
    new.job_year := coalesce(new.job_year, extract(year from coalesce(new.quoted_on, current_date))::int);
    perform pg_advisory_xact_lock(hashtext('jobs'), new.job_year);
    select coalesce(max(job_seq), 0) + 1 into new.job_seq from public.jobs where job_year = new.job_year;
    new.job_no := format('KEE/%s/%s', new.job_year, lpad(new.job_seq::text, 3, '0'));
  end if;
  return new;
end $$;
drop trigger if exists jobs_assign_no on public.jobs;
create trigger jobs_assign_no before insert on public.jobs
  for each row execute function public.assign_job_no();

create or replace function public.assign_receipt_no() returns trigger
language plpgsql as $$
begin
  if new.kind = 'payment' and new.receipt_no is null then
    new.receipt_year := extract(year from new.paid_on)::int;
    perform pg_advisory_xact_lock(hashtext('receipts'), new.receipt_year);
    select coalesce(max(receipt_seq), 0) + 1 into new.receipt_seq
      from public.payments where receipt_year = new.receipt_year;
    new.receipt_no := format('KEE/R/%s/%s', new.receipt_year, lpad(new.receipt_seq::text, 3, '0'));
  end if;
  return new;
end $$;
drop trigger if exists payments_assign_no on public.payments;
create trigger payments_assign_no before insert on public.payments
  for each row execute function public.assign_receipt_no();

create or replace function public.block_receipt_delete() returns trigger
language plpgsql as $$
begin
  if old.receipt_no is not null then
    raise exception 'Receipt % cannot be deleted. Void it instead, so the number sequence stays unbroken.', old.receipt_no;
  end if;
  return old;
end $$;
drop trigger if exists payments_block_delete on public.payments;
create trigger payments_block_delete before delete on public.payments
  for each row execute function public.block_receipt_delete();

create or replace function public.assign_certificate_no() returns trigger
language plpgsql as $$
begin
  if new.certificate_no is null or new.certificate_no = '' then
    new.cert_year := extract(year from new.issued_on)::int;
    perform pg_advisory_xact_lock(hashtext('certificates'), new.cert_year);
    select coalesce(max(cert_seq), 0) + 1 into new.cert_seq
      from public.certificates where cert_year = new.cert_year;
    new.certificate_no := format('KEE/IT/%s/%s', new.cert_year, lpad(new.cert_seq::text, 3, '0'));
  end if;
  return new;
end $$;
drop trigger if exists certificates_assign_no on public.certificates;
create trigger certificates_assign_no before insert on public.certificates
  for each row execute function public.assign_certificate_no();

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists jobs_touch on public.jobs;
create trigger jobs_touch before update on public.jobs
  for each row execute function public.touch_updated_at();

-- ─── Job summary (the bottom of each Job Book page) ────────────────────────
create or replace view public.job_summary with (security_invoker = on) as
select
  j.id as job_id,
  coalesce(inv.subtotal, 0)                                              as invoice_subtotal,
  coalesce(inv.subtotal, 0) + j.service_charge - j.discount              as invoice_total,
  coalesce(p.received, 0)                                                as received,
  coalesce(p.refunded, 0)                                                as refunded,
  coalesce(p.wht, 0)                                                     as wht_deducted,
  coalesce(e.materials, 0)                                               as materials,
  coalesce(e.labour, 0)                                                  as labour,
  coalesce(e.transport, 0)                                               as transport,
  coalesce(e.welfare, 0)                                                 as welfare,
  coalesce(e.other, 0)                                                   as other_costs,
  coalesce(e.total, 0)                                                   as total_costs,
  coalesce(p.received, 0) - coalesce(p.refunded, 0) - coalesce(e.total, 0) as profit
from public.jobs j
left join lateral (
  select sum(quantity * rate) as subtotal from public.invoice_items where job_id = j.id
) inv on true
left join lateral (
  select
    sum(gross_amount) filter (where kind = 'payment') as received,
    sum(gross_amount) filter (where kind = 'refund')  as refunded,
    sum(wht_amount)   filter (where kind = 'payment') as wht
  from public.payments where job_id = j.id and not voided
) p on true
left join lateral (
  select
    sum(x.amount * x.business_share / 100) filter (where c.group_name = 'materials')                    as materials,
    sum(x.amount * x.business_share / 100) filter (where c.group_name = 'labour')                       as labour,
    sum(x.amount * x.business_share / 100) filter (where c.group_name = 'transport')                    as transport,
    sum(x.amount * x.business_share / 100) filter (where c.group_name = 'welfare')                      as welfare,
    sum(x.amount * x.business_share / 100) filter (where c.group_name in ('overhead', 'other'))         as other,
    sum(x.amount * x.business_share / 100)                                                              as total
  from public.expenses x join public.expense_categories c on c.id = x.category_id
  where x.job_id = j.id
) e on true;

-- ─── Row level security: everything is admin-only ──────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'business_settings', 'accounts', 'expense_categories', 'jobs', 'invoice_items',
    'payments', 'expenses', 'drawings', 'transfers', 'pass_through',
    'siwes_students', 'certificates'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format(
      'create policy "admin all" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- The public may submit a SIWES application, but never read the list.
drop policy if exists "public apply" on public.siwes_students;
create policy "public apply" on public.siwes_students
  for insert to anon, authenticated
  with check (status = 'pending' and admin_notes is null);

-- Public certificate check: returns only what is printed on the certificate.
create or replace function public.verify_certificate(code text)
returns table (
  certificate_no text, full_name text, institution text, course text,
  start_date date, end_date date, issued_on date, revoked boolean
)
language sql stable security definer set search_path = public
as $$
  select c.certificate_no, s.full_name, s.institution, s.course,
         c.start_date, c.end_date, c.issued_on, c.revoked
  from public.certificates c join public.siwes_students s on s.id = c.student_id
  where upper(c.verification_code) = upper(trim(code))
     or upper(c.certificate_no)   = upper(trim(code))
  limit 1
$$;
grant execute on function public.verify_certificate(text) to anon, authenticated;
