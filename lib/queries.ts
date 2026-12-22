import 'server-only';
import { db, type Row } from './db';

// ---------------------------------------------------------------------
// ধরন (Types)
// ---------------------------------------------------------------------
/** description = বইয়ের নাম / বিবরণ, category = কাজের ধরন (যেমন কভার ডিজাইন) */
export type InvoiceItem = { description: string; category: string; unit: string; qty: number; rate: number; amount: number };
export type PayStatus = 'paid' | 'partial' | 'unpaid' | 'overdue';

export type InvoiceInput = {
  date: string;
  dueDate: string | null;
  mobile: string;
  customerName: string;
  company: string;
  note: string;
  items: InvoiceItem[];
  grossTotal: number;
  discount: number;
  netTotal: number;
  cashPaid: number;
};

export type InvoiceDetail = {
  id: number;
  voucherNo: number;
  date: string;
  dueDate: string | null;
  customerName: string;
  company: string;
  email: string;
  address: string;
  mobile: string;
  /** পুরনো ইনভয়েসের প্রজেক্টের নাম (নতুনগুলোতে খালি) */
  bookName: string;
  grossTotal: number;
  discount: number;
  netTotal: number;
  note: string;
  /** এই ইনভয়েসের আগ পর্যন্ত ক্লায়েন্টের বাকি (সবসময় নতুন করে হিসাব হয়) */
  prevDue: number;
  /** ইনভয়েসের সাথে নেওয়া অগ্রিম/নগদ জমা */
  cashPaid: number;
  cashReceiptNo: number | null;
  status: PayStatus;
  paidAmount: number;
  items: InvoiceItem[];
};

export type InvoiceListRow = {
  voucherNo: number;
  date: string;
  dueDate: string | null;
  customerName: string;
  company: string;
  mobile: string;
  /** সারিগুলোর সংক্ষেপ (বইয়ের নাম — কাজের ধরন) */
  summary: string;
  netTotal: number;
  paidAmount: number;
  status: PayStatus;
};

export type PaymentDetail = {
  receiptNo: number;
  date: string;
  amount: number;
  method: string;
  note: string;
  customerName: string;
  company: string;
  mobile: string;
  voucherNo: number | null;
  balanceAfter: number;
};

export type LedgerRow = {
  date: string;
  kind: 'bill' | 'payment';
  refNo: number;
  project: string;
  method: string;
  note: string;
  debit: number;
  credit: number;
  balance: number;
  linkedVoucher: boolean;
};

export type Client = {
  id: number;
  mobile: string;
  name: string;
  company: string;
  email: string;
  address: string;
  due: number;
  totalBill: number;
  totalPaid: number;
  portalBlocked: boolean;
};

export type ClientBalance = {
  mobile: string;
  name: string;
  company: string;
  totalBill: number;
  totalPaid: number;
  due: number;
  lastActivity: string | null;
};

export type Service = {
  id: number; name: string; unit: string; rate: number; active: boolean; isPublic: boolean; description: string; imageUrl: string;
  compareRate: number; delivery: string; details: string; gallery: string[]; specs: string; tags: string; views: number; mockup: string;
};

const n = (v: unknown) => (v == null ? 0 : Number(v));
const s = (v: unknown) => (v == null ? '' : String(v));
const likeEscape = (q: string) => q.replace(/[\\%_]/g, (m) => '\\' + m);

function statusOf(raw: unknown, dueDate: string | null, today: string): PayStatus {
  const st = s(raw) as PayStatus;
  if (st !== 'paid' && dueDate && dueDate < today) return 'overdue';
  return st === 'paid' || st === 'partial' ? st : 'unpaid';
}

// ---------------------------------------------------------------------
// ক্লায়েন্ট
// ---------------------------------------------------------------------

/** ফর্মে মোবাইল দিলে: নাম, প্রতিষ্ঠান, এই তারিখের আগ পর্যন্ত বাকি ও মোট বাকি (এডিটে নিজের ইনভয়েস বাদ দিয়ে) */
export async function previewCustomer(mobile: string, date: string, voucherNo: number | null) {
  const sql = db();
  const rows = (await sql`
    with c as (select id, name, company from customers where mobile = ${mobile}),
    ref as (
      select coalesce((select created_at from vouchers where voucher_no = ${voucherNo}::int), now()) as t,
             (select id from vouchers where voucher_no = ${voucherNo}::int) as vid
    )
    select c.name, c.company,
      (coalesce((select sum(v.net_total) from vouchers v
                 where v.customer_id = c.id and v.id is distinct from ref.vid
                   and (v.voucher_date, v.created_at) < (${date}::date, ref.t)), 0)
       - coalesce((select sum(p.amount) from payments p
                 where p.customer_id = c.id and (ref.vid is null or p.voucher_id is distinct from ref.vid)
                   and (p.payment_date, p.created_at) < (${date}::date, ref.t)), 0))::float8 as prev_due,
      coalesce(cb.due, 0)::float8 as balance
    from c cross join ref
    left join customer_balances cb on cb.id = c.id`) as Row[];
  if (!rows.length) return { found: false, name: '', company: '', prevDue: 0, balance: 0 };
  const r = rows[0];
  return { found: true, name: s(r.name), company: s(r.company), prevDue: n(r.prev_due), balance: n(r.balance) };
}

export async function listClients(q: string, limit = 500): Promise<ClientBalance[]> {
  const sql = db();
  const query = q.trim();
  const like = '%' + likeEscape(query) + '%';
  const digits = query.replace(/\D/g, '');
  const rows = (await sql`
    select mobile, name, company, total_bill::float8 as total_bill, total_paid::float8 as total_paid, due::float8 as due,
           to_char(last_activity, 'YYYY-MM-DD') as last_activity
    from customer_balances
    where ${query} = '' or name ilike ${like} or company ilike ${like}
       or (${digits} <> '' and mobile like ${'%' + digits + '%'})
    order by due desc, name
    limit ${limit}`) as Row[];
  return rows.map((r) => ({
    mobile: s(r.mobile),
    name: s(r.name),
    company: s(r.company),
    totalBill: n(r.total_bill),
    totalPaid: n(r.total_paid),
    due: n(r.due),
    lastActivity: r.last_activity ? s(r.last_activity) : null,
  }));
}

/** ইনভয়েস ফর্মের ক্লায়েন্ট সাজেশন */
export async function clientOptions(): Promise<{ mobile: string; label: string }[]> {
  const rows = (await db()`
    select mobile, name, company from customers order by updated_at desc limit 500`) as Row[];
  return rows.map((r) => ({ mobile: s(r.mobile), label: [s(r.name), s(r.company)].filter(Boolean).join(' — ') }));
}

export async function getClient(mobile: string): Promise<Client | null> {
  const rows = (await db()`
    select c.id, c.mobile, c.name, c.company, c.email, c.address, c.portal_blocked,
           cb.due::float8 as due, cb.total_bill::float8 as total_bill, cb.total_paid::float8 as total_paid
    from customers c join customer_balances cb on cb.id = c.id
    where c.mobile = ${mobile}`) as Row[];
  if (!rows.length) return null;
  const r = rows[0];
  return {
    id: n(r.id),
    mobile: s(r.mobile),
    name: s(r.name),
    company: s(r.company),
    email: s(r.email),
    address: s(r.address),
    due: n(r.due),
    totalBill: n(r.total_bill),
    totalPaid: n(r.total_paid),
    portalBlocked: Boolean(r.portal_blocked),
  };
}

/** ক্লায়েন্টের তথ্য সেভ; মোবাইল বদলালে নতুন নম্বর অন্য কারো হলে 'taken' */
export async function saveClient(
  originalMobile: string | null,
  c: { mobile: string; name: string; company: string; email: string; address: string },
): Promise<'ok' | 'taken' | 'missing'> {
  const sql = db();
  if (!originalMobile) {
    const rows = (await sql`
      insert into customers (mobile, name, company, email, address)
      values (${c.mobile}, ${c.name}, ${c.company}, ${c.email}, ${c.address})
      on conflict (mobile) do nothing returning id`) as Row[];
    return rows.length ? 'ok' : 'taken';
  }
  if (originalMobile !== c.mobile) {
    const exists = (await sql`select 1 from customers where mobile = ${c.mobile}`) as Row[];
    if (exists.length) return 'taken';
  }
  const rows = (await sql`
    update customers set mobile = ${c.mobile}, name = ${c.name}, company = ${c.company}, email = ${c.email},
      address = ${c.address}, updated_at = now()
    where mobile = ${originalMobile} returning id`) as Row[];
  return rows.length ? 'ok' : 'missing';
}

// ---------------------------------------------------------------------
// ইনভয়েস
// ---------------------------------------------------------------------

export async function createInvoice(i: InvoiceInput): Promise<number> {
  const sql = db();
  const items = JSON.stringify(i.items.map((it, idx) => ({ position: idx + 1, ...it })));
  const rows = (await sql`
    with c as (
      insert into customers (mobile, name, company) values (${i.mobile}, ${i.customerName}, ${i.company})
      on conflict (mobile) do update set name = excluded.name,
        company = case when excluded.company <> '' then excluded.company else customers.company end, updated_at = now()
      returning id
    ), v as (
      insert into vouchers (customer_id, voucher_date, due_date, gross_total, discount, net_total, note)
      select c.id, ${i.date}::date, ${i.dueDate}::date, ${i.grossTotal}::numeric,
             ${i.discount}::numeric, ${i.netTotal}::numeric, ${i.note}::text
      from c
      returning id, voucher_no, customer_id, created_at
    ), it as (
      insert into voucher_items (voucher_id, position, description, category, unit, qty, rate, amount)
      select v.id, x.position, coalesce(x.description, ''), coalesce(x.category, ''), coalesce(x.unit, ''), x.qty, x.rate, x.amount
      from v cross join jsonb_to_recordset(${items}::jsonb)
        as x(position int, description text, category text, unit text, qty numeric, rate numeric, amount numeric)
    ), p as (
      insert into payments (customer_id, payment_date, amount, method, note, voucher_id, created_at)
      select v.customer_id, ${i.date}::date, ${i.cashPaid}::numeric, 'নগদ',
             'ইনভয়েস নং ' || v.voucher_no || '-এর সাথে জমা', v.id, v.created_at + interval '1 millisecond'
      from v where ${i.cashPaid}::numeric > 0
    )
    select voucher_no from v`) as Row[];
  return n(rows[0].voucher_no);
}

/** ইনভয়েস আপডেট — আইটেম, ক্লায়েন্ট ও সাথে নেওয়া জমা একটি স্টেটমেন্টে */
export async function updateInvoice(voucherNo: number, i: InvoiceInput): Promise<number | null> {
  const sql = db();
  const items = JSON.stringify(i.items.map((it, idx) => ({ position: idx + 1, ...it })));
  const rows = (await sql`
    with c as (
      insert into customers (mobile, name, company) values (${i.mobile}, ${i.customerName}, ${i.company})
      on conflict (mobile) do update set name = excluded.name,
        company = case when excluded.company <> '' then excluded.company else customers.company end, updated_at = now()
      returning id
    ), v as (
      update vouchers set
        customer_id = (select id from c),
        voucher_date = ${i.date}::date,
        due_date = ${i.dueDate}::date,
        gross_total = ${i.grossTotal}::numeric,
        discount = ${i.discount}::numeric,
        net_total = ${i.netTotal}::numeric,
        note = ${i.note}::text,
        updated_at = now()
      where voucher_no = ${voucherNo}::int
      returning id, voucher_no, customer_id, created_at
    ), del as (
      delete from voucher_items where voucher_id in (select id from v)
    ), it as (
      insert into voucher_items (voucher_id, position, description, category, unit, qty, rate, amount)
      select v.id, x.position, coalesce(x.description, ''), coalesce(x.category, ''), coalesce(x.unit, ''), x.qty, x.rate, x.amount
      from v cross join jsonb_to_recordset(${items}::jsonb)
        as x(position int, description text, category text, unit text, qty numeric, rate numeric, amount numeric)
    ), pu as (
      update payments p set amount = ${i.cashPaid}::numeric, payment_date = ${i.date}::date, customer_id = v.customer_id
      from v where p.voucher_id = v.id and ${i.cashPaid}::numeric > 0
    ), pd as (
      delete from payments p using v where p.voucher_id = v.id and ${i.cashPaid}::numeric <= 0
    ), pi as (
      insert into payments (customer_id, payment_date, amount, method, note, voucher_id, created_at)
      select v.customer_id, ${i.date}::date, ${i.cashPaid}::numeric, 'নগদ',
             'ইনভয়েস নং ' || v.voucher_no || '-এর সাথে জমা', v.id, v.created_at + interval '1 millisecond'
      from v
      where ${i.cashPaid}::numeric > 0 and not exists (select 1 from payments p2 where p2.voucher_id = v.id)
    )
    select voucher_no from v`) as Row[];
  return rows.length ? n(rows[0].voucher_no) : null;
}

export async function deleteInvoice(voucherNo: number): Promise<boolean> {
  const sql = db();
  const [, deleted] = (await sql.transaction([
    sql`delete from payments where voucher_id in (select id from vouchers where voucher_no = ${voucherNo}::int)`,
    sql`delete from vouchers where voucher_no = ${voucherNo}::int returning voucher_no`,
  ])) as Row[][];
  return deleted.length > 0;
}

export async function getInvoice(voucherNo: number, today: string): Promise<InvoiceDetail | null> {
  if (!Number.isInteger(voucherNo) || voucherNo <= 0) return null;
  const sql = db();
  const rows = (await sql`
    select v.id, v.voucher_no, to_char(v.voucher_date, 'YYYY-MM-DD') as date, to_char(v.due_date, 'YYYY-MM-DD') as due_date,
      c.name, c.company, c.email, c.address, c.mobile, v.book_name,
      v.gross_total::float8 as gross_total, v.discount::float8 as discount, v.net_total::float8 as net_total, v.note,
      (coalesce((select sum(v2.net_total) from vouchers v2
                 where v2.customer_id = v.customer_id
                   and (v2.voucher_date, v2.created_at) < (v.voucher_date, v.created_at)), 0)
       - coalesce((select sum(p.amount) from payments p
                 where p.customer_id = v.customer_id and p.voucher_id is distinct from v.id
                   and (p.payment_date, p.created_at) < (v.voucher_date, v.created_at)), 0))::float8 as prev_due,
      coalesce(lp.amount, 0)::float8 as cash_paid, lp.receipt_no as cash_receipt_no,
      st.status, st.paid_amount::float8 as paid_amount,
      coalesce((select json_agg(json_build_object('description', i.description, 'category', i.category, 'unit', i.unit,
                  'qty', i.qty::float8, 'rate', i.rate::float8, 'amount', i.amount::float8) order by i.position)
                from voucher_items i where i.voucher_id = v.id), '[]'::json) as items
    from vouchers v
    join customers c on c.id = v.customer_id
    join invoice_status st on st.id = v.id
    left join payments lp on lp.voucher_id = v.id
    where v.voucher_no = ${voucherNo}::int`) as Row[];
  if (!rows.length) return null;
  const r = rows[0];
  // আইটেমগুলো একই কুয়েরিতে আসে — ডাটাবেসে একবারই যেতে হয়
  const items = (Array.isArray(r.items) ? r.items : JSON.parse(s(r.items) || '[]')) as Row[];
  const dueDate = r.due_date ? s(r.due_date) : null;
  return {
    id: n(r.id),
    voucherNo: n(r.voucher_no),
    date: s(r.date),
    dueDate,
    customerName: s(r.name),
    company: s(r.company),
    email: s(r.email),
    address: s(r.address),
    mobile: s(r.mobile),
    bookName: s(r.book_name),
    grossTotal: n(r.gross_total),
    discount: n(r.discount),
    netTotal: n(r.net_total),
    note: s(r.note),
    prevDue: n(r.prev_due),
    cashPaid: n(r.cash_paid),
    cashReceiptNo: r.cash_receipt_no == null ? null : n(r.cash_receipt_no),
    status: statusOf(r.status, dueDate, today),
    paidAmount: n(r.paid_amount),
    items: items.map((it) => ({ description: s(it.description), category: s(it.category), unit: s(it.unit), qty: n(it.qty), rate: n(it.rate), amount: n(it.amount) })),
  };
}

/** এক বক্সে ইনভয়েস নং / মোবাইল / নাম / প্রতিষ্ঠান / প্রজেক্ট দিয়ে খোঁজা, সাথে অবস্থা অনুযায়ী ফিল্টার */
export async function listInvoices(opts: {
  q?: string;
  from?: string | null;
  to?: string | null;
  status?: PayStatus | null;
  today: string;
  limit?: number;
}): Promise<InvoiceListRow[]> {
  const sql = db();
  const q = (opts.q ?? '').trim();
  const like = '%' + likeEscape(q) + '%';
  let digits = q.replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(2);
  const mobileLike = digits.length >= 3 ? '%' + digits + '%' : null;
  const st = opts.status ?? null;
  const rows = (await sql`
    select v.voucher_no, to_char(v.voucher_date, 'YYYY-MM-DD') as date, to_char(v.due_date, 'YYYY-MM-DD') as due_date,
           c.name, c.company, c.mobile,
           case when v.book_name <> '' then v.book_name else coalesce((
             select string_agg(case when vi.description <> '' and vi.category <> '' then vi.description || ' — ' || vi.category
                                    else coalesce(nullif(vi.description, ''), vi.category) end, ', ' order by vi.position)
             from voucher_items vi where vi.voucher_id = v.id), '') end as summary,
           v.net_total::float8 as net_total, s.status, s.paid_amount::float8 as paid_amount
    from vouchers v
    join customers c on c.id = v.customer_id
    join invoice_status s on s.id = v.id
    where (${q} = '' or v.voucher_no::text = ${digits} or c.name ilike ${like} or c.company ilike ${like}
           or v.book_name ilike ${like}
           or exists (select 1 from voucher_items vi where vi.voucher_id = v.id and (vi.description ilike ${like} or vi.category ilike ${like}))
           or (${mobileLike}::text is not null and c.mobile like ${mobileLike}::text))
      and (${opts.from ?? null}::date is null or v.voucher_date >= ${opts.from ?? null}::date)
      and (${opts.to ?? null}::date is null or v.voucher_date <= ${opts.to ?? null}::date)
      and (${st}::text is null
           or (${st}::text = 'overdue' and s.status <> 'paid' and v.due_date < ${opts.today}::date)
           or (${st}::text = 'unpaid' and s.status <> 'paid')
           or s.status = ${st}::text)
    order by v.voucher_date desc, v.voucher_no desc
    limit ${opts.limit ?? 300}`) as Row[];
  return rows.map((r) => {
    const dueDate = r.due_date ? s(r.due_date) : null;
    return {
      voucherNo: n(r.voucher_no),
      date: s(r.date),
      dueDate,
      customerName: s(r.name),
      company: s(r.company),
      mobile: s(r.mobile),
      summary: s(r.summary),
      netTotal: n(r.net_total),
      paidAmount: n(r.paid_amount),
      status: statusOf(r.status, dueDate, opts.today),
    };
  });
}

/** আগে লেখা বইয়ের নাম ও কাজের ধরন — ফর্মে সাজেশন হিসেবে */
export async function itemSuggestions(): Promise<{ titles: string[]; categories: string[] }> {
  const sql = db();
  const [t, c] = (await sql.transaction([
    sql`select description as v from voucher_items where description <> '' group by description order by max(id) desc limit 150`,
    sql`select category as v from voucher_items where category <> '' group by category order by count(*) desc limit 60`,
  ])) as Row[][];
  return { titles: t.map((r) => s(r.v)), categories: c.map((r) => s(r.v)) };
}

// ---------------------------------------------------------------------
// সেবার তালিকা
// ---------------------------------------------------------------------

export async function listServices(onlyActive = false): Promise<Service[]> {
  const sql = db();
  // নতুন কলামগুলো (schema.sql) না থাকলেও যেন ইনভয়েস পেজ বন্ধ না হয়
  const rows = (await sql`
    select id, name, unit, rate::float8 as rate, active, public, description, image_url,
           compare_rate::float8 as compare_rate, delivery, details, gallery, specs, tags, views, mockup
    from services where (${onlyActive} = false or active) order by sort, name`.catch(
    () => sql`select id, name, unit, rate::float8 as rate, active, public, description, image_url
              from services where (${onlyActive} = false or active) order by sort, name`,
  )) as Row[];
  return rows.map((r) => ({
    id: n(r.id),
    name: s(r.name),
    unit: s(r.unit),
    rate: n(r.rate),
    active: Boolean(r.active),
    isPublic: Boolean(r.public),
    description: s(r.description),
    imageUrl: s(r.image_url),
    compareRate: n(r.compare_rate),
    delivery: s(r.delivery),
    details: s(r.details),
    gallery: Array.isArray(r.gallery) ? (r.gallery as unknown[]).map(String) : [],
    specs: s(r.specs),
    tags: s(r.tags),
    views: n(r.views),
    mockup: s(r.mockup) || 'auto',
  }));
}

export async function getService(id: number): Promise<Service | null> {
  return (await listServices(false)).find((x) => x.id === id) ?? null;
}

export async function upsertService(sv: {
  id: number | null; name: string; unit: string; rate: number; active: boolean; isPublic: boolean; description: string; imageUrl: string;
  compareRate: number; delivery: string; details: string; gallery: string[]; specs: string; tags: string; mockup: string;
}): Promise<'ok' | 'duplicate'> {
  const gallery = JSON.stringify(sv.gallery);
  const sql = db();
  const dup = (await sql`select id from services where lower(name) = lower(${sv.name}) and id is distinct from ${sv.id}::bigint`) as Row[];
  if (dup.length) return 'duplicate';
  if (sv.id) {
    await sql`update services set name = ${sv.name}, unit = ${sv.unit}, rate = ${sv.rate}::numeric, active = ${sv.active}::boolean,
      public = ${sv.isPublic}::boolean, description = ${sv.description}, image_url = ${sv.imageUrl},
      compare_rate = ${sv.compareRate}::numeric, delivery = ${sv.delivery}, details = ${sv.details}, gallery = ${gallery}::jsonb,
      specs = ${sv.specs}, tags = ${sv.tags}, mockup = ${sv.mockup}
      where id = ${sv.id}::bigint`;
  } else {
    await sql`
      insert into services (name, unit, rate, active, public, description, image_url, compare_rate, delivery, details, gallery, specs, tags, mockup, sort)
      values (${sv.name}, ${sv.unit}, ${sv.rate}::numeric, ${sv.active}::boolean, ${sv.isPublic}::boolean, ${sv.description}, ${sv.imageUrl},
              ${sv.compareRate}::numeric, ${sv.delivery}, ${sv.details}, ${gallery}::jsonb, ${sv.specs}, ${sv.tags}, ${sv.mockup},
              coalesce((select max(sort) + 1 from services), 0))`;
  }
  return 'ok';
}

export async function setServicePublic(id: number, isPublic: boolean) {
  await db()`update services set public = ${isPublic}::boolean where id = ${id}::bigint`;
}

export async function setServiceActive(id: number, active: boolean) {
  await db()`update services set active = ${active}::boolean where id = ${id}::bigint`;
}

export async function deleteService(id: number) {
  await db()`delete from services where id = ${id}::bigint`;
}

export async function addServices(list: { name: string; unit: string }[]) {
  await db()`
    insert into services (name, unit, rate, sort)
    select x.name, x.unit, 0, x.ord + coalesce((select max(sort) + 1 from services), 0) from jsonb_to_recordset(${JSON.stringify(list.map((l, i) => ({ ...l, ord: i })))}::jsonb)
      as x(name text, unit text, ord int)
    on conflict (name) do nothing`;
}

// ---------------------------------------------------------------------
// পেমেন্ট / মানি রিসিট
// ---------------------------------------------------------------------

export async function createPayment(p: { date: string; mobile: string; customerName: string; amount: number; method: string; note: string }) {
  const rows = (await db()`
    with c as (
      insert into customers (mobile, name) values (${p.mobile}, ${p.customerName})
      on conflict (mobile) do update
        set name = case when excluded.name <> '' then excluded.name else customers.name end, updated_at = now()
      returning id
    )
    insert into payments (customer_id, payment_date, amount, method, note)
    select c.id, ${p.date}::date, ${p.amount}::numeric, ${p.method}::text, ${p.note}::text from c
    returning receipt_no`) as Row[];
  return n(rows[0].receipt_no);
}

export async function getPayment(receiptNo: number): Promise<PaymentDetail | null> {
  if (!Number.isInteger(receiptNo) || receiptNo <= 0) return null;
  const rows = (await db()`
    select p.receipt_no, to_char(p.payment_date, 'YYYY-MM-DD') as date, p.amount::float8 as amount, p.method, p.note,
      c.name, c.company, c.mobile, v.voucher_no,
      (coalesce((select sum(v2.net_total) from vouchers v2
                 where v2.customer_id = p.customer_id
                   and (v2.voucher_date, v2.created_at) <= (p.payment_date, p.created_at)), 0)
       - coalesce((select sum(p2.amount) from payments p2
                 where p2.customer_id = p.customer_id
                   and (p2.payment_date, p2.created_at) <= (p.payment_date, p.created_at)), 0))::float8 as balance_after
    from payments p
    join customers c on c.id = p.customer_id
    left join vouchers v on v.id = p.voucher_id
    where p.receipt_no = ${receiptNo}::int`) as Row[];
  if (!rows.length) return null;
  const r = rows[0];
  return {
    receiptNo: n(r.receipt_no),
    date: s(r.date),
    amount: n(r.amount),
    method: s(r.method),
    note: s(r.note),
    customerName: s(r.name),
    company: s(r.company),
    mobile: s(r.mobile),
    voucherNo: r.voucher_no == null ? null : n(r.voucher_no),
    balanceAfter: n(r.balance_after),
  };
}

export async function listRecentPayments(limit = 15) {
  const rows = (await db()`
    select p.receipt_no, to_char(p.payment_date, 'YYYY-MM-DD') as date, p.amount::float8 as amount, p.method,
           c.name, c.company, c.mobile, v.voucher_no
    from payments p join customers c on c.id = p.customer_id left join vouchers v on v.id = p.voucher_id
    order by p.created_at desc limit ${limit}`) as Row[];
  return rows.map((r) => ({
    receiptNo: n(r.receipt_no),
    date: s(r.date),
    amount: n(r.amount),
    method: s(r.method),
    customerName: s(r.name),
    company: s(r.company),
    mobile: s(r.mobile),
    voucherNo: r.voucher_no == null ? null : n(r.voucher_no),
  }));
}

export type PaymentListRow = {
  receiptNo: number;
  date: string;
  time: string;
  amount: number;
  method: string;
  note: string;
  customerName: string;
  company: string;
  mobile: string;
  voucherNo: number | null;
  balanceAfter: number;
};

/** পেমেন্ট তালিকা — নাম, মোবাইল, নোট, রিসিট নং বা টাকার পরিমাণ দিয়ে খোঁজা */
export async function listPayments(opts: { q?: string; from?: string | null; to?: string | null; limit?: number }): Promise<PaymentListRow[]> {
  const q = (opts.q ?? '').trim();
  const like = '%' + likeEscape(q) + '%';
  let digits = q.replace(/[^0-9]/g, '');
  if (digits.startsWith('880')) digits = digits.slice(2);
  const rows = (await db()`
    select p.receipt_no, to_char(p.payment_date, 'YYYY-MM-DD') as date,
      to_char(p.created_at at time zone 'Asia/Dhaka', 'HH12:MI AM') as time,
      p.amount::float8 as amount, p.method, p.note, c.name, c.company, c.mobile, v.voucher_no,
      (coalesce((select sum(v2.net_total) from vouchers v2
                 where v2.customer_id = p.customer_id
                   and (v2.voucher_date, v2.created_at) <= (p.payment_date, p.created_at)), 0)
       - coalesce((select sum(p2.amount) from payments p2
                 where p2.customer_id = p.customer_id
                   and (p2.payment_date, p2.created_at) <= (p.payment_date, p.created_at)), 0))::float8 as balance_after
    from payments p
    join customers c on c.id = p.customer_id
    left join vouchers v on v.id = p.voucher_id
    where (${q} = '' or c.name ilike ${like} or c.company ilike ${like} or p.note ilike ${like} or p.method ilike ${like}
           or (${digits} <> '' and (c.mobile like ${'%' + digits + '%'} or p.receipt_no::text = ${digits}
                                    or trunc(p.amount)::text = ${digits})))
      and (${opts.from ?? null}::date is null or p.payment_date >= ${opts.from ?? null}::date)
      and (${opts.to ?? null}::date is null or p.payment_date <= ${opts.to ?? null}::date)
    order by p.payment_date desc, p.created_at desc
    limit ${opts.limit ?? 500}`) as Row[];
  return rows.map((r) => ({
    receiptNo: n(r.receipt_no),
    date: s(r.date),
    time: s(r.time),
    amount: n(r.amount),
    method: s(r.method),
    note: s(r.note),
    customerName: s(r.name),
    company: s(r.company),
    mobile: s(r.mobile),
    voucherNo: r.voucher_no == null ? null : n(r.voucher_no),
    balanceAfter: n(r.balance_after),
  }));
}

/** শুধু আলাদা জমা মোছা যায়; ইনভয়েসের সাথে নেওয়া জমা ইনভয়েস এডিট করে বদলাতে হয় */
export async function deletePayment(receiptNo: number): Promise<'deleted' | 'linked' | 'missing'> {
  const rows = (await db()`
    with t as (select id, voucher_id from payments where receipt_no = ${receiptNo}::int),
    d as (delete from payments where id in (select id from t where voucher_id is null) returning id)
    select (select count(*) from t)::int as found, (select count(*) from d)::int as deleted`) as Row[];
  if (n(rows[0].deleted) > 0) return 'deleted';
  return n(rows[0].found) > 0 ? 'linked' : 'missing';
}

// ---------------------------------------------------------------------
// স্টেটমেন্ট (লেজার)
// ---------------------------------------------------------------------

export async function getLedger(customerId: number, from: string | null, to: string | null) {
  const sql = db();
  const [rows, ob] = (await sql.transaction([
    sql`
      with tx as (
        select v.voucher_date as d, v.created_at as t, 0 as kind, v.voucher_no as ref_no,
          case when v.book_name <> '' then v.book_name else coalesce((
             select string_agg(case when vi.description <> '' and vi.category <> '' then vi.description || ' — ' || vi.category
                                    else coalesce(nullif(vi.description, ''), vi.category) end, ', ' order by vi.position)
             from voucher_items vi where vi.voucher_id = v.id), '') end as project,
          '' as method, v.note as note, v.net_total as debit, 0::numeric as credit, false as linked
        from vouchers v where v.customer_id = ${customerId}::bigint
        union all
        select p.payment_date, p.created_at, 1, p.receipt_no, '', p.method, p.note,
          0::numeric, p.amount, p.voucher_id is not null
        from payments p where p.customer_id = ${customerId}::bigint
      ), ordered as (
        select *, sum(debit - credit) over (order by d, t, kind, ref_no rows between unbounded preceding and current row) as balance
        from tx
      )
      select to_char(d, 'YYYY-MM-DD') as date, kind, ref_no, project, method, note, linked,
             debit::float8 as debit, credit::float8 as credit, balance::float8 as balance
      from ordered
      where (${from}::date is null or d >= ${from}::date) and (${to}::date is null or d <= ${to}::date)
      order by d, t, kind, ref_no`,
    sql`
      select case when ${from}::date is null then 0 else
        (coalesce((select sum(net_total) from vouchers where customer_id = ${customerId}::bigint and voucher_date < ${from}::date), 0)
         - coalesce((select sum(amount) from payments where customer_id = ${customerId}::bigint and payment_date < ${from}::date), 0))
      end::float8 as opening`,
  ])) as Row[][];
  return {
    opening: n(ob[0]?.opening),
    rows: rows.map(
      (r): LedgerRow => ({
        date: s(r.date),
        kind: n(r.kind) === 0 ? 'bill' : 'payment',
        refNo: n(r.ref_no),
        project: s(r.project),
        method: s(r.method),
        note: s(r.note),
        debit: n(r.debit),
        credit: n(r.credit),
        balance: n(r.balance),
        linkedVoucher: Boolean(r.linked),
      }),
    ),
  };
}

// ---------------------------------------------------------------------
// ড্যাশবোর্ড
// ---------------------------------------------------------------------

export async function dashboardStats(today: string, monthStart: string) {
  const sql = db();
  const [main, months] = (await sql.transaction([
    sql`
      select
        (select coalesce(sum(net_total), 0) from vouchers where voucher_date >= ${monthStart}::date)::float8 as billed_month,
        (select count(*) from vouchers where voucher_date >= ${monthStart}::date)::int as count_month,
        (select coalesce(sum(amount), 0) from payments where payment_date >= ${monthStart}::date)::float8 as collected_month,
        (select coalesce(sum(amount), 0) from payments where payment_date = ${today}::date)::float8 as collected_today,
        (select coalesce(sum(due), 0) from customer_balances where due > 0)::float8 as total_due,
        (select count(*) from customer_balances where due > 0)::int as due_clients,
        (select count(*) from vouchers v join invoice_status s on s.id = v.id
           where s.status <> 'paid' and v.due_date < ${today}::date)::int as overdue_count,
        (select coalesce(sum(s.net_total - s.paid_amount), 0) from vouchers v join invoice_status s on s.id = v.id
           where s.status <> 'paid' and v.due_date < ${today}::date)::float8 as overdue_amount`,
    sql`
      with m as (
        select generate_series(date_trunc('month', ${today}::date) - interval '5 months',
                               date_trunc('month', ${today}::date), interval '1 month')::date as m
      )
      select to_char(m.m, 'YYYY-MM') as ym,
        coalesce((select sum(net_total) from vouchers where date_trunc('month', voucher_date)::date = m.m), 0)::float8 as billed,
        coalesce((select sum(amount) from payments where date_trunc('month', payment_date)::date = m.m), 0)::float8 as collected
      from m order by m.m`,
  ])) as Row[][];
  const r = main[0];
  return {
    billedMonth: n(r.billed_month),
    countMonth: n(r.count_month),
    collectedMonth: n(r.collected_month),
    collectedToday: n(r.collected_today),
    totalDue: n(r.total_due),
    dueClients: n(r.due_clients),
    overdueCount: n(r.overdue_count),
    overdueAmount: n(r.overdue_amount),
    months: months.map((m) => ({ ym: s(m.ym), billed: n(m.billed), collected: n(m.collected) })),
  };
}

// ---------------------------------------------------------------------
// রিপোর্ট
// ---------------------------------------------------------------------

export type ReportLine = {
  voucherNo: number;
  date: string;
  mobile: string;
  customerName: string;
  company: string;
  description: string;
  category: string;
  unit: string;
  qty: number;
  rate: number;
  /** ছাড়ের আগে */
  gross: number;
  /** ইনভয়েসের ছাড় আনুপাতিক হারে বাদ দিয়ে */
  net: number;
};

/**
 * রিপোর্টের জন্য ইনভয়েসের প্রতিটি সারি।
 * category: '' = সব, '__none' = ধরন দেওয়া নেই এমন সারি; mobile: null = সব ক্লায়েন্ট
 */
export async function reportLines(f: { from: string | null; to: string | null; category: string; mobile: string | null }): Promise<ReportLine[]> {
  const rows = (await db()`
    select v.voucher_no, to_char(v.voucher_date, 'YYYY-MM-DD') as date, c.mobile, c.name, c.company,
      i.description, i.category, i.unit, i.qty::float8 as qty, i.rate::float8 as rate, i.amount::float8 as gross,
      round(i.amount * case when v.gross_total > 0 then v.net_total / v.gross_total else 1 end, 2)::float8 as net
    from vouchers v
    join customers c on c.id = v.customer_id
    join voucher_items i on i.voucher_id = v.id
    where (${f.from}::date is null or v.voucher_date >= ${f.from}::date)
      and (${f.to}::date is null or v.voucher_date <= ${f.to}::date)
      and (${f.category} = '' or (${f.category} = '__none' and i.category = '') or lower(i.category) = lower(${f.category}))
      and (${f.mobile}::text is null or c.mobile = ${f.mobile}::text)
    order by v.voucher_date, v.voucher_no, i.position
    limit 20000`) as Row[];
  return rows.map((r) => ({
    voucherNo: n(r.voucher_no),
    date: s(r.date),
    mobile: s(r.mobile),
    customerName: s(r.name),
    company: s(r.company),
    description: s(r.description),
    category: s(r.category),
    unit: s(r.unit),
    qty: n(r.qty),
    rate: n(r.rate),
    gross: n(r.gross),
    net: n(r.net),
  }));
}

/** ফিল্টারের সাজেশন: ব্যবহার হওয়া কাজের ধরন */
export async function usedCategories(): Promise<string[]> {
  const rows = (await db()`
    select category from voucher_items where category <> '' group by category order by count(*) desc limit 200`) as Row[];
  return rows.map((r) => s(r.category));
}

// ---------------------------------------------------------------------
// ক্লায়েন্ট পোর্টাল (শুধু নিজের ডাটা)
// ---------------------------------------------------------------------

export async function clientInvoices(customerId: number, today: string): Promise<InvoiceListRow[]> {
  const rows = (await db()`
    select v.voucher_no, to_char(v.voucher_date, 'YYYY-MM-DD') as date, to_char(v.due_date, 'YYYY-MM-DD') as due_date,
      c.name, c.company, c.mobile,
      case when v.book_name <> '' then v.book_name else coalesce((
        select string_agg(case when vi.description <> '' and vi.category <> '' then vi.description || ' — ' || vi.category
                               else coalesce(nullif(vi.description, ''), vi.category) end, ', ' order by vi.position)
        from voucher_items vi where vi.voucher_id = v.id), '') end as summary,
      v.net_total::float8 as net_total, s.status, s.paid_amount::float8 as paid_amount
    from vouchers v join customers c on c.id = v.customer_id join invoice_status s on s.id = v.id
    where v.customer_id = ${customerId}::bigint
    order by v.voucher_date desc, v.voucher_no desc`) as Row[];
  return rows.map((r) => {
    const dueDate = r.due_date ? s(r.due_date) : null;
    return {
      voucherNo: n(r.voucher_no),
      date: s(r.date),
      dueDate,
      customerName: s(r.name),
      company: s(r.company),
      mobile: s(r.mobile),
      summary: s(r.summary),
      netTotal: n(r.net_total),
      paidAmount: n(r.paid_amount),
      status: statusOf(r.status, dueDate, today),
    };
  });
}

export async function clientPayments(customerId: number) {
  const rows = (await db()`
    select p.receipt_no, to_char(p.payment_date, 'YYYY-MM-DD') as date, p.amount::float8 as amount, p.method, p.note
    from payments p where p.customer_id = ${customerId}::bigint
    order by p.payment_date desc, p.created_at desc`) as Row[];
  return rows.map((r) => ({ receiptNo: n(r.receipt_no), date: s(r.date), amount: n(r.amount), method: s(r.method), note: s(r.note) }));
}

/** পোর্টালে ইনভয়েস দেখার আগে: এটা কি এই ক্লায়েন্টের? */
export async function invoiceBelongsTo(voucherNo: number, customerId: number): Promise<boolean> {
  if (!Number.isInteger(voucherNo) || voucherNo <= 0) return false;
  const rows = (await db()`
    select 1 from vouchers where voucher_no = ${voucherNo}::int and customer_id = ${customerId}::bigint`) as Row[];
  return rows.length > 0;
}
