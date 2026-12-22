'use server';

import { redirect } from 'next/navigation';
import { checkPassword, createSession, destroySession } from '@/lib/auth';

export type LoginState = { error?: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get('password') ?? '');
  if (!password) return { error: 'পাসওয়ার্ড দিন।' };
  if (!(await checkPassword(password))) {
    await new Promise((r) => setTimeout(r, 800)); // বারবার চেষ্টা ধীর করতে
    return { error: 'পাসওয়ার্ড সঠিক নয়।' };
  }
  await createSession();
  redirect('/dashboard');
}

export async function logout() {
  await destroySession();
  redirect('/login');
}
