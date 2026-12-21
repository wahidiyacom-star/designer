import { notFound } from 'next/navigation';
import VoucherForm from '@/components/VoucherForm';
import { requireAuth } from '@/lib/auth';
import { getVoucher, itemSuggestions } from '@/lib/queries';

export const metadata = { title: 'ভাউচার এডিট' };

export default async function EditVoucherPage({ params }: { params: Promise<{ no: string }> }) {
  await requireAuth();
  const { no } = await params;
  const [v, suggestions] = await Promise.all([getVoucher(Number(no)), itemSuggestions()]);
  if (!v) notFound();

  return (
    <VoucherForm
      suggestions={suggestions}
      initial={{
        voucherNo: v.voucherNo,
        date: v.date,
        mobile: v.mobile,
        customerName: v.customerName,
        bookName: v.bookName,
        note: v.note,
        items: v.items.map((it) => ({ description: it.description, qty: it.qty, rate: it.rate })),
        discount: v.discount,
        cashPaid: v.cashPaid,
        prevDue: v.prevDue,
      }}
    />
  );
}
