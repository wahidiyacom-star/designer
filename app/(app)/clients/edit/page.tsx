import { notFound } from 'next/navigation';
import ClientForm from '@/components/ClientForm';
import PortalPanel from '@/components/PortalPanel';
import { getSettings } from '@/lib/settings';
import { PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { normalizeMobile } from '@/lib/phone';
import { getClient } from '@/lib/queries';

export const metadata = { title: 'ক্লায়েন্টের তথ্য' };

export default async function ClientEditPage({ searchParams }: { searchParams: Promise<{ mobile?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = sp.mobile ? normalizeMobile(sp.mobile) : null;
  const [c, s] = await Promise.all([mobile ? getClient(mobile) : null, getSettings()]);
  if (mobile && !c) notFound();

  return (
    <>
      <PageHead title={c ? 'ক্লায়েন্টের তথ্য এডিট' : 'নতুন ক্লায়েন্ট'} sub="এই তথ্য ইনভয়েসের ‘বিল প্রাপক’ অংশে দেখাবে।" />
      <ClientForm
        isEdit={!!c}
        initial={{ mobile: c?.mobile ?? '', name: c?.name ?? '', company: c?.company ?? '', email: c?.email ?? '', address: c?.address ?? '' }}
      />
      {c && <PortalPanel mobile={c.mobile} name={c.name} blocked={c.portalBlocked} businessName={s.businessName} />}
    </>
  );
}
