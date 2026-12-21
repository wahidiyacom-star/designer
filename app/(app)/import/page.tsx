import ImportForm from '@/components/ImportForm';
import { requireAuth } from '@/lib/auth';

export const metadata = { title: 'পুরনো ডাটা ইমপোর্ট' };

export default async function ImportPage() {
  await requireAuth();
  return (
    <div className="card p-3 p-md-4">
      <h1 className="page-title mb-2">Google Sheet থেকে পুরনো ডাটা ইমপোর্ট</h1>
      <ol className="text-secondary mb-4">
        <li>পুরনো Google Sheet খুলুন → নিচে <b>Sheet1</b> ট্যাব সিলেক্ট করুন → <b>File → Download → Comma-separated values (.csv)</b>।</li>
        <li>একইভাবে <b>Payments</b> ট্যাব সিলেক্ট করে আরেকটি CSV ডাউনলোড করুন।</li>
        <li>নিচে দুটি ফাইল দিয়ে প্রথমে <b>যাচাই করুন</b>, সংখ্যাগুলো মিললে <b>ইমপোর্ট করুন</b>।</li>
      </ol>
      <div className="alert alert-warning py-2">
        ইমপোর্ট শুধু একবারই করা যায় (ডাটাবেসে কোনো ভাউচার/জমা না থাকলে)। ভাউচার নম্বর আগের মতোই থাকবে, নতুন ভাউচার শেষ নম্বরের পর থেকে শুরু হবে।
      </div>
      <ImportForm />
    </div>
  );
}
