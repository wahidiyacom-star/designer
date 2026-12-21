import 'server-only';
import { db, type Row } from './db';

// ---------------------------------------------------------------------
// ধরন (Types)
// ---------------------------------------------------------------------
export type VoucherItem = { description: string; qty: number; rate: number; amount: number };

export type VoucherInput = {
  date: string;
  mobile: string;
  customerName: string;
  bookName: string;
  note: string;
  items: VoucherItem[];
  grossTotal: number;
  discount: number;
  netTotal: number;
  cashPaid: number;
};

export type VoucherDetail = {
  id: number;
  voucherNo: number;
  date: string;
  customerName: string;
  mobile: string;
  bookName: string;
  grossTotal: number;
  discount: number;
  netTotal: number;
  note: string;
  /** এই ভাউচারের আগ পর্যন্ত কাস্টমারের বাকি (সবসময় ডাটাবেস থেকে নতুন করে হিসাব হয়) */
  prevDue: number;
  /** ভাউচারের সাথে নেওয়া নগদ জমা */
  cashPaid: number;
  cashReceiptNo: number | null;
  items: VoucherItem[];
};

export type VoucherListRow = {
  voucherNo: number;
  date: string;
  customerName: string;
  mobile: string;
  bookName: string;
  netTotal: number;
  cashPaid: number;
};

export type PaymentDetail = {
  receiptNo: number;
  date: string;
  amount: number;
  method: string;
  note: string;
  customerName: string;
  mobile: string;
  voucherNo: number | null;
  /** এই জমার পর কাস্টমারের বাকি */
  balanceAfter: number;
};

export type LedgerRow = {
  date: string;
  kind: 'bill' | 'payment';
  refNo: number;
  particular: string;
  debit: number;
  credit: number;
  balance: number;
  linkedVoucher: boolean;
};

export type CustomerBalance = {
  mobile: string;
  name: string;
  totalBill: number;
  totalPaid: number;
  due: number;
  lastActivity: string | null;
};

const n = (v: unknown) => (v == null ? 0 : Number(v));
const s = (v: unknown) => (v == null ? '' : String(v));
const likeEscape = (q: string) => q.replace(/[\\%_]/g, (m) => '\\' + m);

function mapListRow(r: Row): VoucherListRow {
  return {
    voucherNo: n(r.voucher_no),
    date: s(r.date),
    customerName: s(r.name),
    mobile: s(r.mobile),
    bookName: s(r.book_name),
    netTotal: n(r.net_total),
    cashPaid: n(r.cash_paid),
  };
}

// ---------------------------------------------------------------------
// কাস্টমার
// ---------------------------------------------------------------------

/**
 * ফর্মে মোবাইল দিলে: নাম, এই তারিখের আগ পর্যন্ত বাকি, আর মোট বাকি।
 * এডিটের সময় voucherNo দিলে ওই ভাউচার ও তার নগদ জমা বাদ দিয়ে হিসাব হয় (আগের সিস্টেমে দুইবার যোগ হতো)।
 */
export async function previewCustomer(mobile: string, date: string, voucherNo: number | null) {
  const sql = db();
  const rows = (await sql`
    with c as (select id, name from customers where mobile = ${mobile}),
    ref as (
      select coalesce((select created_at from vouchers where voucher_no = ${voucherNo}::int), now()) as t,
             (select id from vouchers where voucher_no = ${voucherNo}::int) as vid
    )
    select c.name,
      (coalesce((select sum(v.net_total) from vouchers v
                 where v.customer_id = c.id and v.id is distinct from ref.vid
                   and (v.voucher_date, v.created_at) < (${date}::date, ref.t)), 0)
       - coalesce((select sum(p.amount) from payments p
                 where p.customer_id = c.id and (ref.vid is null or p.voucher_id is distinct from ref.vid)
                   and (p.payment_date, p.created_at) < (${date}::date, ref.t)), 0))::float8 as prev_due,
      coalesce(cb.due, 0)::float8 as balance
    from c cross join ref
    left join customer_balances cb on cb.id = c.id`) as Row[];
  if (!rows.length) return { found: false, name: '', prevDue: 0, balance: 0 };
  return { found: true, name: s(rows[0].name), prevDue: n(rows[0].prev_due), balance: n(rows[0].balance) };
}

export async function listCustomers(q: string, limit = 500): Promise<CustomerBalance[]> {
  const sql = db();
  const query = q.trim();
  const like = '%' + likeEscape(query) + '%';
  const digits = query.replace(/\D/g, '');
  const rows = (await sql`
    select mobile, name, total_bill::float8 as total_bill, total_paid::float8 as total_paid, due::float8 as due,
           to_char(last_activity, 'YYYY-MM-DD') as last_activity
    from customer_balances
    where ${query} = '' or name ilike ${like} or (${digits} <> '' and mobile like ${'%' + digits + '%'})
    order by due desc, name
    limit ${limit}`) as Row[];
  return rows.map((r) => ({
    mobile: s(r.mobile),
    name: s(r.name),
    totalBill: n(r.total_bill),
    totalPaid: n(r.total_paid),
    due: n(r.due),
    lastActivity: r.last_activity ? s(r.last_activity) : null,
  }));
}

export async function getCustomer(mobile: string) {
  const sql = db();
  const rows = (await sql`
    select id, mobile, name, due::float8 as due from customer_balances where mobile = ${mobile}`) as Row[];
  if (!rows.length) return null;
  return { id: n(rows[0].id), mobile: s(rows[0].mobile), name: s(rows[0].name), due: n(rows[0].due) };
}

// ---------------------------------------------------------------------
// ভাউচার
// ---------------------------------------------------------------------

export async function createVoucher(i: VoucherInput): Promise<number> {
  const sql = db();
  const items = JSON.stringify(i.items.map((it, idx) => ({ position: idx + 1, ...it })));
  const rows = (await sql`
    with c as (
      insert into customers (mobile, name) values (${i.mobile}, ${i.customerName})
      on conflict (mobile) do update set name = excluded.name, updated_at = now()
      returning id
    ), v as (
      insert into vouchers (customer_id, voucher_date, book_name, gross_total, discount, net_total, note)
      select c.id, ${i.date}::date, ${i.bookName}::text, ${i.grossTotal}::numeric, ${i.discount}::numeric,
             ${i.netTotal}::numeric, ${i.note}::text
      from c
      returning id, voucher_no, customer_id, created_at
    ), it as (
      insert into voucher_items (voucher_id, position, description, qty, rate, amount)
      select v.id, x.position, x.description, x.qty, x.rate, x.amount
      from v cross join jsonb_to_recordset(${items}::jsonb)
        as x(position int, description text, qty numeric, rate numeric, amount numeric)
    ), p as (
      insert into payments (customer_id, payment_date, amount, method, note, voucher_id, created_at)
      select v.customer_id, ${i.date}::date, ${i.cashPaid}::numeric, 'নগদ',
             'ভাউচার নং ' || v.voucher_no || '-এ নগদ জমা', v.id, v.created_at + interval '1 millisecond'
      from v where ${i.cashPaid}::numeric > 0
    )
    select voucher_no from v`) as Row[];
  return n(rows[0].voucher_no);
}

/** ভাউচার আপডেট — আইটেম, কাস্টমার ও নগদ জমা একসাথে (একটি স্টেটমেন্টে, তাই আধা-সেভ হওয়ার ভয় নেই) */
export async function updateVoucher(voucherNo: number, i: VoucherInput): Promise<number | null> {
  const sql = db();
  const items = JSON.stringify(i.items.map((it, idx) => ({ position: idx + 1, ...it })));
  const rows = (await sql`
    with c as (
      insert into customers (mobile, name) values (${i.mobile}, ${i.customerName})
      on conflict (mobile) do update set name = excluded.name, updated_at = now()
      returning id
    ), v as (
      update vouchers set
        customer_id = (select id from c),
        voucher_date = ${i.date}::date,
        book_name = ${i.bookName}::text,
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
      insert into voucher_items (voucher_id, position, description, qty, rate, amount)
      select v.id, x.position, x.description, x.qty, x.rate, x.amount
      from v cross join jsonb_to_recordset(${items}::jsonb)
        as x(position int, description text, qty numeric, rate numeric, amount numeric)
    ), pu as (
      update payments p set amount = ${i.cashPaid}::numeric, payment_date = ${i.date}::date, customer_id = v.customer_id
      from v where p.voucher_id = v.id and ${i.cashPaid}::numeric > 0
    ), pd as (
      delete from payments p using v where p.voucher_id = v.id and ${i.cashPaid}::numeric <= 0
    ), pi as (
      insert into payments (customer_id, payment_date, amount, method, note, voucher_id, created_at)
      select v.customer_id, ${i.date}::date, ${i.cashPaid}::numeric, 'নগদ',
             'ভাউচার নং ' || v.voucher_no || '-এ নগদ জমা', v.id, v.created_at + interval '1 millisecond'
      from v
      where ${i.cashPaid}::numeric > 0 and not exists (select 1 from payments p2 where p2.voucher_id = v.id)
    )
    select voucher_no from v`) as Row[];
  return rows.length ? n(rows[0].voucher_no) : null;
}

export async function deleteVoucher(voucherNo: number): Promise<boolean> {
  const sql = db();
  const [, deleted] = (await sql.transaction([
    sql`delete from payments where voucher_id in (select id from vouchers where voucher_no = ${voucherNo}::int)`,
    sql`delete from vouchers where voucher_no = ${voucherNo}::int returning voucher_no`,
  ])) as Row[][];
  return deleted.length > 0;
}

export async function getVoucher(voucherNo: number): Promise<VoucherDetail | null> {
  if (!Number.isInteger(voucherNo) || voucherNo <= 0) return null;
  const sql = db();
  const rows = (await sql`
    select v.id, v.voucher_no, to_char(v.voucher_date, 'YYYY-MM-DD') as date, c.name, c.mobile, v.book_name,
      v.gross_total::float8 as gross_total, v.discount::float8 as discount, v.net_total::float8 as net_total, v.note,
      (coalesce((select sum(v2.net_total) from vouchers v2
                 where v2.customer_id = v.customer_id
                   and (v2.voucher_date, v2.created_at) < (v.voucher_date, v.created_at)), 0)
       - coalesce((select sum(p.amount) from payments p
                 where p.customer_id = v.customer_id and p.voucher_id is distinct from v.id
                   and (p.payment_date, p.created_at) < (v.voucher_date, v.created_at)), 0))::float8 as prev_due,
      coalesce(lp.amount, 0)::float8 as cash_paid,
      lp.receipt_no as cash_receipt_no
    from vouchers v
    join customers c on c.id = v.customer_id
    left join payments lp on lp.voucher_id = v.id
    where v.voucher_no = ${voucherNo}::int`) as Row[];
  if (!rows.length) return null;
  const r = rows[0];
  const items = (await sql`
    select description, qty::float8 as qty, rate::float8 as rate, amount::float8 as amount
    from voucher_items where voucher_id = ${n(r.id)}::bigint order by position`) as Row[];
  return {
    id: n(r.id),
    voucherNo: n(r.voucher_no),
    date: s(r.date),
    customerName: s(r.name),
    mobile: s(r.mobile),
    bookName: s(r.book_name),
    grossTotal: n(r.gross_total),
    discount: n(r.discount),
    netTotal: n(r.net_total),
    note: s(r.note),
    prevDue: n(r.prev_due),
    cashPaid: n(r.cash_paid),
    cashReceiptNo: r.cash_receipt_no == null ? null : n(r.cash_receipt_no),
    items: items.map((it) => ({ description: s(it.description), qty: n(it.qty), rate: n(it.rate), amount: n(it.amount) })),
  };
}

/** একটি বক্সেই ভাউচার নং / মোবাইল / নাম / প্রজেক্টের নাম দিয়ে খোঁজা */
export async function listVouchers(opts: { q?: string; from?: string | null; to?: string | null; limit?: number }) {
  const sql = db();
  const q = (opts.q ?? '').trim();
  const like = '%' + likeEscape(q) + '%';
  let digits = q.replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(2);
  const mobileLike = digits.length >= 3 ? '%' + digits + '%' : null;
  const rows = (await sql`
    select v.voucher_no, to_char(v.voucher_date, 'YYYY-MM-DD') as date, c.name, c.mobile, v.book_name,
           v.net_total::float8 as net_total, coalesce(p.amount, 0)::float8 as cash_paid
    from vouchers v
    join customers c on c.id = v.customer_id
    left join payments p on p.voucher_id = v.id
    where (${q} = '' or v.voucher_no::text = ${q} or c.name ilike ${like} or v.book_name ilike ${like}
           or (${mobileLike}::text is not null and c.mobile like ${mobileLike}::text))
      and (${opts.from ?? null}::date is null or v.voucher_date >= ${opts.from ?? null}::date)
      and (${opts.to ?? null}::date is null or v.voucher_date <= ${opts.to ?? null}::date)
    order by v.voucher_date desc, v.voucher_no desc
    limit ${opts.limit ?? 200}`) as Row[];
  return rows.map(mapListRow);
}

export async function itemSuggestions(): Promise<string[]> {
  const sql = db();
  const rows = (await sql`
    select description from voucher_items group by description order by count(*) desc limit 80`) as Row[];
  return rows.map((r) => s(r.description));
}

// ---------------------------------------------------------------------
// জমা / মানি রিসিট
// ---------------------------------------------------------------------

export async function createPayment(p: { date: string; mobile: string; customerName: string; amount: number; method: string; note: string }) {
  const sql = db();
  const rows = (await sql`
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
  const sql = db();
  const rows = (await sql`
    select p.receipt_no, to_char(p.payment_date, 'YYYY-MM-DD') as date, p.amount::float8 as amount, p.method, p.note,
      c.name, c.mobile, v.voucher_no,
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
    mobile: s(r.mobile),
    voucherNo: r.voucher_no == null ? null : n(r.voucher_no),
    balanceAfter: n(r.balance_after),
  };
}

export async function listRecentPayments(limit = 15) {
  const sql = db();
  const rows = (await sql`
    select p.receipt_no, to_char(p.payment_date, 'YYYY-MM-DD') as date, p.amount::float8 as amount, p.method,
           c.name, c.mobile, v.voucher_no
    from payments p join customers c on c.id = p.customer_id left join vouchers v on v.id = p.voucher_id
    order by p.created_at desc limit ${limit}`) as Row[];
  return rows.map((r) => ({
    receiptNo: n(r.receipt_no),
    date: s(r.date),
    amount: n(r.amount),
    method: s(r.method),
    customerName: s(r.name),
    mobile: s(r.mobile),
    voucherNo: r.voucher_no == null ? null : n(r.voucher_no),
  }));
}

/** শুধু আলাদা জমা মোছা যায়; ভাউচারের নগদ জমা ভাউচার এডিট করে বদলাতে হয় */
export async function deletePayment(receiptNo: number): Promise<'deleted' | 'linked' | 'missing'> {
  const sql = db();
  const rows = (await sql`
    with t as (select id, voucher_id from payments where receipt_no = ${receiptNo}::int),
    d as (delete from payments where id in (select id from t where voucher_id is null) returning id)
    select (select count(*) from t)::int as found, (select count(*) from d)::int as deleted`) as Row[];
  if (n(rows[0].deleted) > 0) return 'deleted';
  return n(rows[0].found) > 0 ? 'linked' : 'missing';
}

// ---------------------------------------------------------------------
// লেজার
// ---------------------------------------------------------------------

export async function getLedger(customerId: number, from: string | null, to: string | null) {
  const sql = db();
  const [rows, ob] = (await sql.transaction([
    sql`
      with tx as (
        select v.voucher_date as d, v.created_at as t, 0 as kind, v.voucher_no as ref_no,
          'বিল — ভাউচার নং ' || v.voucher_no
            || case when v.book_name <> '' then ' (প্রজেক্ট: ' || v.book_name || ')' else '' end as particular,
          v.net_total as debit, 0::numeric as credit, false as linked
        from vouchers v where v.customer_id = ${customerId}::bigint
        union all
        select p.payment_date, p.created_at, 1, p.receipt_no,
          'জমা — রিসিট নং ' || p.receipt_no || ' (' || p.method || ')'
            || case when p.note <> '' then ' — ' || p.note else '' end,
          0::numeric, p.amount, p.voucher_id is not null
        from payments p where p.customer_id = ${customerId}::bigint
      ), ordered as (
        select *, sum(debit - credit) over (order by d, t, kind, ref_no rows between unbounded preceding and current row) as balance
        from tx
      )
      select to_char(d, 'YYYY-MM-DD') as date, kind, ref_no, particular, linked,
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
        particular: s(r.particular),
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
  const rows = (await sql`
    select
      (select coalesce(sum(net_total), 0) from vouchers where voucher_date = ${today}::date)::float8 as sales_today,
      (select count(*) from vouchers where voucher_date = ${today}::date)::int as count_today,
      (select coalesce(sum(amount), 0) from payments where payment_date = ${today}::date)::float8 as collected_today,
      (select coalesce(sum(net_total), 0) from vouchers where voucher_date >= ${monthStart}::date)::float8 as sales_month,
      (select coalesce(sum(amount), 0) from payments where payment_date >= ${monthStart}::date)::float8 as collected_month,
      (select coalesce(sum(due), 0) from customer_balances where due > 0)::float8 as total_due,
      (select count(*) from customer_balances where due > 0)::int as due_customers`) as Row[];
  const r = rows[0];
  return {
    salesToday: n(r.sales_today),
    countToday: n(r.count_today),
    collectedToday: n(r.collected_today),
    salesMonth: n(r.sales_month),
    collectedMonth: n(r.collected_month),
    totalDue: n(r.total_due),
    dueCustomers: n(r.due_customers),
  };
}
