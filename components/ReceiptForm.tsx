'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { lookupCustomer } from '@/actions/customers';
import { savePayment } from '@/actions/payments';
import { formatMoney, parseNum, round2, takaInWords } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';

const METHODS = ['নগদ', 'বিকাশ', 'নগদ (মোবাইল)', 'রকেট', 'ব্যাংক', 'চেক'];

export default function ReceiptForm({ today, initialMobile }: { today: string; initialMobile: string }) {
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [mobile, setMobile] = useState(initialMobile);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(METHODS[0]);
  const [note, setNote] = useState('');
  const [balance, setBalance] = useState<number | null>(null);
  const [status, setStatus] = useState<'' | 'loading' | 'found' | 'new' | 'error'>('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const seq = useRef(0);
  const nameEdited = useRef(false);

  async function refresh(mob: string) {
    const m = normalizeMobile(mob);
    if (!m) {
      setBalance(null);
      setStatus(mob.trim() ? 'error' : '');
      return;
    }
    const my = ++seq.current;
    setStatus('loading');
    // r.balance = কাস্টমারের বর্তমান মোট বাকি (সব বিল − সব জমা)
    const r = await lookupCustomer(m, date, null);
    if (my !== seq.current) return;
    if (!r.ok) {
      setStatus('error');
      setError(r.error);
      return;
    }
    setBalance(r.balance);
    setStatus(r.found ? 'found' : 'new');
    if (r.found && r.name) setName((cur) => (cur.trim() && nameEdited.current ? cur : r.name));
  }

  useEffect(() => {
    if (initialMobile) refresh(initialMobile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const amt = parseNum(amount);
  const after = balance == null ? null : round2(balance - amt);

  function submit() {
    setError('');
    if (!normalizeMobile(mobile)) return setError('সঠিক মোবাইল নম্বর দিন।');
    if (!(amt > 0)) return setError('সঠিক জমার পরিমাণ দিন।');
    if (status === 'new' && !name.trim()) return setError('নতুন কাস্টমারের নাম দিন।');
    if (balance != null && amt > balance) {
      const adv = round2(amt - Math.max(balance, 0));
      if (!confirm(`জমার পরিমাণ বর্তমান বাকির চেয়ে বেশি। ${formatMoney(adv)} ৳ অগ্রিম হিসেবে থাকবে। চালিয়ে যাবেন?`)) return;
    }
    startTransition(async () => {
      const r = await savePayment({ date, mobile, customerName: name, amount: amt, method, note });
      if (!r.ok) return setError(r.error);
      router.push(`/print/receipt/${r.receiptNo}?auto=1`);
    });
  }

  return (
    <div className="card p-3 p-md-4">
      <h1 className="page-title text-success border-bottom pb-2 mb-3">মানি রিসিট — টাকা জমা নিন</h1>

      <div className="row g-3 mb-3">
        <div className="col-md-3">
          <label className="form-label">তারিখ</label>
          <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="col-md-4">
          <label className="form-label">মোবাইল নম্বর</label>
          <div className="input-group">
            <input
              type="tel"
              inputMode="tel"
              className={`form-control ${status === 'error' ? 'is-invalid' : ''}`}
              placeholder="01XXXXXXXXX"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              onBlur={() => refresh(mobile)}
            />
            {status === 'loading' && <span className="input-group-text bg-light"><span className="spinner-border spinner-border-sm text-primary" /></span>}
          </div>
          {status === 'new' && <div className="form-text text-warning">এই নম্বরে আগে কোনো হিসাব নেই — নতুন কাস্টমার</div>}
        </div>
        <div className="col-md-5">
          <label className="form-label">গ্রাহকের নাম</label>
          <input
            className="form-control"
            placeholder="নাম (পুরনো কাস্টমার হলে নিজেই আসবে)"
            value={name}
            onChange={(e) => {
              nameEdited.current = true;
              setName(e.target.value);
            }}
          />
        </div>
      </div>

      {balance != null && (
        <div className="alert alert-secondary py-2 d-flex flex-wrap justify-content-between gap-2">
          <span>
            <b>বর্তমান মোট {balance < 0 ? 'অগ্রিম' : 'বাকি'}:</b>{' '}
            <span className="text-danger fw-bold fs-5">{formatMoney(Math.abs(balance))} ৳</span>
          </span>
          {amt > 0 && after != null && (
            <span>
              জমার পর {after < 0 ? 'অগ্রিম' : 'বাকি'}: <b>{formatMoney(Math.abs(after))} ৳</b>
            </span>
          )}
        </div>
      )}

      <div className="row g-3 mb-2">
        <div className="col-md-4">
          <label className="form-label">জমার পরিমাণ (৳)</label>
          <input inputMode="decimal" className="form-control form-control-lg fw-bold text-success" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
          {amt > 0 && <div className="form-text">{takaInWords(amt)}</div>}
        </div>
        <div className="col-md-3">
          <label className="form-label">মাধ্যম</label>
          <select className="form-select form-select-lg" value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="col-md-5">
          <label className="form-label">মন্তব্য / বিবরণ</label>
          <input className="form-control form-control-lg" placeholder="যেমন: ট্রানজেকশন আইডি, চেক নং" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>

      {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}

      <div className="text-center mt-4">
        <button className="btn btn-success btn-lg px-5" onClick={submit} disabled={pending}>
          {pending ? <><span className="spinner-border spinner-border-sm me-2" />জমা হচ্ছে…</> : 'টাকা জমা করুন ও রিসিট প্রিন্ট করুন'}
        </button>
      </div>
    </div>
  );
}
