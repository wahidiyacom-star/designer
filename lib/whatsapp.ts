// WhatsApp-এ পাঠানোর লেখা তৈরি (wa.me লিংক) — ক্লায়েন্ট ও সার্ভার দুই জায়গাতেই চলে
import { formatDate, formatMoney, formatQty } from './format';

type Biz = { businessName: string; invoicePrefix: string; receiptPrefix: string; paymentInfo: string; footerNote: string; showPrevDue: boolean };

/** 01XXXXXXXXX → 8801XXXXXXXXX (WhatsApp আন্তর্জাতিক নম্বর চায়) */
export function waNumber(mobile: string): string {
  const d = mobile.replace(/\D/g, '');
  if (/^01\d{9}$/.test(d)) return '88' + d;
  return d;
}

export function waLink(mobile: string, text: string): string {
  return `https://wa.me/${waNumber(mobile)}?text=${encodeURIComponent(text)}`;
}

const tk = (n: number) => `${formatMoney(n)} ৳`;
const balLine = (b: number) => (b > 0 ? `এখন বাকি: ${tk(b)}` : b < 0 ? `অগ্রিম জমা আছে: ${tk(-b)}` : 'কোনো বাকি নেই ✅');

/** পুরো ইনভয়েস (প্রিন্ট পেজ থেকে) */
export function invoiceMessage(
  s: Biz,
  v: {
    voucherNo: number;
    date: string;
    dueDate: string | null;
    customerName: string;
    items: { description: string; category: string; unit: string; qty: number; amount: number }[];
    grossTotal: number;
    discount: number;
    netTotal: number;
    prevDue: number;
    cashPaid: number;
  },
): string {
  const showPrev = s.showPrevDue && v.prevDue !== 0;
  const payable = v.netTotal + (showPrev ? v.prevDue : 0);
  const lines = [
    `*${s.businessName}*`,
    `ইনভয়েস: ${s.invoicePrefix}${v.voucherNo}`,
    `তারিখ: ${formatDate(v.date)}`,
    `ক্লায়েন্ট: ${v.customerName}`,
    '',
    ...v.items.map((it, i) => {
      const title = [it.description, it.category].filter(Boolean).join(' — ');
      return `${i + 1}. ${title} (${formatQty(it.qty)}${it.unit ? ' ' + it.unit : ''}) = ${tk(it.amount)}`;
    }),
    '',
  ];
  if (v.discount > 0) lines.push(`সাবটোটাল: ${tk(v.grossTotal)}`, `ছাড়: −${tk(v.discount)}`);
  lines.push(`এই ইনভয়েস: ${tk(v.netTotal)}`);
  if (showPrev) lines.push(v.prevDue > 0 ? `আগের বাকি: +${tk(v.prevDue)}` : `আগের অগ্রিম: −${tk(-v.prevDue)}`);
  lines.push(`*সর্বমোট পরিশোধযোগ্য: ${tk(payable)}*`);
  if (v.cashPaid > 0) lines.push(`জমা: −${tk(v.cashPaid)}`, `*${balLine(payable - v.cashPaid)}*`);
  if (v.dueDate) lines.push(`পরিশোধের শেষ তারিখ: ${formatDate(v.dueDate)}`);
  if (s.paymentInfo) lines.push('', '*পেমেন্টের তথ্য:*', s.paymentInfo);
  lines.push('', s.footerNote || 'ধন্যবাদ।');
  return lines.join('\n');
}

/** তালিকা থেকে সংক্ষিপ্ত ইনভয়েস বার্তা */
export function invoiceShortMessage(s: Biz, v: { voucherNo: number; date: string; dueDate: string | null; customerName: string; summary: string; netTotal: number; paidAmount: number }): string {
  const due = v.netTotal - v.paidAmount;
  return [
    `*${s.businessName}*`,
    `ইনভয়েস: ${s.invoicePrefix}${v.voucherNo}`,
    `তারিখ: ${formatDate(v.date)}`,
    `ক্লায়েন্ট: ${v.customerName}`,
    v.summary ? `কাজ: ${v.summary}` : null,
    `*মোট: ${tk(v.netTotal)}*`,
    due > 0 ? `অনাদায়ী: ${tk(due)}` : 'পরিশোধিত ✅',
    v.dueDate && due > 0 ? `পরিশোধের শেষ তারিখ: ${formatDate(v.dueDate)}` : null,
    s.paymentInfo && due > 0 ? `\n*পেমেন্টের তথ্য:*\n${s.paymentInfo}` : null,
    '',
    s.footerNote || 'ধন্যবাদ।',
  ]
    .filter((l) => l != null)
    .join('\n');
}

/** মানি রিসিট বার্তা */
export function receiptMessage(s: Biz, p: { receiptNo: number; date: string; customerName: string; amount: number; method: string; note: string; voucherNo: number | null; balanceAfter: number }): string {
  return [
    `*${s.businessName}*`,
    `মানি রিসিট: ${s.receiptPrefix}${p.receiptNo}`,
    `তারিখ: ${formatDate(p.date)}`,
    `নাম: ${p.customerName}`,
    `*গৃহীত: ${tk(p.amount)}*`,
    `মাধ্যম: ${p.method}`,
    p.voucherNo ? `ইনভয়েস: ${s.invoicePrefix}${p.voucherNo}` : null,
    p.note ? `নোট: ${p.note}` : null,
    balLine(p.balanceAfter),
    '',
    s.footerNote || 'ধন্যবাদ।',
  ]
    .filter((l) => l != null)
    .join('\n');
}

/** ক্লায়েন্ট স্টেটমেন্ট বার্তা (খুব লম্বা হলে শেষের ৩০টি লেনদেন) */
export function statementMessage(
  s: Biz,
  c: { name: string; mobile: string },
  d: {
    from: string | null;
    to: string | null;
    start?: string;
    end: string;
    opening: number;
    rows: { date: string; kind: 'bill' | 'payment'; refNo: number; debit: number; credit: number; balance: number }[];
    totalDebit: number;
    totalCredit: number;
    closing: number;
  },
): string {
  const bal = (b: number) => (b < 0 ? `অগ্রিম ${tk(-b)}` : `বাকি ${tk(b)}`);
  const MAX = 30;
  const shown = d.rows.slice(-MAX);
  const lines: (string | null)[] = [
    `*${s.businessName}*`,
    `*স্টেটমেন্ট* — ${c.name || c.mobile}`,
    d.start ? `সময়কাল: ${formatDate(d.start)} – ${formatDate(d.end)}` : null,
    '',
    d.from ? `প্রারম্ভিক: ${bal(d.opening)}` : null,
    d.rows.length > MAX ? `(আগের ${d.rows.length - MAX}টি লেনদেন বাদ — পুরোটা PDF-এ)` : null,
    ...shown.map((r) =>
      r.kind === 'bill'
        ? `${formatDate(r.date)} ইনভয়েস ${s.invoicePrefix}${r.refNo}: +${tk(r.debit)} → ${bal(r.balance)}`
        : `${formatDate(r.date)} পেমেন্ট ${s.receiptPrefix}${r.refNo}: −${tk(r.credit)} → ${bal(r.balance)}`,
    ),
    '',
    `মোট বিল: ${tk(d.totalDebit)}`,
    `মোট জমা: ${tk(d.totalCredit)}`,
    `*${d.closing < 0 ? `অগ্রিম জমা আছে: ${tk(-d.closing)}` : d.closing > 0 ? `মোট পাওনা: ${tk(d.closing)}` : 'কোনো বাকি নেই ✅'}*`,
    s.paymentInfo && d.closing > 0 ? `\n*পেমেন্টের তথ্য:*\n${s.paymentInfo}` : null,
    '',
    s.footerNote || 'ধন্যবাদ।',
  ];
  return lines.filter((l) => l != null).join('\n');
}
