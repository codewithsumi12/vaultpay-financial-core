import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import Header from '../components/Header';
import StatCard from '../components/StatCard';
import InvoiceTable from '../components/InvoiceTable';
import CreateInvoiceForm from '../components/CreateInvoiceForm';
import { apiRequest } from '../lib/api';
import { formatMoney } from '../lib/format';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [clients, setClients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const loadInvoices = useCallback(async function (selectedStatus) {
    const path = selectedStatus
      ? '/api/invoices?status=' + encodeURIComponent(selectedStatus)
      : '/api/invoices';
    const data = await apiRequest(path);
    setInvoices(data);
  }, []);

  const loadDashboard = useCallback(
    async function () {
      const [statsData, clientsData] = await Promise.all([
        apiRequest('/api/stats'),
        apiRequest('/api/clients'),
      ]);
      setStats(statsData);
      setClients(clientsData);
      await loadInvoices(status);
    },
    [loadInvoices, status]
  );

  useEffect(
    function () {
      async function load() {
        setLoading(true);
        try {
          await loadDashboard();
        } catch (error) {
          toast.error(error.message);
        } finally {
          setLoading(false);
        }
      }
      load();
    },
    [loadDashboard]
  );

  async function handleFilter(event) {
    const selected = event.target.value;
    setStatus(selected);
    try {
      await loadInvoices(selected);
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function handleCreated() {
    try {
      await loadDashboard();
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-7">
          <p className="text-sm font-bold uppercase tracking-wider text-blue-700">
            Admin dashboard
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">
            Billing overview
          </h1>
          <p className="mt-2 text-slate-600">
            Manage every Nexus client invoice from one secure workspace.
          </p>
        </div>

        {loading ? (
          <p className="rounded-3xl bg-white p-8 text-slate-500 shadow-sm">
            Loading billing data...
          </p>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total revenue"
                value={formatMoney(stats ? stats.totalRevenue : 0)}
                note="Collected from paid invoices"
              />
              <StatCard
                label="Outstanding"
                value={formatMoney(stats ? stats.outstandingAmount : 0)}
                note="Pending and overdue balance"
              />
              <StatCard
                label="Invoices"
                value={stats ? stats.totalInvoices : 0}
                note={
                  stats
                    ? stats.paidCount +
                      ' paid · ' +
                      stats.pendingCount +
                      ' pending · ' +
                      stats.overdueCount +
                      ' overdue'
                    : ''
                }
              />
              <StatCard
                label="Clients"
                value={stats ? stats.totalClients : 0}
                note="Active billing accounts"
              />
            </section>

            <section className="mt-8 grid items-start gap-6 xl:grid-cols-[1.15fr_0.85fr]">
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-black text-slate-900">
                    All invoices
                  </h2>
                  <select
                    value={status}
                    onChange={handleFilter}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold outline-none focus:border-[#0f2748]"
                  >
                    <option value="">All statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <InvoiceTable invoices={invoices} showClient />
              </div>

              <CreateInvoiceForm clients={clients} onCreated={handleCreated} />
            </section>

            <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h2 className="text-xl font-black text-slate-900">Clients</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {clients.map(function (client) {
                  return (
                    <article
                      key={client.id}
                      className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200"
                    >
                      <p className="font-bold text-slate-900">{client.name}</p>
                      <p className="text-sm text-slate-600">{client.company}</p>
                      <p className="text-sm text-slate-500">{client.email}</p>
                      <p className="mt-3 text-sm font-semibold text-[#0f2748]">
                        {client.invoiceCount} invoices ·{' '}
                        {formatMoney(client.outstandingAmount)} outstanding
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
