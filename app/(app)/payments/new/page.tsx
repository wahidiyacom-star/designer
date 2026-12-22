import PaymentTabs from '@/components/PaymentTabs';
import ReceiptForm from '@/components/ReceiptForm';
import { requireAuth } from '@/lib/auth';
import { todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { clientOptions } from '@/lib/queries';

export const metadata = { title: 'পেমেন্ট যোগ করুন' };

export default async function NewPaymentPage({ searchParams }: { searchParams: Promise<{ mobile?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = sp.mobile ? normalizeMobile(sp.mobile) ?? '' : '';
  const clients = await clientOptions();

  return (
    <>
      <PaymentTabs active="new" />
      <div style={{ maxWidth: 720 }} className="ms-lg-auto me-lg-auto">
        <ReceiptForm today={todayISO()} initialMobile={mobile} clients={clients} />
      </div>
    </>
  );
}
