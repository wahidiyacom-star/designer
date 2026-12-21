import SettingsForm from '@/components/SettingsForm';
import { PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { getSettings } from '@/lib/settings';

export const metadata = { title: 'সেটিংস' };

export default async function SettingsPage() {
  await requireAuth();
  const s = await getSettings();
  return (
    <>
      <PageHead title="সেটিংস" sub="এখানকার তথ্য ইনভয়েস, রিসিট ও স্টেটমেন্টে ছাপা হবে।" />
      <SettingsForm initial={s} />
    </>
  );
}
