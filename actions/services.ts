'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { dbErrorText } from '@/lib/db';
import { round2 } from '@/lib/format';
import { isHttpUrl } from '@/lib/drive';
import { addServices, deleteService as dbDelete, setServiceActive, setServicePublic, upsertService } from '@/lib/queries';

const schema = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(1, 'সেবার নাম দিন।').max(200),
  unit: z.string().trim().max(30),
  rate: z.number().min(0, 'দর ঋণাত্মক হতে পারে না।').max(1_000_000_000),
  active: z.boolean(),
  isPublic: z.boolean(),
  description: z.string().trim().max(600),
  imageUrl: z.string().trim().max(500).refine(isHttpUrl, 'ছবির লিংক সঠিক নয় (https:// দিয়ে শুরু হতে হবে)।'),
  compareRate: z.number().min(0).max(1_000_000_000),
  delivery: z.string().trim().max(60),
  details: z.string().trim().max(5000),
  specs: z.string().trim().max(1500),
  tags: z.string().trim().max(500),
  mockup: z.string().max(20).transform((v) => (['auto', 'book', 'poster', 'card', 'banner', 'social', 'fill', 'none'].includes(v) ? v : 'auto')),
  gallery: z.array(z.string().trim().min(1).max(500).refine(isHttpUrl, 'গ্যালারির একটি লিংক সঠিক নয়।')).max(12, 'গ্যালারিতে সর্বোচ্চ ১২টি ছবি দেওয়া যাবে।'),
});

type Result = { ok: true } | { ok: false; error: string };

export async function saveService(payload: z.input<typeof schema>): Promise<Result> {
  await requireAuth();
  const p = schema.safeParse(payload);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? 'তথ্য সঠিক নয়।' };
  try {
    const r = await upsertService({ ...p.data, rate: round2(p.data.rate), compareRate: round2(p.data.compareRate) });
    if (r === 'duplicate') return { ok: false, error: 'এই নামে আরেকটি সেবা আছে।' };
    revalidatePath('/services');
    revalidatePath('/');
    if (p.data.id) revalidatePath(`/package/${p.data.id}`);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: dbErrorText(e) };
  }
}

/** তালিকা থেকেই চালু/বন্ধ — বন্ধ থাকলে ইনভয়েসের সাজেশনে আসবে না */
export async function toggleService(id: number, active: boolean): Promise<Result> {
  await requireAuth();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: 'সেবা পাওয়া যায়নি।' };
  try {
    await setServiceActive(id, active);
    revalidatePath('/services');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'বদলাতে সমস্যা হয়েছে।' };
  }
}

/** ওয়েবসাইটে প্যাকেজ হিসেবে দেখাবে কিনা */
export async function toggleServicePublic(id: number, isPublic: boolean): Promise<Result> {
  await requireAuth();
  try {
    await setServicePublic(id, isPublic);
    revalidatePath('/services');
    revalidatePath('/');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'বদলাতে সমস্যা হয়েছে।' };
  }
}

export async function deleteService(id: number): Promise<Result> {
  await requireAuth();
  try {
    await dbDelete(id);
    revalidatePath('/services');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'মুছতে সমস্যা হয়েছে।' };
  }
}

const STARTER = [
  { name: 'লোগো ডিজাইন', unit: 'টি' },
  { name: 'কভার ডিজাইন', unit: 'টি' },
  { name: 'ইনার পেজ মেকআপ', unit: 'পেজ' },
  { name: 'প্লেট সেটিং', unit: 'টি' },
  { name: 'ভিজিটিং কার্ড ডিজাইন', unit: 'টি' },
  { name: 'পোস্টার / লিফলেট ডিজাইন', unit: 'টি' },
  { name: 'ব্যানার / ফেস্টুন ডিজাইন', unit: 'টি' },
  { name: 'সোশ্যাল মিডিয়া পোস্ট ডিজাইন', unit: 'টি' },
  { name: 'প্যাকেজিং / লেবেল ডিজাইন', unit: 'টি' },
  { name: 'টাইপিং / কম্পোজ', unit: 'পেজ' },
  { name: 'অতিরিক্ত রিভিশন', unit: 'বার' },
  { name: 'জরুরি ডেলিভারি চার্জ', unit: '' },
];

/** খালি তালিকায় সাধারণ ডিজাইন সেবাগুলো (দর ০) যোগ করে — পরে দর বসিয়ে নিতে হবে */
export async function addStarterServices(): Promise<Result> {
  await requireAuth();
  try {
    await addServices(STARTER);
    revalidatePath('/services');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'যোগ করতে সমস্যা হয়েছে।' };
  }
}
