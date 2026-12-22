import 'server-only';
import { put } from '@vercel/blob';

/** Vercel Blob চালু আছে কি না (Vercel → Storage → Blob → প্রজেক্টে Connect করলে টোকেন নিজে থেকে বসে) */
export const blobReady = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/** ছোট থাম্বনেইল ছবি Blob-এ রাখে, পাবলিক URL ফেরত দেয় */
export async function saveThumb(folder: 'services' | 'portfolio' | 'banners', file: File): Promise<string> {
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp';
  const res = await put(`${folder}/thumb.${ext}`, file, {
    access: 'public',
    addRandomSuffix: true,
    contentType: file.type,
    cacheControlMaxAge: 60 * 60 * 24 * 365,
  });
  return res.url;
}
