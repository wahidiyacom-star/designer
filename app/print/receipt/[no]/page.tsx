import { notFound } from 'next/navigation';
import DocHeader from '@/components/DocHeader';
import PrintToolbar from '@/components/PrintToolbar';
import WhatsAppButton from '@/components/WhatsAppButton';
import RegisterCapture from '@/components/RegisterCapture';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, takaInWords } from '@/lib/format';
import { getPayment } from '@/lib/queries';
import { getSettings, invoiceNo, receiptNo } from '@/lib/settings';
import { receiptMessage } from '@/lib/whatsapp';

export const metadata = { title: 'মানি রিসিট' };

export default async function PrintReceiptPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAuth();
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const [p, s] = await Promise.all([getPayment(Number(no)), getSettings()]);
  if (!p) notFound();
  const num = receiptNo(s, p.receiptNo);

  return (
    <>
      <PrintToolbar
        message={sp.saved === '1' ? `পেমেন্ট সেভ হয়েছে — রিসিট ${num}` : undefined}
        extra={<WhatsAppButton variant="solid" buttonLabel="WhatsApp-এ পাঠান" phones={[{ label: 'ক্লায়েন্ট', phone: p.mobile }]} text={receiptMessage(s, p)} images={[{ label: 'মানি রিসিট', selector: '#print-doc' }]} fileName={num} />}
        closeHref="/payments"
        afterSave={sp.saved === '1'}
      />

      <RegisterCapture />
      <div className="doc" id="print-doc">
        <div className="doc-band" />
        <div className="doc-inner">
          <DocHeader s={s} title="মানি রিসিট" number={`# ${num}`} />

          <div className="doc-meta">
            <div>
              <div className="lbl">যার কাছ থেকে গৃহীত</div>
              <div className="client">{p.customerName || 'অজানা ক্লায়েন্ট'}</div>
              {p.company && <div>{p.company}</div>}
              <div className="small" style={{ color: '#4b5563' }}>{p.mobile}</div>
            </div>
            <div className="meta-grid">
              <span>তারিখ</span><span>{formatDate(p.date)}</span>
              <span>মাধ্যম</span><span>{p.method}</span>
              {p.voucherNo && (<><span>ইনভয়েস</span><span>{invoiceNo(s, p.voucherNo)}</span></>)}
              {p.note && (<><span>রেফারেন্স</span><span>{p.note}</span></>)}
            </div>
          </div>

          <div className="receipt-amount">
            <div className="small-muted">গৃহীত টাকার পরিমাণ</div>
            <div className="amt">{formatMoney(p.amount)} ৳</div>
            <div>{takaInWords(p.amount)}</div>
          </div>

          <div className="d-flex justify-content-end">
            <div className="doc-totals" style={{ width: 300 }}>
              <div className="line fw-semibold">
                <span>এই পেমেন্টের পর {p.balanceAfter < 0 ? 'অগ্রিম' : 'বাকি'}</span>
                <span className="num">{formatMoney(Math.abs(p.balanceAfter))} ৳</span>
              </div>
            </div>
          </div>

          <div className="doc-sign">
            <span>প্রদানকারীর স্বাক্ষর</span>
            <span>গ্রহীতার স্বাক্ষর</span>
          </div>
          {s.footerNote && <div className="doc-foot">{s.footerNote}</div>}
        </div>
      </div>
    </>
  );
}
