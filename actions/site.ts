'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { behanceLink, behanceProjectId, isHttpUrl } from '@/lib/drive';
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

/** Behance প্রজেক্টের কভার ছবি (og:image) — পোর্টফোলিওর থাম্বনেইল নিজে থেকে বসাতে */
export async function behanceCover(url: string): Promise<{ ok: true; url: string; title: string } | { ok: false; error: string }> {
  await requireAuth();
  const id = behanceProjectId(url);
  if (!id) return { ok: false, error: 'এটা Behance প্রজেক্টের লিংক নয় (behance.net/gallery/…)।' };
  try {
    const res = await fetch(behanceLink(id), {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JCGBot/1.0)', Accept: 'text/html' },
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    const html = (await res.text()).slice(0, 400_000);
    const meta = (prop: string) =>
      new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i').exec(html)?.[1] ??
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i').exec(html)?.[1] ??
      '';
    const img = meta('og:image').replace(/&amp;/g, '&');
    if (!/^https:\/\//.test(img)) return { ok: false, error: 'Behance থেকে ছবি পাওয়া গেল না — প্রজেক্টটি পাবলিক তো? না হলে ছবি আপলোড করুন।' };
    const title = meta('og:title').replace(/&amp;/g, '&').replace(/\s*::\s*Behance\s*$/i, '').replace(/\s*on Behance\s*$/i, '').trim();
    return { ok: true, url: img, title };
  } catch {
    return { ok: false, error: 'Behance-এ পৌঁছানো গেল না, একটু পরে চেষ্টা করুন বা ছবি আপলোড করুন।' };
  }
}
