'use client';

import Link from 'next/link';
import DateInput from '@/components/DateInput';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { lookupCustomer } from '@/actions/customers';
import { deleteInvoice, saveInvoice } from '@/actions/invoices';
import { addDaysISO, formatMoney, parseNum, round2, takaInWords } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';

type Line = { key: number; description: string; category: string; unit: string; qty: string; rate: string };
type ItemIn = { description: string; category: string; unit: string; qty: number; rate: number };
export type ServiceOption = { name: string; unit: string; rate: number };

export type InvoiceFormInitial = {
  voucherNo: number | null;
  orderId?: number | null;
  date: string;
  dueDate: string;
  mobile: string;
  customerName: string;
  company: string;
  note: string;
  items: ItemIn[];
  discount: number;
  cashPaid: number;
  prevDue: number | null;
};

let keySeq = 1;
const toLine = (it: ItemIn): Line => ({
  key: keySeq++,
  description: it.description,
  category: it.category,
  unit: it.unit,
  qty: String(it.qty),
  rate: String(it.rate),
});
const emptyLine = (): Line => ({ key: keySeq++, description: '', category: '', unit: '', qty: '1', rate: '' });

export default function InvoiceForm({
  initial,
  services,
  suggestions,
  clients,
  prefix,
  dueDays,
}: {
  initial: InvoiceFormInitial;
  services: ServiceOption[];
  suggestions: { titles: string[]; categories: string[] };
  clients: { mobile: string; label: string }[];
  prefix: string;
  dueDays: number;
}) {
  const router = useRouter();
  const isEdit = initial.voucherNo != null;

  const [date, setDate] = useState(initial.date);
  const [dueDate, setDueDate] = useState(initial.dueDate);
  const [mobile, setMobile] = useState(initial.mobile);
  const [customerName, setCustomerName] = useState(initial.customerName);
  const [company, setCompany] = useState(initial.company);
  const [note, setNote] = useState(initial.note);
  const [lines, setLines] = useState<Line[]>(initial.items.length ? initial.items.map(toLine) : [emptyLine()]);
  const [discount, setDiscount] = useState(initial.discount ? String(initial.discount) : '');
  const [cashPaid, setCashPaid] = useState(initial.cashPaid ? String(initial.cashPaid) : '');
  const [prevDue, setPrevDue] = useState<number | null>(initial.prevDue);
  const [clientState, setClientState] = useState<'' | 'new' | 'found' | 'loading' | 'error'>(isEdit ? 'found' : '');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  const edited = useRef({ name: isEdit, company: isEdit, due: isEdit });
  const lookupSeq = useRef(0);
  const firstDate = useRef(true);

  const serviceMap = useMemo(() => new Map(services.map((s) => [s.name.trim().toLowerCase(), s])), [services]);
  // কাজের ধরন: আগে সেবার তালিকা, তারপর আগে ব্যবহার করা ধরন
  const categoryOptions = useMemo(() => {
    const names = new Set(services.map((s) => s.name.trim().toLowerCase()));
    return [...services.map((s) => s.name), ...suggestions.categories.filter((x) => !names.has(x.trim().toLowerCase()))];
  }, [services, suggestions.categories]);

  // ---------- ক্লায়েন্ট ----------
  async function refreshClient(mob: string, d: string) {
    const m = normalizeMobile(mob);
    if (!m) {
      setPrevDue(null);
      setClientState(mob.trim() ? 'error' : '');
      return;
    }
    const seq = ++lookupSeq.current;
    setClientState('loading');
    const r = await lookupCustomer(m, d, initial.voucherNo);
    if (seq !== lookupSeq.current) return;
    if (!r.ok) {
      setClientState('error');
      setError(r.error);
      return;
    }
    setPrevDue(r.prevDue);
    setClientState(r.found ? 'found' : 'new');
    if (r.found) {
      if (r.name) setCustomerName((cur) => (cur.trim() && edited.current.name ? cur : r.name));
      if (r.company) setCompany((cur) => (cur.trim() && edited.current.company ? cur : r.company));
    }
  }

  useEffect(() => {
    // তারিখ বদলালে: শেষ তারিখ (নিজে না বদলালে) ও পূর্বের বাকি নতুন করে
    if (!edited.current.due && date) setDueDate(dueDays > 0 ? addDaysISO(date, dueDays) : '');
    if (firstDate.current) {
      firstDate.current = false;
      if (isEdit || !mobile) return;
    }
    if (normalizeMobile(mobile)) refreshClient(mobile, date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // ---------- হিসাব ----------
  const calc = useMemo(
    () => lines.map((l) => ({ ...l, q: parseNum(l.qty), r: parseNum(l.rate), amount: round2(parseNum(l.qty) * parseNum(l.rate)) })),
    [lines],
  );
  const filled = calc.filter((l) => l.description.trim() || l.category.trim() || l.rate.trim());
  const gross = round2(filled.reduce((s, l) => s + l.amount, 0));
  const disc = parseNum(discount);
  const net = round2(Math.max(gross - disc, 0));
  const due = prevDue ?? 0;
  const payable = round2(net + due);
  const paid = parseNum(cashPaid);
  const remaining = round2(payable - paid);

  // ---------- লাইন ----------
  function update(key: number, field: keyof Omit<Line, 'key'>, value: string) {
    setLines((ls) =>
      ls.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, [field]: value };
        if (field === 'category') {
          const sv = serviceMap.get(value.trim().toLowerCase());
          // একক ফর্মে দেখানো হয় না — সেবার তালিকা থেকে আসে
          next.unit = sv ? sv.unit : '';
          if (sv && (!l.rate.trim() || l.rate === '0') && sv.rate) next.rate = String(sv.rate);
        }
        return next;
      }),
    );
  }
  const addLine = () => setLines((ls) => [...ls, emptyLine()]);
  const removeLine = (key: number) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : [emptyLine()]));
  const move = (idx: number, dir: -1 | 1) =>
    setLines((ls) => {
      const j = idx + dir;
      if (j < 0 || j >= ls.length) return ls;
      const c = [...ls];
      [c[idx], c[j]] = [c[j], c[idx]];
      return c;
    });

  // ---------- সেভ ----------
  function submit() {
    setError('');
    if (!normalizeMobile(mobile)) return setError('ক্লায়েন্টের সঠিক মোবাইল নম্বর দিন।');
    if (!customerName.trim()) return setError('ক্লায়েন্টের নাম দিন।');
    if (!filled.length) return setError('অন্তত একটি সেবা যোগ করুন।');
    if (filled.some((l) => (!l.description.trim() && !l.category.trim()) || l.q <= 0 || l.r < 0 || !l.rate.trim()))
      return setError('প্রতিটি সারিতে বইয়ের নাম বা কাজের ধরন, পরিমাণ ও দর ঠিকভাবে দিন।');
    if (disc < 0 || disc > gross) return setError('ছাড় মোট বিলের চেয়ে বেশি বা ঋণাত্মক হতে পারে না।');
    if (dueDate && dueDate < date) return setError('পরিশোধের শেষ তারিখ ইনভয়েসের তারিখের আগে হতে পারে না।');

    startTransition(async () => {
      const r = await saveInvoice({
        voucherNo: initial.voucherNo,
        orderId: initial.orderId ?? null,
        date,
        dueDate: dueDate || null,
        mobile,
        customerName,
        company,
        note,
        items: filled.map((l) => ({ description: l.description.trim(), category: l.category.trim(), unit: l.unit.trim(), qty: l.q, rate: l.r })),
        discount: disc,
        cashPaid: paid,
      });
      if (!r.ok) return setError(r.error);
      router.push(`/print/invoice/${r.voucherNo}?saved=1`);
    });
  }

  function remove() {
    if (!initial.voucherNo) return;
    const extra = initial.cashPaid > 0 ? `\nএর সাথে নেওয়া ${formatMoney(initial.cashPaid)} ৳ জমাও মুছে যাবে।` : '';
    if (!confirm(`ইনভয়েস ${prefix}${initial.voucherNo} স্থায়ীভাবে মুছে ফেলবেন?${extra}\nএটি আর ফেরত আনা যাবে না।`)) return;
    startTransition(async () => {
      const r = await deleteInvoice(initial.voucherNo!);
      if (!r.ok) return setError(r.error ?? 'মুছতে সমস্যা হয়েছে।');
      router.push('/invoices');
    });
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{isEdit ? `ইনভয়েস এডিট — ${prefix}${initial.voucherNo}` : 'নতুন ইনভয়েস'}</h1>
          <p className="page-sub">ক্লায়েন্ট বাছুন, প্রতিটি বই/কাজ এক সারিতে লিখুন — কাজের ধরন বাছলে দর নিজে বসবে।</p>
        </div>
        {isEdit && (
          <div className="d-flex gap-2">
            <Link className="btn btn-outline-secondary" href={`/print/invoice/${initial.voucherNo}`}>প্রিভিউ</Link>
            <Link className="btn btn-outline-primary" href="/invoices/new">+ নতুন ইনভয়েস</Link>
          </div>
        )}
      </div>

      <div className="row g-3">
        {/* ক্লায়েন্ট */}
        <div className="col-lg-7">
          <div className="panel h-100">
            <div className="panel-head"><h2>ক্লায়েন্ট</h2>
              {clientState === 'new' && <span className="badge-status st-unpaid">নতুন ক্লায়েন্ট</span>}
              {clientState === 'found' && prevDue != null && prevDue !== 0 && (
                <span className={`badge-status ${prevDue > 0 ? 'st-overdue' : 'st-paid'}`}>
                  {prevDue > 0 ? `আগের বাকি ${formatMoney(prevDue)} ৳` : `অগ্রিম ${formatMoney(-prevDue)} ৳`}
                </span>
              )}
            </div>
            <div className="panel-body row g-3">
              <div className="col-md-6">
                <label className="form-label">মোবাইল নম্বর *</label>
                <div className="input-group">
                  <input
                    type="tel"
                    list="clientList"
                    className={`form-control ${clientState === 'error' ? 'is-invalid' : ''}`}
                    placeholder="01XXXXXXXXX বা নাম লিখে খুঁজুন"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    onBlur={() => refreshClient(mobile, date)}
                  />
                  {clientState === 'loading' && <span className="input-group-text bg-white"><span className="spinner-border spinner-border-sm" /></span>}
                </div>
                <datalist id="clientList">
                  {clients.map((c) => <option key={c.mobile} value={c.mobile}>{c.label}</option>)}
                </datalist>
              </div>
              <div className="col-md-6">
                <label className="form-label">ক্লায়েন্টের নাম *</label>
                <input className="form-control" value={customerName} onChange={(e) => { edited.current.name = true; setCustomerName(e.target.value); }} />
              </div>
              <div className="col-12">
                <label className="form-label">প্রতিষ্ঠান (ঐচ্ছিক)</label>
                <input className="form-control" value={company} onChange={(e) => { edited.current.company = true; setCompany(e.target.value); }} />
              </div>
            </div>
          </div>
        </div>

        {/* তারিখ */}
        <div className="col-lg-5">
          <div className="panel h-100">
            <div className="panel-head"><h2>ইনভয়েসের তথ্য</h2>{isEdit && <span className="muted">{prefix}{initial.voucherNo}</span>}</div>
            <div className="panel-body row g-3">
              <div className="col-6">
                <label className="form-label">ইনভয়েসের তারিখ</label>
                <DateInput value={date} onChange={setDate} />
              </div>
              <div className="col-6">
                <label className="form-label">পরিশোধের শেষ তারিখ</label>
                <DateInput value={dueDate} onChange={(v) => { edited.current.due = true; setDueDate(v); }} />
              </div>
              <div className="col-12">
                <label className="form-label">ইনভয়েসে নোট (ঐচ্ছিক)</label>
                <textarea className="form-control" rows={2} value={note} placeholder="যেমন: ফাইল ডেলিভারি ২৫ ডিসেম্বর" onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        {/* সেবা */}
        <div className="col-12">
          <div className="panel">
            <div className="panel-head">
              <h2>কাজের বিবরণ</h2>
              <Link href="/services" className="small">সেবার দর ঠিক করুন →</Link>
            </div>
            <div className="table-responsive">
              <table className="table table-clean items-table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>#</th>
                    <th>বইয়ের নাম / বিবরণ</th>
                    <th style={{ width: 210 }}>কাজের ধরন</th>
                    <th style={{ width: 120 }} className="num">পরিমাণ</th>
                    <th style={{ width: 120 }} className="num">দর (৳)</th>
                    <th style={{ width: 120 }} className="num">মোট (৳)</th>
                    <th style={{ width: 112 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {calc.map((l, idx) => (
                    <tr key={l.key}>
                      <td className="text-center muted">{idx + 1}</td>
                      <td>
                        <input list="titleList" className="form-control form-control-sm" placeholder="যেমন: আদর্শ নারী" value={l.description} onChange={(e) => update(l.key, 'description', e.target.value)} />
                      </td>
                      <td>
                        <input list="categoryList" className="form-control form-control-sm" placeholder="যেমন: কভার ডিজাইন" value={l.category} onChange={(e) => update(l.key, 'category', e.target.value)} />
                      </td>
                      <td>
                        <div className="input-group input-group-sm">
                          <input inputMode="decimal" className="form-control text-end" value={l.qty} onChange={(e) => update(l.key, 'qty', e.target.value)} />
                          {l.unit && <span className="input-group-text bg-white">{l.unit}</span>}
                        </div>
                      </td>
                      <td><input inputMode="decimal" className="form-control form-control-sm text-end" value={l.rate} placeholder="0" onChange={(e) => update(l.key, 'rate', e.target.value)} /></td>
                      <td className="num fw-semibold">{formatMoney(l.amount)}</td>
                      <td className="text-end text-nowrap">
                        <button type="button" className="btn btn-sm btn-light" title="উপরে" disabled={idx === 0} onClick={() => move(idx, -1)}>↑</button>{' '}
                        <button type="button" className="btn btn-sm btn-light" title="নিচে" disabled={idx === calc.length - 1} onClick={() => move(idx, 1)}>↓</button>{' '}
                        <button type="button" className="btn btn-sm btn-light text-danger" title="মুছুন" onClick={() => removeLine(l.key)}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <datalist id="titleList">
              {suggestions.titles.map((t) => <option key={t} value={t} />)}
            </datalist>
            <datalist id="categoryList">
              {categoryOptions.map((c) => {
                const sv = serviceMap.get(c.trim().toLowerCase());
                return <option key={c} value={c}>{sv && sv.rate ? `${formatMoney(sv.rate)} ৳${sv.unit ? ' / ' + sv.unit : ''}` : ''}</option>;
              })}
            </datalist>
            <div className="p-3 border-top">
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={addLine}>+ আরেকটি লাইন</button>
            </div>
          </div>
        </div>

        {/* মোট */}
        <div className="col-lg-6 order-2 order-lg-1">
          <div className="panel panel-body h-100">
            <div className="small-muted mb-1">কথায় (সর্বমোট পরিশোধযোগ্য)</div>
            <div className="fw-semibold text-accent">{payable < 0 ? '(অগ্রিম) ' : ''}{takaInWords(payable)}</div>
            {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
          </div>
        </div>
        <div className="col-lg-6 order-1 order-lg-2">
          <div className="summary-box">
            <div className="summary-line"><span>সাবটোটাল</span><span className="num">{formatMoney(gross)} ৳</span></div>
            <div className="summary-line">
              <span>ছাড় (−)</span>
              <input inputMode="decimal" className="form-control form-control-sm text-end" style={{ width: 140 }} placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <div className="summary-line fw-semibold"><span>এই ইনভয়েসের মোট</span><span className="num">{formatMoney(net)} ৳</span></div>
            <div className="summary-line muted">
              <span>{due < 0 ? 'আগের অগ্রিম (−)' : 'আগের বাকি (+)'}</span>
              <span className="num">{prevDue == null ? '—' : `${formatMoney(Math.abs(due))} ৳`}</span>
            </div>
            <div className="summary-line summary-total">
              <span className="fs-5 fw-bold">সর্বমোট পরিশোধযোগ্য</span>
              <span className="fs-4 fw-bold text-accent num">{formatMoney(payable)} ৳</span>
            </div>
            <div className="summary-line">
              <span>অগ্রিম / নগদ জমা (এখনই)</span>
              <input inputMode="decimal" className="form-control form-control-sm text-end fw-semibold" style={{ width: 140 }} placeholder="0" value={cashPaid} onChange={(e) => setCashPaid(e.target.value)} />
            </div>
            <div className="summary-line fw-semibold">
              <span>{remaining < 0 ? 'অগ্রিম থাকবে' : 'অবশিষ্ট বাকি'}</span>
              <span className="num">{formatMoney(Math.abs(remaining))} ৳</span>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
        {isEdit && <button type="button" className="btn btn-outline-danger" disabled={pending} onClick={remove}>ইনভয়েস মুছুন</button>}
        <button type="button" className="btn btn-primary btn-lg px-5" disabled={pending} onClick={submit}>
          {pending ? <><span className="spinner-border spinner-border-sm me-2" />সেভ হচ্ছে…</> : isEdit ? 'আপডেট করুন' : 'ইনভয়েস সেভ করুন'}
        </button>
      </div>
    </>
  );
}
