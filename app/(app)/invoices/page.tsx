import Link from 'next/link';
import DateInput from '@/components/DateInput';
import WhatsAppButton from '@/components/WhatsAppButton';
import { Empty, PageHead, StatusBadge } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, isISODate, todayISO } from '@/lib/format';
import { listInvoices, type PayStatus } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import { invoiceShortMessage } from '@/lib/whatsapp';

export const metadata = { title: 'ইনভয়েস' };

const TABS: { key: '' | PayStatus; label: string }[] = [
  { key: '', label: 'সব' },
  { key: 'unpaid', label: 'অপরিশোধিত' },
  { key: 'partial', label: 'আংশিক' },
  { key: 'overdue', label: 'মেয়াদোত্তীর্ণ' },
  { key: 'paid', label: 'পরিশোধিত' },
];

type SP = { q?: string; from?: string; to?: string; status?: string };

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAuth();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const from = isISODate(sp.from) ? sp.from : null;
  const to = isISODate(sp.to) ? sp.to : null;
  const status = (TABS.some((t) => t.key && t.key === sp.status) ? sp.status : null) as PayStatus | null;
  const today = todayISO();
  const [rows, settings] = await Promise.all([listInvoices({ q, from, to, status, today, limit: 500 }), getSettings()]);

  const total = rows.reduce((s, r) => s + r.netTotal, 0);
  const outstanding = rows.reduce((s, r) => s + (r.netTotal - r.paidAmount), 0);
  const qs = (st: string) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (from) p.set('from', from);
    if (to) p.set('to', to);
    if (st) p.set('status', st);
    const str = p.toString();
    return str ? `?${str}` : '';
  };

  return (
    <>
      <PageHead title="ইনভয়েস" sub={`${rows.length}টি ইনভয়েস · মোট ${formatMoney(total)} ৳ · অনাদায়ী ${formatMoney(outstanding)} ৳`}>
        <Link href="/invoices/new" className="btn btn-primary">+ নতুন ইনভয়েস</Link>
      </PageHead>

      <div className="panel">
        <div className="panel-body border-bottom">
          <div className="tabs-pill mb-3">
            {TABS.map((t) => (
              <Link key={t.key} href={`/invoices${qs(t.key)}`} className={(status ?? '') === t.key ? 'active' : ''}>{t.label}</Link>
            ))}
          </div>
          <form className="row g-2" method="get">
            {status && <input type="hidden" name="status" value={status} />}
            <div className="col-md-6">
              <input name="q" defaultValue={q} className="form-control" placeholder="ইনভয়েস নং, ক্লায়েন্ট, প্রতিষ্ঠান, মোবাইল, বইয়ের নাম বা কাজের ধরন" />
            </div>
            <div className="col-6 col-md-2"><DateInput key={`f${from}`} name="from" defaultValue={from ?? ''} title="শুরুর তারিখ" /></div>
            <div className="col-6 col-md-2"><DateInput key={`t${to}`} name="to" defaultValue={to ?? ''} title="শেষ তারিখ" /></div>
            <div className="col-md-2 d-flex gap-2">
              <button className="btn btn-primary flex-fill">খুঁজুন</button>
              {(q || from || to) && <Link href={`/invoices${status ? `?status=${status}` : ''}`} className="btn btn-light">✕</Link>}
            </div>
          </form>
        </div>

        {rows.length === 0 ? (
          <Empty>কোনো ইনভয়েস পাওয়া যায়নি।</Empty>
        ) : (
          <div className="table-responsive">
            <table className="table table-clean">
              <thead>
                <tr>
                  <th>ইনভয়েস</th>
                  <th>ক্লায়েন্ট</th>
                  <th>কাজ</th>
                  <th>তারিখ</th>
                  <th>শেষ তারিখ</th>
                  <th className="num">মোট</th>
                  <th className="num">অনাদায়ী</th>
                  <th>অবস্থা</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.voucherNo}>
                    <td className="fw-semibold"><Link href={`/print/invoice/${r.voucherNo}`}>{settings.invoicePrefix}{r.voucherNo}</Link></td>
                    <td>
                      <Link href={`/ledger?mobile=${r.mobile}`} className="text-decoration-none text-body fw-medium">{r.customerName}</Link>
                      <div className="small-muted">{r.company || r.mobile}</div>
                    </td>
                    <td className="text-truncate" style={{ maxWidth: 260 }} title={r.summary}>{r.summary || <span className="muted">—</span>}</td>
                    <td className="text-nowrap">{formatDate(r.date)}</td>
                    <td className={`text-nowrap ${r.status === 'overdue' ? 'text-danger fw-semibold' : ''}`}>{formatDate(r.dueDate) || '—'}</td>
                    <td className="num">{formatMoney(r.netTotal)}</td>
                    <td className="num">{r.netTotal - r.paidAmount > 0 ? formatMoney(r.netTotal - r.paidAmount) : '—'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td className="text-end text-nowrap">
                      <Link className="btn btn-sm btn-light" href={`/invoices/${r.voucherNo}/edit`}>এডিট</Link>{' '}
                      <Link className="btn btn-sm btn-light" href={`/print/invoice/${r.voucherNo}`}>প্রিন্ট</Link>{' '}
                      <WhatsAppButton variant="icon" phones={[{ label: 'ক্লায়েন্ট', phone: r.mobile }]} text={invoiceShortMessage(settings, r)} images={[{ label: 'ইনভয়েস', url: `/print/invoice/${r.voucherNo}` }]} fileName={`${settings.invoicePrefix}${r.voucherNo}`} />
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
