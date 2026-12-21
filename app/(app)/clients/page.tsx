import Link from 'next/link';
import { Empty, PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney } from '@/lib/format';
import { listClients } from '@/lib/queries';

export const metadata = { title: 'ক্লায়েন্ট' };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; due?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const onlyDue = sp.due === '1';
  const all = await listClients(q);
  const rows = onlyDue ? all.filter((c) => c.due > 0) : all;
  const totalDue = rows.reduce((s, c) => s + (c.due > 0 ? c.due : 0), 0);

  return (
    <>
      <PageHead title="ক্লায়েন্ট" sub={`${rows.length} জন ক্লায়েন্ট · মোট অনাদায়ী ${formatMoney(totalDue)} ৳`}>
        <Link href="/clients/edit" className="btn btn-primary">+ নতুন ক্লায়েন্ট</Link>
      </PageHead>

      <div className="panel">
        <form className="panel-body border-bottom row g-2" method="get">
          <div className="col-md-7"><input name="q" defaultValue={q} className="form-control" placeholder="নাম, প্রতিষ্ঠান বা মোবাইল" /></div>
          <div className="col-md-3 d-flex align-items-center">
            <div className="form-check">
              <input className="form-check-input" type="checkbox" name="due" value="1" id="due" defaultChecked={onlyDue} />
              <label className="form-check-label" htmlFor="due">শুধু যাদের বাকি আছে</label>
            </div>
          </div>
          <div className="col-md-2"><button className="btn btn-primary w-100">খুঁজুন</button></div>
        </form>

        {rows.length === 0 ? (
          <Empty>কোনো ক্লায়েন্ট পাওয়া যায়নি।</Empty>
        ) : (
          <div className="table-responsive">
            <table className="table table-clean">
              <thead>
                <tr><th>ক্লায়েন্ট</th><th>মোবাইল</th><th className="num">মোট বিল</th><th className="num">মোট জমা</th><th className="num">অনাদায়ী</th><th>শেষ লেনদেন</th><th></th></tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.mobile}>
                    <td>
                      <Link href={`/ledger?mobile=${c.mobile}`} className="text-decoration-none text-body fw-medium">{c.name || '(নাম নেই)'}</Link>
                      {c.company && <div className="small-muted">{c.company}</div>}
                    </td>
                    <td>{c.mobile}</td>
                    <td className="num">{formatMoney(c.totalBill)}</td>
                    <td className="num">{formatMoney(c.totalPaid)}</td>
                    <td className={`num fw-semibold ${c.due > 0 ? 'text-danger' : c.due < 0 ? 'text-success' : ''}`}>
                      {c.due < 0 ? `অগ্রিম ${formatMoney(-c.due)}` : c.due > 0 ? formatMoney(c.due) : '—'}
                    </td>
                    <td>{formatDate(c.lastActivity) || '—'}</td>
                    <td className="text-end text-nowrap">
                      <Link className="btn btn-sm btn-light" href={`/ledger?mobile=${c.mobile}`}>স্টেটমেন্ট</Link>{' '}
                      <Link className="btn btn-sm btn-light" href={`/invoices/new?mobile=${c.mobile}`}>ইনভয়েস</Link>{' '}
                      <Link className="btn btn-sm btn-light" href={`/payments/new?mobile=${c.mobile}`}>জমা</Link>{' '}
                      <Link className="btn btn-sm btn-light" href={`/clients/edit?mobile=${c.mobile}`}>এডিট</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
