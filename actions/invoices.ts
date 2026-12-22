'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { isISODate, round2 } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { createInvoice, deleteInvoice as dbDeleteInvoice, updateInvoice } from '@/lib/queries';
import { linkOrderToInvoice } from '@/lib/site';

const itemSchema = z
  .object({
    description: z.string().trim().max(300, 'বইয়ের নাম / বিবরণ খুব বড়।'),
    category: z.string().trim().max(150, 'কাজের ধরন খুব বড়।'),
    unit: z.string().trim().max(30),
    qty: z.number().positive('পরিমাণ ০-এর বেশি হতে হবে।').max(10_000_000),
    rate: z.number().min(0, 'দর ঋণাত্মক হতে পারে না।').max(1_000_000_000),
  })
  .refine((it) => it.description !== '' || it.category !== '', 'প্রতিটি সারিতে বইয়ের নাম বা কাজের ধরন দিন।');

const invoiceSchema = z.object({
  voucherNo: z.number().int().positive().nullable(),
  /** অনলাইন অর্ডার থেকে তৈরি হলে */
  orderId: z.number().int().positive().nullable().optional(),
  date: z.string().refine(isISODate, 'ইনভয়েসের তারিখ সঠিক নয়।'),
  dueDate: z.string().nullable(),
  mobile: z.string(),
  customerName: z.string().trim().min(1, 'ক্লায়েন্টের নাম দিন।').max(120),
  company: z.string().trim().max(150),
  note: z.string().trim().max(1000),
  items: z.array(itemSchema).min(1, 'অন্তত একটি সেবা যোগ করুন।').max(200, 'একটি ইনভয়েসে সর্বোচ্চ ২০০ আইটেম।'),
  discount: z.number().min(0, 'ছাড় ঋণাত্মক হতে পারে না।'),
  cashPaid: z.number().min(0, 'জমা ঋণাত্মক হতে পারে না।'),
});

export type InvoicePayload = z.input<typeof invoiceSchema>;
export type ActionResult = { ok: true; voucherNo: number } | { ok: false; error: string };

export async function saveInvoice(payload: InvoicePayload): Promise<ActionResult> {
  await requireAuth();
  const parsed = invoiceSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'তথ্য সঠিক নয়।' };
  const d = parsed.data;

  const mobile = normalizeMobile(d.mobile);
  if (!mobile) return { ok: false, error: 'মোবাইল নম্বর সঠিক নয়।' };
  const dueDate = d.dueDate && d.dueDate.trim() ? d.dueDate : null;
  if (dueDate && !isISODate(dueDate)) return { ok: false, error: 'পরিশোধের শেষ তারিখ সঠিক নয়।' };
  if (dueDate && dueDate < d.date) return { ok: false, error: 'পরিশোধের শেষ তারিখ ইনভয়েসের তারিখের আগে হতে পারে না।' };

  // মোট হিসাব সবসময় সার্ভারে নতুন করে
  const items = d.items.map((it) => ({ ...it, amount: round2(it.qty * it.rate) }));
  const grossTotal = round2(items.reduce((sum, it) => sum + it.amount, 0));
  const discount = round2(d.discount);
  if (discount > grossTotal) return { ok: false, error: 'ছাড় মোট বিলের চেয়ে বেশি হতে পারে না।' };

  const input = {
    date: d.date,
    dueDate,
    mobile,
    customerName: d.customerName,
    company: d.company,
    note: d.note,
    items,
    grossTotal,
    discount,
    netTotal: round2(grossTotal - discount),
    cashPaid: round2(d.cashPaid),
  };

  try {
    const voucherNo = d.voucherNo ? await updateInvoice(d.voucherNo, input) : await createInvoice(input);
    if (!voucherNo) return { ok: false, error: 'ইনভয়েসটি পাওয়া যায়নি (হয়তো মুছে ফেলা হয়েছে)।' };
    if (!d.voucherNo && d.orderId) await linkOrderToInvoice(d.orderId, voucherNo).catch((e) => console.error(e));
    revalidatePath('/', 'layout');
    return { ok: true, voucherNo };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'সেভ করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।' };
  }
}

export async function deleteInvoice(voucherNo: number): Promise<{ ok: boolean; error?: string }> {
  await requireAuth();
  if (!Number.isInteger(voucherNo) || voucherNo <= 0) return { ok: false, error: 'ইনভয়েস নং সঠিক নয়।' };
  try {
    const ok = await dbDeleteInvoice(voucherNo);
    revalidatePath('/', 'layout');
    return ok ? { ok: true } : { ok: false, error: 'ইনভয়েসটি পাওয়া যায়নি।' };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'মুছতে সমস্যা হয়েছে।' };
  }
}
