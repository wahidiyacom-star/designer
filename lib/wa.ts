/** WhatsApp-এ পাঠানোর ছোট সাহায্যকারী (ব্রাউজার ও সার্ভার দুই জায়গাতেই চলে) */

export type SharePhone = { label: string; phone: string };
/**
 * ছবির উৎস:
 *  - url দিলে সেই পাতা লুকানো iframe-এ খুলে ছবি তোলা হয় (সেই পাতায় registerCapture() থাকতে হবে)
 *  - selector দিলে এই পাতারই সেই অংশের ছবি
 *  - দুটোই না দিলে এই পাতার ".sheet" অংশের ছবি
 */
export type ShareImage = { label: string; url?: string; selector?: string };

/** দেশের কোড (বাংলাদেশ 880)। অন্য দেশের জন্য বদলান */
export let COUNTRY_CODE = "880";
export const setCountryCode = (c: string) => {
  COUNTRY_CODE = c.replace(/\D/g, "") || "880";
};

/** "01712-345678" → "8801712345678"; বোঝা না গেলে "" */
export function waNumber(raw: string | null | undefined): string {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (COUNTRY_CODE === "880") {
    if (d.length === 11 && d.startsWith("01")) return "88" + d;
    if (d.length === 10 && d.startsWith("1")) return "880" + d;
    if (d.length === 13 && d.startsWith("8801")) return d;
  } else if (d.startsWith("0")) {
    d = COUNTRY_CODE + d.slice(1);
  }
  return d.length >= 8 && d.length <= 15 ? d : "";
}

/** নম্বর না থাকলে WhatsApp খুলে চ্যাট বেছে নেওয়া যায় */
export function waUrl(phone: string, text: string): string {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
}

/** ফোনের তালিকা: খালি আর একই নম্বর বাদ */
export function phoneList(xs: { label: string; phone: string | null | undefined }[]): SharePhone[] {
  const seen = new Set<string>();
  const out: SharePhone[] = [];
  for (const x of xs) {
    const n = waNumber(x.phone);
    if (!n || seen.has(n)) continue;
    seen.add(n);
    out.push({ label: x.label, phone: String(x.phone).trim() });
  }
  return out;
}

/** টাকা 1,234.50 (WhatsApp-এ ইংরেজি অঙ্ক সব ফোনে ঠিক দেখায়) */
export const waTk = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * চ্যাট খোলার ঠিকানা: ফোনে WhatsApp অ্যাপ, কম্পিউটারে WhatsApp Web।
 * (কম্পিউটারে wa.me অনেক সময় অ্যাপ খুঁজতে গিয়ে ট্যাব খুলেই বন্ধ হয়ে যায়)
 */
export function chatUrl(phone: string, text: string): string {
  const n = waNumber(phone);
  const q = `${n ? `phone=${n}&` : ""}text=${encodeURIComponent(text)}`;
  const mobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return mobile ? `https://api.whatsapp.com/send?${q}` : `https://web.whatsapp.com/send?${q}`;
}
