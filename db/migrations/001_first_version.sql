-- Everything the member area stores. Times are kept in UTC; "today" always means today in India.
create extension if not exists pg_trgm;

create function india_today() returns date language sql stable
as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

create table chapters (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  area text not null default '',
  meeting_day smallint not null check (meeting_day between 0 and 6), -- 0 is Sunday
  meeting_time time not null,
  venue text not null,
  map_link text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true
);
create unique index categories_name on categories (lower(name));

create table members (
  id uuid primary key default gen_random_uuid(),
  auth_id uuid unique, -- the login in Supabase Auth; empty until the invitation is accepted
  chapter_id uuid references chapters,
  category_id uuid references categories,
  name text not null,
  company text not null default '',
  email text unique check (email = lower(email)),
  phone text not null default '',
  status text not null default 'active' check (status in ('active', 'suspended', 'left')),
  is_admin boolean not null default false,
  plan text check (plan in ('arambh', 'shubarambh')),
  joined_on date not null default india_today(),
  renews_on date,
  category_exception boolean not null default false, -- an admin allowed a second member in this category
  invite_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  about text not null default '',
  keywords text not null default '',
  ideal_referral text not null default '',
  weekly_ask text not null default '',
  weekly_ask_on date,
  website text not null default '',
  city text not null default '',
  gstin text not null default '',
  pan text not null default '',
  photo_id uuid,
  logo_id uuid,
  consent_at timestamptz,
  created_at timestamptz not null default now()
);
-- One member per type of business in a chapter, unless an admin allows an exception
create unique index one_member_per_category on members (chapter_id, category_id)
  where status <> 'left' and not category_exception;
create index members_chapter on members (chapter_id);

-- What a chapter leader may do: head (everything), meetings (weekly meeting and reports), visitors
create table jobs (
  member_id uuid not null references members on delete cascade,
  job text not null check (job in ('head', 'meetings', 'visitors')),
  primary key (member_id, job)
);

-- Links to set a password. Only a hash is stored, so the table cannot be used to sign in.
create table password_links (
  token_hash text primary key,
  member_id uuid not null references members on delete cascade,
  expires_at timestamptz not null
);

create table images (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  type text not null,
  data bytea not null
);

create table meetings (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  held_on date not null,
  start_time time not null,
  venue text not null,
  status text not null default 'planned' check (status in ('planned', 'submitted', 'holiday')),
  notes text not null default '',
  submitted_by uuid references members,
  submitted_at timestamptz,
  unique (chapter_id, held_on)
);

create table attendance (
  meeting_id uuid not null references meetings on delete cascade,
  member_id uuid not null references members,
  mark text not null check (mark in ('present', 'absent', 'late', 'medical', 'substitute')),
  substitute_name text not null default '',
  substitute_phone text not null default '',
  primary key (meeting_id, member_id)
);
create index attendance_member on attendance (member_id);

-- Entries carry the meeting whose submission closed them; once set, they can no longer be edited or deleted
create table referrals (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  giver_id uuid not null references members,
  receiver_id uuid not null references members,
  own_need boolean not null default false, -- the giver is the customer
  contact_name text not null,
  contact_phone text not null default '',
  contact_email text not null default '',
  introduced text not null default '',
  note text not null default '',
  heat smallint not null default 3 check (heat between 1 and 5),
  status text not null default 'new' check (status in ('new', 'contacted', 'no_reply', 'talking', 'won', 'lost', 'not_fit')),
  stage smallint not null default 0 check (stage between 0 and 3), -- furthest point reached: given, contacted, in talks, won
  given_on date not null default india_today(),
  status_at timestamptz not null default now(),
  meeting_id uuid references meetings on delete set null,
  check (giver_id <> receiver_id)
);
create index referrals_giver on referrals (giver_id, given_on);
create index referrals_receiver on referrals (receiver_id, given_on);
create index referrals_chapter on referrals (chapter_id, given_on);

-- The amount is private to member_id. Other people only ever see totals.
create table business (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  member_id uuid not null references members,
  giver_id uuid references members,
  giver_name text not null default '', -- a visitor or former member, when giver_id is empty
  referral_id uuid references referrals on delete set null,
  kind text not null check (kind in ('new', 'repeat', 'introduction')),
  amount bigint not null check (amount between 1 and 1000000000),
  note text not null default '',
  received_on date not null default india_today(),
  meeting_id uuid references meetings on delete set null,
  check (giver_id is distinct from member_id),
  check (giver_id is not null or giver_name <> '')
);
create index business_member on business (member_id, received_on);
create index business_chapter on business (chapter_id, received_on);

create table one_to_ones (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  member_id uuid not null references members,
  other_id uuid not null references members,
  invited_by uuid not null references members,
  met_on date not null,
  place text not null default '',
  notes text not null default '',
  meeting_id uuid references meetings on delete set null,
  check (member_id <> other_id)
);
create unique index one_to_ones_once_a_day on one_to_ones (least(member_id, other_id), greatest(member_id, other_id), met_on);
create index one_to_ones_other on one_to_ones (other_id, met_on);
create index one_to_ones_chapter on one_to_ones (chapter_id, met_on);

create table visitors (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  meeting_id uuid not null references meetings,
  invited_by uuid references members,
  name text not null,
  company text not null default '',
  business_type text not null default '',
  phone text not null,
  email text not null default '',
  status text not null default 'invited' check (status in ('invited', 'confirmed', 'attended', 'missed', 'joined')),
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (meeting_id, phone)
);
create index visitors_chapter on visitors (chapter_id);
create index visitors_member on visitors (invited_by);

create table change_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  field text not null check (field in ('name', 'company', 'category')),
  value text not null,
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'declined')),
  created_at timestamptz not null default now()
);
create unique index one_waiting_request on change_requests (member_id, field) where status = 'waiting';

create table activity (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  member_id uuid references members,
  chapter_id uuid references chapters,
  what text not null
);
create index activity_at on activity (at desc);

-- Supabase also offers every table through a public web address. With row security on and no policies,
-- that address returns nothing; the website's own server is the only way in.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

insert into categories (name) values
  ('Accountant'), ('Advertising and marketing'), ('Architect'), ('Banking and loans'), ('Builder'), ('Caterer'),
  ('Clothing and textiles'), ('Computer hardware'), ('Dentist'), ('Doctor'), ('Education and training'), ('Electrician'),
  ('Event manager'), ('Financial adviser'), ('Furniture'), ('Gifts and printing'), ('Health and fitness'), ('Insurance'),
  ('Interior designer'), ('Jeweller'), ('Lawyer'), ('Logistics and transport'), ('Packaging'), ('Photographer'),
  ('Property dealer'), ('Restaurant'), ('Security services'), ('Software and websites'), ('Solar and energy'), ('Travel agent');
