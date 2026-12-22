import Link from 'next/link';
import ServiceList from '@/components/ServiceList';
import ServiceTabs from '@/components/ServiceTabs';
import { requireAuth } from '@/lib/auth';
import { listServices } from '@/lib/queries';

export const metadata = { title: 'সেবা ও দর' };

const FILTERS = [
  { key: '', label: 'সব' },
  { key: 'active', label: 'চালু' },
  { key: 'off', label: 'বন্ধ' },
  { key: 'web', label: 'ওয়েবসাইটে' },
  { key: 'norate', label: 'দর নেই' },
];

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().toLowerCase();
  const f = FILTERS.some((x) => x.key === sp.f) ? (sp.f as string) : '';
  const all = await listServices(false);

  const rows = all.filter((s) => {
    if (f === 'active' && !s.active) return false;
    if (f === 'off' && s.active) return false;
    if (f === 'web' && !s.isPublic) return false;
    if (f === 'norate' && s.rate > 0) return false;
    if (q && !`${s.name} ${s.unit} ${s.tags} ${s.description}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const cards = [
    { label: 'মোট সেবা', value: all.length, edge: '#64748b' },
    { label: 'চালু', value: all.filter((s) => s.active).length, edge: '#16a34a' },
    { label: 'ওয়েবসাইটে', value: all.filter((s) => s.isPublic && s.active).length, edge: 'var(--accent)' },
    { label: 'দর বসানো হয়নি', value: all.filter((s) => s.rate === 0).length, edge: '#dc2626' },
  ];
  const href = (key: string) => {
    const p = new URLSearchParams();
    if (sp.q) p.set('q', sp.q);
    if (key) p.set('f', key);
    const str = p.toString();
    return str ? `/services?${str}` : '/services';
  };

  return (
    <>
      <ServiceTabs active="list" />

      <div className="row g-2 mb-3">
        {cards.map((c) => (
          <div className="col-6 col-lg-3" key={c.label}>
            <div className="panel stat stat-edge h-100" style={{ '--edge': c.edge } as React.CSSProperties}>
              <div className="label">{c.label}</div>
              <div className="value fs-4">{c.value.toLocaleString('bn-BD')}</div>
            </div>
          </div>
        ))}
      </div>

      <form className="panel panel-body mb-3" method="get">
        <div className="row g-2 align-items-center">
          {f && <input type="hidden" name="f" value={f} />}
          <div className="col-md-6">
            <input name="q" defaultValue={sp.q ?? ''} className="form-control" placeholder="সেবার নাম, একক বা কীওয়ার্ড দিয়ে খুঁজুন…" />
          </div>
          <div className="col-md-6 d-flex gap-2 align-items-center">
            <button className="btn btn-primary">খুঁজুন</button>
            {sp.q && <Link href={href(f)} className="btn btn-light">✕</Link>}
            <span className="small-muted ms-auto">{rows.length}টি দেখাচ্ছে</span>
          </div>
        </div>
        <div className="tabs-pill mt-3">
          {FILTERS.map((x) => (
            <Link key={x.key} href={href(x.key)} className={f === x.key ? 'active' : ''}>{x.label}</Link>
          ))}
        </div>
      </form>

      <ServiceList services={rows} empty={all.length === 0} />
      <p className="small-muted mt-3">ইনভয়েসে “কাজের ধরন” বাছলেই এখানকার দর বসবে, আর প্রিন্টে পরিমাণের পাশে একক দেখাবে (যেমন ৩২০ পেজ)।</p>
    </>
  );
}
