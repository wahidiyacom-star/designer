'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { isISODate, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { previewCustomer, saveClient as dbSaveClient } from '@/lib/queries';

export type CustomerLookup =
  | { ok: true; found: boolean; name: string; company: string; prevDue: number; balance: number }
  | { ok: false; error: string };

/** ফর্মে মোবাইল নম্বর লেখার পর নাম, প্রতিষ্ঠান ও বাকি আনে */
export async function lookupCustomer(mobile: string, date: string, voucherNo: number | null): Promise<CustomerLookup> {
  await requireAuth();
  const m = normalizeMobile(mobile);
  if (!m) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  try {
    const r = await previewCustomer(m, isISODate(date) ? date : todayISO(), voucherNo && voucherNo > 0 ? voucherNo : null);
    return { ok: true, ...r };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'ক্লায়েন্টের তথ্য আনতে সমস্যা হয়েছে।' };
  }
}

const clientSchema = z.object({
  originalMobile: z.string().nullable(),
  mobile: z.string(),
  name: z.string().trim().min(1, 'ক্লায়েন্টের নাম দিন।').max(120),
  company: z.string().trim().max(150),
  email: z.string().trim().max(150).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'ইমেইল ঠিকানা সঠিক নয়।'),
  address: z.string().trim().max(300),
});

export async function saveClient(payload: z.input<typeof clientSchema>): Promise<{ ok: true; mobile: string } | { ok: false; error: string }> {
  await requireAuth();
  const parsed = clientSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'তথ্য সঠিক নয়।' };
  const mobile = normalizeMobile(parsed.data.mobile);
  if (!mobile) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  const original = parsed.data.originalMobile ? normalizeMobile(parsed.data.originalMobile) : null;
  try {
    const r = await dbSaveClient(original, { ...parsed.data, mobile });
    if (r === 'taken') return { ok: false, error: 'এই মোবাইল নম্বরে আরেকজন ক্লায়েন্ট আছে।' };
    if (r === 'missing') return { ok: false, error: 'ক্লায়েন্টটি পাওয়া যায়নি।' };
    revalidatePath('/', 'layout');
    return { ok: true, mobile };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'সেভ করতে সমস্যা হয়েছে।' };
  }
}
