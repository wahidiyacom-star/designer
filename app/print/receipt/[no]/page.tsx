import { notFound } from 'next/navigation';
import PrintHeader from '@/components/PrintHeader';
import PrintToolbar from '@/components/PrintToolbar';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, takaInWords } from '@/lib/format';
import { getPayment } from '@/lib/queries';

export const metadata = { title: 'মানি রিসিট' };

export default async function PrintReceiptPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ auto?: string }> }) {
  await requireAuth();
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const p = await getPayment(Number(no));
  if (!p) notFound();
  const auto = sp.auto === '1';

  return (
    <>
      <PrintToolbar
        auto={auto}
        message={auto ? `রিসিট নং ${p.receiptNo} — জমা সফলভাবে সেভ হয়েছে।` : undefined}
        links={[
          { href: '/receipts/new', label: '+ নতুন জমা', variant: 'success' },
          { href: `/ledger?mobile=${p.mobile}`, label: 'লেজার' },
          ...(p.voucherNo ? [{ href: `/print/voucher/${p.voucherNo}`, label: `ভাউচার ${p.voucherNo}` }] : []),
        ]}
      />

      <div className="print-sheet">
        <PrintHeader title="টাকা জমার রিসিট" />

        <div className="d-flex justify-content-between mt-3 mb-1">
          <div><b>রিসিট নং:</b> {p.receiptNo}</div>
          <div><b>তারিখ:</b> {formatDate(p.date)}</div>
        </div>
        <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
          <div><b>গ্রাহকের নাম:</b> {p.customerName || 'অজানা গ্রাহক'}</div>
          <div><b>মোবাইল:</b> {p.mobile}</div>
        </div>

        <div className="receipt-box">
          <div className="fs-5 mb-2">
            <b>জমার পরিমাণ:</b> <span className="fs-3 fw-bold mx-2">{formatMoney(p.amount)}</span> ৳
          </div>
          <div className="mb-1"><b>কথায়:</b> <i>{takaInWords(p.amount)}</i></div>
          <div className="mb-1"><b>মাধ্যম:</b> {p.method}{p.voucherNo ? ` (ভাউচার নং ${p.voucherNo}-এর সাথে)` : ''}</div>
          {p.note && <div className="mb-1"><b>মন্তব্য:</b> {p.note}</div>}
          <div className="mt-2 pt-2 border-top fw-semibold">
            জমার পর {p.balanceAfter < 0 ? 'অগ্রিম' : 'অবশিষ্ট বাকি'}: <span className="fs-5">{formatMoney(Math.abs(p.balanceAfter))}</span> ৳
          </div>
        </div>

        <div className="sign-row">
          <span>জমা প্রদানকারীর স্বাক্ষর</span>
          <span>গ্রহীতার স্বাক্ষর</span>
        </div>
      </div>
    </>
  );
}
