-- ════════════════════════════════════════════════════════════════════════════
-- Signature on certificates. Run after 0003. Safe to re-run.
-- The signature is stored here (admin-only by Row Level Security), never as a
-- public file, so it cannot be downloaded from the website or the code.
-- ════════════════════════════════════════════════════════════════════════════
alter table public.business_settings
  add column if not exists signature_image text not null default '',  -- cleaned PNG as a data: URL
  add column if not exists signatory_name  text not null default '',  -- printed under the signature
  add column if not exists signatory_title text not null default '';  -- e.g. "Chief Executive Officer"

alter table public.business_settings drop constraint if exists signature_image_size;
alter table public.business_settings add constraint signature_image_size
  check (signature_image = '' or (signature_image like 'data:image/png;base64,%' and length(signature_image) <= 400000));
