-- Joining, fees, payments, events, learning, goals, groups, training and the rest of the plan.

alter table chapters add column about text not null default '';
alter table categories add column family text not null default ''; -- related businesses that can help each other
alter table members add column card_public boolean not null default false; -- shows a contact card to people who are not members
alter table members add column left_on date;
alter table jobs drop constraint jobs_job_check;
alter table jobs add check (job in ('head', 'meetings', 'visitors', 'joining', 'growth', 'page'));

-- One row of rules for all of Vmitr. Empty prices and tax mean "not decided yet".
create table settings (
  only_row boolean primary key default true check (only_row),
  legal_name text not null default 'Vmitr',
  address text not null default '',
  gstin text not null default '',
  sac text not null default '',
  gst_percent numeric(4, 2) check (gst_percent between 0 and 40),
  invoice_prefix text not null default 'VM',
  late_days smallint not null default 0 check (late_days between 0 and 90),
  -- What each part of the participation score is worth, and how much of it in six months earns that in full
  points jsonb not null default '{"attendance": [30, 100], "referrals": [25, 24], "meets": [20, 24], "visitors": [15, 3], "learning": [10, 12]}',
  agenda jsonb not null default '[
    {"kind": "text", "title": "Welcome", "minutes": 5, "text": "Phones on silent. Visitors, please make yourselves at home."},
    {"kind": "visitors", "title": "Our visitors", "minutes": 10, "text": ""},
    {"kind": "members", "title": "One minute each", "minutes": 1, "text": ""},
    {"kind": "speaker", "title": "Today’s speaker", "minutes": 10, "text": ""},
    {"kind": "numbers", "title": "Our results", "minutes": 5, "text": ""},
    {"kind": "news", "title": "News", "minutes": 5, "text": ""},
    {"kind": "text", "title": "Thank you", "minutes": 2, "text": "See you next week. Please add your referrals before you leave."}]'
);
insert into settings default values;

create table fees (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid references chapters on delete cascade, -- empty: every chapter without its own fee
  kind text not null check (kind in ('joining', 'renewal', 'late')),
  years smallint not null default 1 check (years between 1 and 3),
  amount integer not null check (amount between 0 and 10000000), -- rupees, before GST
  starts_on date not null default india_today(),
  created_at timestamptz not null default now()
);

create table applications (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  category_id uuid references categories,
  referred_by uuid references members,
  name text not null,
  company text not null,
  email text not null,
  phone text not null,
  gstin text not null default '',
  about text not null default '',
  experience text not null default '',
  status text not null default 'new' check (status in ('new', 'recommended', 'approved', 'joined', 'declined', 'withdrawn')),
  years smallint not null default 1,
  note text not null default '', -- for leaders and admins only
  track_code text not null unique,
  member_id uuid references members,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index one_open_application on applications (chapter_id, email) where status in ('new', 'recommended', 'approved');

create table events (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid references chapters, -- empty: for all of Vmitr
  title text not null,
  about text not null default '',
  place text not null,
  held_on date not null,
  start_time time not null,
  seats integer check (seats between 1 and 10000),
  price integer not null default 0 check (price between 0 and 1000000),
  learning_hours smallint not null default 0 check (learning_hours between 0 and 10),
  cancelled boolean not null default false
);
create table bookings (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  member_id uuid not null references members,
  came boolean not null default false,
  booked_at timestamptz not null default now(),
  unique (event_id, member_id)
);

-- A payment asked for or received. The buyer, seller and tax are copied in when it is paid, so an invoice never changes later.
create table payments (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('joining', 'renewal', 'event')),
  member_id uuid references members,
  application_id uuid references applications on delete cascade,
  booking_id uuid references bookings on delete set null,
  chapter_id uuid references chapters,
  label text not null,
  years smallint,
  amount integer not null check (amount >= 0),
  gst_percent numeric(4, 2) not null default 0,
  gst numeric(12, 2) not null default 0,
  total numeric(12, 2) not null,
  status text not null default 'due' check (status in ('due', 'paid', 'cancelled')),
  method text check (method in ('online', 'cash', 'upi', 'bank', 'cheque', 'test')),
  reference text not null default '',
  order_id text unique,
  invoice_no text unique,
  invoice jsonb,
  created_at timestamptz not null default now(),
  paid_on date
);
create unique index one_due_payment_member on payments (member_id) where status = 'due' and kind = 'renewal';
create unique index one_due_payment_application on payments (application_id) where status = 'due';
create unique index one_payment_booking on payments (booking_id) where status <> 'cancelled';
create table invoice_numbers (year text primary key, last integer not null);

create table testimonials (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references members,
  to_id uuid not null references members,
  text text not null default '', -- empty while it is only asked for
  shown boolean not null default true,
  created_at timestamptz not null default now(),
  unique (from_id, to_id),
  check (from_id <> to_id)
);

create table connections (
  asked_by uuid not null references members,
  asked uuid not null references members,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (asked_by, asked),
  check (asked_by <> asked)
);
create unique index one_connection on connections (least(asked_by, asked), greatest(asked_by, asked));

create table learning (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  member_id uuid not null references members,
  kind text not null check (kind in ('course', 'event', 'book', 'podcast', 'workshop')),
  title text not null,
  hours smallint not null check (hours between 1 and 10),
  learned_on date not null default india_today(),
  source text unique, -- set when an event or course added it
  meeting_id uuid references meetings on delete set null
);
create index learning_member on learning (member_id, learned_on);

create table goals (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters on delete cascade,
  member_id uuid references members on delete cascade, -- empty: for the whole chapter
  kind text not null check (kind in ('referrals', 'meets', 'visitors', 'learning')),
  target integer not null check (target between 1 and 10000),
  from_on date not null,
  to_on date not null,
  check (to_on > from_on and to_on <= from_on + 190)
);

create table speakers (
  meeting_id uuid primary key references meetings on delete cascade,
  member_id uuid not null references members,
  topic text not null default '',
  status text not null default 'asked' check (status in ('asked', 'confirmed', 'declined'))
);

create table mentoring (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters,
  mentee_id uuid not null unique references members,
  mentor_id uuid not null references members,
  started_on date not null default india_today(),
  done smallint[] not null default '{}', -- the finished weeks, 1 to 8
  check (mentee_id <> mentor_id)
);

create table news (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid references chapters on delete cascade,
  title text not null,
  body text not null,
  is_public boolean not null default false,
  published_on date not null default india_today()
);

create table reviews (
  chapter_id uuid not null references chapters on delete cascade,
  month date not null,
  numbers jsonb, -- copied when the review is closed
  went_well text not null default '',
  to_improve text not null default '',
  next_steps text not null default '',
  closed_by uuid references members,
  closed_at timestamptz,
  primary key (chapter_id, month)
);

create table wording (
  key text primary key,
  subject text not null,
  body text not null,
  active boolean not null default true
);

create table mailings (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members,
  subject text not null,
  body text not null,
  audience text not null,
  created_at timestamptz not null default now()
);

-- Every email the system wrote. "test" means no sending service was set up, so it went nowhere.
create table emails (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null,
  once text unique, -- stops the daily job from sending the same reminder twice
  mailing_id uuid references mailings,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null check (status in ('sent', 'test', 'failed'))
);
create index emails_at on emails (at desc);

create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  about text not null default '',
  is_open boolean not null default true,
  created_by uuid references members,
  created_at timestamptz not null default now()
);
create unique index groups_name on groups (lower(name));
create table group_members (
  group_id uuid not null references groups on delete cascade,
  member_id uuid not null references members,
  state text not null check (state in ('in', 'asked', 'invited')),
  is_owner boolean not null default false,
  primary key (group_id, member_id)
);
create table posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  member_id uuid not null references members,
  body text not null,
  at timestamptz not null default now()
);
create index posts_group on posts (group_id, at desc);

create table messages (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references members,
  to_id uuid not null references members,
  body text not null,
  at timestamptz not null default now(),
  read_at timestamptz,
  check (from_id <> to_id)
);
create index messages_to on messages (to_id, at desc);
create index messages_from on messages (from_id, at desc);

create table courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  about text not null default '',
  job text, -- the chapter job this course prepares for
  hours smallint not null default 1 check (hours between 1 and 10),
  active boolean not null default true
);
create table lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  position smallint not null,
  title text not null,
  body text not null default '',
  video text not null default ''
);
create table lessons_done (
  lesson_id uuid not null references lessons on delete cascade,
  member_id uuid not null references members on delete cascade,
  at timestamptz not null default now(),
  primary key (lesson_id, member_id)
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  score smallint not null check (score between 1 and 5),
  comment text not null default '',
  at timestamptz not null default now()
);

create table helper_questions (
  member_id uuid not null references members on delete cascade,
  at timestamptz not null default now()
);

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

update categories set family = case
  when name in ('Architect', 'Builder', 'Electrician', 'Furniture', 'Interior designer', 'Property dealer', 'Solar and energy', 'Security services') then 'Homes and offices'
  when name in ('Accountant', 'Banking and loans', 'Financial adviser', 'Insurance', 'Lawyer') then 'Money and law'
  when name in ('Caterer', 'Event manager', 'Gifts and printing', 'Jeweller', 'Photographer', 'Clothing and textiles', 'Restaurant', 'Travel agent') then 'Weddings and events'
  when name in ('Advertising and marketing', 'Computer hardware', 'Software and websites', 'Packaging', 'Logistics and transport', 'Education and training') then 'Business services'
  when name in ('Dentist', 'Doctor', 'Health and fitness') then 'Health'
  else '' end;
