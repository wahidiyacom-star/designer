import VoucherForm from '@/components/VoucherForm';
import { requireAuth } from '@/lib/auth';
import { todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { getCustomer, itemSuggestions } from '@/lib/queries';

export const metadata = { title: 'নতুন ভাউচার' };

const DEFAULT_ITEMS = ['কাগজ (রিম)', 'প্লেট সিটিপি', 'ছাপা', 'লেমিনেশন', 'বাইন্ডিং'];

export default async function NewVoucherPage({ searchParams }: { searchParams: Promise<{ mobile?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = sp.mobile ? normalizeMobile(sp.mobile) ?? '' : '';
  const [learned, customer] = await Promise.all([itemSuggestions(), mobile ? getCustomer(mobile) : null]);
  const suggestions = Array.from(new Set([...DEFAULT_ITEMS, ...learned]));

  return (
    <VoucherForm
      suggestions={suggestions}
      initial={{
        voucherNo: null,
        date: todayISO(),
        mobile,
        customerName: customer?.name ?? '',
        bookName: '',
        note: '',
        items: [],
        discount: 0,
        cashPaid: 0,
        prevDue: null,
      }}
    />
  );
}
