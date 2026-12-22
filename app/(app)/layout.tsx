import CardTables from '@/components/CardTables';
import MobileShell from '@/components/MobileShell';
import Sidebar from '@/components/Sidebar';
import { requireAuth } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { reviewCounts } from '@/lib/reviews';
import { orderCounts } from '@/lib/site';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  const [s, newOrders, newReviews] = await Promise.all([
    getSettings(),
    orderCounts().then((c) => c.new).catch(() => 0),
    reviewCounts().then((c) => c.pending),
  ]);
  return (
    <div className="app-shell" style={{ '--accent': s.accent } as React.CSSProperties}>
      <Sidebar businessName={s.businessName} logo={s.logo} newOrders={newOrders} newReviews={newReviews} />
      <MobileShell businessName={s.businessName} logo={s.logo} newOrders={newOrders} newReviews={newReviews} />
      <CardTables />
      <div className="app-main">
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
