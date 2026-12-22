import { notFound } from 'next/navigation';
import ServiceForm from '@/components/ServiceForm';
import ServiceTabs from '@/components/ServiceTabs';
import { requireAuth } from '@/lib/auth';
import { getService } from '@/lib/queries';

export const metadata = { title: 'সেবা এডিট' };

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const id = Number((await params).id);
  const service = Number.isInteger(id) && id > 0 ? await getService(id) : null;
  if (!service) notFound();
  return (
    <>
      <ServiceTabs active="edit" title={service.name} />
      <ServiceForm key={service.id} service={service} />
    </>
  );
}
