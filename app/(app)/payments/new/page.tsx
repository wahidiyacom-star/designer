import Link from 'next/link';
import ReceiptForm from '@/components/ReceiptForm';
import { Empty, PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { formatDate, formatMoney, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { clientOptions, listRecentPayments } from '@/lib/queries';
import { getSettings } from '@/lib/settings';

export const metadata = { title: 'পেমেন্ট গ্রহণ' };

export default async function NewPaymentPage({ searchParams }: { searchParams: Promise<{ mobile?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = sp.mobile ? normalizeMobile(sp.mobile) ?? '' : '';
  const [recent, clients, settings] = await Promise.all([listRecentPayments(15), clientOptions(), getSettings()]);

  return (
    <>
      <PageHead title="পেমেন্ট গ্রহণ" sub="ক্লায়েন্টের কাছ থেকে টাকা পেলে এখানে জমা করুন — সাথে সাথে মানি রিসিট তৈরি হবে।" />
      <ReceiptForm today={todayISO()} initialMobile={mobile} clients={clients} />

      <div className="panel mt-4">
        <div className="panel-head"><h2>সাম্প্রতিক পেমেন্ট</h2></div>
        {recent.length === 0 ? (
          <Empty>এখনো কোনো পেমেন্ট নেই।</Empty>
        ) : (
          <div className="table-responsive">
            <table className="table table-clean">
              <thead>
                <tr><th>রিসিট</th><th>তারিখ</th><th>ক্লায়েন্ট</th><th>মাধ্যম</th><th className="num">পরিমাণ</th><th></th></tr>
              </thead>
              <tbody>
                {recent.map((p) => (
                  <tr key={p.receiptNo}>
                    <td className="fw-semibold">{settings.receiptPrefix}{p.receiptNo}</td>
                    <td>{formatDate(p.date)}</td>
                    <td>
                      <Link href={`/ledger?mobile=${p.mobile}`} className="text-decoration-none text-body">{p.customerName}</Link>
                      <div className="small-muted">{p.company || p.mobile}</div>
                    </td>
                    <td>{p.method}{p.voucherNo ? <div className="small-muted">ইনভয়েস {settings.invoicePrefix}{p.voucherNo}</div> : null}</td>
                    <td className="num fw-semibold">{formatMoney(p.amount)} ৳</td>
                    <td className="text-end"><Link className="btn btn-sm btn-light" href={`/print/receipt/${p.receiptNo}`}>রিসিট</Link></td>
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
