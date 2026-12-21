import ImportForm from '@/components/ImportForm';
import { PageHead } from '@/components/ui';
import { requireAuth } from '@/lib/auth';

export const metadata = { title: 'পুরনো ডাটা ইমপোর্ট' };

export default async function ImportPage() {
  await requireAuth();
  return (
    <>
      <PageHead title="পুরনো ডাটা ইমপোর্ট" sub="আগের Google Sheet সিস্টেমের ইনভয়েস ও জমা এখানে তুলে আনুন।" />
      <div className="panel">
        <div className="panel-body">
          <ol className="muted mb-4">
            <li>পুরনো Google Sheet খুলুন → নিচে <b>Sheet1</b> ট্যাব → <b>File → Download → Comma-separated values (.csv)</b>।</li>
            <li>একইভাবে <b>Payments</b> ট্যাব সিলেক্ট করে আরেকটি CSV নামান।</li>
            <li>নিচে দুটি ফাইল দিয়ে আগে <b>যাচাই করুন</b>, সংখ্যা মিললে <b>ইমপোর্ট করুন</b>।</li>
          </ol>
          <div className="alert alert-warning py-2">
            ইমপোর্ট একবারই করা যায় (ডাটাবেসে কোনো ইনভয়েস/পেমেন্ট না থাকলে)। আগের নম্বরগুলো একই থাকবে, নতুন ইনভয়েস শেষ নম্বরের পর থেকে শুরু হবে।
          </div>
          <ImportForm />
        </div>
      </div>
    </>
  );
}
