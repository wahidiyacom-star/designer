import Link from 'next/link';
import { Empty, StatusBadge } from '@/components/ui';
import { requireClient } from '@/lib/clientAuth';
import { formatDate, formatMoney, todayISO } from '@/lib/format';
import { clientInvoices, clientPayments, getClient } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import { waNumber } from '@/lib/wa';

export default async function AccountPage() {
  const me = await requireClient();
  const today = todayISO();
  const [c, invoices, payments, s] = await Promise.all([getClient(me.mobile), clientInvoices(me.id, today), clientPayments(me.id), getSettings()]);
  const due = c?.due ?? 0;
  const wa = waNumber(s.siteWhatsapp || s.phone);

  return (
    <>
      <div className="mb-3">
        <h1 className="page-title">আসসালামু আলাইকুম, {me.name || 'প্রিয় ক্লায়েন্ট'}</h1>
        <p className="page-sub">{me.company ? `${me.company} · ` : ''}{me.mobile}</p>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-6 col-lg-3"><div className="panel stat h-100"><div className="label">মোট বিল</div><div className="value fs-4">{formatMoney(c?.totalBill ?? 0)} ৳</div></div></div>
        <div className="col-6 col-lg-3"><div className="panel stat h-100"><div className="label">মোট পরিশোধ</div><div className="value fs-4 text-success">{formatMoney(c?.totalPaid ?? 0)} ৳</div></div></div>
        <div className="col-12 col-lg-6">
          <div className={`panel stat h-100 ${due > 0 ? 'bg-danger-subtle' : 'bg-success-subtle'}`}>
            <div className="label">{due > 0 ? 'বর্তমান বাকি' : due < 0 ? 'অগ্রিম জমা আছে' : 'কোনো বাকি নেই'}</div>
            <div className={`value fs-3 ${due > 0 ? 'text-danger' : 'text-success'}`}>{formatMoney(Math.abs(due))} ৳</div>
          </div>
        </div>
      </div>

      {due > 0 && (s.paymentInfo || wa) && (
        <div className="panel panel-body mb-3">
          <div className="fw-semibold mb-1">কীভাবে পরিশোধ করবেন</div>
          {s.paymentInfo && <div style={{ whiteSpace: 'pre-line' }} className="mb-2">{s.paymentInfo}</div>}
          {wa && (
            <a className="btn btn-success btn-sm" target="_blank" rel="noreferrer"
              href={`https://wa.me/${wa}?text=${encodeURIComponent(`আসসালামু আলাইকুম, আমি ${me.name || me.mobile}। পেমেন্ট পাঠিয়েছি।\nপরিমাণ: \nট্রানজেকশন আইডি: `)}`}>
              পেমেন্ট পাঠিয়ে WhatsApp-এ জানান
            </a>
          )}
        </div>
      )}

      <div className="panel mb-3">
        <div className="panel-head"><h2>আমার ইনভয়েস</h2><span className="small-muted">{invoices.length}টি</span></div>
        {invoices.length === 0 ? (
          <Empty>এখনো কোনো ইনভয়েস নেই।</Empty>
        ) : (
          <div className="table-responsive">
            <table className="table table-clean">
              <thead><tr><th>ইনভয়েস</th><th>তারিখ</th><th>কাজ</th><th className="num">মোট</th><th className="num">বাকি</th><th>অবস্থা</th><th></th></tr></thead>
              <tbody>
                {invoices.map((v) => (
                  <tr key={v.voucherNo}>
                    <td className="fw-semibold">{s.invoicePrefix}{v.voucherNo}</td>
                    <td className="text-nowrap">{formatDate(v.date)}</td>
                    <td className="text-truncate" style={{ maxWidth: 280 }} title={v.summary}>{v.summary || '—'}</td>
                    <td className="num">{formatMoney(v.netTotal)}</td>
                    <td className="num">{v.netTotal - v.paidAmount > 0 ? formatMoney(v.netTotal - v.paidAmount) : '—'}</td>
                    <td><StatusBadge status={v.status} /></td>
                    <td className="text-end"><Link className="btn btn-sm btn-light border" href={`/account/invoice/${v.voucherNo}`}>দেখুন</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-head"><h2>আমার পেমেন্ট</h2><span className="small-muted">{payments.length}টি</span></div>
        {payments.length === 0 ? (
          <Empty>এখনো কোনো পেমেন্ট নেই।</Empty>
        ) : (
          <div className="table-responsive">
            <table className="table table-clean">
              <thead><tr><th>রিসিট</th><th>তারিখ</th><th>মাধ্যম</th><th>নোট</th><th className="num">পরিমাণ</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.receiptNo}>
                    <td>{s.receiptPrefix}{p.receiptNo}</td>
                    <td className="text-nowrap">{formatDate(p.date)}</td>
                    <td>{p.method}</td>
                    <td className="text-truncate" style={{ maxWidth: 260 }}>{p.note || '—'}</td>
                    <td className="num fw-semibold">{formatMoney(p.amount)} ৳</td>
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
