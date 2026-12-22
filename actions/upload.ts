'use server';

import { requireAuth } from '@/lib/auth';
import { blobReady, saveThumb } from '@/lib/blob';

type Result = { ok: true; url: string } | { ok: false; error: string };

const TYPES = ['image/webp', 'image/jpeg', 'image/png'];

/** অ্যাডমিন থেকে থাম্বনেইল আপলোড (ব্রাউজারেই ছোট করে পাঠানো হয়) */
export async function uploadThumb(formData: FormData): Promise<Result> {
  await requireAuth();
  if (!blobReady()) return { ok: false, error: 'Vercel Blob এখনো চালু করা হয়নি — Vercel → Storage → Blob তৈরি করে এই প্রজেক্টে Connect করুন, তারপর Redeploy।' };
  const file = formData.get('file');
  const f = formData.get('folder');
  const folder = f === 'services' || f === 'banners' ? f : 'portfolio';
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: 'ছবি পাওয়া যায়নি।' };
  if (!TYPES.includes(file.type)) return { ok: false, error: 'শুধু JPG, PNG বা WebP ছবি দেওয়া যাবে।' };
  if (file.size > 3 * 1024 * 1024) return { ok: false, error: 'ছবিটা অনেক বড় (৩ MB-এর বেশি)।' };
  try {
    return { ok: true, url: await saveThumb(folder, file) };
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'আপলোড হয়নি, আবার চেষ্টা করুন।' };
  }
}
