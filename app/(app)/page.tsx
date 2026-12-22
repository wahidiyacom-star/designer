import Link from 'next/link';
import { Empty, PageHead, StatusBadge } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { addDaysISO, formatDate, formatMoney, todayISO } from '@/lib/format';
import { dashboardStats, listClients, listInvoices } from '@/lib/queries';
import { getSettings } from '@/lib/settings';

const BN_MONTH = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];

export default async function DashboardPage() {
  await requireAuth();
  const today = todayISO();
  const monthStart = today.slice(0, 8) + '01';
  const [stats, recent, dues, settings] = await Promise.all([
    dashboardStats(today, monthStart),
    listInvoices({ from: addDaysISO(today, -30), today, limit: 8 }),
    listClients('', 6),
    getSettings(),
  ]);
  const topDues = dues.filter((d) => d.due > 0);
  const maxBar = Math.max(1, ...stats.months.flatMap((m) => [m.billed, m.collected]));

  const cards = [
    { label: 'এই মাসের বিল', value: stats.billedMonth, sub: `${stats.countMonth}টি ইনভয়েস`, cls: 'text-accent' },
    { label: 'এই মাসের আদায়', value: stats.collectedMonth, sub: `আজ: ${formatMoney(stats.collectedToday)} ৳`, cls: 'text-success' },
    { label: 'মোট অনাদায়ী', value: stats.totalDue, sub: `${stats.dueClients} জন ক্লায়েন্টের কাছে`, cls: 'text-dark' },
    { label: 'মেয়াদোত্তীর্ণ', value: stats.overdueAmount, sub: `${stats.overdueCount}টি ইনভয়েস`, cls: 'text-danger' },
  ];

  return (
    <>
      <PageHead title="ড্যাশবোর্ড" sub={`আজ ${formatDate(today)}`}>
        <Link href="/payments/new" className="btn btn-outline-primary">পেমেন্ট গ্রহণ</Link>
        <Link href="/invoices/new" className="btn btn-primary">+ নতুন ইনভয়েস</Link>
      </PageHead>

      <div className="row g-3 mb-3">
        {cards.map((c) => (
          <div className="col-6 col-xl-3" key={c.label}>
            <div className="panel stat h-100">
              <div className="label">{c.label}</div>
              <div className={`value ${c.cls}`}>{formatMoney(c.value)} ৳</div>
              <div className="sub">{c.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="panel h-100">
            <div className="panel-head">
              <h2>গত ৬ মাস</h2>
              <span className="small-muted">
                <span className="legend-dot" style={{ background: 'var(--accent)' }} />বিল
                <span className="legend-dot ms-3" style={{ background: '#22c55e' }} />আদায়
              </span>
            </div>
            <div className="panel-body">
              <div className="bars">
                {stats.months.map((m) => (
                  <div className="month" key={m.ym} title={`বিল ${formatMoney(m.billed)} ৳ · আদায় ${formatMoney(m.collected)} ৳`}>
                    <div className="pair">
                      <div className="bar billed" style={{ height: `${(m.billed / maxBar) * 100}%` }} />
                      <div className="bar collected" style={{ height: `${(m.collected / maxBar) * 100}%` }} />
                    </div>
                    <div className="small-muted">{BN_MONTH[Number(m.ym.slice(5, 7)) - 1]}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="panel h-100">
            <div className="panel-head"><h2>সবচেয়ে বেশি অনাদায়ী</h2><Link href="/clients" className="small">সব ক্লায়েন্ট →</Link></div>
            {topDues.length === 0 ? (
              <Empty>কারো কাছে বাকি নেই 🎉</Empty>
            ) : (
              <table className="table table-clean">
                <tbody>
                  {topDues.map((c) => (
                    <tr key={c.mobile}>
                      <td>
                        <Link href={`/ledger?mobile=${c.mobile}`} className="text-decoration-none text-body fw-medium">{c.name || c.mobile}</Link>
                        <div className="small-muted">{c.company || c.mobile}</div>
                      </td>
                      <td className="num fw-semibold text-danger">{formatMoney(c.due)} ৳</td>
                      <td className="text-end"><Link href={`/payments/new?mobile=${c.mobile}`} className="btn btn-sm btn-light">জমা</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="col-12">
          <div className="panel">
            <div className="panel-head"><h2>সাম্প্রতিক ইনভয়েস</h2><Link href="/invoices" className="small">সব দেখুন →</Link></div>
            {recent.length === 0 ? (
              <Empty>
                গত ৩০ দিনে কোনো ইনভয়েস নেই। <Link href="/invoices/new">প্রথম ইনভয়েস তৈরি করুন</Link>
              </Empty>
            ) : (
              <div className="table-responsive">
                <table className="table table-clean">
                  <thead>
                    <tr><th>ইনভয়েস</th><th>ক্লায়েন্ট</th><th>কাজ</th><th>তারিখ</th><th className="num">মোট</th><th>অবস্থা</th></tr>
                  </thead>
                  <tbody>
                    {recent.map((v) => (
                      <tr key={v.voucherNo}>
                        <td className="fw-semibold"><Link href={`/print/invoice/${v.voucherNo}`}>{settings.invoicePrefix}{v.voucherNo}</Link></td>
                        <td>{v.customerName}<div className="small-muted">{v.company}</div></td>
                        <td className="text-truncate" style={{ maxWidth: 260 }} title={v.summary}>{v.summary || <span className="muted">—</span>}</td>
                        <td>{formatDate(v.date)}</td>
                        <td className="num">{formatMoney(v.netTotal)} ৳</td>
                        <td><StatusBadge status={v.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
