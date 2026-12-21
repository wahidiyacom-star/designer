import Link from 'next/link';
import { requireAuth } from '@/lib/auth';
import { addDaysISO, formatDate, formatMoney, isISODate, todayISO } from '@/lib/format';
import { listVouchers } from '@/lib/queries';

export const metadata = { title: 'ভাউচার তালিকা' };

type SP = { q?: string; from?: string; to?: string };

export default async function VouchersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAuth();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const from = isISODate(sp.from) ? sp.from : null;
  const to = isISODate(sp.to) ? sp.to : null;
  const isRecent = !q && !from && !to;

  const rows = await listVouchers({ q, from: isRecent ? addDaysISO(todayISO(), -7) : from, to, limit: isRecent ? 300 : 500 });
  const totalNet = rows.reduce((s, r) => s + r.netTotal, 0);

  return (
    <div className="card p-3 p-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="page-title">ভাউচার খুঁজুন</h1>
        <Link href="/vouchers/new" className="btn btn-primary btn-sm">+ নতুন ভাউচার</Link>
      </div>

      <form className="row g-2 mb-3" method="get">
        <div className="col-md-6">
          <input name="q" defaultValue={q} className="form-control" placeholder="ভাউচার নং / মোবাইল / কাস্টমারের নাম / প্রজেক্টের নাম" />
        </div>
        <div className="col-6 col-md-2">
          <input type="date" name="from" defaultValue={from ?? ''} className="form-control" title="শুরুর তারিখ" />
        </div>
        <div className="col-6 col-md-2">
          <input type="date" name="to" defaultValue={to ?? ''} className="form-control" title="শেষ তারিখ" />
        </div>
        <div className="col-md-2 d-flex gap-2">
          <button className="btn btn-primary flex-fill">সার্চ</button>
          {!isRecent && <Link href="/vouchers" className="btn btn-outline-secondary">✕</Link>}
        </div>
      </form>

      <div className="d-flex justify-content-between text-secondary small border-bottom pb-2 mb-2">
        <span>{isRecent ? 'সাম্প্রতিক ভাউচার (গত ৭ দিন)' : 'সার্চের ফলাফল'} — {rows.length}টি</span>
        <span>মোট নেট বিল: <b className="text-dark">{formatMoney(totalNet)} ৳</b></span>
      </div>

      {rows.length === 0 ? (
        <div className="alert alert-warning">কোনো ভাউচার পাওয়া যায়নি।</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover table-sm">
            <thead className="table-light">
              <tr>
                <th>ভাউচার নং</th>
                <th>তারিখ</th>
                <th>কাস্টমার</th>
                <th>মোবাইল</th>
                <th>প্রজেক্ট</th>
                <th className="num">নেট বিল</th>
                <th className="num">নগদ জমা</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.voucherNo}>
                  <td className="fw-semibold text-primary">{r.voucherNo}</td>
                  <td>{formatDate(r.date)}</td>
                  <td>{r.customerName}</td>
                  <td><Link href={`/ledger?mobile=${r.mobile}`}>{r.mobile}</Link></td>
                  <td>{r.bookName}</td>
                  <td className="num">{formatMoney(r.netTotal)}</td>
                  <td className="num">{r.cashPaid ? formatMoney(r.cashPaid) : '-'}</td>
                  <td className="text-end text-nowrap">
                    <Link className="btn btn-sm btn-outline-info me-1" href={`/vouchers/${r.voucherNo}/edit`}>এডিট</Link>
                    <Link className="btn btn-sm btn-outline-secondary" href={`/print/voucher/${r.voucherNo}`}>প্রিন্ট</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
