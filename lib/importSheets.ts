// পুরনো Google Sheet (Sheet1 + Payments) থেকে ডাউনলোড করা CSV পড়ে ডাটাবেসে তোলার জন্য প্রস্তুত করে
import { parseCsv } from './csv';
import { isISODate, parseNum, round2 } from './format';
import { normalizeMobile, toAsciiDigits } from './phone';

export type DateOrder = 'DMY' | 'MDY';

export type ImportCustomer = { mobile: string; name: string };
export type ImportVoucher = {
  voucher_no: number;
  mobile: string;
  d: string;
  book: string;
  gross: number;
  discount: number;
  net: number;
  created_at: string;
};
export type ImportItem = { voucher_no: number; position: number; description: string; qty: number; rate: number; amount: number };
export type ImportPayment = { mobile: string; d: string; amount: number; method: string; note: string; voucher_no: number | null; created_at: string };

export type ParsedImport = {
  customers: ImportCustomer[];
  vouchers: ImportVoucher[];
  items: ImportItem[];
  payments: ImportPayment[];
  warnings: string[];
};

/** শিটের তারিখ ("2026-12-21", "21/12/2026", "12/21/2026 0:00:00" …) → "YYYY-MM-DD" */
export function parseSheetDate(raw: string, order: DateOrder): string | null {
  const s = toAsciiDigits(String(raw ?? '')).trim().split(/[ T]/)[0];
  if (!s) return null;
  let y: number, m: number, d: number;
  const parts = s.split(/[-/.]/).map((p) => p.trim());
  if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  if (parts[0].length === 4) [y, m, d] = parts.map(Number);
  else if (order === 'DMY') [d, m, y] = parts.map(Number);
  else [m, d, y] = parts.map(Number);
  if (y < 100) y += 2000;
  const iso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return isISODate(iso) ? iso : null;
}

const DHAKA = '+06:00';
const stamp = (date: string, offsetMs: number) => new Date(Date.parse(`${date}T00:00:00${DHAKA}`) + offsetMs).toISOString();

export function buildImport(invoiceCsv: string, paymentCsv: string, order: DateOrder): ParsedImport {
  const warnings: string[] = [];
  const names = new Map<string, string>();
  const byNo = new Map<number, { v: ImportVoucher; items: ImportItem[] }>();

  // ---------------- Sheet1 (ভাউচার) ----------------
  const invRows = parseCsv(invoiceCsv);
  invRows.forEach((r, idx) => {
    const line = idx + 1;
    const no = parseInt(toAsciiDigits(r[0] ?? '').trim(), 10);
    if (!Number.isFinite(no)) {
      if (idx > 0) warnings.push(`ভাউচার শিট, লাইন ${line}: ভাউচার নং নেই — বাদ দেওয়া হলো।`);
      return; // প্রথম লাইন হেডার
    }
    const date = parseSheetDate(r[1] ?? '', order);
    if (!date) return void warnings.push(`ভাউচার ${no}: তারিখ "${r[1] ?? ''}" বোঝা যায়নি — বাদ দেওয়া হলো।`);
    const mobile = normalizeMobile(r[3]);
    if (!mobile) return void warnings.push(`ভাউচার ${no}: মোবাইল নম্বর "${r[3] ?? ''}" সঠিক নয় — বাদ দেওয়া হলো।`);

    const name = (r[2] ?? '').trim();
    if (name) names.set(mobile, name);
    else if (!names.has(mobile)) names.set(mobile, '');

    let rawItems: unknown = [];
    try {
      rawItems = JSON.parse(r[5] || '[]');
    } catch {
      warnings.push(`ভাউচার ${no}: আইটেমের তালিকা পড়া যায়নি।`);
    }
    const items: ImportItem[] = [];
    if (Array.isArray(rawItems)) {
      for (const it of rawItems as Record<string, unknown>[]) {
        const description = String(it?.name ?? it?.description ?? '').trim();
        const qty = parseNum(it?.qty) || 1;
        const rate = parseNum(it?.rate);
        if (!description || qty <= 0 || rate < 0) continue;
        items.push({ voucher_no: no, position: items.length + 1, description, qty, rate, amount: round2(qty * rate) });
      }
    }

    const itemSum = round2(items.reduce((s, it) => s + it.amount, 0));
    let gross = (r[6] ?? '').trim() !== '' ? round2(parseNum(r[6])) : itemSum;
    const discount = Math.max(round2(parseNum(r[8])), 0);
    let net = (r[9] ?? '').trim() !== '' ? round2(parseNum(r[9])) : round2(gross - discount);
    if (gross < 0) gross = 0;
    if (net < 0) net = 0;
    if (!items.length) {
      items.push({ voucher_no: no, position: 1, description: 'পুরনো ভাউচার (আইটেমের বিবরণ পাওয়া যায়নি)', qty: 1, rate: gross, amount: gross });
    }

    if (byNo.has(no)) warnings.push(`ভাউচার ${no} শিটে একাধিকবার আছে — শেষেরটি রাখা হলো।`);
    byNo.set(no, {
      v: { voucher_no: no, mobile, d: date, book: (r[4] ?? '').trim(), gross, discount: Math.min(discount, gross), net, created_at: stamp(date, idx) },
      items,
    });
  });

  // ---------------- Payments (জমা) ----------------
  const linked = new Set<number>();
  const payments: ImportPayment[] = [];
  parseCsv(paymentCsv).forEach((r, idx) => {
    const line = idx + 1;
    const date = parseSheetDate(r[0] ?? '', order);
    if (!date) {
      if (idx > 0) warnings.push(`জমা শিট, লাইন ${line}: তারিখ "${r[0] ?? ''}" বোঝা যায়নি — বাদ দেওয়া হলো।`);
      return; // প্রথম লাইন হেডার
    }
    const mobile = normalizeMobile(r[1]);
    if (!mobile) return void warnings.push(`জমা শিট, লাইন ${line}: মোবাইল "${r[1] ?? ''}" সঠিক নয় — বাদ দেওয়া হলো।`);
    const amount = round2(parseNum(r[2]));
    if (!(amount > 0)) return void warnings.push(`জমা শিট, লাইন ${line}: টাকার পরিমাণ "${r[2] ?? ''}" সঠিক নয় — বাদ দেওয়া হলো।`);
    if (!names.has(mobile)) names.set(mobile, '');

    const note = (r[3] ?? '').trim();
    const m = /ভাউচার\s*নং\s*([0-9০-৯]+)/.exec(note);
    let voucherNo: number | null = m ? parseInt(toAsciiDigits(m[1]), 10) : null;
    if (voucherNo != null) {
      const v = byNo.get(voucherNo)?.v;
      if (!v || v.mobile !== mobile || linked.has(voucherNo)) voucherNo = null;
      else linked.add(voucherNo);
    }
    payments.push({
      mobile,
      d: date,
      amount,
      method: 'নগদ',
      note: note === 'নগদ জমা' ? '' : note,
      voucher_no: voucherNo,
      created_at: stamp(date, 12 * 3600 * 1000 + idx), // একই দিনে আগে বিল, পরে জমা (পুরনো লেজারের মতো)
    });
  });

  const entries = Array.from(byNo.values());
  return {
    customers: Array.from(names, ([mobile, name]) => ({ mobile, name })),
    vouchers: entries.map((e) => e.v),
    items: entries.flatMap((e) => e.items),
    payments,
    warnings,
  };
}
