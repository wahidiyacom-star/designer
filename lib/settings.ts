import 'server-only';
import { cache } from 'react';
import { db, type Row } from './db';

export type Settings = {
  businessName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  /** data:image/... (ব্রাউজারে ছোট করে সেভ হয়) */
  logo: string;
  accent: string;
  invoicePrefix: string;
  receiptPrefix: string;
  defaultDueDays: number;
  paymentInfo: string;
  terms: string;
  footerNote: string;
  showPrevDue: boolean;
  // ওয়েবসাইট
  siteEnabled: boolean;
  siteHeadline: string;
  siteIntro: string;
  siteWhatsapp: string;
  siteFacebook: string;
  /** হোমপেজের উপরের ব্যানার (একাধিক হলে নিজে থেকে পাল্টায়) */
  heroBanners: HeroBanner[];
};

export type HeroBanner = { img: string; mobile: string; link: string; alt: string };

export const DEFAULT_SETTINGS: Settings = {
  businessName: process.env.SHOP_NAME || 'জুনিয়র কালার গ্রাফিক্স',
  tagline: 'গ্রাফিক্স ডিজাইন ও ব্র্যান্ডিং',
  address: process.env.SHOP_ADDRESS || 'মিরেরচক, বোয়ালিয়া, রাজশাহী',
  phone: process.env.SHOP_PHONE || '০১৭০৩-৮০০৭১৯',
  email: '',
  website: '',
  logo: '',
  accent: '#4338ca',
  invoicePrefix: 'INV-',
  receiptPrefix: 'MR-',
  defaultDueDays: 7,
  paymentInfo: '',
  terms: '',
  footerNote: 'আমাদের সেবা নেওয়ার জন্য ধন্যবাদ!',
  showPrevDue: true,
  siteEnabled: true,
  siteHeadline: 'আপনার বই ও ব্র্যান্ডের জন্য যত্নের ডিজাইন',
  siteIntro: 'বইয়ের প্রচ্ছদ, ইনার পেজ মেকআপ, লোগো, পোস্টার — সব ধরনের গ্রাফিক্স ডিজাইন। নির্ধারিত সময়ে, প্রিন্ট-রেডি ফাইলসহ।',
  siteWhatsapp: '',
  siteFacebook: '',
  heroBanners: [],
};

/** এক রিকোয়েস্টে একবারই ডাটাবেস থেকে পড়ে */
export const getSettings = cache(async (): Promise<Settings> => {
  try {
    const rows = (await db()`select data from app_settings where id = 1`) as Row[];
    const data = (rows[0]?.data ?? {}) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...data };
  } catch {
    return DEFAULT_SETTINGS; // টেবিল না থাকলেও সাইট চলবে
  }
});

export async function saveSettings(s: Settings) {
  await db()`
    insert into app_settings (id, data, updated_at) values (1, ${JSON.stringify(s)}::jsonb, now())
    on conflict (id) do update set data = excluded.data, updated_at = now()`;
}

export const invoiceNo = (s: Settings, no: number) => `${s.invoicePrefix}${no}`;
export const receiptNo = (s: Settings, no: number) => `${s.receiptPrefix}${no}`;
