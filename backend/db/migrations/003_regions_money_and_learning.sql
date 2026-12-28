-- Regions and the people who look after several chapters, chapter money, assigned training, renewal checks and the library.

create table regions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);
create unique index regions_name on regions (lower(name));

alter table chapters add column region_id uuid references regions;
-- planned: not public yet, no meetings. forming: meets and takes visitors while it gathers its first members. running: the usual.
alter table chapters add column stage text not null default 'running' check (stage in ('planned', 'forming', 'running'));
alter table chapters add column starts_on date;
create index chapters_region on chapters (region_id);

-- A regional manager does everything in the chapters of a region. An adviser can only look at the chapters they are given.
create table region_managers (
  member_id uuid not null references members on delete cascade,
  region_id uuid not null references regions on delete cascade,
  primary key (member_id, region_id)
);
create table chapter_advisers (
  member_id uuid not null references members on delete cascade,
  chapter_id uuid not null references chapters on delete cascade,
  primary key (member_id, chapter_id)
);

alter table jobs drop constraint jobs_job_check;
alter table jobs add check (job in ('head', 'meetings', 'visitors', 'joining', 'growth', 'page', 'money', 'learning'));

alter table fees add column region_id uuid references regions on delete cascade; -- a price for one region; never together with a chapter
alter table fees add check (chapter_id is null or region_id is null);

alter table members add column sponsor_id uuid references members; -- who brought them to Vmitr
alter table members add column introduction text not null default ''; -- notes for their minute in the weekly meeting
alter table members add column video text not null default '';
alter table members add column linkedin text not null default '';
alter table members add column instagram text not null default '';
alter table members add column facebook text not null default '';
alter table images add column gallery boolean not null default false; -- a picture of the member's work, beside their photo and logo
create index members_sponsor on members (sponsor_id);
create index images_member on images (member_id);
update members m set sponsor_id = a.referred_by from applications a where a.member_id = m.id and a.referred_by <> m.id;

alter table referrals drop constraint referrals_status_check;
alter table referrals add check (status in ('new', 'contacted', 'no_reply', 'talking', 'won', 'lost', 'not_fit', 'private'));

create table course_assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  member_id uuid not null references members on delete cascade,
  due_on date not null,
  assigned_by uuid references members,
  created_at timestamptz not null default now(),
  unique (course_id, member_id)
);
alter table meetings add column learning_topic text not null default '';

-- A chapter's own small money, such as hall rent and tea. Membership fees are in payments.
create table money_entries (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters on delete cascade,
  direction text not null check (direction in ('in', 'out')),
  amount integer not null check (amount between 1 and 10000000), -- rupees
  what text not null,
  happened_on date not null default india_today(),
  member_id uuid references members, -- who wrote it down
  created_at timestamptz not null default now()
);
create index money_entries_chapter on money_entries (chapter_id, happened_on);

-- The chapter's answer to one member's coming renewal
create table renewal_reviews (
  member_id uuid not null references members on delete cascade,
  renews_on date not null,
  answer text not null check (answer in ('yes', 'no')),
  note text not null default '',
  answered_by uuid references members,
  answered_at timestamptz not null default now(),
  primary key (member_id, renews_on)
);
alter table settings add column renewal_needs_answer boolean not null default false; -- no renewal without a "yes" from the chapter

create table library (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid references chapters on delete cascade, -- empty: for all of Vmitr
  title text not null,
  about text not null default '',
  audience text not null default 'everyone' check (audience in ('everyone', 'leaders')),
  link text not null default '',
  file_name text not null default '',
  file_type text not null default '',
  file_data bytea,
  added_by uuid references members,
  created_at timestamptz not null default now(),
  check ((link <> '') <> (file_data is not null))
);

-- Wrong passwords in a row for one address, which is kept as a hash
create table sign_in_tries (
  email_hash text primary key,
  count smallint not null,
  last_at timestamptz not null default now()
);

-- Two more parts of the participation score. Rules that an admin already changed keep their points; the new parts then start at 0.
update settings set points = case
  when points = '{"attendance": [30, 100], "referrals": [25, 24], "meets": [20, 24], "visitors": [15, 3], "learning": [10, 12]}'
  then '{"attendance": [25, 100], "referrals": [25, 24], "meets": [20, 24], "visitors": [10, 3], "learning": [10, 12], "sponsors": [5, 1], "business": [5, 6]}'
  else points || '{"sponsors": [0, 1], "business": [0, 6]}' end;
alter table settings alter column points set default
  '{"attendance": [25, 100], "referrals": [25, 24], "meets": [20, 24], "visitors": [10, 3], "learning": [10, 12], "sponsors": [5, 1], "business": [5, 6]}';
-- The usual agenda gets a learning moment after the members' minutes
update settings set agenda = jsonb_insert(agenda, '{3}', '{"kind": "learning", "title": "Learning moment", "minutes": 3, "text": ""}')
  where jsonb_array_length(agenda) = 7 and agenda -> 3 ->> 'kind' = 'speaker';

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' and not rowsecurity loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
