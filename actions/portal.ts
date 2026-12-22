'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import { clearClientSession, loginWithMobile, logoutEverywhere, setPortalBlocked } from '@/lib/clientAuth';
import { normalizeMobile } from '@/lib/phone';

export type ClientLoginState = { error?: string; needName?: boolean; mobile?: string } | undefined;

/** ক্লায়েন্ট লগইন: শুধু মোবাইল নম্বর; নতুন নম্বর হলে প্রথমবার নাম চায় */
export async function clientLogin(_prev: ClientLoginState, formData: FormData): Promise<ClientLoginState> {
  const raw = String(formData.get('mobile') ?? '');
  const mobile = normalizeMobile(raw);
  const name = String(formData.get('name') ?? '').trim().slice(0, 100);
  if (!mobile || !/^01[3-9]\d{8}$/.test(mobile)) return { error: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।', mobile: raw };
  let r;
  try {
    r = await loginWithMobile(mobile, name);
  } catch (e) {
    console.error(e);
    return { error: 'লগইনে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।', mobile: raw };
  }
  if (!r.ok) {
    if ('needName' in r) return { needName: true, mobile };
    return { error: r.error, mobile: raw };
  }
  redirect('/account');
}

export async function clientLogout() {
  await clearClientSession();
  redirect('/login?as=client');
}

// ---------- অ্যাডমিন ----------

export async function adminSetPortal(mobileRaw: string, action: 'block' | 'unblock' | 'logout'): Promise<{ ok: boolean; error?: string }> {
  await requireAuth();
  const mobile = normalizeMobile(mobileRaw);
  if (!mobile) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  try {
    if (action === 'logout') await logoutEverywhere(mobile);
    else await setPortalBlocked(mobile, action === 'block');
    revalidatePath('/clients');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'সমস্যা হয়েছে। Neon-এ নতুন schema.sql চালানো হয়েছে তো?' };
  }
}
