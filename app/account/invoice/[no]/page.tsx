import Link from 'next/link';
import { notFound } from 'next/navigation';
import InvoiceDoc from '@/components/InvoiceDoc';
import PrintButton from '@/components/PrintButton';
import { requireClient } from '@/lib/clientAuth';
import { todayISO } from '@/lib/format';
import { getInvoice, invoiceBelongsTo } from '@/lib/queries';
import { getSettings } from '@/lib/settings';

export default async function ClientInvoicePage({ params }: { params: Promise<{ no: string }> }) {
  const me = await requireClient();
  const { no } = await params;
  const voucherNo = Number(no);
  // অন্য ক্লায়েন্টের ইনভয়েস নম্বর দিলে "পাওয়া যায়নি" — কারো তথ্য ফাঁস হবে না
  if (!(await invoiceBelongsTo(voucherNo, me.id))) notFound();
  const [v, s] = await Promise.all([getInvoice(voucherNo, todayISO()), getSettings()]);
  if (!v) notFound();

  return (
    <>
      <div className="d-flex gap-2 mb-2 no-print" style={{ maxWidth: 860, margin: '0 auto' }}>
        <PrintButton label="🖨️ প্রিন্ট / PDF" />
        <Link href="/account" className="btn btn-light border ms-auto">✕ বন্ধ করুন</Link>
      </div>
      <InvoiceDoc v={v} s={s} />
    </>
  );
}
