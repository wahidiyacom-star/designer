'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { lookupCustomer } from '@/actions/customers';
import { deleteVoucher, saveVoucher } from '@/actions/vouchers';
import { formatMoney, parseNum, round2, takaInWords } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';

type CartItem = { key: number; description: string; qty: string; rate: string };

export type VoucherFormInitial = {
  voucherNo: number | null;
  date: string;
  mobile: string;
  customerName: string;
  bookName: string;
  note: string;
  items: { description: string; qty: number; rate: number }[];
  discount: number;
  cashPaid: number;
  /** এডিটের সময় সার্ভার থেকে আসা পূর্বের বাকি; নতুন ভাউচারে null */
  prevDue: number | null;
};

let keySeq = 1;
const toCart = (it: { description: string; qty: number; rate: number }): CartItem => ({
  key: keySeq++,
  description: it.description,
  qty: String(it.qty),
  rate: String(it.rate),
});

export default function VoucherForm({ initial, suggestions }: { initial: VoucherFormInitial; suggestions: string[] }) {
  const router = useRouter();
  const isEdit = initial.voucherNo != null;

  const [date, setDate] = useState(initial.date);
  const [mobile, setMobile] = useState(initial.mobile);
  const [customerName, setCustomerName] = useState(initial.customerName);
  const [bookName, setBookName] = useState(initial.bookName);
  const [note, setNote] = useState(initial.note);
  const [cart, setCart] = useState<CartItem[]>(initial.items.map(toCart));
  const [discount, setDiscount] = useState(initial.discount ? String(initial.discount) : '');
  const [cashPaid, setCashPaid] = useState(initial.cashPaid ? String(initial.cashPaid) : '');
  const [prevDue, setPrevDue] = useState<number | null>(initial.prevDue);
  const [customerStatus, setCustomerStatus] = useState<'' | 'new' | 'found' | 'loading' | 'error'>(isEdit ? 'found' : '');

  const [newItem, setNewItem] = useState({ description: '', qty: '', rate: '' });
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  const nameEdited = useRef(isEdit);
  const lookupSeq = useRef(0);
  const firstDateEffect = useRef(true);
  const descRef = useRef<HTMLInputElement>(null);

  // ---------- কাস্টমার ও পূর্বের বাকি ----------
  async function refreshCustomer(mob: string, d: string) {
    const m = normalizeMobile(mob);
    if (!m) {
      setPrevDue(null);
      setCustomerStatus(mob.trim() ? 'error' : '');
      return;
    }
    const seq = ++lookupSeq.current;
    setCustomerStatus('loading');
    const r = await lookupCustomer(m, d, initial.voucherNo);
    if (seq !== lookupSeq.current) return; // পুরনো রেসপন্স বাদ
    if (!r.ok) {
      setCustomerStatus('error');
      setError(r.error);
      return;
    }
    setPrevDue(r.prevDue);
    setCustomerStatus(r.found ? 'found' : 'new');
    if (r.found && r.name) setCustomerName((cur) => (cur.trim() && nameEdited.current ? cur : r.name));
  }

  // তারিখ বদলালে পূর্বের বাকি নতুন করে (নতুন ভাউচারে মোবাইল আগে থেকে থাকলে প্রথমবারেও)
  useEffect(() => {
    if (firstDateEffect.current) {
      firstDateEffect.current = false;
      if (isEdit || !mobile) return;
    }
    if (normalizeMobile(mobile)) refreshCustomer(mobile, date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // ---------- হিসাব ----------
  const lines = useMemo(
    () => cart.map((c) => ({ ...c, q: parseNum(c.qty), r: parseNum(c.rate), amount: round2(parseNum(c.qty) * parseNum(c.rate)) })),
    [cart],
  );
  const gross = round2(lines.reduce((s, l) => s + l.amount, 0));
  const disc = parseNum(discount);
  const net = round2(Math.max(gross - disc, 0));
  const due = prevDue ?? 0;
  const payable = round2(net + due);
  const paid = parseNum(cashPaid);
  const remaining = round2(payable - paid);

  // ---------- কার্ট ----------
  function addItem() {
    const description = newItem.description.trim();
    const qty = newItem.qty.trim() === '' ? 1 : parseNum(newItem.qty);
    const rate = parseNum(newItem.rate);
    if (!description) return setError('কাজের বিবরণ দিন।');
    if (qty <= 0) return setError('পরিমাণ ০-এর বেশি দিন।');
    if (newItem.rate.trim() === '' || rate < 0) return setError('দর দিন।');
    setError('');
    setCart((c) => [...c, toCart({ description, qty, rate })]);
    setNewItem({ description: '', qty: '', rate: '' });
    descRef.current?.focus();
  }

  const updateLine = (key: number, field: 'description' | 'qty' | 'rate', value: string) =>
    setCart((c) => c.map((it) => (it.key === key ? { ...it, [field]: value } : it)));

  const removeLine = (key: number) => setCart((c) => c.filter((it) => it.key !== key));

  const moveLine = (idx: number, dir: -1 | 1) =>
    setCart((c) => {
      const j = idx + dir;
      if (j < 0 || j >= c.length) return c;
      const copy = [...c];
      [copy[idx], copy[j]] = [copy[j], copy[idx]];
      return copy;
    });

  // ---------- সেভ ----------
  function submit() {
    setError('');
    if (!normalizeMobile(mobile)) return setError('সঠিক মোবাইল নম্বর দিন।');
    if (!customerName.trim()) return setError('কাস্টমারের নাম দিন।');
    if (newItem.description.trim()) return setError('উপরের ঘরে লেখা আইটেমটি "+ যুক্ত করুন" চাপুন অথবা মুছে দিন।');
    if (!cart.length) return setError('অন্তত একটি আইটেম যোগ করুন।');
    if (lines.some((l) => !l.description.trim() || l.q <= 0 || l.r < 0)) return setError('প্রতিটি আইটেমের বিবরণ, পরিমাণ ও দর ঠিকভাবে দিন।');
    if (disc < 0 || disc > gross) return setError('ছাড় চলতি বিলের চেয়ে বেশি বা ঋণাত্মক হতে পারে না।');
    if (paid < 0) return setError('জমা ঋণাত্মক হতে পারে না।');

    startTransition(async () => {
      const r = await saveVoucher({
        voucherNo: initial.voucherNo,
        date,
        mobile,
        customerName,
        bookName,
        note,
        items: lines.map((l) => ({ description: l.description.trim(), qty: l.q, rate: l.r })),
        discount: disc,
        cashPaid: paid,
      });
      if (!r.ok) return setError(r.error);
      router.push(`/print/voucher/${r.voucherNo}?auto=1`);
    });
  }

  function remove() {
    if (!initial.voucherNo) return;
    const extra = initial.cashPaid > 0 ? ` এর সাথে নেওয়া ${formatMoney(initial.cashPaid)} ৳ নগদ জমাও মুছে যাবে।` : '';
    if (!confirm(`ভাউচার নং ${initial.voucherNo} স্থায়ীভাবে মুছে ফেলবেন?${extra}\nএটি আর ফেরত আনা যাবে না।`)) return;
    startTransition(async () => {
      const r = await deleteVoucher(initial.voucherNo!);
      if (!r.ok) return setError(r.error ?? 'মুছতে সমস্যা হয়েছে।');
      router.push('/vouchers');
    });
  }

  const dueLabel = due < 0 ? 'পূর্বের অগ্রিম (−)' : 'পূর্বের বাকি (+)';

  return (
    <div className="card p-3 p-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 border-bottom pb-2">
        <h1 className="page-title">{isEdit ? `ভাউচার এডিট — নং ${initial.voucherNo}` : 'নতুন ভাউচার'}</h1>
        {isEdit && (
          <div className="d-flex gap-2">
            <Link className="btn btn-sm btn-outline-secondary" href={`/print/voucher/${initial.voucherNo}`}>প্রিন্ট দেখুন</Link>
            <Link className="btn btn-sm btn-outline-primary" href="/vouchers/new">নতুন ভাউচার শুরু করুন</Link>
          </div>
        )}
      </div>

      {/* কাস্টমার তথ্য */}
      <div className="row g-3 mb-3">
        <div className="col-md-3">
          <label className="form-label">তারিখ</label>
          <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="col-md-3">
          <label className="form-label">মোবাইল নম্বর</label>
          <div className="input-group">
            <input
              type="tel"
              inputMode="tel"
              className={`form-control ${customerStatus === 'error' ? 'is-invalid' : ''}`}
              value={mobile}
              placeholder="01XXXXXXXXX"
              onChange={(e) => setMobile(e.target.value)}
              onBlur={() => refreshCustomer(mobile, date)}
            />
            {customerStatus === 'loading' && (
              <span className="input-group-text bg-light"><span className="spinner-border spinner-border-sm text-primary" /></span>
            )}
          </div>
          {customerStatus === 'new' && <div className="form-text text-success">নতুন কাস্টমার</div>}
          {customerStatus === 'found' && !isEdit && <div className="form-text">পুরনো কাস্টমার — বাকি যোগ হয়েছে</div>}
        </div>
        <div className="col-md-3">
          <label className="form-label">কাস্টমারের নাম</label>
          <input
            className="form-control"
            value={customerName}
            onChange={(e) => {
              nameEdited.current = true;
              setCustomerName(e.target.value);
            }}
          />
        </div>
        <div className="col-md-3">
          <label className="form-label">প্রজেক্ট / কাজের নাম</label>
          <input className="form-control" value={bookName} onChange={(e) => setBookName(e.target.value)} placeholder="যেমন: বইয়ের প্রচ্ছদ, লোগো" />
        </div>
      </div>

      {/* আইটেম যোগ */}
      <div className="p-3 bg-light rounded mb-3">
        <div className="fw-semibold mb-2">আইটেম যোগ করুন</div>
        <div
          className="row g-2"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem();
            }
          }}
        >
          <div className="col-md-5">
            <input
              ref={descRef}
              list="itemSuggestions"
              className="form-control"
              placeholder="সেবার বিবরণ (যেমন: লোগো ডিজাইন)"
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            />
            <datalist id="itemSuggestions">
              {suggestions.map((s) => <option key={s} value={s} />)}
            </datalist>
          </div>
          <div className="col-4 col-md-2">
            <input inputMode="decimal" className="form-control" placeholder="পরিমাণ (পিস/পেজ)" value={newItem.qty} onChange={(e) => setNewItem({ ...newItem, qty: e.target.value })} />
          </div>
          <div className="col-4 col-md-2">
            <input inputMode="decimal" className="form-control" placeholder="দর" value={newItem.rate} onChange={(e) => setNewItem({ ...newItem, rate: e.target.value })} />
          </div>
          <div className="col-4 col-md-3">
            <button type="button" className="btn btn-primary w-100" onClick={addItem}>+ যুক্ত করুন</button>
          </div>
        </div>
        <div className="form-text">পরিমাণ খালি রাখলে ১ ধরা হবে। Enter চাপলেও যুক্ত হবে।</div>
      </div>

      {/* কার্ট */}
      <div className="table-responsive">
        <table className="table table-bordered align-middle">
          <thead className="table-dark text-center">
            <tr>
              <th style={{ width: 40 }}>#</th>
              <th>বিবরণ</th>
              <th style={{ width: 120 }}>পরিমাণ</th>
              <th style={{ width: 130 }}>দর</th>
              <th style={{ width: 130 }}>মোট টাকা</th>
              <th style={{ width: 120 }}></th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 && (
              <tr><td colSpan={6} className="text-center text-secondary py-3">এখনো কোনো আইটেম যোগ করা হয়নি</td></tr>
            )}
            {lines.map((l, idx) => (
              <tr key={l.key}>
                <td className="text-center">{idx + 1}</td>
                <td><input className="form-control form-control-sm" value={l.description} onChange={(e) => updateLine(l.key, 'description', e.target.value)} /></td>
                <td><input inputMode="decimal" className="form-control form-control-sm text-end cart-input" value={l.qty} onChange={(e) => updateLine(l.key, 'qty', e.target.value)} /></td>
                <td><input inputMode="decimal" className="form-control form-control-sm text-end cart-input" value={l.rate} onChange={(e) => updateLine(l.key, 'rate', e.target.value)} /></td>
                <td className="num fw-semibold">{formatMoney(l.amount)}</td>
                <td className="text-center text-nowrap">
                  <button type="button" className="btn btn-sm btn-outline-secondary me-1" title="উপরে" onClick={() => moveLine(idx, -1)} disabled={idx === 0}>↑</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary me-1" title="নিচে" onClick={() => moveLine(idx, 1)} disabled={idx === lines.length - 1}>↓</button>
                  <button type="button" className="btn btn-sm btn-danger" title="মুছুন" onClick={() => removeLine(l.key)}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* মোট হিসাব */}
      <div className="row g-3 mt-1">
        <div className="col-md-6">
          <label className="form-label">মন্তব্য (ঐচ্ছিক)</label>
          <textarea className="form-control mb-3" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="fw-semibold">কথায় (সর্বমোট পরিশোধযোগ্য):</div>
          <div className="text-primary fw-bold">
            {payable < 0 ? `(অগ্রিম) ${takaInWords(payable)}` : takaInWords(payable)}
          </div>
        </div>
        <div className="col-md-6">
          <div className="totals-box">
            <div className="row-line"><span>চলতি বিল</span><span className="num">{formatMoney(gross)} ৳</span></div>
            <div className="row-line">
              <span>ছাড় (−)</span>
              <input inputMode="decimal" className="form-control form-control-sm text-end" style={{ width: 130 }} value={discount} placeholder="0" onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <div className="row-line text-secondary"><span>নেট চলতি বিল</span><span className="num">{formatMoney(net)} ৳</span></div>
            <div className="row-line text-danger fw-semibold">
              <span>{dueLabel}</span>
              <span className="num">{prevDue == null ? '—' : `${formatMoney(Math.abs(due))} ৳`}</span>
            </div>
            <div className="row-line border-top pt-2 mt-1">
              <span className="fs-5 fw-bold">সর্বমোট পরিশোধযোগ্য</span>
              <span className="fs-4 fw-bold text-primary num">{formatMoney(payable)} ৳</span>
            </div>
            <div className="row-line bg-warning-subtle rounded px-2 mt-1">
              <span className="fw-semibold">আজ নগদ জমা</span>
              <input inputMode="decimal" className="form-control form-control-sm text-end fw-bold" style={{ width: 130 }} value={cashPaid} placeholder="0" onChange={(e) => setCashPaid(e.target.value)} />
            </div>
            <div className="row-line fw-semibold">
              <span>{remaining < 0 ? 'অগ্রিম থাকবে' : 'অবশিষ্ট বাকি'}</span>
              <span className="num">{formatMoney(Math.abs(remaining))} ৳</span>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}

      <div className="d-flex flex-wrap justify-content-center gap-2 mt-4">
        <button type="button" className="btn btn-success btn-lg px-5" onClick={submit} disabled={pending}>
          {pending ? <><span className="spinner-border spinner-border-sm me-2" />সেভ হচ্ছে…</> : isEdit ? 'আপডেট ও প্রিন্ট' : 'ভাউচার সেভ ও প্রিন্ট'}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-outline-danger btn-lg" onClick={remove} disabled={pending}>ভাউচার মুছুন</button>
        )}
      </div>
    </div>
  );
}
