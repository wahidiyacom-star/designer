'use server';

import { redirect } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import { clearClientSession, disablePortal, enablePortal, verifyClientLogin } from '@/lib/clientAuth';
import { toAsciiDigits, normalizeMobile } from '@/lib/phone';
import { revalidatePath } from 'next/cache';

export type ClientLoginState = { error?: string } | undefined;

export async function clientLogin(_prev: ClientLoginState, formData: FormData): Promise<ClientLoginState> {
  const mobile = normalizeMobile(String(formData.get('mobile') ?? ''));
  const pin = toAsciiDigits(String(formData.get('pin') ?? '')).replace(/\D/g, '');
  if (!mobile) return { error: 'সঠিক মোবাইল নম্বর দিন।' };
  if (pin.length !== 6) return { error: '৬ অঙ্কের PIN দিন।' };
  let r;
  try {
    r = await verifyClientLogin(mobile, pin);
  } catch (e) {
    console.error(e);
    return { error: 'লগইনে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।' };
  }
  if (!r.ok) {
    await new Promise((res) => setTimeout(res, 700));
    return { error: r.error };
  }
  redirect('/account');
}

export async function clientLogout() {
  await clearClientSession();
  redirect('/login?as=client');
}

// ---------- অ্যাডমিন: ক্লায়েন্টের পোর্টাল চালু/বন্ধ ----------

export async function adminEnablePortal(mobileRaw: string): Promise<{ ok: true; pin: string } | { ok: false; error: string }> {
  await requireAuth();
  const mobile = normalizeMobile(mobileRaw);
  if (!mobile) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  try {
    const pin = await enablePortal(mobile);
    if (!pin) return { ok: false, error: 'ক্লায়েন্ট পাওয়া যায়নি।' };
    revalidatePath('/clients');
    return { ok: true, pin };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'চালু করতে সমস্যা হয়েছে। Neon-এ নতুন schema.sql চালানো হয়েছে তো?' };
  }
}

export async function adminDisablePortal(mobileRaw: string): Promise<{ ok: boolean; error?: string }> {
  await requireAuth();
  const mobile = normalizeMobile(mobileRaw);
  if (!mobile) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  try {
    await disablePortal(mobile);
    revalidatePath('/clients');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'বন্ধ করতে সমস্যা হয়েছে।' };
  }
}
