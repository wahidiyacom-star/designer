import Link from 'next/link';
import DateInput from '@/components/DateInput';
import DeletePaymentButton from '@/components/DeletePaymentButton';
import PaymentTabs from '@/components/PaymentTabs';
import PrintButton from '@/components/PrintButton';
import WhatsAppButton from '@/components/WhatsAppButton';
import { Empty } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { addDaysISO, formatDate, formatMoney, isISODate, todayISO } from '@/lib/format';
import { listPayments } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import { receiptMessage } from '@/lib/whatsapp';

export const metadata = { title: 'পেমেন্ট' };

type SP = { q?: string; from?: string; to?: string };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAuth();
  const sp = await searchParams;
  const today = todayISO();
  const hasRange = isISODate(sp.from) || isISODate(sp.to);
  const from = isISODate(sp.from) ? sp.from : hasRange ? null : addDaysISO(today, -29);
  const to = isISODate(sp.to) ? sp.to : hasRange ? null : today;
  const q = (sp.q ?? '').trim();

  const [rows, s] = await Promise.all([listPayments({ q, from, to }), getSettings()]);
  const total = rows.reduce((x, r) => x + r.amount, 0);
  const parties = new Set(rows.map((r) => r.mobile)).size;
  const todayTotal = rows.filter((r) => r.date === today).reduce((x, r) => x + r.amount, 0);

  const monthStart = today.slice(0, 8) + '01';
  const chips = [
    { label: 'আজ', from: today, to: today },
    { label: 'গতকাল', from: addDaysISO(today, -1), to: addDaysISO(today, -1) },
    { label: '৭ দিন', from: addDaysISO(today, -6), to: today },
    { label: '৩০ দিন', from: addDaysISO(today, -29), to: today },
    { label: 'এই মাস', from: monthStart, to: today },
  ];
  const href = (f: string, t: string) => `/payments?${new URLSearchParams({ ...(q ? { q } : {}), from: f, to: t })}`;

  const cards = [
    { label: 'মোট আদায়', value: `${formatMoney(total)} ৳`, edge: '#16a34a', color: '#16a34a' },
    { label: 'এন্ট্রি', value: String(rows.length), sub: `${parties} জন ক্লায়েন্ট`, edge: '#64748b' },
    { label: 'গড়', value: `${formatMoney(rows.length ? total / rows.length : 0)} ৳`, edge: '#64748b' },
    { label: 'আজ', value: `${formatMoney(todayTotal)} ৳`, edge: '#0891b2' },
  ];

  return (
    <>
      <PaymentTabs active="list" right={<PrintButton />} />

      <form className="panel panel-body mb-3 no-print" method="get">
        <div className="row g-2 align-items-end">
          <div className="col-lg-5">
            <label className="form-label">খুঁজুন</label>
            <input name="q" defaultValue={q} className="form-control" placeholder="নাম, মোবাইল, নোট, রিসিট নং বা টাকার পরিমাণ…" />
          </div>
          <div className="col-6 col-lg-3">
            <label className="form-label">শুরু</label>
            <DateInput key={`f${from}`} name="from" defaultValue={from ?? ''} />
          </div>
          <div className="col-6 col-lg-3">
            <label className="form-label">শেষ</label>
            <DateInput key={`t${to}`} name="to" defaultValue={to ?? ''} />
          </div>
          <div className="col-lg-1"><button className="btn btn-primary w-100">দেখুন</button></div>
        </div>
        <div className="chips mt-2">
          {chips.map((c) => (
            <Link key={c.label} href={href(c.from, c.to)} className={from === c.from && to === c.to ? 'active' : ''}>{c.label}</Link>
          ))}
        </div>
      </form>

      <div className="row g-2 mb-3 no-print">
        {cards.map((c) => (
          <div className="col-6 col-lg-3" key={c.label}>
            <div className="panel stat stat-edge h-100" style={{ '--edge': c.edge } as React.CSSProperties}>
              <div className="label">{c.label}</div>
              <div className="value fs-4" style={c.color ? { color: c.color } : undefined}>{c.value}</div>
              {c.sub && <div className="sub">{c.sub}</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="d-none d-print-block p-2">
          <div className="fs-5 fw-bold">{s.businessName} — পেমেন্ট তালিকা</div>
          <div className="small">{from ? formatDate(from) : 'শুরু'} – {to ? formatDate(to) : 'এখন'}</div>
        </div>
        {rows.length === 0 ? (
          <Empty>এই সময়ে কোনো পেমেন্ট নেই। <Link href="/payments/new">পেমেন্ট যোগ করুন</Link></Empty>
        ) : (
          <div className="table-responsive">
            <table className="table table-clean" style={{ minWidth: 900 }}>
              <thead>
                <tr>
                  <th>তারিখ</th>
                  <th>রিসিট</th>
                  <th>যার কাছ থেকে</th>
                  <th>মাধ্যম</th>
                  <th>বিবরণ</th>
                  <th className="num">পরিমাণ</th>
                  <th className="text-center no-print">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.receiptNo}>
                    <td className="text-nowrap">{formatDate(r.date)}<div className="small-muted">{r.time}</div></td>
                    <td className="text-nowrap">
                      <Link href={`/print/receipt/${r.receiptNo}`} className="fw-semibold font-monospace">{s.receiptPrefix}{r.receiptNo}</Link>
                      {r.voucherNo && <div className="small-muted">ইনভয়েস {s.invoicePrefix}{r.voucherNo}</div>}
                    </td>
                    <td>
                      <Link href={`/ledger?mobile=${r.mobile}`} className="text-decoration-none text-body fw-medium" title="স্টেটমেন্ট দেখুন">{r.customerName || r.mobile}</Link>
                      <div className="small-muted">{r.company || r.mobile}</div>
                    </td>
                    <td><span className="badge text-bg-light border fw-normal fs-6">{r.method}</span></td>
                    <td style={{ maxWidth: 320 }}><div className="text-truncate" title={r.note}>{r.note || <span className="muted">—</span>}</div></td>
                    <td className="num fw-semibold">{formatMoney(r.amount)}</td>
                    <td className="text-center text-nowrap no-print">
                      <Link className="btn btn-sm btn-light" href={`/print/receipt/${r.receiptNo}`} title="রিসিট দেখুন / প্রিন্ট">🖨</Link>{' '}
                      <WhatsAppButton variant="icon" phones={[{ label: 'ক্লায়েন্ট', phone: r.mobile }]} text={receiptMessage(s, r)} images={[{ label: 'মানি রিসিট', url: `/print/receipt/${r.receiptNo}` }]} fileName={`${s.receiptPrefix}${r.receiptNo}`} />{' '}
                      {!r.voucherNo && <DeletePaymentButton receiptNo={r.receiptNo} amount={formatMoney(r.amount)} />}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="fw-bold">
                  <td colSpan={5} className="text-end">মোট ({rows.length}টি এন্ট্রি)</td>
                  <td className="num">{formatMoney(total)} ৳</td>
                  <td className="no-print"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
