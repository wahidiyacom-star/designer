import InvoiceForm from '@/components/InvoiceForm';
import { requireAuth } from '@/lib/auth';
import { addDaysISO, todayISO } from '@/lib/format';
import { normalizeMobile } from '@/lib/phone';
import { clientOptions, getClient, itemSuggestions, listServices } from '@/lib/queries';
import { getSettings } from '@/lib/settings';

export const metadata = { title: 'নতুন ইনভয়েস' };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ mobile?: string }> }) {
  await requireAuth();
  const sp = await searchParams;
  const mobile = sp.mobile ? normalizeMobile(sp.mobile) ?? '' : '';
  const [settings, services, suggestions, clients, client] = await Promise.all([
    getSettings(),
    listServices(true),
    itemSuggestions(),
    clientOptions(),
    mobile ? getClient(mobile) : null,
  ]);
  const today = todayISO();

  return (
    <InvoiceForm
      prefix={settings.invoicePrefix}
      dueDays={settings.defaultDueDays}
      services={services.map((s) => ({ name: s.name, unit: s.unit, rate: s.rate }))}
      suggestions={suggestions}
      clients={clients}
      initial={{
        voucherNo: null,
        date: today,
        dueDate: settings.defaultDueDays > 0 ? addDaysISO(today, settings.defaultDueDays) : '',
        mobile,
        customerName: client?.name ?? '',
        company: client?.company ?? '',
        bookName: '',
        note: '',
        items: [],
        discount: 0,
        cashPaid: 0,
        prevDue: null,
      }}
    />
  );
}
