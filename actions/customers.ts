'use server';

import { requireAuth } from '@/lib/auth';
import { isISODate, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { previewCustomer } from '@/lib/queries';

export type CustomerLookup = { ok: true; found: boolean; name: string; prevDue: number; balance: number } | { ok: false; error: string };

/** ফর্মে মোবাইল নম্বর লেখার পর নাম ও বাকি আনে */
export async function lookupCustomer(mobile: string, date: string, voucherNo: number | null): Promise<CustomerLookup> {
  await requireAuth();
  const m = normalizeMobile(mobile);
  if (!m) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  try {
    const r = await previewCustomer(m, isISODate(date) ? date : todayISO(), voucherNo && voucherNo > 0 ? voucherNo : null);
    return { ok: true, ...r };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'বাকি আনতে সমস্যা হয়েছে।' };
  }
}
