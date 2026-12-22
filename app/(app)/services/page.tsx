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
      <PageHead title="সেবা ও দর" sub="কাজের ধরন ও নির্ধারিত দর রাখুন — ইনভয়েসে “কাজের ধরন” বাছলেই দর ও একক নিজে বসে যাবে (পরে বদলানো যায়)।" />
      <ServiceManager services={services} />
    </>
  );
}
