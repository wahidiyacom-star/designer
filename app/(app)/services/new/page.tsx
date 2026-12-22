import ServiceForm from '@/components/ServiceForm';
import ServiceTabs from '@/components/ServiceTabs';
import { requireAuth } from '@/lib/auth';

export const metadata = { title: 'নতুন সেবা' };

export default async function NewServicePage() {
  await requireAuth();
  return (
    <>
      <ServiceTabs active="new" title="নতুন সেবা" />
      <ServiceForm />
    </>
  );
}
