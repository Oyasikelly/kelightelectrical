# Setting up the Books (admin accounting)

Do these once, in order, in the Supabase dashboard for this project.

## 1. Create the tables
SQL Editor → New query → paste all of `migrations/0001_accounting.sql` → **Run**.
Then do the same with `migrations/0002_ledger.sql` (ledger and opening balances),
then `migrations/0003_siwes_testimonials.sql` (SIWES applications and public testimonials).
then `migrations/0004_signature.sql` (your signature on certificates, invoices and receipts),
then `migrations/0005_date_rules.sql` (stops impossible dates, e.g. a certificate dated before the training ends).

Already ran the earlier ones? Just run the ones you haven't. All of them are safe to run again.

## 2. Create your admin login
Authentication → Users → **Add user** → *Create new user*. Enter your email and a strong password, and tick *Auto confirm user*.

Then, in the SQL Editor, make that user the admin (put your email in):

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'YOUR-EMAIL-HERE';
```

## 3. Stop strangers from signing up
Authentication → Sign In / Providers → Email → turn **off** "Allow new users to sign up".
Row Level Security already keeps everyone except the admin out of the books, but this closes the door completely.

## 4. Load the opening records (jobs KEE/2026/001–005)
SQL Editor → paste `private/opening_records.sql` → **Run**.
It fills in Business Details and the five jobs from the Job Book. Run it once only. A second run stops with a duplicate-number error, by design.

The `private/` folder is not committed to git because it contains customer names and phone numbers.

## 5. Sign in
Go to `/admin` on the website (e.g. https://kelightelectrical.vercel.app/admin).

## 6. Set opening balances (optional, for the ledger check)
Business details → Accounts: for each account, enter the real balance on a chosen date as the opening balance.
The Ledger then shows what each account should hold, so you can compare it with the bank each month.

## How numbering works
| Document | Format | When it is given |
|---|---|---|
| Job / invoice | `KEE/2026/006` | When you create a job |
| Receipt | `KEE/R/2026/012` | When you record a customer payment |
| SIWES certificate | `KEE/IT/2027/001` | When a certificate is issued |

Numbers come from the database, never skip, and are never reused. A wrong receipt is **voided** (it stays on record, marked VOID). It is never deleted.
