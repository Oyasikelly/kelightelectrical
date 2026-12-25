-- ════════════════════════════════════════════════════════════════════════════
-- Phase 2 — ledger, opening balances. Run after 0001_accounting.sql.
-- Safe to re-run.
-- ════════════════════════════════════════════════════════════════════════════

-- Opening balance per account, so the ledger can be checked against the real
-- bank / wallet balance each month ("Once a month, one extra check").
alter table public.accounts
  add column if not exists opening_balance numeric(14, 2) not null default 0,
  add column if not exists opening_date    date;

-- Link a POS charge (expense) to the withdrawal that caused it.
alter table public.expenses
  add column if not exists transfer_id uuid references public.transfers (id) on delete cascade;

-- Every movement of money, one row each, signed (+ in, − out) for the account it touched.
--   payments      : net cash received (gross − WHT); refunds are out
--   expenses      : the full amount left the account (business share only affects profit)
--   drawings      : out
--   transfers     : out of one account, into another (two rows)
--   pass_through  : in / out, never income or expense
create or replace view public.ledger_entries with (security_invoker = on) as
select 'payment'::text as source, p.id, p.paid_on as entry_date, p.account_id,
       case when p.kind = 'payment' then p.gross_amount - p.wht_amount else -p.gross_amount end as amount,
       case when p.kind = 'payment' then coalesce(p.description, 'Payment') else 'Refund: ' || coalesce(p.description, '') end as description,
       p.payer_name as party, p.job_id, j.job_no, p.receipt_no as reference,
       case when p.kind = 'payment' then 'Income' else 'Refund' end as category,
       p.method, p.created_at
from public.payments p left join public.jobs j on j.id = p.job_id
where not p.voided
union all
select 'expense', e.id, e.spent_on, e.account_id, -e.amount, e.description, e.payee, e.job_id, j.job_no,
       case e.receipt_status when 'yes' then 'rcpt' when 'partial' then 'part rcpt' else 'NO RCPT' end,
       c.name, e.method, e.created_at
from public.expenses e
join public.expense_categories c on c.id = e.category_id
left join public.jobs j on j.id = e.job_id
union all
select 'drawing', d.id, d.taken_on, d.account_id, -d.amount, coalesce(d.purpose, 'Drawings'), null, null, null, null,
       'Drawings (personal)', null, d.created_at
from public.drawings d
union all
select 'transfer', t.id, t.moved_on, t.from_account_id, -t.amount,
       coalesce(t.description, 'Transfer') || ' → ' || a.name, null, null, null, null, 'Transfer out', null, t.created_at
from public.transfers t join public.accounts a on a.id = t.to_account_id
union all
select 'transfer', t.id, t.moved_on, t.to_account_id, t.amount,
       coalesce(t.description, 'Transfer') || ' ← ' || a.name, null, null, null, null, 'Transfer in', null, t.created_at
from public.transfers t join public.accounts a on a.id = t.from_account_id
union all
select 'pass_through', x.id, x.occurred_on, x.account_id,
       case when x.direction = 'in' then x.amount else -x.amount end,
       x.matter || coalesce(': ' || x.description, ''), x.party, null, null,
       case when x.cleared then 'CLEARED' else null end,
       'Not mine', null, x.created_at
from public.pass_through x;
