import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { formatDate, formatMoney } from '../lib/format';

export default function InvoiceTable({
  invoices,
  showClient,
  onPay,
  payingId,
}) {
  if (invoices.length === 0) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center text-slate-500 shadow-sm ring-1 ring-slate-200">
        No invoices found.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-4 font-bold">Invoice</th>
            {showClient ? <th className="px-5 py-4 font-bold">Client</th> : null}
            <th className="px-5 py-4 font-bold">Amount</th>
            <th className="px-5 py-4 font-bold">Status</th>
            <th className="px-5 py-4 font-bold">Due date</th>
            <th className="px-5 py-4 text-right font-bold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {invoices.map(function (invoice) {
            const isPaying = payingId === invoice.id;
            return (
              <tr key={invoice.id} className="transition hover:bg-slate-50">
                <td className="whitespace-nowrap px-5 py-4 font-bold text-[#0f2748]">
                  {invoice.invoiceNumber}
                </td>
                {showClient ? (
                  <td className="px-5 py-4">
                    <span className="block font-semibold text-slate-800">
                      {invoice.client ? invoice.client.name : '-'}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {invoice.client ? invoice.client.company : ''}
                    </span>
                  </td>
                ) : null}
                <td className="whitespace-nowrap px-5 py-4 font-semibold">
                  {formatMoney(invoice.total)}
                </td>
                <td className="whitespace-nowrap px-5 py-4">
                  <StatusBadge status={invoice.status} />
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                  {formatDate(invoice.dueDate)}
                </td>
                <td className="whitespace-nowrap px-5 py-4">
                  <div className="flex justify-end gap-2">
                    <Link
                      to={'/invoices/' + invoice.id}
                      className="rounded-lg bg-slate-100 px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-200"
                    >
                      View
                    </Link>
                    {onPay && invoice.status !== 'Paid' ? (
                      <button
                        type="button"
                        disabled={isPaying}
                        onClick={function () {
                          onPay(invoice);
                        }}
                        className="rounded-lg bg-[#0f2748] px-3 py-2 font-semibold text-white transition hover:bg-[#173a68] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isPaying ? 'Processing...' : 'Pay Invoice'}
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
