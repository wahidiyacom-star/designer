import type { MetadataRoute } from 'next';
import { missingEnv } from '@/lib/env';
import { DEFAULT_SETTINGS, getSettings } from '@/lib/settings';

// ফোনের হোম স্ক্রিনে "অ্যাপ" হিসেবে ইনস্টল করার তথ্য
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = missingEnv().includes('DATABASE_URL') ? DEFAULT_SETTINGS : await getSettings().catch(() => DEFAULT_SETTINGS);
  return {
    name: s.businessName,
    short_name: s.businessName.length > 14 ? s.businessName.split(/\s+/)[0] : s.businessName,
    description: s.tagline || 'ইনভয়েস ও হিসাব',
    start_url: '/login',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f6f7fb',
    theme_color: s.accent || '#4338ca',
    lang: 'bn',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
