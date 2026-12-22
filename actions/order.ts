'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { isHttpUrl } from '@/lib/drive';
import { isISODate } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { createOrder } from '@/lib/site';

// পাবলিক ফর্ম — লগইন লাগে না, তাই সব কিছু কড়াভাবে যাচাই
const schema = z.object({
  name: z.string().trim().min(2, 'আপনার নাম লিখুন।').max(100),
  mobile: z.string().trim().min(1, 'মোবাইল নম্বর দিন।').max(30),
  email: z.string().trim().max(150).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'ইমেইল সঠিক নয়।'),
  company: z.string().trim().max(150),
  service: z.string().trim().max(150),
  details: z.string().trim().min(5, 'কাজের বিবরণ একটু লিখুন।').max(3000),
  referenceLink: z.string().trim().max(500).refine(isHttpUrl, 'লিংকটি https:// দিয়ে শুরু হতে হবে।'),
  budget: z.string().trim().max(60),
  deadline: z.string().trim().max(10),
  website: z.string().max(0).optional(), // ফাঁদ-ঘর: মানুষ এটা দেখে না, বট পূরণ করে
});

export type OrderPayload = z.input<typeof schema>;

export async function submitOrder(payload: OrderPayload): Promise<{ ok: true; orderNo: number } | { ok: false; error: string }> {
  const p = schema.safeParse(payload);
  if (!p.success) {
    const issue = p.error.issues[0];
    if (issue?.path[0] === 'website') return { ok: true, orderNo: 0 }; // বটকে কিছু বুঝতে দেওয়া হয় না
    return { ok: false, error: issue?.message ?? 'তথ্য সঠিক নয়।' };
  }
  const d = p.data;
  const mobile = normalizeMobile(d.mobile);
  if (!mobile || !/^01[3-9]\d{8}$/.test(mobile)) return { ok: false, error: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।' };
  try {
    const r = await createOrder({
      name: d.name,
      mobile,
      email: d.email,
      company: d.company,
      service: d.service,
      details: d.details,
      referenceLink: d.referenceLink,
      budget: d.budget,
      deadline: isISODate(d.deadline) ? d.deadline : null,
    });
    if (r === 'too_fast') return { ok: false, error: 'এই নম্বর থেকে এইমাত্র একটি অর্ডার এসেছে। এক মিনিট পর আবার চেষ্টা করুন।' };
    revalidatePath('/orders');
    return { ok: true, orderNo: r };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'অর্ডার পাঠাতে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন বা WhatsApp-এ যোগাযোগ করুন।' };
  }
}
