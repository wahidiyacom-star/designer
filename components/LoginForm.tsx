'use client';

import { useActionState } from 'react';
import { login, type LoginState } from '@/actions/auth';

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);
  return (
    <form action={action}>
      <label className="form-label" htmlFor="password">পাসওয়ার্ড</label>
      <input id="password" name="password" type="password" className="form-control mb-3" autoFocus required autoComplete="current-password" />
      {state?.error && <div className="alert alert-danger py-2">{state.error}</div>}
      <button className="btn btn-primary w-100" disabled={pending}>
        {pending ? 'যাচাই হচ্ছে…' : 'লগইন'}
      </button>
    </form>
  );
}
