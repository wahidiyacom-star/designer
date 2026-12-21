import { redirect } from 'next/navigation';
import { isAuthed } from '@/lib/auth';
import { shop } from '@/lib/config';
import { missingEnv } from '@/lib/env';
import LoginForm from '@/components/LoginForm';

export const metadata = { title: 'লগইন' };

export default async function LoginPage() {
  const missing = missingEnv();
  if (!missing.length && (await isAuthed())) redirect('/');
  return (
    <div className="login-wrap">
      <div className="card p-4" style={{ width: 420 }}>
        <div className="text-center mb-3">
          <div className="fs-4 fw-bold text-primary">{shop.name}</div>
          <div className="text-secondary small">ইনভয়েস ও হিসাব সিস্টেম</div>
        </div>
        {missing.length ? (
          <div className="alert alert-warning mb-0">
            <div className="fw-bold mb-2">সেটআপ এখনো শেষ হয়নি</div>
            <div>Vercel → Settings → Environment Variables-এ এগুলো বসানো নেই:</div>
            <ul className="my-2">
              {missing.map((m) => <li key={m}><code>{m}</code></li>)}
            </ul>
            <div className="small">বসানোর পর Deployments → সর্বশেষটির পাশে ⋯ → <b>Redeploy</b> চাপুন।</div>
          </div>
        ) : (
          <LoginForm />
        )}
      </div>
    </div>
  );
}
