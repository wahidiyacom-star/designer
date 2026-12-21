// মোবাইল নম্বর এক ফরম্যাটে আনার হেল্পার (ক্লায়েন্ট ও সার্ভার দুই জায়গাতেই চলে)

const BN_DIGITS = /[০-৯]/g;

/** বাংলা অঙ্ক (০-৯) → ইংরেজি অঙ্ক */
export function toAsciiDigits(s: string): string {
  return s.replace(BN_DIGITS, (d) => String(d.charCodeAt(0) - 0x09e6));
}

/**
 * যেকোনো ফরম্যাটের নম্বরকে 01XXXXXXXXX বানায়।
 *  "+880 1712-345678" → "01712345678"
 *  "1712345678" (শিটে শূন্য কাটা পড়া) → "01712345678"
 *  "০১৭১২৩৪৫৬৭৮" → "01712345678"
 * বাংলাদেশি মোবাইল না হলে (যেমন ল্যান্ডফোন) শুধু অঙ্কগুলো রাখে।
 * খালি বা অস্বাভাবিক হলে null।
 */
export function normalizeMobile(input: unknown): string | null {
  if (input == null) return null;
  let d = toAsciiDigits(String(input)).replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  if (/^01[3-9]\d{8}$/.test(d)) return d;
  return d.length >= 5 && d.length <= 15 ? d : null;
}

export function isStandardMobile(m: string): boolean {
  return /^01[3-9]\d{8}$/.test(m);
}

/** সার্চের জন্য আংশিক নম্বরের অঙ্কগুলো */
export function mobileSearchDigits(q: string): string {
  let d = toAsciiDigits(q).replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(2);
  return d;
}
