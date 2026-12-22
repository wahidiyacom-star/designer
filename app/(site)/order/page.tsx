import OrderForm from '@/components/site/OrderForm';
import { publicServices } from '@/lib/site';

export const metadata = { title: 'অর্ডার করুন' };

export default async function OrderPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const sp = await searchParams;
  const services = (await publicServices().catch(() => [])).map((s) => s.name);
  return (
    <section className="section">
      <div className="site-wrap">
        <div className="text-center mb-4">
          <h1 className="section-title">অর্ডার করুন</h1>
          <p className="section-sub mb-0">কাজের বিবরণ দিন — আমরা দ্রুত যোগাযোগ করে দাম ও সময় জানাব।</p>
        </div>
        <OrderForm services={services} initialService={(sp.service ?? '').slice(0, 150)} />
      </div>
    </section>
  );
}
