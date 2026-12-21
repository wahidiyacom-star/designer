import Link from 'next/link';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney } from '@/lib/format';
import { listCustomers } from '@/lib/queries';

export const metadata = { title: 'কাস্টমার' };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; due?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const onlyDue = sp.due === '1';
  const all = await listCustomers(q);
  const rows = onlyDue ? all.filter((c) => c.due > 0) : all;
  const totalDue = rows.reduce((s, c) => s + (c.due > 0 ? c.due : 0), 0);

  return (
    <div className="card p-3 p-md-4">
      <h1 className="page-title mb-3">কাস্টমার ও বাকি</h1>
      <form className="row g-2 mb-3" method="get">
        <div className="col-md-7">
          <input name="q" defaultValue={q} className="form-control" placeholder="নাম বা মোবাইল নম্বর" />
        </div>
        <div className="col-md-3 d-flex align-items-center">
          <div className="form-check">
            <input className="form-check-input" type="checkbox" name="due" value="1" id="due" defaultChecked={onlyDue} />
            <label className="form-check-label" htmlFor="due">শুধু যাদের বাকি আছে</label>
          </div>
        </div>
        <div className="col-md-2"><button className="btn btn-primary w-100">খুঁজুন</button></div>
      </form>

      <div className="d-flex justify-content-between text-secondary small border-bottom pb-2 mb-2">
        <span>{rows.length} জন কাস্টমার</span>
        <span>মোট বাকি: <b className="text-danger">{formatMoney(totalDue)} ৳</b></span>
      </div>

      <div className="table-responsive">
        <table className="table table-hover table-sm">
          <thead className="table-light">
            <tr>
              <th>নাম</th>
              <th>মোবাইল</th>
              <th className="num">মোট বিল</th>
              <th className="num">মোট জমা</th>
              <th className="num">বাকি</th>
              <th>শেষ লেনদেন</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.mobile}>
                <td>{c.name || <span className="text-secondary">(নাম নেই)</span>}</td>
                <td>{c.mobile}</td>
                <td className="num">{formatMoney(c.totalBill)}</td>
                <td className="num">{formatMoney(c.totalPaid)}</td>
                <td className={`num fw-semibold ${c.due > 0 ? 'text-danger' : c.due < 0 ? 'text-success' : ''}`}>
                  {c.due < 0 ? `অগ্রিম ${formatMoney(-c.due)}` : formatMoney(c.due)}
                </td>
                <td>{formatDate(c.lastActivity)}</td>
                <td className="text-end text-nowrap">
                  <Link className="btn btn-sm btn-outline-dark me-1" href={`/ledger?mobile=${c.mobile}`}>লেজার</Link>
                  <Link className="btn btn-sm btn-outline-success me-1" href={`/receipts/new?mobile=${c.mobile}`}>জমা</Link>
                  <Link className="btn btn-sm btn-outline-primary" href={`/vouchers/new?mobile=${c.mobile}`}>ভাউচার</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
