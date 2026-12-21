import { requireAuth } from '@/lib/auth';
import { shop } from '@/lib/config';
import Nav from '@/components/Nav';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  return (
    <>
      <Nav shopName={shop.name} />
      <main className="container-xl py-4">{children}</main>
    </>
  );
}
