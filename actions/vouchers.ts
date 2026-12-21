'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { isISODate, round2 } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { createVoucher, deleteVoucher as dbDeleteVoucher, updateVoucher } from '@/lib/queries';

const itemSchema = z.object({
  description: z.string().trim().min(1, 'প্রতিটি আইটেমের বিবরণ দিন।').max(200, 'বিবরণ খুব বড়।'),
  qty: z.number().positive('পরিমাণ ০-এর বেশি হতে হবে।').max(10_000_000),
  rate: z.number().min(0, 'দর ঋণাত্মক হতে পারে না।').max(1_000_000_000),
});

const voucherSchema = z.object({
  voucherNo: z.number().int().positive().nullable(),
  date: z.string().refine(isISODate, 'তারিখ সঠিক নয়।'),
  mobile: z.string(),
  customerName: z.string().trim().min(1, 'কাস্টমারের নাম দিন।').max(120),
  bookName: z.string().trim().max(200),
  note: z.string().trim().max(500),
  items: z.array(itemSchema).min(1, 'অন্তত একটি আইটেম যোগ করুন।').max(200, 'একটি ভাউচারে সর্বোচ্চ ২০০ আইটেম।'),
  discount: z.number().min(0, 'ছাড় ঋণাত্মক হতে পারে না।'),
  cashPaid: z.number().min(0, 'জমা ঋণাত্মক হতে পারে না।'),
});

export type VoucherPayload = z.input<typeof voucherSchema>;
export type ActionResult = { ok: true; voucherNo: number } | { ok: false; error: string };

export async function saveVoucher(payload: VoucherPayload): Promise<ActionResult> {
  await requireAuth();
  const parsed = voucherSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'তথ্য সঠিক নয়।' };
  const d = parsed.data;

  const mobile = normalizeMobile(d.mobile);
  if (!mobile) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };

  // মোট হিসাব সবসময় সার্ভারে নতুন করে — ব্রাউজারের দেখানো (রাউন্ড করা) সংখ্যার উপর ভরসা নয়
  const items = d.items.map((it) => ({ description: it.description, qty: it.qty, rate: it.rate, amount: round2(it.qty * it.rate) }));
  const grossTotal = round2(items.reduce((sum, it) => sum + it.amount, 0));
  const discount = round2(d.discount);
  if (discount > grossTotal) return { ok: false, error: 'ছাড় চলতি বিলের চেয়ে বেশি হতে পারে না।' };
  const netTotal = round2(grossTotal - discount);

  const input = {
    date: d.date,
    mobile,
    customerName: d.customerName,
    bookName: d.bookName,
    note: d.note,
    items,
    grossTotal,
    discount,
    netTotal,
    cashPaid: round2(d.cashPaid),
  };

  try {
    const voucherNo = d.voucherNo ? await updateVoucher(d.voucherNo, input) : await createVoucher(input);
    if (!voucherNo) return { ok: false, error: 'ভাউচারটি পাওয়া যায়নি (হয়তো মুছে ফেলা হয়েছে)।' };
    revalidatePath('/', 'layout');
    return { ok: true, voucherNo };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'সেভ করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।' };
  }
}

export async function deleteVoucher(voucherNo: number): Promise<{ ok: boolean; error?: string }> {
  await requireAuth();
  if (!Number.isInteger(voucherNo) || voucherNo <= 0) return { ok: false, error: 'ভাউচার নং সঠিক নয়।' };
  try {
    const ok = await dbDeleteVoucher(voucherNo);
    revalidatePath('/', 'layout');
    return ok ? { ok: true } : { ok: false, error: 'ভাউচারটি পাওয়া যায়নি।' };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'মুছতে সমস্যা হয়েছে।' };
  }
}
