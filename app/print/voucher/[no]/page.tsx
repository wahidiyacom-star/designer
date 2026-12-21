import { notFound } from 'next/navigation';
import PrintHeader from '@/components/PrintHeader';
import PrintToolbar from '@/components/PrintToolbar';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, formatQty, round2, takaInWords } from '@/lib/format';
import { getVoucher } from '@/lib/queries';

export const metadata = { title: 'ক্যাশ মেমো' };

export default async function PrintVoucherPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ auto?: string }> }) {
  await requireAuth();
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const v = await getVoucher(Number(no));
  if (!v) notFound();

  const payable = round2(v.netTotal + v.prevDue);
  const remaining = round2(payable - v.cashPaid);
  const auto = sp.auto === '1';

  return (
    <>
      <PrintToolbar
        auto={auto}
        message={auto ? `ভাউচার নং ${v.voucherNo} সফলভাবে সেভ হয়েছে।` : undefined}
        links={[
          { href: '/vouchers/new', label: '+ নতুন ভাউচার', variant: 'success' },
          { href: `/vouchers/${v.voucherNo}/edit`, label: 'এডিট' },
          { href: `/ledger?mobile=${v.mobile}`, label: 'লেজার' },
          { href: '/vouchers', label: 'তালিকা' },
        ]}
      />

      <div className="print-sheet">
        <PrintHeader title="ক্যাশ মেমো / বিল" />

        <div className="d-flex justify-content-between mb-1">
          <div><b>ভাউচার নং:</b> {v.voucherNo}</div>
          <div><b>তারিখ:</b> {formatDate(v.date)}</div>
        </div>
        <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
          <div><b>কাস্টমারের নাম:</b> {v.customerName}</div>
          <div><b>মোবাইল:</b> {v.mobile}</div>
        </div>
        {v.bookName && (
          <div className="mb-3"><b>কাজের নাম (বই):</b> <span className="fw-bold text-decoration-underline">{v.bookName}</span></div>
        )}

        <table className="print-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>ক্রম</th>
              <th>কাজের বিবরণ</th>
              <th style={{ width: 90 }}>পরিমাণ</th>
              <th style={{ width: 100 }}>দর</th>
              <th style={{ width: 120 }}>মোট টাকা</th>
            </tr>
          </thead>
          <tbody>
            {v.items.map((it, i) => (
              <tr key={i}>
                <td className="text-center">{i + 1}</td>
                <td>{it.description}</td>
                <td className="num">{formatQty(it.qty)}</td>
                <td className="num">{formatMoney(it.rate)}</td>
                <td className="num">{formatMoney(it.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><th colSpan={4} className="text-end">চলতি বিল:</th><th className="num">{formatMoney(v.grossTotal)} ৳</th></tr>
            {v.discount > 0 && (
              <>
                <tr><th colSpan={4} className="text-end">ছাড় (−):</th><th className="num">{formatMoney(v.discount)} ৳</th></tr>
                <tr><th colSpan={4} className="text-end">নেট চলতি বিল:</th><th className="num">{formatMoney(v.netTotal)} ৳</th></tr>
              </>
            )}
            <tr>
              <th colSpan={4} className="text-end">{v.prevDue < 0 ? 'পূর্বের অগ্রিম (−):' : 'পূর্বের বাকি (+):'}</th>
              <th className="num">{formatMoney(Math.abs(v.prevDue))} ৳</th>
            </tr>
            <tr>
              <th colSpan={4} className="text-end fw-bold">সর্বমোট পরিশোধযোগ্য:</th>
              <th className="num fw-bold">{formatMoney(payable)} ৳</th>
            </tr>
            {v.cashPaid > 0 && (
              <>
                <tr><th colSpan={4} className="text-end">নগদ জমা (−):</th><th className="num">{formatMoney(v.cashPaid)} ৳</th></tr>
                <tr>
                  <th colSpan={4} className="text-end fw-bold">{remaining < 0 ? 'অগ্রিম রইল:' : 'অবশিষ্ট বাকি:'}</th>
                  <th className="num fw-bold">{formatMoney(Math.abs(remaining))} ৳</th>
                </tr>
              </>
            )}
          </tfoot>
        </table>

        <p className="mt-2 mb-0">
          <b>কথায় (সর্বমোট পরিশোধযোগ্য):</b> {payable < 0 ? '(অগ্রিম) ' : ''}{takaInWords(payable)}
        </p>
        {v.note && <p className="mt-1 mb-0"><b>মন্তব্য:</b> {v.note}</p>}

        <div className="sign-row">
          <span>ক্রেতার স্বাক্ষর</span>
          <span>কর্তৃপক্ষের স্বাক্ষর</span>
        </div>
      </div>
    </>
  );
}
