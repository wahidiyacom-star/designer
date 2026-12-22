import { redirect } from 'next/navigation';
import LoginTabs from '@/components/LoginTabs';
import { isAuthed } from '@/lib/auth';
import { getPortalClient } from '@/lib/clientAuth';
import { missingEnv } from '@/lib/env';
import { DEFAULT_SETTINGS, getSettings } from '@/lib/settings';

export const metadata = { title: 'লগইন' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const sp = await searchParams;
  const missing = missingEnv();
  const as = sp.as === 'admin' ? 'admin' : sp.as === 'client' ? 'client' : null;

  if (!missing.length) {
    if (as !== 'client' && (await isAuthed())) redirect('/dashboard');
    if (as !== 'admin' && (await getPortalClient().catch(() => null))) redirect('/account');
  }
  const s = missing.includes('DATABASE_URL') ? DEFAULT_SETTINGS : await getSettings();

  return (
    <div className="login-wrap" style={{ '--accent': s.accent } as React.CSSProperties}>
      <div className="panel p-4" style={{ width: 420, maxWidth: '100%' }}>
        <div className="text-center mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.logo ? <img src={s.logo} alt="" style={{ maxHeight: 64, maxWidth: 160 }} className="mb-2" /> : (
            <div className="brand-mark mx-auto mb-2" style={{ width: 52, height: 52, fontSize: 22, background: s.accent }}>{s.businessName.charAt(0)}</div>
          )}
          <div className="fs-5 fw-bold">{s.businessName}</div>
        </div>
        {missing.length ? (
          <div className="alert alert-warning mb-0">
            <div className="fw-bold mb-2">সেটআপ এখনো শেষ হয়নি</div>
            <div>Vercel → Settings → Environment Variables-এ এগুলো বসানো নেই:</div>
            <ul className="my-2">{missing.map((m) => <li key={m}><code>{m}</code></li>)}</ul>
            <div className="small">বসানোর পর Deployments → সর্বশেষটির পাশে ⋯ → <b>Redeploy</b> চাপুন।</div>
          </div>
        ) : (
          <LoginTabs initial={as ?? 'client'} siteOn={s.siteEnabled} />
        )}
      </div>
    </div>
  );
}
