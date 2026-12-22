'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { login, type LoginState } from '@/actions/auth';
import { clientLogin, type ClientLoginState } from '@/actions/portal';

export default function LoginTabs({ initial, siteOn }: { initial: 'client' | 'admin'; siteOn: boolean }) {
  const [tab, setTab] = useState(initial);
  const [cState, cAction, cPending] = useActionState<ClientLoginState, FormData>(clientLogin, undefined);
  const [aState, aAction, aPending] = useActionState<LoginState, FormData>(login, undefined);

  return (
    <>
      <div className="login-tabs mb-4" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'client'} className={tab === 'client' ? 'active' : ''} onClick={() => setTab('client')}>
          👤 ক্লায়েন্ট
        </button>
        <button type="button" role="tab" aria-selected={tab === 'admin'} className={tab === 'admin' ? 'active' : ''} onClick={() => setTab('admin')}>
          🔐 অ্যাডমিন
        </button>
      </div>

      {tab === 'client' ? (
        <form action={cAction} key={cState?.needName ? 'client-new' : 'client'}>
          {cState?.needName ? (
            <>
              <div className="alert alert-info py-2">
                <b>{cState.mobile}</b> নম্বরে এখনো কোনো অ্যাকাউন্ট নেই। আপনার নাম লিখে নতুন অ্যাকাউন্ট খুলুন।
              </div>
              <input type="hidden" name="mobile" value={cState.mobile} />
              <label className="form-label" htmlFor="name">আপনার নাম</label>
              <input id="name" name="name" className="form-control mb-3" required autoFocus autoComplete="name" />
              <button className="btn btn-primary w-100" disabled={cPending}>{cPending ? 'খোলা হচ্ছে…' : 'অ্যাকাউন্ট খুলুন'}</button>
              <div className="text-center mt-2"><a href="/login?as=client" className="small">অন্য নম্বর দিন</a></div>
            </>
          ) : (
            <>
              <p className="small-muted mb-3">মোবাইল নম্বর দিয়ে লগইন করুন — প্রথমবার দিলে নতুন অ্যাকাউন্ট খুলবে, পরেও এই নম্বরই আপনার আইডি।</p>
              <label className="form-label" htmlFor="mobile">মোবাইল নম্বর</label>
              <input id="mobile" name="mobile" type="tel" inputMode="tel" className="form-control form-control-lg mb-3" placeholder="01XXXXXXXXX" defaultValue={cState?.mobile ?? ''} autoComplete="tel" required autoFocus />
              {cState?.error && <div className="alert alert-danger py-2">{cState.error}</div>}
              <button className="btn btn-primary w-100" disabled={cPending}>{cPending ? 'যাচাই হচ্ছে…' : 'লগইন'}</button>
            </>
          )}
        </form>
      ) : (
        <form action={aAction} key="admin">
          <p className="small-muted mb-3">প্রতিষ্ঠানের হিসাব পরিচালনার জন্য।</p>
          <label className="form-label" htmlFor="password">পাসওয়ার্ড</label>
          <input id="password" name="password" type="password" className="form-control mb-3" required autoFocus autoComplete="current-password" />
          {aState?.error && <div className="alert alert-danger py-2">{aState.error}</div>}
          <button className="btn btn-dark w-100" disabled={aPending}>{aPending ? 'যাচাই হচ্ছে…' : 'অ্যাডমিন লগইন'}</button>
        </form>
      )}

      {siteOn && (
        <div className="text-center mt-4">
          <Link href="/" className="small">← ওয়েবসাইটে ফিরুন</Link>
        </div>
      )}
    </>
  );
}
