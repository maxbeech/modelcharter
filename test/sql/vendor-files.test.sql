-- Run by test/rls.test.mts after billing-lock.test.sql (which created users a
-- and b and their orgs). Proves vendor files are private to their org, that
-- members cannot bypass the plan limit by inserting directly, and that only
-- the date columns of a review can be edited from the browser.
\set ON_ERROR_STOP on
reset role;
select set_config('test.org_a', (select o.id::text from public.orgs o join public.org_members m on m.org_id = o.id
  where m.user_id = '00000000-0000-0000-0000-00000000000a' order by o.created_at limit 1), false);

-- The service role (the server) files a vendor and a reviewed document.
set role service_role;
insert into public.vendors (id, org_id, name) values ('10000000-0000-0000-0000-000000000001', current_setting('test.org_a')::uuid, 'Acme');
insert into public.vendor_documents (id, org_id, vendor_id, file_name, review_status, review, end_date)
  values ('20000000-0000-0000-0000-000000000001', current_setting('test.org_a')::uuid, '10000000-0000-0000-0000-000000000001', 'MSA.pdf', 'done', '{"kind":"commercial"}', '2026-12-31');
insert into public.review_requests (org_id) values (current_setting('test.org_a')::uuid);
reset role;

-- Member of org a.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$
declare n int;
begin
  select count(*) into n from public.vendors;
  if n <> 1 then raise exception 'FAIL: member sees % vendors (expected 1)', n; end if;
  select count(*) into n from public.vendor_documents;
  if n <> 1 then raise exception 'FAIL: member sees % documents (expected 1)', n; end if;

  -- 1. Vendors are created by the server only, so the free limit holds.
  begin
    insert into public.vendors (org_id, name) values (current_setting('test.org_a')::uuid, 'Sneaky');
    raise exception 'FAIL: member inserted a vendor directly (expected permission denied)';
  exception when insufficient_privilege then null; end;

  -- 2. Documents too, so the review allowance holds.
  begin
    insert into public.vendor_documents (org_id, vendor_id, file_name) values (current_setting('test.org_a')::uuid, '10000000-0000-0000-0000-000000000001', 'x.pdf');
    raise exception 'FAIL: member inserted a document directly (expected permission denied)';
  exception when insufficient_privilege then null; end;

  -- 3. The review itself cannot be rewritten from the browser.
  begin
    update public.vendor_documents set review = '{"kind":"baa"}' where id = '20000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: member rewrote a review (expected permission denied)';
  exception when insufficient_privilege then null; end;

  -- 4. The dates can be corrected.
  update public.vendor_documents set end_date = '2027-06-30', terms_confirmed = true where id = '20000000-0000-0000-0000-000000000001';
  if (select end_date from public.vendor_documents where id = '20000000-0000-0000-0000-000000000001') <> '2027-06-30' then
    raise exception 'FAIL: corrected end date did not stick';
  end if;

  -- 5. Vendor details can be edited.
  update public.vendors set owner = 'Sam' where id = '10000000-0000-0000-0000-000000000001';
  if (select owner from public.vendors where id = '10000000-0000-0000-0000-000000000001') <> 'Sam' then raise exception 'FAIL: vendor edit did not stick'; end if;

  -- 6. Usage counters are invisible.
  begin
    select count(*) into n from public.review_requests;
    if n <> 0 then raise exception 'FAIL: member can read % review_requests rows', n; end if;
  exception when insufficient_privilege then null; end;
end $$;

-- A user in another org sees and changes nothing.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$
declare n int;
begin
  select count(*) into n from public.vendors;
  if n <> 0 then raise exception 'FAIL: outsider sees % vendors', n; end if;
  select count(*) into n from public.vendor_documents;
  if n <> 0 then raise exception 'FAIL: outsider sees % documents', n; end if;
  update public.vendor_documents set end_date = '2030-01-01' where id = '20000000-0000-0000-0000-000000000001';
  delete from public.vendors where id = '10000000-0000-0000-0000-000000000001';
end $$;
reset role;
do $$
begin
  if not exists (select 1 from public.vendors where id = '10000000-0000-0000-0000-000000000001') then raise exception 'FAIL: outsider deleted a vendor'; end if;
  if (select end_date from public.vendor_documents where id = '20000000-0000-0000-0000-000000000001') <> '2027-06-30' then raise exception 'FAIL: outsider changed a date'; end if;
end $$;

-- Deleting a vendor removes its documents.
delete from public.vendors where id = '10000000-0000-0000-0000-000000000001';
do $$ begin
  if exists (select 1 from public.vendor_documents where id = '20000000-0000-0000-0000-000000000001') then raise exception 'FAIL: documents outlived their vendor'; end if;
end $$;
select 'vendor-files: all checks passed';
