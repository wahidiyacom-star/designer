import ServiceManager from '@/components/ServiceManager';
import { PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { listServices } from '@/lib/queries';

export const metadata = { title: 'সেবা ও দর' };

export default async function ServicesPage() {
  await requireAuth();
  const services = await listServices(false);
  return (
    <>
      <PageHead title="সেবা ও দর" sub="কাজের ধরন, একক ও নির্ধারিত দর রাখুন — ইনভয়েসে “কাজের ধরন” বাছলেই দর বসবে, আর প্রিন্টে পরিমাণের পাশে একক দেখাবে (যেমন ৩২০ পেজ)।" />
      <ServiceManager services={services} />
    </>
  );
}
