import { NextResponse } from 'next/server';
import { isAuthed } from '@/lib/auth';
import { db, type Row } from '@/lib/db';
import { buildImport, type DateOrder } from '@/lib/importSheets';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: 'আগে লগইন করুন।' }, { status: 401 });

  const form = await req.formData();
  const inv = form.get('invoices');
  const pay = form.get('payments');
  const order: DateOrder = form.get('dateOrder') === 'MDY' ? 'MDY' : 'DMY';
  const dryRun = form.get('dryRun') === '1';

  if (!(inv instanceof File) || inv.size === 0) return NextResponse.json({ error: 'ইনভয়েস শিটের (Sheet1) CSV ফাইল দিন।' }, { status: 400 });
  const invText = await inv.text();
  const payText = pay instanceof File && pay.size > 0 ? await pay.text() : '';

  const data = buildImport(invText, payText, order);
  const summary = {
    customers: data.customers.length,
    vouchers: data.vouchers.length,
    items: data.items.length,
    payments: data.payments.length,
    linkedPayments: data.payments.filter((p) => p.voucher_no != null).length,
    totalBill: Math.round(data.vouchers.reduce((s, v) => s + v.net, 0)),
    totalPaid: Math.round(data.payments.reduce((s, p) => s + p.amount, 0)),
    warnings: data.warnings.slice(0, 200),
    warningCount: data.warnings.length,
    sample: data.vouchers.slice(0, 5).map((v) => ({ no: v.voucher_no, date: v.d, mobile: v.mobile, net: v.net })),
  };
  if (dryRun) return NextResponse.json({ ok: true, dryRun: true, summary });
  if (!data.vouchers.length && !data.payments.length) return NextResponse.json({ error: 'ইমপোর্ট করার মতো কোনো ডাটা পাওয়া যায়নি।' }, { status: 400 });

  const sql = db();
  try {
    const existing = (await sql`select (select count(*) from vouchers)::int as v, (select count(*) from payments)::int as p`) as Row[];
    if (Number(existing[0].v) > 0 || Number(existing[0].p) > 0) {
      return NextResponse.json(
        { error: 'ডাটাবেসে আগে থেকেই ইনভয়েস/পেমেন্ট আছে। দুইবার ইমপোর্ট হওয়া ঠেকাতে শুধু খালি ডাটাবেসে ইমপোর্ট করা যায়।' },
        { status: 409 },
      );
    }

    await sql.transaction([
      sql`
        insert into customers (mobile, name)
        select x.mobile, x.name from jsonb_to_recordset(${JSON.stringify(data.customers)}::jsonb) as x(mobile text, name text)
        on conflict (mobile) do update set name = case when excluded.name <> '' then excluded.name else customers.name end`,
      sql`
        insert into vouchers (voucher_no, customer_id, voucher_date, book_name, gross_total, discount, net_total, created_at)
        select x.voucher_no, c.id, x.d::date, x.book, x.gross, x.discount, x.net, x.created_at::timestamptz
        from jsonb_to_recordset(${JSON.stringify(data.vouchers)}::jsonb)
          as x(voucher_no int, mobile text, d text, book text, gross numeric, discount numeric, net numeric, created_at text)
        join customers c on c.mobile = x.mobile`,
      sql`
        insert into voucher_items (voucher_id, position, description, qty, rate, amount)
        select v.id, x.position, x.description, x.qty, x.rate, x.amount
        from jsonb_to_recordset(${JSON.stringify(data.items)}::jsonb)
          as x(voucher_no int, position int, description text, qty numeric, rate numeric, amount numeric)
        join vouchers v on v.voucher_no = x.voucher_no`,
      sql`
        insert into payments (customer_id, payment_date, amount, method, note, voucher_id, created_at)
        select c.id, x.d::date, x.amount, x.method, x.note, v.id, x.created_at::timestamptz
        from jsonb_to_recordset(${JSON.stringify(data.payments)}::jsonb)
          as x(mobile text, d text, amount numeric, method text, note text, voucher_no int, created_at text)
        join customers c on c.mobile = x.mobile
        left join vouchers v on v.voucher_no = x.voucher_no and v.customer_id = c.id`,
      sql`select setval('voucher_no_seq', greatest(coalesce((select max(voucher_no) from vouchers), 0), 10000))`,
    ]);

    return NextResponse.json({ ok: true, dryRun: false, summary });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'ইমপোর্টে সমস্যা হয়েছে — কিছুই সেভ হয়নি। ' + (e instanceof Error ? e.message : '') }, { status: 500 });
  }
}
