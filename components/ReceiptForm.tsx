'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { lookupCustomer } from '@/actions/customers';
import { savePayment } from '@/actions/payments';
import { formatMoney, parseNum, round2, takaInWords } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';

const METHODS = ['নগদ', 'বিকাশ', 'নগদ (মোবাইল ব্যাংকিং)', 'রকেট', 'ব্যাংক ট্রান্সফার', 'চেক'];

export default function ReceiptForm({ today, initialMobile, clients }: { today: string; initialMobile: string; clients: { mobile: string; label: string }[] }) {
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [mobile, setMobile] = useState(initialMobile);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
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
    const r = await lookupCustomer(m, date, null); // r.balance = বর্তমান মোট বাকি
    if (my !== seq.current) return;
    if (!r.ok) {
      setStatus('error');
      setError(r.error);
      return;
    }
    setBalance(r.balance);
    setCompany(r.company);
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
    if (!(amt > 0)) return setError('সঠিক টাকার পরিমাণ দিন।');
    if (status === 'new' && !name.trim()) return setError('নতুন ক্লায়েন্টের নাম দিন।');
    if (balance != null && amt > balance) {
      const adv = round2(amt - Math.max(balance, 0));
      if (!confirm(`জমার পরিমাণ বর্তমান বাকির চেয়ে বেশি। ${formatMoney(adv)} ৳ অগ্রিম হিসেবে থাকবে। চালিয়ে যাবেন?`)) return;
    }
    startTransition(async () => {
      const r = await savePayment({ date, mobile, customerName: name, amount: amt, method, note });
      if (!r.ok) return setError(r.error);
      router.push(`/print/receipt/${r.receiptNo}?saved=1`);
    });
  }

  return (
    <div className="panel">
      <div className="panel-head"><h2>পেমেন্টের তথ্য</h2>
        {status === 'new' && <span className="badge-status st-unpaid">নতুন ক্লায়েন্ট</span>}
      </div>
      <div className="panel-body">
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label">মোবাইল নম্বর *</label>
            <div className="input-group">
              <input type="tel" list="payClientList" className={`form-control ${status === 'error' ? 'is-invalid' : ''}`} placeholder="01XXXXXXXXX বা নাম লিখে খুঁজুন"
                value={mobile} onChange={(e) => setMobile(e.target.value)} onBlur={() => refresh(mobile)} />
              {status === 'loading' && <span className="input-group-text bg-white"><span className="spinner-border spinner-border-sm" /></span>}
            </div>
            <datalist id="payClientList">{clients.map((c) => <option key={c.mobile} value={c.mobile}>{c.label}</option>)}</datalist>
          </div>
          <div className="col-md-5">
            <label className="form-label">ক্লায়েন্টের নাম</label>
            <input className="form-control" value={name} onChange={(e) => { nameEdited.current = true; setName(e.target.value); }} />
            {company && <div className="small-muted mt-1">{company}</div>}
          </div>
          <div className="col-md-3">
            <label className="form-label">তারিখ</label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        {balance != null && (
          <div className={`rounded-3 p-3 my-3 d-flex flex-wrap justify-content-between gap-2 ${balance > 0 ? 'bg-danger-subtle' : 'bg-success-subtle'}`}>
            <span>বর্তমান মোট {balance < 0 ? 'অগ্রিম' : 'অনাদায়ী'}: <b className="fs-5">{formatMoney(Math.abs(balance))} ৳</b></span>
            {amt > 0 && after != null && <span>পেমেন্টের পর {after < 0 ? 'অগ্রিম' : 'বাকি'}: <b>{formatMoney(Math.abs(after))} ৳</b></span>}
          </div>
        )}

        <div className="row g-3 mt-1">
          <div className="col-md-4">
            <label className="form-label">টাকার পরিমাণ (৳) *</label>
            <input inputMode="decimal" className="form-control form-control-lg fw-bold" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
            {amt > 0 && <div className="small-muted mt-1">{takaInWords(amt)}</div>}
          </div>
          <div className="col-md-3">
            <label className="form-label">মাধ্যম</label>
            <select className="form-select form-select-lg" value={method} onChange={(e) => setMethod(e.target.value)}>
              {METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="col-md-5">
            <label className="form-label">রেফারেন্স / মন্তব্য</label>
            <input className="form-control form-control-lg" placeholder="ট্রানজেকশন আইডি, চেক নং ইত্যাদি" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>

        {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}

        <div className="d-flex justify-content-end mt-4">
          <button className="btn btn-primary btn-lg px-5" onClick={submit} disabled={pending}>
            {pending ? <><span className="spinner-border spinner-border-sm me-2" />সেভ হচ্ছে…</> : 'পেমেন্ট সেভ ও রিসিট'}
          </button>
        </div>
      </div>
    </div>
  );
}
