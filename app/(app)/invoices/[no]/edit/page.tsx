import { notFound } from 'next/navigation';
import InvoiceForm from '@/components/InvoiceForm';
import { requireAuth } from '@/lib/auth';
import { todayISO } from '@/lib/format';
import { clientOptions, getInvoice, itemSuggestions, listServices } from '@/lib/queries';
import { getSettings } from '@/lib/settings';

export const metadata = { title: 'ইনভয়েস এডিট' };

export default async function EditInvoicePage({ params }: { params: Promise<{ no: string }> }) {
  await requireAuth();
  const { no } = await params;
  const [v, settings, services, suggestions, clients] = await Promise.all([
    getInvoice(Number(no), todayISO()),
    getSettings(),
    listServices(true),
    itemSuggestions(),
    clientOptions(),
  ]);
  if (!v) notFound();

  return (
    <InvoiceForm
      prefix={settings.invoicePrefix}
      dueDays={settings.defaultDueDays}
      services={services.map((s) => ({ name: s.name, unit: s.unit, rate: s.rate }))}
      suggestions={suggestions}
      clients={clients}
      initial={{
        voucherNo: v.voucherNo,
        date: v.date,
        dueDate: v.dueDate ?? '',
        mobile: v.mobile,
        customerName: v.customerName,
        company: v.company,
        bookName: v.bookName,
        note: v.note,
        items: v.items.map((it) => ({ description: it.description, unit: it.unit, qty: it.qty, rate: it.rate })),
        discount: v.discount,
        cashPaid: v.cashPaid,
        prevDue: v.prevDue,
      }}
    />
  );
}
