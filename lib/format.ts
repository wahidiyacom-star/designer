// টাকা, তারিখ ও বাংলায় কথায় লেখার হেল্পার (ক্লায়েন্ট ও সার্ভার দুই জায়গাতেই চলে)
import { toAsciiDigits } from './phone';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** ইনপুটের লেখা → সংখ্যা (বাংলা অঙ্ক ও কমা চলবে); ভুল হলে 0 */
export function parseNum(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const s = toAsciiDigits(String(v ?? '')).replace(/,/g, '').trim();
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

const moneyFmt = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const qtyFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });

/** 125000.5 → "1,25,000.5" */
export const formatMoney = (n: number) => moneyFmt.format(round2(n || 0));
export const formatQty = (n: number) => qtyFmt.format(n || 0);

/** "2026-12-21" → "21/12/2026" (টাইমজোনের কারণে দিন সরে যাবে না) */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** বাংলাদেশ সময় অনুযায়ী আজকের তারিখ "YYYY-MM-DD" */
export function todayISO(timeZone = 'Asia/Dhaka'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function isISODate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// ---------------- বাংলায় সংখ্যা ----------------
// বাংলায় ২১-৯৯ প্রতিটির আলাদা শব্দ (একুশ, বাইশ…), তাই পুরো তালিকা রাখা হয়েছে
const W = [
  '', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়',
  'দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ',
  'বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আটাশ', 'ঊনত্রিশ',
  'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ',
  'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ',
  'পঞ্চাশ', 'একান্ন', 'বায়ান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট',
  'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর',
  'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি',
  'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'অষ্টাশি', 'ঊননব্বই',
  'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই',
];

/** পূর্ণসংখ্যা → বাংলা কথা (কোটি পর্যন্ত, তার বেশি হলে "… কোটি" পুনরাবৃত্তি) */
export function numberToBanglaWords(num: number): string {
  let n = Math.floor(Math.abs(num));
  if (n === 0) return 'শূন্য';
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  if (crore) {
    parts.push(numberToBanglaWords(crore) + ' কোটি');
    n %= 10_000_000;
  }
  const lakh = Math.floor(n / 100_000);
  if (lakh) {
    parts.push(W[lakh] + ' লক্ষ');
    n %= 100_000;
  }
  const thousand = Math.floor(n / 1000);
  if (thousand) {
    parts.push(W[thousand] + ' হাজার');
    n %= 1000;
  }
  const hundred = Math.floor(n / 100);
  if (hundred) {
    parts.push(W[hundred] + ' শত');
    n %= 100;
  }
  if (n) parts.push(W[n]);
  return parts.join(' ');
}

/** 1250.5 → "এক হাজার দুই শত পঞ্চাশ টাকা পঞ্চাশ পয়সা মাত্র" (চিহ্ন বাদ দিয়ে) */
export function takaInWords(amount: number): string {
  const a = Math.abs(round2(amount || 0));
  const taka = Math.floor(a);
  const paisa = Math.round((a - taka) * 100);
  let s = numberToBanglaWords(taka) + ' টাকা';
  if (paisa > 0) s += ' ' + numberToBanglaWords(paisa) + ' পয়সা';
  return s + ' মাত্র';
}
