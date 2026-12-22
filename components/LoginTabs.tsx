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
        <form action={cAction} key="client">
          <p className="small-muted mb-3">নিজের ইনভয়েস, পেমেন্ট ও বাকি হিসাব দেখতে লগইন করুন।</p>
          <label className="form-label" htmlFor="mobile">মোবাইল নম্বর</label>
          <input id="mobile" name="mobile" type="tel" inputMode="tel" className="form-control mb-3" placeholder="01XXXXXXXXX" autoComplete="tel" required autoFocus />
          <label className="form-label" htmlFor="pin">PIN (৬ অঙ্ক)</label>
          <input id="pin" name="pin" type="password" inputMode="numeric" maxLength={6} className="form-control mb-3" placeholder="••••••" autoComplete="current-password" required />
          {cState?.error && <div className="alert alert-danger py-2">{cState.error}</div>}
          <button className="btn btn-primary w-100" disabled={cPending}>{cPending ? 'যাচাই হচ্ছে…' : 'লগইন'}</button>
          <p className="small-muted mt-3 mb-0 text-center">PIN নেই? আমাদের সাথে যোগাযোগ করুন — WhatsApp-এ পাঠিয়ে দেওয়া হবে।</p>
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
