import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { missingEnv } from './env';

const COOKIE = 'jcg_session';
const MAX_AGE_SEC = 30 * 24 * 60 * 60; // ৩০ দিন

function env(name: 'ADMIN_PASSWORD' | 'SESSION_SECRET'): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} এনভায়রনমেন্ট ভেরিয়েবল সেট করা নেই।`);
  return v;
}

const enc = new TextEncoder();

async function sign(data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(env('SESSION_SECRET')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// পাসওয়ার্ড বদলালে পুরনো সব লগইন আপনাআপনি বাতিল হবে
async function tokenFor(exp: number) {
  return sign(`${exp}.${env('ADMIN_PASSWORD')}`);
}

export async function checkPassword(input: string): Promise<boolean> {
  // দুই পাশ হ্যাশ করে তুলনা — দৈর্ঘ্য থেকে কিছু বোঝা যাবে না
  const [a, b] = await Promise.all([sign('pw:' + input), sign('pw:' + env('ADMIN_PASSWORD'))]);
  return safeEqual(a, b);
}

export async function createSession() {
  const exp = Date.now() + MAX_AGE_SEC * 1000;
  const value = `${exp}.${await tokenFor(exp)}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SEC,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function isAuthed(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const dot = value.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(value.slice(0, dot));
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  return safeEqual(value.slice(dot + 1), await tokenFor(exp));
}

/** লগইন না থাকলে লগইন পেজে পাঠায় — প্রতিটি পেজ ও সার্ভার অ্যাকশনে ব্যবহার হয় */
export async function requireAuth() {
  if (missingEnv().length) redirect('/login'); // সেটআপ বাকি থাকলে লগইন পেজে তালিকা দেখাবে
  if (!(await isAuthed())) redirect('/login');
}
