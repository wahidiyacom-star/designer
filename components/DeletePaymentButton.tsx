'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { deletePayment } from '@/actions/payments';

export default function DeletePaymentButton({ receiptNo, amount }: { receiptNo: number; amount: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      className="btn btn-sm btn-outline-danger py-0 px-2"
      disabled={pending}
      onClick={() => {
        if (!confirm(`রিসিট নং ${receiptNo} (${amount} ৳) স্থায়ীভাবে মুছে ফেলবেন? এটি আর ফেরত আনা যাবে না।`)) return;
        start(async () => {
          const r = await deletePayment(receiptNo);
          if (!r.ok) alert(r.error);
          else router.refresh();
        });
      }}
    >
      {pending ? '…' : 'মুছুন'}
    </button>
  );
}
