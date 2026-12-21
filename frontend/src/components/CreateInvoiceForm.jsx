import { useState } from 'react';
import { toast } from 'sonner';
import { apiRequest } from '../lib/api';
import { formatMoney } from '../lib/format';

const emptyItem = { description: '', quantity: 1, rate: '' };

export default function CreateInvoiceForm({ clients, onCreated }) {
  const [clientId, setClientId] = useState('');
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const subtotal = items.reduce(function (sum, item) {
    return sum + Number(item.quantity || 0) * Number(item.rate || 0);
  }, 0);
  const tax = subtotal * 0.1;
  const total = subtotal + tax;

  function updateItem(index, field, value) {
    setItems(function (current) {
      return current.map(function (item, itemIndex) {
        return itemIndex === index ? { ...item, [field]: value } : item;
      });
    });
  }

  function removeItem(index) {
    setItems(function (current) {
      return current.filter(function (_, itemIndex) {
        return itemIndex !== index;
      });
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const invoice = await apiRequest('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({
          clientId,
          items: items.map(function (item) {
            return {
              description: item.description,
              quantity: Number(item.quantity),
              rate: Number(item.rate),
            };
          }),
          dueDate,
          notes,
        }),
      });
      toast.success('Invoice ' + invoice.invoiceNumber + ' created');
      setClientId('');
      setItems([{ ...emptyItem }]);
      setDueDate('');
      setNotes('');
      onCreated(invoice);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0f2748] focus:ring-2 focus:ring-blue-100';

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
    >
      <h2 className="text-xl font-black text-slate-900">Create invoice</h2>
      <p className="mt-1 text-sm text-slate-500">
        Tax is calculated at 10% and totals are confirmed by the server.
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="client" className="mb-1 block text-sm font-semibold">
            Client
          </label>
          <select
            id="client"
            required
            value={clientId}
            onChange={function (event) {
              setClientId(event.target.value);
            }}
            className={inputClass}
          >
            <option value="">Choose a client</option>
            {clients.map(function (client) {
              return (
                <option key={client.id} value={client.id}>
                  {client.name} — {client.company}
                </option>
              );
            })}
          </select>
        </div>
        <div>
          <label htmlFor="dueDate" className="mb-1 block text-sm font-semibold">
            Due date
          </label>
          <input
            id="dueDate"
            type="date"
            required
            value={dueDate}
            onChange={function (event) {
              setDueDate(event.target.value);
            }}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <p className="text-sm font-semibold">Line items</p>
        {items.map(function (item, index) {
          return (
            <div
              key={index}
              className="grid gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200 md:grid-cols-[1fr_110px_140px_auto]"
            >
              <input
                required
                value={item.description}
                onChange={function (event) {
                  updateItem(index, 'description', event.target.value);
                }}
                className={inputClass}
                placeholder="Description"
              />
              <input
                required
                type="number"
                min="1"
                step="1"
                value={item.quantity}
                onChange={function (event) {
                  updateItem(index, 'quantity', event.target.value);
                }}
                className={inputClass}
                placeholder="Qty"
              />
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={item.rate}
                onChange={function (event) {
                  updateItem(index, 'rate', event.target.value);
                }}
                className={inputClass}
                placeholder="Rate (USD)"
              />
              <button
                type="button"
                disabled={items.length === 1}
                onClick={function () {
                  removeItem(index);
                }}
                className="rounded-xl bg-white px-3 py-2 font-semibold text-red-600 ring-1 ring-red-200 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={function () {
            setItems(function (current) {
              return [...current, { ...emptyItem }];
            });
          }}
          className="rounded-xl bg-slate-100 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-200"
        >
          + Add item
        </button>
      </div>

      <div className="mt-5">
        <label htmlFor="notes" className="mb-1 block text-sm font-semibold">
          Notes
        </label>
        <textarea
          id="notes"
          rows="3"
          value={notes}
          onChange={function (event) {
            setNotes(event.target.value);
          }}
          className={inputClass}
          placeholder="Engagement details or payment notes"
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
        <div className="text-sm text-slate-600">
          <p>Subtotal: {formatMoney(subtotal)}</p>
          <p>Tax (10%): {formatMoney(tax)}</p>
          <p className="mt-1 text-lg font-black text-[#0f2748]">
            Total: {formatMoney(total)}
          </p>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#0f2748] px-5 py-3 font-bold text-white transition hover:bg-[#173a68] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Creating...' : 'Create invoice'}
        </button>
      </div>
    </form>
  );
}
