'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { isHttpUrl } from '@/lib/drive';
import { deletePortfolio, movePortfolio, savePortfolio, setPortfolioPublished, updateOrder, type OrderStatus } from '@/lib/site';

type Result = { ok: true } | { ok: false; error: string };

const url = z.string().trim().max(500).refine(isHttpUrl, 'লিংক সঠিক নয় (https:// দিয়ে শুরু হতে হবে)।');
const portfolioSchema = z.object({
  id: z.number().int().positive().nullable(),
  title: z.string().trim().min(1, 'কাজের নাম দিন।').max(150),
  category: z.string().trim().max(80),
  clientName: z.string().trim().max(120),
  description: z.string().trim().max(600),
  imageUrl: url.refine((v) => v !== '', 'থাম্বনেইল ছবি দিন।'),
  linkUrl: url,
  published: z.boolean(),
});

const refresh = () => {
  revalidatePath('/website/portfolio');
  revalidatePath('/portfolio');
  revalidatePath('/');
};

async function safe(fn: () => Promise<void>, msg = 'সমস্যা হয়েছে। Neon-এ নতুন schema.sql চালানো হয়েছে তো?'): Promise<Result> {
  try {
    await fn();
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: msg };
  }
}

export async function savePortfolioItem(payload: z.input<typeof portfolioSchema>): Promise<Result> {
  await requireAuth();
  const p = portfolioSchema.safeParse(payload);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? 'তথ্য সঠিক নয়।' };
  const r = await safe(() => savePortfolio(p.data));
  if (r.ok) refresh();
  return r;
}

export async function togglePortfolio(id: number, published: boolean): Promise<Result> {
  await requireAuth();
  const r = await safe(() => setPortfolioPublished(id, published));
  if (r.ok) refresh();
  return r;
}

export async function movePortfolioItem(id: number, dir: -1 | 1): Promise<Result> {
  await requireAuth();
  const r = await safe(() => movePortfolio(id, dir === -1 ? -1 : 1));
  if (r.ok) refresh();
  return r;
}

export async function deletePortfolioItem(id: number): Promise<Result> {
  await requireAuth();
  const r = await safe(() => deletePortfolio(id));
  if (r.ok) refresh();
  return r;
}

const STATUSES: OrderStatus[] = ['new', 'contacted', 'converted', 'cancelled'];

export async function setOrderStatus(id: number, status: OrderStatus, note: string): Promise<Result> {
  await requireAuth();
  if (!STATUSES.includes(status)) return { ok: false, error: 'অবস্থা সঠিক নয়।' };
  const r = await safe(() => updateOrder(id, status, note.trim().slice(0, 1000)));
  if (r.ok) revalidatePath('/orders');
  return r;
}
