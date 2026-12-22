import Link from 'next/link';
import OrderRow from '@/components/OrderRow';
import { Empty, PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { listOrders, orderCounts, type OrderStatus } from '@/lib/site';

export const metadata = { title: 'অনলাইন অর্ডার' };

const TABS: { key: OrderStatus | ''; label: string }[] = [
  { key: 'new', label: 'নতুন' },
  { key: 'contacted', label: 'যোগাযোগ হয়েছে' },
  { key: 'converted', label: 'ইনভয়েস হয়েছে' },
  { key: 'cancelled', label: 'বাতিল' },
  { key: '', label: 'সব' },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const status = (sp.status === 'all' ? '' : TABS.some((t) => t.key && t.key === sp.status) ? sp.status : 'new') as OrderStatus | '';
  const [orders, counts, s] = await Promise.all([listOrders(status || null), orderCounts(), getSettings()]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHead title="অনলাইন অর্ডার" sub="ওয়েবসাইটের অর্ডার ফর্ম থেকে আসা কাজ। যোগাযোগ করে দাম ঠিক হলে “ইনভয়েস তৈরি” চাপুন।">
        <a href="/order" target="_blank" rel="noreferrer" className="btn btn-light border">অর্ডার ফর্ম দেখুন ↗</a>
      </PageHead>

      <div className="tabs-pill mb-3">
        {TABS.map((t) => (
          <Link key={t.key || 'all'} href={`/orders?status=${t.key || 'all'}`} className={status === t.key ? 'active' : ''}>
            {t.label} ({t.key ? counts[t.key] : total})
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="panel"><Empty>এখানে কোনো অর্ডার নেই।</Empty></div>
      ) : (
        orders.map((o) => <OrderRow key={o.id} o={o} businessName={s.businessName} invoicePrefix={s.invoicePrefix} />)
      )}
    </>
  );
}
