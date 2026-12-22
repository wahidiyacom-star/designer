import DocHeader from '@/components/DocHeader';
import PrintToolbar from '@/components/PrintToolbar';
import WhatsAppButton from '@/components/WhatsAppButton';
import RegisterCapture from '@/components/RegisterCapture';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, isISODate, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { getClient, getLedger } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import { statementMessage } from '@/lib/whatsapp';

export const metadata = { title: 'ক্লায়েন্ট স্টেটমেন্ট' };

const bal = (b: number) => (b < 0 ? `অগ্রিম ${formatMoney(-b)}` : formatMoney(b));

export default async function PrintStatementPage({ searchParams }: { searchParams: Promise<{ mobile?: string; from?: string; to?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = normalizeMobile(sp.mobile ?? '');
  const from = isISODate(sp.from) ? sp.from : null;
  const to = isISODate(sp.to) ? sp.to : null;
  const [c, s] = await Promise.all([mobile ? getClient(mobile) : null, getSettings()]);
  if (!c) return <div className="container py-5"><div className="alert alert-warning">এই নম্বরে কোনো ক্লায়েন্ট পাওয়া যায়নি।</div></div>;

  const { opening, rows } = await getLedger(c.id, from, to);
  const totalDebit = rows.reduce((x, r) => x + r.debit, 0);
  const totalCredit = rows.reduce((x, r) => x + r.credit, 0);
  const closing = rows.length ? rows[rows.length - 1].balance : opening;
  const start = from ?? rows[0]?.date;
  const end = to ?? todayISO();
  const backQs = new URLSearchParams({ mobile: c.mobile, ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();

  return (
    <>
      <PrintToolbar
        closeHref={`/ledger?${backQs}`}
        extra={
          <WhatsAppButton
            variant="solid"
            buttonLabel="WhatsApp-এ পাঠান"
            phones={[{ label: 'ক্লায়েন্ট', phone: c.mobile }]}
            images={[{ label: 'স্টেটমেন্ট', selector: '#print-doc' }]}
            fileName={`statement-${c.mobile}`}
            text={statementMessage(s, c, { from, to, start, end, opening, rows, totalDebit, totalCredit, closing })}
          />
        }
      />
      <RegisterCapture />
      <div className="doc" id="print-doc">
        <div className="doc-band" />
        <div className="doc-inner">
          <DocHeader s={s} title="স্টেটমেন্ট" number={start ? `${formatDate(start)} — ${formatDate(end)}` : undefined} />

          <div className="doc-meta">
            <div>
              <div className="lbl">ক্লায়েন্ট</div>
              <div className="client">{c.name || 'অজানা ক্লায়েন্ট'}</div>
              {c.company && <div>{c.company}</div>}
              <div className="small" style={{ color: '#4b5563' }}>{[c.mobile, c.email].filter(Boolean).join(' · ')}{c.address && <div>{c.address}</div>}</div>
            </div>
            <div className="meta-grid">
              <span>মোট বিল</span><span>{formatMoney(totalDebit)} ৳</span>
              <span>মোট জমা</span><span>{formatMoney(totalCredit)} ৳</span>
              <span>{closing < 0 ? 'অগ্রিম' : 'অনাদায়ী'}</span><span style={{ color: 'var(--accent)', fontWeight: 700 }}>{formatMoney(Math.abs(closing))} ৳</span>
            </div>
          </div>

          <table className="doc-table">
            <thead>
              <tr>
                <th style={{ width: 92 }}>তারিখ</th>
                <th>বিবরণ</th>
                <th className="num" style={{ width: 100 }}>বিল</th>
                <th className="num" style={{ width: 100 }}>জমা</th>
                <th className="num" style={{ width: 120 }}>ব্যালেন্স</th>
              </tr>
            </thead>
            <tbody>
              {from && (
                <tr>
                  <td>{formatDate(from)}</td><td><i>প্রারম্ভিক ব্যালেন্স</i></td><td className="num">—</td><td className="num">—</td>
                  <td className="num fw-semibold">{bal(opening)}</td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={`${r.kind}-${r.refNo}`}>
                  <td>{formatDate(r.date)}</td>
                  <td>
                    {r.kind === 'bill'
                      ? <>ইনভয়েস {s.invoicePrefix}{r.refNo}{r.project ? ` — ${r.project}` : ''}</>
                      : <>পেমেন্ট {s.receiptPrefix}{r.refNo} — {r.method}{r.note ? ` · ${r.note}` : ''}</>}
                  </td>
                  <td className="num">{r.debit ? formatMoney(r.debit) : '—'}</td>
                  <td className="num">{r.credit ? formatMoney(r.credit) : '—'}</td>
                  <td className="num fw-semibold">{bal(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="d-flex justify-content-end mt-3">
            <div className="doc-totals" style={{ width: 320 }}>
              <div className="line grand">
                <span>{to ? `${formatDate(to)} পর্যন্ত` : 'বর্তমান'} {closing < 0 ? 'অগ্রিম' : 'পাওনা'}</span>
                <span className="num">{formatMoney(Math.abs(closing))} ৳</span>
              </div>
            </div>
          </div>
          {s.paymentInfo && <div className="doc-box mt-3"><div className="lbl">পেমেন্টের তথ্য</div>{s.paymentInfo}</div>}
          {s.footerNote && <div className="doc-foot">{s.footerNote}</div>}
        </div>
      </div>
    </>
  );
}
