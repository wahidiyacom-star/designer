'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { adminSetPortal } from '@/actions/portal';
import WhatsAppButton from '@/components/WhatsAppButton';

export default function PortalPanel({ mobile, name, blocked, businessName }: { mobile: string; name: string; blocked: boolean; businessName: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [origin, setOrigin] = useState('');
  const [pending, start] = useTransition();
  useEffect(() => setOrigin(window.location.origin), []);

  const act = (action: 'block' | 'unblock' | 'logout', ask: string, ok: string) => {
    if (ask && !confirm(ask)) return;
    start(async () => {
      setError('');
      setDone('');
      const r = await adminSetPortal(mobile, action);
      if (!r.ok) return setError(r.error ?? 'সমস্যা হয়েছে।');
      setDone(ok);
      router.refresh();
    });
  };

  const msg = `আসসালামু আলাইকুম ${name},\n${businessName}-এর ক্লায়েন্ট পোর্টালে আপনার সব ইনভয়েস, পেমেন্ট ও বাকি হিসাব দেখতে পারবেন।\n\nলিংক: ${origin}/login?as=client\nলগইন: শুধু আপনার মোবাইল নম্বর (${mobile})`;

  return (
    <div className="panel mt-3" style={{ maxWidth: 760 }}>
      <div className="panel-head">
        <h2>ক্লায়েন্ট পোর্টাল</h2>
        <span className={`badge-status ${blocked ? 'st-overdue' : 'st-paid'}`}>{blocked ? 'বন্ধ' : 'চালু'}</span>
      </div>
      <div className="panel-body">
        <p className="muted mb-3">
          ক্লায়েন্ট ওয়েবসাইটের <b>লগইন → ক্লায়েন্ট</b> ট্যাবে শুধু এই মোবাইল নম্বর দিয়ে নিজের ইনভয়েস, পেমেন্ট ও বাকি দেখতে পারবেন।
          কেউ অপব্যবহার করছে মনে হলে পোর্টাল বন্ধ করে দিন।
        </p>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        {done && <div className="alert alert-success py-2">{done}</div>}
        <div className="d-flex flex-wrap gap-2">
          {!blocked && <WhatsAppButton variant="solid" buttonLabel="লগইনের লিংক WhatsApp-এ পাঠান" phones={[{ label: 'ক্লায়েন্ট', phone: mobile }]} text={msg} />}
          {blocked ? (
            <button className="btn btn-success" disabled={pending} onClick={() => act('unblock', '', 'পোর্টাল আবার চালু হয়েছে।')}>পোর্টাল চালু করুন</button>
          ) : (
            <>
              <button className="btn btn-light border" disabled={pending}
                onClick={() => act('logout', 'এই ক্লায়েন্ট যেসব ফোন/কম্পিউটারে লগইন আছেন, সব জায়গা থেকে লগআউট হয়ে যাবেন। চালিয়ে যাবেন?', 'সব ডিভাইস থেকে লগআউট করা হয়েছে।')}>
                সব ডিভাইস থেকে লগআউট
              </button>
              <button className="btn btn-outline-danger" disabled={pending}
                onClick={() => act('block', 'এই নম্বরের পোর্টাল বন্ধ করবেন? এই নম্বর দিয়ে আর লগইন করা যাবে না।', 'পোর্টাল বন্ধ করা হয়েছে।')}>
                পোর্টাল বন্ধ করুন
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
