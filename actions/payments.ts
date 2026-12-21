'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { isISODate, round2 } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { createPayment, deletePayment as dbDeletePayment } from '@/lib/queries';

const paymentSchema = z.object({
  date: z.string().refine(isISODate, 'তারিখ সঠিক নয়।'),
  mobile: z.string(),
  customerName: z.string().trim().max(120),
  amount: z.number().positive('সঠিক জমার পরিমাণ দিন।').max(1_000_000_000),
  method: z.string().trim().min(1).max(40),
  note: z.string().trim().max(300),
});

export type PaymentPayload = z.input<typeof paymentSchema>;

export async function savePayment(payload: PaymentPayload): Promise<{ ok: true; receiptNo: number } | { ok: false; error: string }> {
  await requireAuth();
  const parsed = paymentSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'তথ্য সঠিক নয়।' };
  const mobile = normalizeMobile(parsed.data.mobile);
  if (!mobile) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  try {
    const receiptNo = await createPayment({ ...parsed.data, mobile, amount: round2(parsed.data.amount) });
    revalidatePath('/', 'layout');
    return { ok: true, receiptNo };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'জমা সেভ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' };
  }
}

export async function deletePayment(receiptNo: number): Promise<{ ok: boolean; error?: string }> {
  await requireAuth();
  try {
    const r = await dbDeletePayment(receiptNo);
    if (r === 'linked') return { ok: false, error: 'এটি ইনভয়েসের সাথে নেওয়া জমা। ইনভয়েস এডিট করে "অগ্রিম / নগদ জমা" বদলান।' };
    if (r === 'missing') return { ok: false, error: 'রিসিটটি পাওয়া যায়নি।' };
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'মুছতে সমস্যা হয়েছে।' };
  }
}
