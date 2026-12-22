import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db, type Row } from './db';

// ক্লায়েন্ট পোর্টালের লগইন — অ্যাডমিনের লগইন থেকে সম্পূর্ণ আলাদা কুকি
const COOKIE = 'jcg_client';
const MAX_AGE_SEC = 30 * 24 * 60 * 60;
const MAX_FAILS = 5;
const LOCK_MIN = 15;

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

export const hashPin = (mobile: string, pin: string) => hmac(`pin:${mobile}:${pin}`);

/** ৬ অঙ্কের র‍্যান্ডম PIN */
export function newPin(): string {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(100000 + (a[0] % 900000));
}

export type PortalClient = { id: number; mobile: string; name: string; company: string };

type LoginResult = { ok: true } | { ok: false; error: string };

/** মোবাইল + PIN যাচাই; ভুল হলে গণনা, ৫ বার ভুলে ১৫ মিনিট বন্ধ */
export async function verifyClientLogin(mobile: string, pin: string): Promise<LoginResult> {
  const sql = db();
  const rows = (await sql`
    select id, portal_enabled, portal_pin_hash, locked_until > now() as locked
    from customers where mobile = ${mobile}`) as Row[];
  const r = rows[0];
  const generic = { ok: false as const, error: 'মোবাইল নম্বর বা PIN সঠিক নয়।' };
  if (!r) return generic;
  if (r.locked) return { ok: false, error: `অনেকবার ভুল PIN দেওয়া হয়েছে। ${LOCK_MIN} মিনিট পর আবার চেষ্টা করুন।` };
  if (!r.portal_enabled || !r.portal_pin_hash) return { ok: false, error: 'এই নম্বরে পোর্টাল চালু করা হয়নি। আমাদের সাথে যোগাযোগ করুন।' };

  const hash = await hashPin(mobile, pin);
  if (!safeEqual(hash, String(r.portal_pin_hash))) {
    await sql`
      update customers set failed_logins = failed_logins + 1,
        locked_until = case when failed_logins + 1 >= ${MAX_FAILS} then now() + ${`${LOCK_MIN} minutes`}::interval else locked_until end
      where id = ${Number(r.id)}::bigint`;
    return generic;
  }
  await sql`update customers set failed_logins = 0, locked_until = null where id = ${Number(r.id)}::bigint`;
  await createClientSession(Number(r.id), String(r.portal_pin_hash));
  return { ok: true };
}

// PIN বদলালে বা পোর্টাল বন্ধ করলে পুরনো লগইন আপনাআপনি বাতিল
async function createClientSession(id: number, pinHash: string) {
  const exp = Date.now() + MAX_AGE_SEC * 1000;
  const sig = await hmac(`client:${id}:${exp}:${pinHash}`);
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
    select id, mobile, name, company, portal_enabled, portal_pin_hash from customers where id = ${id}::bigint`) as Row[];
  const r = rows[0];
  if (!r || !r.portal_enabled || !r.portal_pin_hash) return null;
  if (!safeEqual(sig, await hmac(`client:${id}:${exp}:${r.portal_pin_hash}`))) return null;
  return { id, mobile: String(r.mobile), name: String(r.name ?? ''), company: String(r.company ?? '') };
}

export async function requireClient(): Promise<PortalClient> {
  const c = await getPortalClient();
  if (!c) redirect('/login?as=client');
  return c;
}

// ---------- অ্যাডমিনের জন্য ----------

/** নতুন PIN তৈরি করে পোর্টাল চালু — PIN শুধু একবার ফেরত দেওয়া হয়, ডাটাবেসে থাকে হ্যাশ */
export async function enablePortal(mobile: string): Promise<string | null> {
  const pin = newPin();
  const hash = await hashPin(mobile, pin);
  const rows = (await db()`
    update customers set portal_enabled = true, portal_pin_hash = ${hash}, failed_logins = 0, locked_until = null
    where mobile = ${mobile} returning id`) as Row[];
  return rows.length ? pin : null;
}

export async function disablePortal(mobile: string) {
  await db()`update customers set portal_enabled = false, portal_pin_hash = '' where mobile = ${mobile}`;
}
