import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db, type Row } from './db';

// ক্লায়েন্ট পোর্টাল — শুধু মোবাইল নম্বর দিয়ে লগইন (মালিকের সিদ্ধান্ত অনুযায়ী পাসওয়ার্ড নেই)।
// অ্যাডমিনের লগইন থেকে সম্পূর্ণ আলাদা কুকি; ক্লায়েন্ট কখনো অ্যাডমিন অংশে ঢুকতে পারে না।
// portal_pin_hash এখানে "লগইনের গোপন চাবি": বদলালে সেই ক্লায়েন্টের সব ডিভাইস থেকে লগআউট।
const COOKIE = 'jcg_client';
const MAX_AGE_SEC = 365 * 24 * 60 * 60; // ১ বছর মনে রাখবে

const enc = new TextEncoder();

async function hmac(data: string): Promise<string> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET সেট করা নেই।');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function randomKey(): string {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

export type PortalClient = { id: number; mobile: string; name: string; company: string };

export type MobileLoginResult = { ok: true } | { ok: false; needName: true } | { ok: false; error: string };

/**
 * মোবাইল নম্বর দিয়ে লগইন।
 * নম্বরটি আগে না থাকলে: নাম না দিলে needName ফেরত দেয়; নাম দিলে নতুন অ্যাকাউন্ট খুলে লগইন করায়।
 */
export async function loginWithMobile(mobile: string, newName: string): Promise<MobileLoginResult> {
  const sql = db();
  let rows = (await sql`select id, portal_blocked, portal_pin_hash from customers where mobile = ${mobile}`) as Row[];
  if (!rows.length) {
    if (!newName) return { ok: false, needName: true };
    rows = (await sql`
      insert into customers (mobile, name) values (${mobile}, ${newName})
      on conflict (mobile) do update set updated_at = now()
      returning id, portal_blocked, portal_pin_hash`) as Row[];
  }
  const r = rows[0];
  if (r.portal_blocked) return { ok: false, error: 'এই নম্বরের পোর্টাল বন্ধ রাখা হয়েছে। আমাদের সাথে যোগাযোগ করুন।' };
  let key = String(r.portal_pin_hash ?? '');
  if (!key) {
    key = randomKey();
    await sql`update customers set portal_pin_hash = ${key} where id = ${Number(r.id)}::bigint and portal_pin_hash = ''`;
    const again = (await sql`select portal_pin_hash from customers where id = ${Number(r.id)}::bigint`) as Row[];
    key = String(again[0].portal_pin_hash);
  }
  await createClientSession(Number(r.id), key);
  return { ok: true };
}

async function createClientSession(id: number, key: string) {
  const exp = Date.now() + MAX_AGE_SEC * 1000;
  const sig = await hmac(`client:${id}:${exp}:${key}`);
  (await cookies()).set(COOKIE, `${id}.${exp}.${sig}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SEC,
  });
}

export async function clearClientSession() {
  (await cookies()).delete(COOKIE);
}

export async function getPortalClient(): Promise<PortalClient | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [idS, expS, sig] = v.split('.');
  const id = Number(idS);
  const exp = Number(expS);
  if (!Number.isInteger(id) || !Number.isFinite(exp) || exp < Date.now() || !sig) return null;
  const rows = (await db()`
    select id, mobile, name, company, portal_blocked, portal_pin_hash from customers where id = ${id}::bigint`) as Row[];
  const r = rows[0];
  if (!r || r.portal_blocked || !r.portal_pin_hash) return null;
  if (!safeEqual(sig, await hmac(`client:${id}:${exp}:${r.portal_pin_hash}`))) return null;
  return { id, mobile: String(r.mobile), name: String(r.name ?? ''), company: String(r.company ?? '') };
}

export async function requireClient(): Promise<PortalClient> {
  const c = await getPortalClient();
  if (!c) redirect('/login?as=client');
  return c;
}

// ---------- অ্যাডমিনের জন্য ----------

/** পোর্টাল বন্ধ / চালু — বন্ধ করলে সাথে সাথে লগআউট */
export async function setPortalBlocked(mobile: string, blocked: boolean) {
  await db()`update customers set portal_blocked = ${blocked}::boolean, portal_pin_hash = '' where mobile = ${mobile}`;
}

/** সব ডিভাইস থেকে লগআউট (চাবি মুছে দেওয়া — পরের লগইনে নতুন চাবি হবে) */
export async function logoutEverywhere(mobile: string) {
  await db()`update customers set portal_pin_hash = '' where mobile = ${mobile}`;
}
