-- =====================================================================
-- জুনিয়র কালার গ্রাফিক্স — ইনভয়েস সিস্টেম : ডাটাবেস স্কিমা (PostgreSQL / Neon)
-- Neon ড্যাশবোর্ড → SQL Editor-এ পুরোটা পেস্ট করে একবার Run করুন।
-- আবার চালালেও সমস্যা নেই (if not exists ব্যবহার করা হয়েছে)।
-- =====================================================================

-- ---------- কাস্টমার (মোবাইল নম্বরই পরিচয়) ----------
create table if not exists customers (
  id          bigserial primary key,
  mobile      varchar(20) not null unique,        -- সবসময় 01XXXXXXXXX ফরম্যাটে
  name        text        not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- ভাউচার / ইনভয়েস (book_name = প্রজেক্ট/কাজের নাম) ----------
create sequence if not exists voucher_no_seq start with 10001 minvalue 1;

create table if not exists vouchers (
  id            bigserial primary key,
  voucher_no    integer       not null unique default nextval('voucher_no_seq'),
  customer_id   bigint        not null references customers(id) on delete restrict,
  voucher_date  date          not null,
  book_name     text          not null default '',
  gross_total   numeric(14,2) not null check (gross_total >= 0),
  discount      numeric(14,2) not null default 0 check (discount >= 0),
  net_total     numeric(14,2) not null check (net_total >= 0),
  note          text          not null default '',
  created_at    timestamptz   not null default clock_timestamp(),
  updated_at    timestamptz   not null default now()
);
alter sequence voucher_no_seq owned by vouchers.voucher_no;

create index if not exists vouchers_customer_idx on vouchers (customer_id, voucher_date, created_at);
create index if not exists vouchers_date_idx     on vouchers (voucher_date);

-- ---------- ভাউচারের আইটেম ----------
create table if not exists voucher_items (
  id           bigserial primary key,
  voucher_id   bigint        not null references vouchers(id) on delete cascade,
  position     integer       not null,
  description  text          not null,
  qty          numeric(14,3) not null check (qty > 0),
  rate         numeric(14,2) not null check (rate >= 0),
  amount       numeric(14,2) not null
);
create index if not exists voucher_items_voucher_idx on voucher_items (voucher_id);

-- ---------- টাকা জমা / মানি রিসিট ----------
create sequence if not exists receipt_no_seq start with 1 minvalue 1;

create table if not exists payments (
  id            bigserial primary key,
  receipt_no    integer       not null unique default nextval('receipt_no_seq'),
  customer_id   bigint        not null references customers(id) on delete restrict,
  payment_date  date          not null,
  amount        numeric(14,2) not null check (amount > 0),
  method        text          not null default 'নগদ',
  note          text          not null default '',
  voucher_id    bigint        references vouchers(id) on delete set null,  -- ভাউচারের সাথে নেওয়া নগদ জমা হলে
  created_at    timestamptz   not null default clock_timestamp()
);
alter sequence receipt_no_seq owned by payments.receipt_no;

create unique index if not exists payments_voucher_uniq on payments (voucher_id) where voucher_id is not null;
create index if not exists payments_customer_idx on payments (customer_id, payment_date, created_at);
create index if not exists payments_date_idx     on payments (payment_date);

-- ---------- কাস্টমারভিত্তিক মোট বিল / জমা / বাকি ----------
create or replace view customer_balances as
select
  c.id,
  c.mobile,
  c.name,
  coalesce(v.total, 0)                        as total_bill,
  coalesce(p.total, 0)                        as total_paid,
  coalesce(v.total, 0) - coalesce(p.total, 0) as due,
  greatest(v.last_date, p.last_date)          as last_activity
from customers c
left join (
  select customer_id, sum(net_total) as total, max(voucher_date) as last_date
  from vouchers group by customer_id
) v on v.customer_id = c.id
left join (
  select customer_id, sum(amount) as total, max(payment_date) as last_date
  from payments group by customer_id
) p on p.customer_id = c.id;
