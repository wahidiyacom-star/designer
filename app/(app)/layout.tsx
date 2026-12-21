import Sidebar from '@/components/Sidebar';
import { requireAuth } from '@/lib/auth';
import { getSettings } from '@/lib/settings';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  const s = await getSettings();
  return (
    <div className="app-shell" style={{ '--accent': s.accent } as React.CSSProperties}>
      <Sidebar businessName={s.businessName} logo={s.logo} />
      <div className="app-main">
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
