import Link from 'next/link';
import ReceiptForm from '@/components/ReceiptForm';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { listRecentPayments } from '@/lib/queries';

export const metadata = { title: 'মানি রিসিট' };

export default async function NewReceiptPage({ searchParams }: { searchParams: Promise<{ mobile?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = sp.mobile ? normalizeMobile(sp.mobile) ?? '' : '';
  const recent = await listRecentPayments(15);

  return (
    <>
      <ReceiptForm today={todayISO()} initialMobile={mobile} />

      <div className="card p-3 p-md-4 mt-4">
        <h2 className="h6 fw-bold mb-3">সাম্প্রতিক জমা</h2>
        {recent.length === 0 ? (
          <div className="text-secondary">এখনো কোনো জমা নেই।</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-sm table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>রিসিট নং</th>
                  <th>তারিখ</th>
                  <th>গ্রাহক</th>
                  <th>মোবাইল</th>
                  <th>মাধ্যম</th>
                  <th className="num">পরিমাণ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recent.map((p) => (
                  <tr key={p.receiptNo}>
                    <td>{p.receiptNo}</td>
                    <td>{formatDate(p.date)}</td>
                    <td>{p.customerName}</td>
                    <td><Link href={`/ledger?mobile=${p.mobile}`}>{p.mobile}</Link></td>
                    <td>{p.method}{p.voucherNo ? ` (ভাউচার ${p.voucherNo})` : ''}</td>
                    <td className="num">{formatMoney(p.amount)}</td>
                    <td className="text-end"><Link className="btn btn-sm btn-outline-success" href={`/print/receipt/${p.receiptNo}`}>রিসিট</Link></td>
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
