import PortfolioManager from '@/components/PortfolioManager';
import { PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';
import { listServices } from '@/lib/queries';
import { listPortfolio } from '@/lib/site';

export const metadata = { title: 'পোর্টফোলিও' };

export default async function PortfolioAdminPage() {
  await requireAuth();
  const [items, services] = await Promise.all([listPortfolio({ onlyPublished: false }), listServices(false)]);
  const categories = [...new Set([...items.map((i) => i.category).filter(Boolean), ...services.map((s) => s.name)])];
  return (
    <>
      <PageHead
        title="পোর্টফোলিও"
        sub={<>থাম্বনেইল আপলোড করুন, অথবা Behance প্রজেক্ট / Google Drive লিংক দিন (Drive-এ Share → <b>Anyone with the link</b>)।</>}
      >
        <a href="/portfolio" target="_blank" rel="noreferrer" className="btn btn-light border">ওয়েবসাইটে দেখুন ↗</a>
      </PageHead>
      <PortfolioManager items={items} categories={categories} />
    </>
  );
}
