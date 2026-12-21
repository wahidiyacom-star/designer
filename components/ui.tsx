import type { PayStatus } from '@/lib/queries';

export const STATUS_LABEL: Record<PayStatus, string> = {
  paid: 'পরিশোধিত',
  partial: 'আংশিক',
  unpaid: 'বাকি',
  overdue: 'মেয়াদোত্তীর্ণ',
};

export function StatusBadge({ status }: { status: PayStatus }) {
  return <span className={`badge-status st-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {children && <div className="d-flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-center muted py-5">{children}</div>;
}
