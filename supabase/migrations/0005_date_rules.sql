-- ════════════════════════════════════════════════════════════════════════════
-- Date rules enforced by the database itself. Run after 0004. Safe to re-run.
-- The app already checks these, but the database is the last line of defence
-- (the public SIWES form writes straight to the database).
--
-- "not valid" = applies to every new or edited row, without failing on rows
-- that already exist (e.g. certificate KEE/IT/2026/001 — revoke and reissue it).
-- ════════════════════════════════════════════════════════════════════════════

-- Certificates: training ends after it starts, and the certificate is issued
-- only once the training has ended (it says "has successfully completed").
alter table public.certificates drop constraint if exists certificate_dates_in_order;
alter table public.certificates add constraint certificate_dates_in_order
  check (end_date >= start_date and issued_on >= end_date) not valid;

-- New certificates can never be dated in the future.
create or replace function public.certificate_not_future() returns trigger
language plpgsql as $$
begin
  if new.issued_on > (now() at time zone 'Africa/Lagos')::date
     or new.end_date > (now() at time zone 'Africa/Lagos')::date then
    raise exception 'A certificate can only be issued after the training has ended, and not with a future date.';
  end if;
  return new;
end $$;
drop trigger if exists certificates_not_future on public.certificates;
create trigger certificates_not_future before insert on public.certificates
  for each row execute function public.certificate_not_future();

-- Students: placement ends after it starts.
alter table public.siwes_students drop constraint if exists siwes_dates_in_order;
alter table public.siwes_students add constraint siwes_dates_in_order
  check (end_date is null or start_date is null or end_date >= start_date) not valid;

-- Jobs: quoted → started → finished, and payment due on/after the invoice date.
alter table public.jobs drop constraint if exists job_dates_in_order;
alter table public.jobs add constraint job_dates_in_order
  check (
    (started_on  is null or quoted_on  is null or started_on  >= quoted_on) and
    (finished_on is null or started_on is null or finished_on >= started_on) and
    (payment_due is null or invoice_date is null or payment_due >= invoice_date)
  ) not valid;
