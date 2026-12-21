import { redirect } from 'next/navigation';
import { isAuthed } from '@/lib/auth';
import { shop } from '@/lib/config';
import LoginForm from '@/components/LoginForm';

export const metadata = { title: 'লগইন' };

export default async function LoginPage() {
  if (await isAuthed()) redirect('/');
  return (
    <div className="login-wrap">
      <div className="card p-4" style={{ width: 360 }}>
        <div className="text-center mb-3">
          <div className="fs-4 fw-bold text-primary">{shop.name}</div>
          <div className="text-secondary small">ইনভয়েস ও হিসাব সিস্টেম</div>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
