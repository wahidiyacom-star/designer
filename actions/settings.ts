'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import { saveSettings as dbSave } from '@/lib/settings';

const schema = z.object({
  businessName: z.string().trim().min(1, 'প্রতিষ্ঠানের নাম দিন।').max(120),
  tagline: z.string().trim().max(150),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(80),
  email: z.string().trim().max(150),
  website: z.string().trim().max(150),
  logo: z
    .string()
    .max(400_000, 'লোগো ফাইল খুব বড় — ছোট ছবি দিন।')
    .refine((v) => !v || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v), 'লোগো PNG/JPG/WebP ছবি হতে হবে।'),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'রং সঠিক নয়।'),
  invoicePrefix: z.string().trim().max(12),
  receiptPrefix: z.string().trim().max(12),
  defaultDueDays: z.number().int().min(0).max(365),
  paymentInfo: z.string().trim().max(1000),
  terms: z.string().trim().max(2000),
  footerNote: z.string().trim().max(300),
  showPrevDue: z.boolean(),
  siteEnabled: z.boolean(),
  siteHeadline: z.string().trim().max(150),
  siteIntro: z.string().trim().max(600),
  siteWhatsapp: z.string().trim().max(30),
  heroBanners: z
    .array(
      z.object({
        img: z.string().trim().max(500).refine((v) => /^https?:\/\//.test(v), 'ব্যানারের ছবি দিন।'),
        mobile: z.string().trim().max(500).refine((v) => !v || /^https?:\/\//.test(v), 'মোবাইলের ব্যানারের লিংক সঠিক নয়।'),
        link: z.string().trim().max(300).refine((v) => !v || /^(https?:\/\/|\/)/.test(v), 'ব্যানারের লিংক https:// বা / দিয়ে শুরু হতে হবে।'),
        alt: z.string().trim().max(150),
      }),
    )
    .max(6, 'সর্বোচ্চ ৬টি ব্যানার।'),
  siteFacebook: z.string().trim().max(200).refine((v) => !v || /^https?:\/\//.test(v), 'ফেসবুক লিংক https:// দিয়ে শুরু হতে হবে।'),
});

export type SettingsPayload = z.input<typeof schema>;

export async function saveSettings(payload: SettingsPayload): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAuth();
  // ছবি ছাড়া খালি ব্যানার বাদ
  const clean = { ...payload, heroBanners: (payload.heroBanners ?? []).filter((b) => b.img?.trim()) };
  const p = schema.safeParse(clean);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? 'তথ্য সঠিক নয়।' };
  try {
    await dbSave(p.data);
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'সেভ করতে সমস্যা হয়েছে। Neon-এ নতুন schema.sql চালানো হয়েছে তো?' };
  }
}
