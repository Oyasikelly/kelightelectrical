-- ════════════════════════════════════════════════════════════════════════════
-- Phase 3 — SIWES applications/certificates and public testimonials.
-- Run after 0002_ledger.sql. Safe to re-run.
-- (siwes_students, certificates and verify_certificate() were created in 0001.)
-- ════════════════════════════════════════════════════════════════════════════

-- Extra application fields.
alter table public.siwes_students
  add column if not exists gender     text,
  add column if not exists department text,
  add column if not exists duration   text;   -- e.g. "6 months", as the student states it

-- Tighten the public application rule: only fresh, pending rows with sensible lengths.
drop policy if exists "public apply" on public.siwes_students;
create policy "public apply" on public.siwes_students
  for insert to anon, authenticated
  with check (
    status = 'pending' and admin_notes is null
    and length(full_name) between 3 and 120
    and length(phone) between 7 and 20
    and length(institution) between 2 and 200
    and length(course) between 2 and 200
    and coalesce(length(message), 0) <= 2000
  );

-- ─── Customer testimonials ──────────────────────────────────────────────────
create table if not exists public.testimonials_public (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  role        text,                 -- e.g. "Homeowner, Effurun"
  service     text,                 -- e.g. "Solar installation"
  rating      int  not null check (rating between 1 and 5),
  message     text not null,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  approved_at timestamptz
);
alter table public.testimonials_public enable row level security;

drop policy if exists "admin all" on public.testimonials_public;
create policy "admin all" on public.testimonials_public
  for all using (public.is_admin()) with check (public.is_admin());

-- Anyone may submit one; it waits for approval.
drop policy if exists "public submit" on public.testimonials_public;
create policy "public submit" on public.testimonials_public
  for insert to anon, authenticated
  with check (
    status = 'pending' and approved_at is null
    and length(name) between 2 and 80
    and length(message) between 10 and 1000
    and coalesce(length(role), 0) <= 80
    and coalesce(length(service), 0) <= 80
  );

-- Anyone may read the approved ones (shown on the website).
drop policy if exists "public read approved" on public.testimonials_public;
create policy "public read approved" on public.testimonials_public
  for select to anon, authenticated
  using (status = 'approved');
