-- Vendor files: one record per vendor holding what was signed, what the vendor
-- does with your data, and when you next have to act. See docs/vendor_file_plan.md.
--
-- Tenant tables follow the same rule as 0001_init.sql: every row belongs to an
-- org, and RLS restricts it to that org's members. Usage counters and reminder
-- bookkeeping are written by the server only (service role). Idempotent.

-- A kit buyer who later subscribes to Pro and cancels keeps the kit. The plan
-- column alone cannot remember that, so the purchase is dated here. Server-only,
-- like the other billing columns (20261020120000_lock_billing_columns.sql).
alter table public.orgs add column if not exists kit_purchased_at timestamptz;

create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  website text check (website is null or char_length(website) <= 300),
  tool_slug text,                                   -- matches data/ai-tools.json when the vendor is in the directory
  status text not null default 'active' check (status in ('evaluating', 'active', 'offboarding', 'ended')),
  annual_cost numeric(12, 2) check (annual_cost is null or annual_cost >= 0),
  owner text check (owner is null or char_length(owner) <= 120),
  notes text check (notes is null or char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_vendors_org on public.vendors(org_id);

create table if not exists public.vendor_documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 200),
  storage_path text,                                -- null for pasted text
  page_count int,
  kind text,                                        -- baa | dpa | commercial | other (from the review)
  review_status text not null default 'pending' check (review_status in ('pending', 'done', 'failed')),
  review_error text,
  review jsonb,
  review_model text,
  reviewed_at timestamptz,
  -- Effective terms. The model's reading is in `review`; these are what the
  -- reminders use, so a user correction lands here and wins.
  effective_date date,
  end_date date,
  auto_renews boolean,
  renewal_months int check (renewal_months is null or renewal_months between 1 and 120),
  notice_amount int check (notice_amount is null or notice_amount between 0 and 730),
  notice_unit text check (notice_unit is null or notice_unit in ('days', 'business_days', 'months')),
  terms_confirmed boolean not null default false,  -- true once a person has checked or edited the dates
  created_at timestamptz not null default now()
);
create index if not exists idx_vdocs_org on public.vendor_documents(org_id);
create index if not exists idx_vdocs_vendor on public.vendor_documents(vendor_id);

-- One row per reminder raised, so the daily cron never repeats itself.
create table if not exists public.vendor_reminders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  document_id uuid not null references public.vendor_documents(id) on delete cascade,
  kind text not null,                               -- notice_30 | notice_7 | end_30 | end_7
  due_date date not null,
  emailed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (document_id, kind, due_date)
);
create index if not exists idx_vrem_org on public.vendor_reminders(org_id);

-- Rate limiting for reviews: hashed IP for the public checker, org id for the
-- workspace. Service role only (no policies), never readable from a browser.
create table if not exists public.review_requests (
  id bigint generated always as identity primary key,
  ip_hash text,
  org_id uuid references public.orgs(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists idx_rreq_ip on public.review_requests(ip_hash, created_at);
create index if not exists idx_rreq_org on public.review_requests(org_id, created_at);

alter table public.vendors enable row level security;
alter table public.vendor_documents enable row level security;
alter table public.vendor_reminders enable row level security;
alter table public.review_requests enable row level security;

drop policy if exists vendors_all on public.vendors;
create policy vendors_all on public.vendors for all to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));
-- Vendors are created by the server, which enforces the free plan's limit.
revoke insert on public.vendors from anon, authenticated;

-- Documents are read, corrected and deleted by members. They are created by the
-- server after a review (service role), so members cannot forge a review result
-- or skip the usage limit by inserting rows directly.
drop policy if exists vdocs_select on public.vendor_documents;
create policy vdocs_select on public.vendor_documents for select to authenticated
  using (org_id in (select private.user_org_ids()));
drop policy if exists vdocs_update on public.vendor_documents;
create policy vdocs_update on public.vendor_documents for update to authenticated
  using (org_id in (select private.user_org_ids()))
  with check (org_id in (select private.user_org_ids()));
drop policy if exists vdocs_delete on public.vendor_documents;
create policy vdocs_delete on public.vendor_documents for delete to authenticated
  using (org_id in (select private.user_org_ids()));

-- Members may only correct the effective terms, never the review itself.
revoke insert, update on public.vendor_documents from anon, authenticated;
grant update (effective_date, end_date, auto_renews, renewal_months, notice_amount, notice_unit, terms_confirmed)
  on public.vendor_documents to authenticated;

drop policy if exists vrem_select on public.vendor_reminders;
create policy vrem_select on public.vendor_reminders for select to authenticated
  using (org_id in (select private.user_org_ids()));

-- Private bucket for the original files, one folder per org. Guarded so the
-- migration still applies to a plain Postgres (the RLS test harness).
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('vendor-docs', 'vendor-docs', false, 15728640, array['application/pdf'])
      on conflict (id) do nothing;

    drop policy if exists vendor_docs_read on storage.objects;
    create policy vendor_docs_read on storage.objects for select to authenticated
      using (bucket_id = 'vendor-docs' and (storage.foldername(name))[1] in (select o::text from private.user_org_ids() o));
    drop policy if exists vendor_docs_delete on storage.objects;
    create policy vendor_docs_delete on storage.objects for delete to authenticated
      using (bucket_id = 'vendor-docs' and (storage.foldername(name))[1] in (select o::text from private.user_org_ids() o));
  end if;
end $$;
