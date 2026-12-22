-- =====================================================================
-- ডিজাইন স্টুডিও ইনভয়েস সিস্টেম : ডাটাবেস স্কিমা (PostgreSQL / Neon)
-- Neon → SQL Editor-এ পুরোটা পেস্ট করে Run করুন।
-- নতুন ডাটাবেস ও আগের ভার্সনের ডাটাবেস — দুটোতেই চলে, বারবার চালালেও ক্ষতি নেই।
-- =====================================================================

-- ---------- ক্লায়েন্ট (মোবাইল নম্বরই পরিচয়) ----------
create table if not exists customers (
  id          bigserial primary key,
  mobile      varchar(20) not null unique,
  name        text        not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table customers add column if not exists company text not null default '';
alter table customers add column if not exists email   text not null default '';
alter table customers add column if not exists address text not null default '';
-- ক্লায়েন্ট পোর্টাল (শুধু মোবাইল নম্বর দিয়ে লগইন; portal_pin_hash = লগইনের গোপন চাবি)
alter table customers add column if not exists portal_enabled  boolean     not null default false;
alter table customers add column if not exists portal_pin_hash text        not null default '';
alter table customers add column if not exists failed_logins   integer     not null default 0;
alter table customers add column if not exists locked_until    timestamptz;
alter table customers add column if not exists portal_blocked  boolean     not null default false;  -- অ্যাডমিন বন্ধ করলে

-- ---------- ইনভয়েস ----------
create sequence if not exists voucher_no_seq start with 10001 minvalue 1;

create table if not exists vouchers (
  id            bigserial primary key,
  voucher_no    integer       not null unique default nextval('voucher_no_seq'),
  customer_id   bigint        not null references customers(id) on delete restrict,
  voucher_date  date          not null,
  book_name     text          not null default '',          -- প্রজেক্টের নাম
  gross_total   numeric(14,2) not null check (gross_total >= 0),
  discount      numeric(14,2) not null default 0 check (discount >= 0),
  net_total     numeric(14,2) not null check (net_total >= 0),
  note          text          not null default '',
  created_at    timestamptz   not null default clock_timestamp(),
  updated_at    timestamptz   not null default now()
);
alter sequence voucher_no_seq owned by vouchers.voucher_no;
alter table vouchers add column if not exists due_date date;

create index if not exists vouchers_customer_idx on vouchers (customer_id, voucher_date, created_at);
create index if not exists vouchers_date_idx     on vouchers (voucher_date);

-- ---------- ইনভয়েসের আইটেম ----------
create table if not exists voucher_items (
  id           bigserial primary key,
  voucher_id   bigint        not null references vouchers(id) on delete cascade,
  position     integer       not null,
  description  text          not null,          -- বইয়ের নাম / বিবরণ
  qty          numeric(14,3) not null check (qty > 0),
  rate         numeric(14,2) not null check (rate >= 0),
  amount       numeric(14,2) not null
);
alter table voucher_items add column if not exists unit text not null default '';
alter table voucher_items add column if not exists category text not null default '';  -- কাজের ধরন
create index if not exists voucher_items_voucher_idx on voucher_items (voucher_id);

-- ---------- পেমেন্ট / মানি রিসিট ----------
create sequence if not exists receipt_no_seq start with 1 minvalue 1;

create table if not exists payments (
  id            bigserial primary key,
  receipt_no    integer       not null unique default nextval('receipt_no_seq'),
  customer_id   bigint        not null references customers(id) on delete restrict,
  payment_date  date          not null,
  amount        numeric(14,2) not null check (amount > 0),
  method        text          not null default 'নগদ',
  note          text          not null default '',
  voucher_id    bigint        references vouchers(id) on delete set null,
  created_at    timestamptz   not null default clock_timestamp()
);
alter sequence receipt_no_seq owned by payments.receipt_no;

create unique index if not exists payments_voucher_uniq on payments (voucher_id) where voucher_id is not null;
create index if not exists payments_customer_idx on payments (customer_id, payment_date, created_at);
create index if not exists payments_date_idx     on payments (payment_date);

-- ---------- সেবার তালিকা (দর সহ) ----------
create table if not exists services (
  id          bigserial primary key,
  name        text          not null unique,
  unit        text          not null default '',
  rate        numeric(14,2) not null default 0 check (rate >= 0),
  active      boolean       not null default true,
  sort        integer       not null default 0,
  created_at  timestamptz   not null default now()
);

-- ওয়েবসাইটে প্যাকেজ হিসেবে দেখানোর জন্য
alter table services add column if not exists public      boolean not null default false;
alter table services add column if not exists description text    not null default '';
alter table services add column if not exists image_url   text    not null default '';   -- কার্ডের থাম্বনেইল
-- প্যাকেজের বিস্তারিত পেজ
alter table services add column if not exists compare_rate numeric(14,2) not null default 0;  -- আগের দাম (কেটে দেখাবে)
alter table services add column if not exists delivery     text    not null default '';       -- যেমন: ২–৩ দিন
alter table services add column if not exists details      text    not null default '';       -- বিস্তারিত বিবরণ
alter table services add column if not exists gallery      jsonb   not null default '[]'::jsonb; -- বড় ছবির তালিকা
alter table services add column if not exists specs        text    not null default '';       -- "ফাইল ফরম্যাট: AI, PDF" — প্রতি লাইনে একটি
alter table services add column if not exists tags         text    not null default '';       -- কীওয়ার্ড, কমা দিয়ে
alter table services add column if not exists views        integer not null default 0;        -- কতবার দেখা হয়েছে
alter table services add column if not exists mockup       text    not null default 'auto';   -- থাম্বনেইলের মকআপ: auto/book/poster/card/banner/social/fill/none

-- ---------- ওয়েবসাইট: পোর্টফোলিও ----------
create table if not exists portfolio_items (
  id           bigserial   primary key,
  title        text        not null,
  category     text        not null default '',
  client_name  text        not null default '',
  description  text        not null default '',
  image_url    text        not null default '',   -- Google Drive লিংক
  link_url     text        not null default '',   -- বড় ছবি / পুরো কাজের লিংক (ঐচ্ছিক)
  published    boolean     not null default true,
  sort         integer     not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists portfolio_pub_idx on portfolio_items (published, sort, id);

-- ---------- ওয়েবসাইট: অনলাইন অর্ডার ----------
create sequence if not exists order_no_seq start with 1001 minvalue 1;
create table if not exists orders (
  id              bigserial   primary key,
  order_no        integer     not null unique default nextval('order_no_seq'),
  name            text        not null,
  mobile          varchar(20) not null,
  email           text        not null default '',
  company         text        not null default '',
  service         text        not null default '',
  details         text        not null default '',
  reference_link  text        not null default '',   -- ক্লায়েন্টের পাঠানো ফাইলের Google Drive লিংক
  budget          text        not null default '',
  deadline        date,
  status          text        not null default 'new' check (status in ('new', 'contacted', 'converted', 'cancelled')),
  admin_note      text        not null default '',
  voucher_id      bigint      references vouchers(id) on delete set null,
  created_at      timestamptz not null default now()
);
alter sequence order_no_seq owned by orders.order_no;
create index if not exists orders_status_idx on orders (status, created_at desc);

-- ---------- প্রতিষ্ঠানের সেটিংস (একটি সারি) ----------
create table if not exists app_settings (
  id          integer     primary key default 1 check (id = 1),
  data        jsonb       not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
insert into app_settings (id) values (1) on conflict (id) do nothing;

-- ---------- হিসাবের ভিউ ----------
drop view if exists invoice_status;
drop view if exists customer_balances;

create view customer_balances as
select
  c.id, c.mobile, c.name, c.company,
  coalesce(v.total, 0)                        as total_bill,
  coalesce(p.total, 0)                        as total_paid,
  coalesce(v.total, 0) - coalesce(p.total, 0) as due,
  greatest(v.last_date, p.last_date)          as last_activity
from customers c
left join (select customer_id, sum(net_total) as total, max(voucher_date) as last_date from vouchers group by customer_id) v
  on v.customer_id = c.id
left join (select customer_id, sum(amount) as total, max(payment_date) as last_date from payments group by customer_id) p
  on p.customer_id = c.id;

-- ক্লায়েন্টের মোট জমা পুরনো ইনভয়েস থেকে ক্রমানুসারে মিলিয়ে প্রতিটি ইনভয়েসের অবস্থা
create view invoice_status as
select s.id, s.voucher_no, s.customer_id, s.net_total,
  case
    when s.net_total <= 0 or s.cum_net <= s.total_paid then 'paid'
    when s.cum_net - s.net_total < s.total_paid       then 'partial'
    else 'unpaid'
  end as status,
  least(s.net_total, greatest(s.total_paid - (s.cum_net - s.net_total), 0)) as paid_amount
from (
  select v.id, v.voucher_no, v.customer_id, v.net_total,
    sum(v.net_total) over (partition by v.customer_id order by v.voucher_date, v.created_at, v.id) as cum_net,
    coalesce(p.total, 0) as total_paid
  from vouchers v
  left join (select customer_id, sum(amount) as total from payments group by customer_id) p on p.customer_id = v.customer_id
) s;

-- ---------- সেবার রিভিউ (অনুমোদনের পর ওয়েবসাইটে দেখায়) ----------
create table if not exists reviews (
  id          bigserial   primary key,
  service_id  bigint      not null references services(id) on delete cascade,
  name        text        not null,
  mobile      varchar(20) not null default '',
  rating      smallint    not null check (rating between 1 and 5),
  comment     text        not null default '',
  status      text        not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  verified    boolean     not null default false,   -- মোবাইল নম্বরটি আমাদের ক্লায়েন্টের
  reply       text        not null default '',      -- প্রতিষ্ঠানের উত্তর
  created_at  timestamptz not null default now()
);
create index if not exists reviews_service_idx on reviews (service_id, status, created_at desc);
create index if not exists reviews_status_idx  on reviews (status, created_at desc);
