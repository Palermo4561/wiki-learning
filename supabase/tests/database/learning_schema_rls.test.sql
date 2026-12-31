begin;

select plan(8);

insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at
)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-rls-a@example.test', '', now(), now(), now()),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-rls-b@example.test', '', now(), now(), now())
on conflict (id) do nothing;

select is(
  (
    select count(*)::integer
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = any (array[
        'user_articles', 'studied_partitions', 'facts', 'fact_sources',
        'review_questions', 'question_facts', 'fact_memory', 'fact_reviews',
        'user_preferences'
      ])
      and c.relrowsecurity
  ),
  9,
  'RLS is enabled on every user-owned table'
);

select is(
  (
    select count(*)::integer
    from pg_policy as p
    join pg_class as c on c.oid = p.polrelid
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and p.polname = 'owner_access'
      and c.relname = any (array[
        'user_articles', 'studied_partitions', 'facts', 'fact_sources',
        'review_questions', 'question_facts', 'fact_memory', 'fact_reviews',
        'user_preferences'
      ])
  ),
  9,
  'every user-owned table has an ownership policy'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);

insert into public.user_articles (id, owner_id, wiki_site, wikipedia_page_id, current_title, canonical_url)
values (
  '10000000-0000-0000-0000-0000000000a1',
  '00000000-0000-0000-0000-0000000000a1',
  'en.wikipedia.org', 42, 'Test article', 'https://en.wikipedia.org/wiki/Test_article'
);

insert into public.facts (id, owner_id, article_id, statement, normalized_fingerprint)
values (
  '20000000-0000-0000-0000-0000000000a1',
  '00000000-0000-0000-0000-0000000000a1',
  '10000000-0000-0000-0000-0000000000a1',
  'The test article has a saved fact.', 'test article has a saved fact'
);

select is(
  (select count(*)::integer from public.user_articles where id = '10000000-0000-0000-0000-0000000000a1'),
  1,
  'a user can read their own saved article'
);
select is(
  (select count(*)::integer from public.facts where id = '20000000-0000-0000-0000-0000000000a1'),
  1,
  'a user can read their own fact'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true);

select is(
  (select count(*)::integer from public.user_articles where id = '10000000-0000-0000-0000-0000000000a1'),
  0,
  'another user cannot read the first user article'
);
select is(
  (select count(*)::integer from public.facts where id = '20000000-0000-0000-0000-0000000000a1'),
  0,
  'another user cannot read the first user fact'
);

insert into public.user_articles (owner_id, wiki_site, wikipedia_page_id, current_title, canonical_url)
values (
  '00000000-0000-0000-0000-0000000000b2',
  'en.wikipedia.org', 84, 'Second test article', 'https://en.wikipedia.org/wiki/Second_test_article'
);
select is(
  (select count(*)::integer from public.user_articles),
  1,
  'a user can create and read their own saved article'
);

select throws_ok(
  $$
    insert into public.user_articles (owner_id, wiki_site, wikipedia_page_id, current_title, canonical_url)
    values (
      '00000000-0000-0000-0000-0000000000a1',
      'en.wikipedia.org', 99, 'Spoofed article', 'https://en.wikipedia.org/wiki/Spoofed_article'
    )
  $$,
  '42501',
  'new row violates row-level security policy for table "user_articles"',
  'a user cannot insert a row for another owner'
);

select * from finish();
rollback;
