import { requireAuth } from '@/lib/auth';
import { getSettings } from '@/lib/settings';

export default async function PrintLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  const s = await getSettings();
  return (
    <div className="print-root" style={{ '--accent': s.accent } as React.CSSProperties}>
      {children}
    </div>
  );
}
