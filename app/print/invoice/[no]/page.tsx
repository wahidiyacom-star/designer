import { notFound } from 'next/navigation';
import DocHeader from '@/components/DocHeader';
import PrintToolbar from '@/components/PrintToolbar';
import WhatsAppButton from '@/components/WhatsAppButton';
import { STATUS_LABEL } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, formatQty, round2, takaInWords, todayISO } from '@/lib/format';
import { getInvoice } from '@/lib/queries';
import { getSettings, invoiceNo, receiptNo } from '@/lib/settings';
import { invoiceMessage } from '@/lib/whatsapp';

export async function generateMetadata({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  return { title: `ইনভয়েস ${no}` };
}

export default async function PrintInvoicePage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAuth();
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const [v, s] = await Promise.all([getInvoice(Number(no), todayISO()), getSettings()]);
  if (!v) notFound();

  const showPrev = s.showPrevDue && v.prevDue !== 0;
  const payable = round2(v.netTotal + (showPrev ? v.prevDue : 0));
  const remaining = round2(payable - v.cashPaid);
  const num = invoiceNo(s, v.voucherNo);
  const hasCategory = v.items.some((it) => it.category); // পুরনো ইনভয়েসে এই কলাম থাকে না

  return (
    <>
      <PrintToolbar
        message={sp.saved === '1' ? `ইনভয়েস ${num} সেভ হয়েছে।` : undefined}
        extra={<WhatsAppButton size="md" mobile={v.mobile} text={invoiceMessage(s, v)} label="WhatsApp-এ পাঠান" />}
        links={[
          { href: '/invoices/new', label: '+ নতুন ইনভয়েস', primary: true },
          { href: `/invoices/${v.voucherNo}/edit`, label: 'এডিট' },
          { href: `/payments/new?mobile=${v.mobile}`, label: 'পেমেন্ট নিন' },
          { href: `/ledger?mobile=${v.mobile}`, label: 'স্টেটমেন্ট' },
          { href: '/invoices', label: 'তালিকা' },
        ]}
      />

      <div className="doc">
        <div className="doc-band" />
        <div className="doc-inner">
          <DocHeader s={s} title="ইনভয়েস" number={`# ${num}`}>
            <div className={`stamp ${v.status}`}>{STATUS_LABEL[v.status]}</div>
          </DocHeader>

          <div className="doc-meta">
            <div>
              <div className="lbl">বিল প্রাপক</div>
              <div className="client">{v.customerName}</div>
              {v.company && <div>{v.company}</div>}
              <div className="small" style={{ color: '#4b5563' }}>
                {v.mobile}
                {v.email && <> · {v.email}</>}
                {v.address && <div>{v.address}</div>}
              </div>
            </div>
            <div className="meta-grid">
              <span>ইনভয়েসের তারিখ</span><span>{formatDate(v.date)}</span>
              {v.dueDate && (<><span>পরিশোধের শেষ তারিখ</span><span>{formatDate(v.dueDate)}</span></>)}
              {v.bookName && (<><span>প্রজেক্ট</span><span>{v.bookName}</span></>)}
              <span>মোট পরিশোধযোগ্য</span><span style={{ color: 'var(--accent)', fontWeight: 700 }}>{formatMoney(payable)} ৳</span>
            </div>
          </div>

          <table className="doc-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>#</th>
                <th>{hasCategory ? 'বইয়ের নাম / বিবরণ' : 'বিবরণ'}</th>
                {hasCategory && <th style={{ width: 170 }}>কাজের ধরন</th>}
                <th className="num" style={{ width: 90 }}>পরিমাণ</th>
                <th className="num" style={{ width: 110 }}>দর</th>
                <th className="num" style={{ width: 120 }}>মোট (৳)</th>
              </tr>
            </thead>
            <tbody>
              {v.items.map((it, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{it.description || (hasCategory ? '—' : it.category)}</td>
                  {hasCategory && <td>{it.category}</td>}
                  <td className="num">{formatQty(it.qty)}{it.unit ? ` ${it.unit}` : ''}</td>
                  <td className="num">{formatMoney(it.rate)}</td>
                  <td className="num">{formatMoney(it.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="doc-bottom">
            <div>
              {v.note && <div className="doc-box"><div className="lbl">নোট</div>{v.note}</div>}
              {s.paymentInfo && <div className="doc-box"><div className="lbl">পেমেন্টের তথ্য</div>{s.paymentInfo}</div>}
              {s.terms && <div className="doc-box"><div className="lbl">শর্তাবলি</div>{s.terms}</div>}
            </div>
            <div className="doc-totals">
              <div className="line"><span>সাবটোটাল</span><span className="num">{formatMoney(v.grossTotal)} ৳</span></div>
              {v.discount > 0 && <div className="line"><span>ছাড় (−)</span><span className="num">{formatMoney(v.discount)} ৳</span></div>}
              {(v.discount > 0 || showPrev) && <div className="line fw-semibold"><span>এই ইনভয়েসের মোট</span><span className="num">{formatMoney(v.netTotal)} ৳</span></div>}
              {showPrev && (
                <div className="line"><span>{v.prevDue < 0 ? 'আগের অগ্রিম (−)' : 'আগের বাকি (+)'}</span><span className="num">{formatMoney(Math.abs(v.prevDue))} ৳</span></div>
              )}
              <div className="line grand"><span>সর্বমোট</span><span className="num">{formatMoney(payable)} ৳</span></div>
              {v.cashPaid > 0 && (
                <>
                  <div className="line"><span>জমা{v.cashReceiptNo ? ` (${receiptNo(s, v.cashReceiptNo)})` : ''}</span><span className="num">− {formatMoney(v.cashPaid)} ৳</span></div>
                  <div className="line fw-bold"><span>{remaining < 0 ? 'অগ্রিম রইল' : 'বাকি'}</span><span className="num">{formatMoney(Math.abs(remaining))} ৳</span></div>
                </>
              )}
              <div className="doc-words"><b>কথায়:</b> {payable < 0 ? '(অগ্রিম) ' : ''}{takaInWords(payable)}</div>
            </div>
          </div>

          <div className="doc-sign">
            <span>ক্লায়েন্টের স্বাক্ষর</span>
            <span>কর্তৃপক্ষের স্বাক্ষর</span>
          </div>
          {s.footerNote && <div className="doc-foot">{s.footerNote}</div>}
        </div>
      </div>
    </>
  );
}
