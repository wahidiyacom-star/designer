import Link from 'next/link';
import DateInput from '@/components/DateInput';
import DeletePaymentButton from '@/components/DeletePaymentButton';
import { Empty, PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, isISODate } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { getClient, getLedger } from '@/lib/queries';
import { getSettings } from '@/lib/settings';

export const metadata = { title: 'ক্লায়েন্ট স্টেটমেন্ট' };

type SP = { mobile?: string; from?: string; to?: string };
const bal = (b: number) => (b < 0 ? `অগ্রিম ${formatMoney(-b)}` : formatMoney(b));

export default async function LedgerPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAuth();
  const sp = await searchParams;
  const raw = (sp.mobile ?? '').trim();
  const mobile = raw ? normalizeMobile(raw) : null;
  const from = isISODate(sp.from) ? sp.from : null;
  const to = isISODate(sp.to) ? sp.to : null;

  const [client, settings] = await Promise.all([mobile ? getClient(mobile) : null, getSettings()]);
  const ledger = client ? await getLedger(client.id, from, to) : null;

  const totalDebit = ledger?.rows.reduce((s, r) => s + r.debit, 0) ?? 0;
  const totalCredit = ledger?.rows.reduce((s, r) => s + r.credit, 0) ?? 0;
  const closing = ledger ? (ledger.rows.length ? ledger.rows[ledger.rows.length - 1].balance : ledger.opening) : 0;
  const printQs = new URLSearchParams({ mobile: mobile ?? '', ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();

  return (
    <>
      <PageHead title="ক্লায়েন্ট স্টেটমেন্ট" sub="একজন ক্লায়েন্টের সব ইনভয়েস ও পেমেন্ট, চলমান ব্যালেন্সসহ।" />

      <div className="panel mb-3">
        <form className="panel-body row g-2" method="get">
          <div className="col-md-4"><input name="mobile" defaultValue={raw} className="form-control" placeholder="ক্লায়েন্টের মোবাইল নম্বর" required /></div>
          <div className="col-6 col-md-3"><DateInput key={`f${from}`} name="from" defaultValue={from ?? ''} title="শুরুর তারিখ (ঐচ্ছিক)" /></div>
          <div className="col-6 col-md-3"><DateInput key={`t${to}`} name="to" defaultValue={to ?? ''} title="শেষ তারিখ (ঐচ্ছিক)" /></div>
          <div className="col-md-2"><button className="btn btn-primary w-100">দেখুন</button></div>
        </form>
      </div>

      {raw && !mobile && <div className="alert alert-warning">মোবাইল নম্বর সঠিক নয়।</div>}
      {mobile && !client && <div className="alert alert-warning">এই নম্বরে কোনো ক্লায়েন্ট পাওয়া যায়নি।</div>}

      {client && ledger && (
        <>
          <div className="row g-3 mb-3">
            <div className="col-lg-6">
              <div className="panel panel-body h-100">
                <div className="fs-5 fw-bold">{client.name || 'অজানা ক্লায়েন্ট'}</div>
                {client.company && <div>{client.company}</div>}
                <div className="small-muted">{[client.mobile, client.email, client.address].filter(Boolean).join(' · ')}</div>
                <div className="d-flex flex-wrap gap-2 mt-3">
                  <Link className="btn btn-sm btn-primary" href={`/invoices/new?mobile=${client.mobile}`}>+ ইনভয়েস</Link>
                  <Link className="btn btn-sm btn-outline-primary" href={`/payments/new?mobile=${client.mobile}`}>+ পেমেন্ট</Link>
                  <Link className="btn btn-sm btn-light" href={`/print/statement?${printQs}`}>স্টেটমেন্ট প্রিন্ট</Link>
                  <Link className="btn btn-sm btn-light" href={`/clients/edit?mobile=${client.mobile}`}>তথ্য এডিট / পোর্টাল{client.portalBlocked ? ' (বন্ধ)' : ''}</Link>
                </div>
              </div>
            </div>
            <div className="col-4 col-lg-2"><div className="panel stat h-100"><div className="label">মোট বিল</div><div className="value fs-5">{formatMoney(client.totalBill)}</div></div></div>
            <div className="col-4 col-lg-2"><div className="panel stat h-100"><div className="label">মোট জমা</div><div className="value fs-5 text-success">{formatMoney(client.totalPaid)}</div></div></div>
            <div className="col-4 col-lg-2">
              <div className="panel stat h-100">
                <div className="label">{client.due < 0 ? 'অগ্রিম' : 'অনাদায়ী'}</div>
                <div className={`value fs-5 ${client.due > 0 ? 'text-danger' : 'text-success'}`}>{formatMoney(Math.abs(client.due))}</div>
              </div>
            </div>
          </div>

          <div className="panel">
            {ledger.rows.length === 0 && !from ? (
              <Empty>এই ক্লায়েন্টের এখনো কোনো লেনদেন নেই।</Empty>
            ) : (
              <div className="table-responsive">
                <table className="table table-clean" style={{ minWidth: 760 }}>
                  <thead>
                    <tr><th>তারিখ</th><th>বিবরণ</th><th className="num">বিল</th><th className="num">জমা</th><th className="num">ব্যালেন্স</th><th></th></tr>
                  </thead>
                  <tbody>
                    {from && (
                      <tr className="fst-italic">
                        <td>{formatDate(from)}</td><td>প্রারম্ভিক ব্যালেন্স</td><td className="num">—</td><td className="num">—</td>
                        <td className="num fw-semibold">{bal(ledger.opening)}</td><td></td>
                      </tr>
                    )}
                    {ledger.rows.map((r) => (
                      <tr key={`${r.kind}-${r.refNo}`}>
                        <td className="text-nowrap">{formatDate(r.date)}</td>
                        <td>
                          {r.kind === 'bill' ? (
                            <>
                              <span className="fw-medium">ইনভয়েস {settings.invoicePrefix}{r.refNo}</span>
                              {r.project && <span className="muted"> — {r.project}</span>}
                            </>
                          ) : (
                            <>
                              <span className="fw-medium">পেমেন্ট {settings.receiptPrefix}{r.refNo}</span>
                              <span className="muted"> — {r.method}{r.note ? ` · ${r.note}` : ''}</span>
                            </>
                          )}
                        </td>
                        <td className="num">{r.debit ? formatMoney(r.debit) : '—'}</td>
                        <td className="num text-success">{r.credit ? formatMoney(r.credit) : '—'}</td>
                        <td className="num fw-semibold">{bal(r.balance)}</td>
                        <td className="text-end text-nowrap">
                          {r.kind === 'bill' ? (
                            <>
                              <Link className="btn btn-sm btn-light" href={`/print/invoice/${r.refNo}`}>দেখুন</Link>{' '}
                              <Link className="btn btn-sm btn-light" href={`/invoices/${r.refNo}/edit`}>এডিট</Link>
                            </>
                          ) : (
                            <>
                              <Link className="btn btn-sm btn-light" href={`/print/receipt/${r.refNo}`}>রিসিট</Link>{' '}
                              {!r.linkedVoucher && <DeletePaymentButton receiptNo={r.refNo} amount={formatMoney(r.credit)} />}
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="fw-bold">
                      <td colSpan={2} className="text-end">মোট</td>
                      <td className="num">{formatMoney(totalDebit)}</td>
                      <td className="num">{formatMoney(totalCredit)}</td>
                      <td className="num text-danger">{bal(closing)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
