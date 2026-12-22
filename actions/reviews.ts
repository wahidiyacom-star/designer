'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { getPortalClient } from '@/lib/clientAuth';
import { normalizeMobile } from '@/lib/phone';
import { createReview, deleteReview, setReviewReply, setReviewStatus, type ReviewStatus } from '@/lib/reviews';

const schema = z.object({
  serviceId: z.number().int().positive(),
  name: z.string().trim().min(2, 'আপনার নাম লিখুন।').max(80),
  mobile: z.string().trim().min(1, 'মোবাইল নম্বর দিন।').max(30),
  rating: z.number().int().min(1, 'তারকা বাছাই করুন।').max(5),
  comment: z.string().trim().max(1200),
  website: z.string().max(0).optional(), // ফাঁদ-ঘর
});
export type ReviewPayload = z.input<typeof schema>;

type R = { ok: true } | { ok: false; error: string };

export async function submitReview(payload: ReviewPayload): Promise<R> {
  const p = schema.safeParse(payload);
  if (!p.success) {
    const issue = p.error.issues[0];
    if (issue?.path[0] === 'website') return { ok: true };
    return { ok: false, error: issue?.message ?? 'তথ্য সঠিক নয়।' };
  }
  const mobile = normalizeMobile(p.data.mobile);
  if (!mobile || !/^01[3-9]\d{8}$/.test(mobile)) return { ok: false, error: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।' };
  const client = await getPortalClient().catch(() => null);
  try {
    const r = await createReview({ ...p.data, mobile, verifiedHint: client?.mobile === mobile });
    if (r === 'dupe') return { ok: false, error: 'এই নম্বর থেকে এই প্যাকেজে আজ একটি রিভিউ এসেছে। ধন্যবাদ!' };
    if (r === 'no_service') return { ok: false, error: 'প্যাকেজটি পাওয়া যায়নি।' };
    revalidatePath('/reviews');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'রিভিউ পাঠাতে সমস্যা হয়েছে। একটু পরে চেষ্টা করুন।' };
  }
}

const refresh = (serviceId: number | null) => {
  revalidatePath('/reviews');
  revalidatePath('/');
  if (serviceId) revalidatePath(`/package/${serviceId}`);
};

export async function changeReview(id: number, status: ReviewStatus): Promise<R> {
  await requireAuth();
  if (!['pending', 'approved', 'hidden'].includes(status)) return { ok: false, error: 'ভুল অবস্থা।' };
  refresh(await setReviewStatus(id, status));
  return { ok: true };
}

export async function replyReview(id: number, reply: string): Promise<R> {
  await requireAuth();
  refresh(await setReviewReply(id, reply.trim().slice(0, 800)));
  return { ok: true };
}

export async function removeReview(id: number): Promise<R> {
  await requireAuth();
  refresh(await deleteReview(id));
  return { ok: true };
}
