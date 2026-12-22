'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { adminDisablePortal, adminEnablePortal } from '@/actions/portal';
import WhatsAppButton from '@/components/WhatsAppButton';

export default function PortalPanel({ mobile, name, enabled, businessName }: { mobile: string; name: string; enabled: boolean; businessName: string }) {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [origin, setOrigin] = useState('');
  const [pending, start] = useTransition();
  useEffect(() => setOrigin(window.location.origin), []);

  const makePin = () => {
    if (enabled && !confirm('নতুন PIN তৈরি করলে পুরনো PIN আর কাজ করবে না, আর ক্লায়েন্ট লগআউট হয়ে যাবেন। চালিয়ে যাবেন?')) return;
    start(async () => {
      setError('');
      const r = await adminEnablePortal(mobile);
      if (!r.ok) return setError(r.error);
      setPin(r.pin);
      router.refresh();
    });
  };
  const disable = () => {
    if (!confirm('এই ক্লায়েন্টের পোর্টাল বন্ধ করবেন? তিনি আর লগইন করতে পারবেন না।')) return;
    start(async () => {
      setError('');
      const r = await adminDisablePortal(mobile);
      if (!r.ok) return setError(r.error ?? 'সমস্যা হয়েছে।');
      setPin('');
      router.refresh();
    });
  };

  const msg = `আসসালামু আলাইকুম ${name},\n${businessName}-এর ক্লায়েন্ট পোর্টালে আপনার সব ইনভয়েস, পেমেন্ট ও বাকি হিসাব দেখতে পারবেন।\n\nলিংক: ${origin}/login?as=client\nমোবাইল: ${mobile}\nPIN: ${pin}\n\nPIN কাউকে জানাবেন না।`;

  return (
    <div className="panel mt-3" style={{ maxWidth: 760 }}>
      <div className="panel-head">
        <h2>ক্লায়েন্ট পোর্টাল</h2>
        <span className={`badge-status ${enabled ? 'st-paid' : 'st-unpaid'}`}>{enabled ? 'চালু' : 'বন্ধ'}</span>
      </div>
      <div className="panel-body">
        <p className="muted mb-3">
          চালু করলে ক্লায়েন্ট ওয়েবসাইটের <b>লগইন → ক্লায়েন্ট লগইন</b> থেকে মোবাইল নম্বর ও ৬ অঙ্কের PIN দিয়ে নিজের ইনভয়েস, পেমেন্ট ও বাকি দেখতে পারবেন। অন্য কারো তথ্য দেখতে পারবেন না।
        </p>

        {pin && (
          <div className="alert alert-success">
            <div className="small">নতুন PIN (শুধু এখনই দেখা যাবে — ক্লায়েন্টকে পাঠিয়ে দিন):</div>
            <div className="fs-2 fw-bold font-monospace my-1" style={{ letterSpacing: 6 }}>{pin}</div>
            <WhatsAppButton variant="solid" buttonLabel="PIN WhatsApp-এ পাঠান" phones={[{ label: 'ক্লায়েন্ট', phone: mobile }]} text={msg} />
          </div>
        )}
        {error && <div className="alert alert-danger py-2">{error}</div>}

        <div className="d-flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={pending} onClick={makePin}>
            {enabled ? '🔄 নতুন PIN তৈরি করুন' : '✅ পোর্টাল চালু করুন (PIN তৈরি)'}
          </button>
          {enabled && <button className="btn btn-outline-danger" disabled={pending} onClick={disable}>পোর্টাল বন্ধ করুন</button>}
        </div>
        {enabled && !pin && <div className="small-muted mt-2">ক্লায়েন্ট PIN ভুলে গেলে “নতুন PIN তৈরি করুন” চাপুন। ৫ বার ভুল PIN দিলে ১৫ মিনিটের জন্য লগইন বন্ধ থাকে।</div>}
      </div>
    </div>
  );
}
