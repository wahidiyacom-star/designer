import Link from 'next/link';
import DeletePaymentButton from '@/components/DeletePaymentButton';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, isISODate } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { getCustomer, getLedger } from '@/lib/queries';

export const metadata = { title: 'কাস্টমার লেজার' };

type SP = { mobile?: string; from?: string; to?: string };

const bal = (b: number) => (b < 0 ? `অগ্রিম ${formatMoney(-b)}` : formatMoney(b));

export default async function LedgerPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAuth();
  const sp = await searchParams;
  const raw = (sp.mobile ?? '').trim();
  const mobile = raw ? normalizeMobile(raw) : null;
  const from = isISODate(sp.from) ? sp.from : null;
  const to = isISODate(sp.to) ? sp.to : null;

  const customer = mobile ? await getCustomer(mobile) : null;
  const ledger = customer ? await getLedger(customer.id, from, to) : null;

  const totalDebit = ledger?.rows.reduce((s, r) => s + r.debit, 0) ?? 0;
  const totalCredit = ledger?.rows.reduce((s, r) => s + r.credit, 0) ?? 0;
  const closing = ledger ? (ledger.rows.length ? ledger.rows[ledger.rows.length - 1].balance : ledger.opening) : 0;

  const printQs = new URLSearchParams({ mobile: mobile ?? '', ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();

  return (
    <div className="card p-3 p-md-4">
      <h1 className="page-title mb-3">কাস্টমার লেজার / হিসাব খাতা</h1>

      <form className="row g-2 mb-3" method="get">
        <div className="col-md-4">
          <input name="mobile" defaultValue={raw} className="form-control" placeholder="গ্রাহকের মোবাইল নম্বর" required />
        </div>
        <div className="col-6 col-md-3">
          <input type="date" name="from" defaultValue={from ?? ''} className="form-control" title="শুরুর তারিখ (ঐচ্ছিক)" />
        </div>
        <div className="col-6 col-md-3">
          <input type="date" name="to" defaultValue={to ?? ''} className="form-control" title="শেষ তারিখ (ঐচ্ছিক)" />
        </div>
        <div className="col-md-2"><button className="btn btn-dark w-100">হিসাব দেখুন</button></div>
      </form>

      {raw && !mobile && <div className="alert alert-warning">মোবাইল নম্বর সঠিক নয়।</div>}
      {mobile && !customer && <div className="alert alert-warning">এই নম্বরে কোনো হিসাব পাওয়া যায়নি।</div>}

      {customer && ledger && (
        <>
          <div className="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <div className="fs-5 fw-semibold">{customer.name || 'অজানা গ্রাহক'} <span className="fs-6 text-secondary">({customer.mobile})</span></div>
              <div className="text-danger fw-bold">বর্তমান মোট {customer.due < 0 ? 'অগ্রিম' : 'বাকি'}: {formatMoney(Math.abs(customer.due))} ৳</div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link className="btn btn-sm btn-success" href={`/receipts/new?mobile=${customer.mobile}`}>+ টাকা জমা</Link>
              <Link className="btn btn-sm btn-outline-primary" href={`/vouchers/new?mobile=${customer.mobile}`}>+ নতুন ভাউচার</Link>
              <Link className="btn btn-sm btn-primary" href={`/print/ledger?${printQs}`}>লেজার প্রিন্ট</Link>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-striped table-sm" style={{ minWidth: 720 }}>
              <thead className="table-secondary">
                <tr>
                  <th>তারিখ</th>
                  <th>বিবরণ</th>
                  <th className="num">বিল (Debit)</th>
                  <th className="num">জমা (Credit)</th>
                  <th className="num">ব্যালেন্স (বাকি)</th>
                  <th className="text-end">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {from && (
                  <tr className="fst-italic">
                    <td>{formatDate(from)}</td>
                    <td>প্রারম্ভিক ব্যালেন্স (আগের হিসাব)</td>
                    <td className="num">-</td>
                    <td className="num">-</td>
                    <td className="num fw-semibold">{bal(ledger.opening)} ৳</td>
                    <td></td>
                  </tr>
                )}
                {ledger.rows.length === 0 && (
                  <tr><td colSpan={6} className="text-center text-secondary py-3">এই সময়ে কোনো লেনদেন নেই।</td></tr>
                )}
                {ledger.rows.map((r) => (
                  <tr key={`${r.kind}-${r.refNo}`}>
                    <td>{formatDate(r.date)}</td>
                    <td>{r.particular}</td>
                    <td className="num text-success">{r.debit ? formatMoney(r.debit) : '-'}</td>
                    <td className="num text-primary">{r.credit ? formatMoney(r.credit) : '-'}</td>
                    <td className="num fw-semibold">{bal(r.balance)} ৳</td>
                    <td className="text-end text-nowrap">
                      {r.kind === 'bill' ? (
                        <>
                          <Link className="btn btn-sm btn-outline-secondary py-0 px-2 me-1" href={`/print/voucher/${r.refNo}`}>প্রিন্ট</Link>
                          <Link className="btn btn-sm btn-outline-info py-0 px-2" href={`/vouchers/${r.refNo}/edit`}>এডিট</Link>
                        </>
                      ) : (
                        <>
                          <Link className="btn btn-sm btn-outline-success py-0 px-2 me-1" href={`/print/receipt/${r.refNo}`}>রিসিট</Link>
                          {!r.linkedVoucher && <DeletePaymentButton receiptNo={r.refNo} amount={formatMoney(r.credit)} />}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="table-warning fw-bold">
                  <td colSpan={2} className="text-end">মোট:</td>
                  <td className="num">{formatMoney(totalDebit)}</td>
                  <td className="num">{formatMoney(totalCredit)}</td>
                  <td className="num text-danger">{bal(closing)} ৳</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
