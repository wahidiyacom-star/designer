import Link from 'next/link';
import { requireAuth } from '@/lib/auth';
import { addDaysISO, formatDate, formatMoney, todayISO } from '@/lib/format';
import { dashboardStats, listCustomers, listVouchers } from '@/lib/queries';

export default async function DashboardPage() {
  await requireAuth();
  const today = todayISO();
  const monthStart = today.slice(0, 8) + '01';
  const [stats, recent, dues] = await Promise.all([
    dashboardStats(today, monthStart),
    listVouchers({ from: addDaysISO(today, -7), limit: 10 }),
    listCustomers('', 8),
  ]);
  const topDues = dues.filter((d) => d.due > 0);

  const cards = [
    { label: 'আজকের বিল', value: `${formatMoney(stats.salesToday)} ৳`, sub: `${stats.countToday}টি ভাউচার`, cls: 'text-primary' },
    { label: 'আজকের জমা', value: `${formatMoney(stats.collectedToday)} ৳`, sub: 'সব মাধ্যম মিলিয়ে', cls: 'text-success' },
    { label: 'এই মাসের বিল / জমা', value: `${formatMoney(stats.salesMonth)} ৳`, sub: `জমা: ${formatMoney(stats.collectedMonth)} ৳`, cls: 'text-dark' },
    { label: 'মোট বাজার বাকি', value: `${formatMoney(stats.totalDue)} ৳`, sub: `${stats.dueCustomers} জন কাস্টমারের কাছে`, cls: 'text-danger' },
  ];

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="page-title">ড্যাশবোর্ড <span className="fs-6 text-secondary fw-normal">— {formatDate(today)}</span></h1>
        <div className="d-flex gap-2">
          <Link href="/vouchers/new" className="btn btn-primary">+ নতুন ভাউচার</Link>
          <Link href="/receipts/new" className="btn btn-success">+ টাকা জমা</Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {cards.map((c) => (
          <div className="col-6 col-lg-3" key={c.label}>
            <div className="card stat-card p-3 h-100">
              <div className="label">{c.label}</div>
              <div className={`value ${c.cls}`}>{c.value}</div>
              <div className="small text-secondary">{c.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card p-3 h-100">
            <div className="d-flex justify-content-between mb-2">
              <h2 className="h6 fw-bold mb-0">সাম্প্রতিক ভাউচার</h2>
              <Link href="/vouchers" className="small">সব দেখুন →</Link>
            </div>
            {recent.length === 0 ? (
              <div className="text-secondary">গত ৭ দিনে কোনো ভাউচার নেই।</div>
            ) : (
              <table className="table table-sm table-hover mb-0">
                <tbody>
                  {recent.map((v) => (
                    <tr key={v.voucherNo}>
                      <td><Link href={`/print/voucher/${v.voucherNo}`}>{v.voucherNo}</Link></td>
                      <td>{formatDate(v.date)}</td>
                      <td>{v.customerName}<div className="small text-secondary">{v.bookName}</div></td>
                      <td className="num">{formatMoney(v.netTotal)} ৳</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card p-3 h-100">
            <div className="d-flex justify-content-between mb-2">
              <h2 className="h6 fw-bold mb-0">সবচেয়ে বেশি বাকি</h2>
              <Link href="/customers" className="small">সব কাস্টমার →</Link>
            </div>
            {topDues.length === 0 ? (
              <div className="text-secondary">কারো কাছে বাকি নেই।</div>
            ) : (
              <table className="table table-sm table-hover mb-0">
                <tbody>
                  {topDues.map((c) => (
                    <tr key={c.mobile}>
                      <td><Link href={`/ledger?mobile=${c.mobile}`}>{c.name || c.mobile}</Link><div className="small text-secondary">{c.mobile}</div></td>
                      <td className="num text-danger fw-semibold">{formatMoney(c.due)} ৳</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
