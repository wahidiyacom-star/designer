import { shop } from '@/lib/config';

export default function PrintHeader({ title }: { title: string }) {
  return (
    <>
      <div className="print-header">
        <div className="shop-name">{shop.name}</div>
        <div className="shop-details">{shop.address} | মোবাইল: {shop.phone}</div>
      </div>
      <div className="print-title">{title}</div>
    </>
  );
}
