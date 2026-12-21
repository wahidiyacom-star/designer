import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container py-5 text-center">
      <h1 className="h4 mb-3">পাতাটি পাওয়া যায়নি</h1>
      <p className="text-secondary">ভাউচার/রিসিট নম্বরটি ভুল হতে পারে বা মুছে ফেলা হয়েছে।</p>
      <Link href="/" className="btn btn-primary">ড্যাশবোর্ডে ফিরুন</Link>
    </div>
  );
}
