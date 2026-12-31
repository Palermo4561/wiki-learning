-- Persist only explicitly saved learning data. Article prose and raw model output
-- stay in transient application memory and are not represented in this schema.

create table public.user_articles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  wiki_site text not null check (length(trim(wiki_site)) between 1 and 255),
  wikipedia_page_id bigint not null check (wikipedia_page_id > 0),
  current_title text not null check (length(trim(current_title)) between 1 and 500),
  canonical_url text not null check (length(trim(canonical_url)) between 1 and 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, wiki_site, wikipedia_page_id),
  unique (owner_id, id)
);

create table public.studied_partitions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  article_id uuid not null,
  revision_id bigint not null check (revision_id > 0),
  section_id text not null check (length(trim(section_id)) between 1 and 255),
  section_heading text not null check (length(trim(section_heading)) <= 500),
  paragraph_ids text[] not null check (
    cardinality(paragraph_ids) > 0
    and array_position(paragraph_ids, null::text) is null
    and array_position(paragraph_ids, '') is null
  ),
  partition_fingerprint text not null check (length(trim(partition_fingerprint)) between 1 and 256),
  completed_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (owner_id, id),
  unique (owner_id, article_id, id),
  unique (owner_id, article_id, revision_id, partition_fingerprint),
  foreign key (owner_id, article_id)
    references public.user_articles (owner_id, id) on delete cascade
);

create table public.facts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  article_id uuid not null,
  statement text not null check (length(trim(statement)) between 1 and 4000),
  normalized_fingerprint text not null check (length(trim(normalized_fingerprint)) between 1 and 512),
  status text not null default 'active' check (status in ('active', 'conflict', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  unique (owner_id, article_id, id),
  foreign key (owner_id, article_id)
    references public.user_articles (owner_id, id) on delete cascade
);

create unique index facts_one_active_fingerprint_per_article
  on public.facts (owner_id, article_id, normalized_fingerprint)
  where status = 'active';

create table public.fact_sources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  article_id uuid not null,
  fact_id uuid not null,
  studied_partition_id uuid not null,
  paragraph_ids text[] not null check (
    cardinality(paragraph_ids) > 0
    and array_position(paragraph_ids, null::text) is null
    and array_position(paragraph_ids, '') is null
  ),
  created_at timestamptz not null default now(),
  unique (owner_id, fact_id, studied_partition_id),
  foreign key (owner_id, article_id, fact_id)
    references public.facts (owner_id, article_id, id) on delete cascade,
  foreign key (owner_id, article_id, studied_partition_id)
    references public.studied_partitions (owner_id, article_id, id) on delete cascade
);

create table public.review_questions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  article_id uuid not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  prompt_version text not null check (length(trim(prompt_version)) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (owner_id, id),
  unique (owner_id, article_id, id),
  foreign key (owner_id, article_id)
    references public.user_articles (owner_id, id) on delete cascade
);

create table public.question_facts (
  owner_id uuid not null,
  article_id uuid not null,
  question_id uuid not null,
  fact_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, question_id, fact_id),
  foreign key (owner_id, article_id, question_id)
    references public.review_questions (owner_id, article_id, id) on delete cascade,
  foreign key (owner_id, article_id, fact_id)
    references public.facts (owner_id, article_id, id) on delete cascade
);

create table public.fact_memory (
  fact_id uuid primary key,
  owner_id uuid not null,
  article_id uuid not null,
  due_at timestamptz not null,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  scheduler_version text not null check (length(trim(scheduler_version)) between 1 and 100),
  concurrency_version bigint not null default 0 check (concurrency_version >= 0),
  updated_at timestamptz not null default now(),
  unique (owner_id, article_id, fact_id),
  foreign key (owner_id, article_id, fact_id)
    references public.facts (owner_id, article_id, id) on delete cascade
);

create index fact_memory_owner_due_idx on public.fact_memory (owner_id, due_at, fact_id);

create table public.fact_reviews (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null,
  owner_id uuid not null,
  article_id uuid not null,
  fact_id uuid not null,
  question_id uuid,
  session_id uuid not null,
  reviewed_at timestamptz not null default now(),
  rating smallint not null check (rating between 1 and 4),
  learner_local_review_date date not null,
  unique (owner_id, idempotency_key),
  foreign key (owner_id, article_id, fact_id)
    references public.facts (owner_id, article_id, id) on delete cascade,
  foreign key (owner_id, article_id, question_id)
    references public.review_questions (owner_id, article_id, id) on delete set null (question_id)
);

create index fact_reviews_owner_date_idx on public.fact_reviews (owner_id, learner_local_review_date desc);

create table public.user_preferences (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  timezone text not null default 'UTC' check (length(trim(timezone)) between 1 and 100),
  daily_fact_limit integer not null default 10 check (daily_fact_limit between 1 and 100),
  updated_at timestamptz not null default now()
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'user_articles',
    'studied_partitions',
    'facts',
    'fact_sources',
    'review_questions',
    'question_facts',
    'fact_memory',
    'fact_reviews',
    'user_preferences'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy owner_access on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))',
      table_name
    );
    execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
  end loop;
end;
$$;
