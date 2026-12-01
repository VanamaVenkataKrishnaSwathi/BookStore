import { useEffect, useState } from 'react';
import { MapPin, PackageCheck } from 'lucide-react';
import { sellerAPI } from '../../api';
import Loader from '../../components/common/Loader';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const statusClass = {
  order_placed: 'bg-amber-100 text-amber-800',
  order_confirmed: 'bg-blue-100 text-blue-800',
  ready_for_delivery: 'bg-indigo-100 text-indigo-800',
  delivery_boy_assigned: 'bg-violet-100 text-violet-800',
  out_for_delivery: 'bg-orange-100 text-orange-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  delivery_failed: 'bg-rose-100 text-rose-800',
  returned: 'bg-stone-100 text-stone-700',
  cancelled: 'bg-rose-100 text-rose-800',
};

export default function SellerOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadedStatus, setLoadedStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    sellerAPI.getOrders(status ? { status } : {})
      .then(({ data }) => {
        if (!active) return;
        setOrders(data.orders || []);
        setError('');
        setLoadedStatus(status);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Could not load your sales.');
        setLoadedStatus(status);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status]);
  const isLoading = loading || loadedStatus !== status;

  return (
    <div className="animate-fade-in mx-auto max-w-7xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Fulfillment</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">Sales & orders</h1>
          <p className="mt-2 text-sm text-stone-500">Orders containing books from your inventory.</p>
        </div>
        <label className="flex items-center gap-3 text-sm text-stone-600">
          Filter
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100">
            <option value="">All statuses</option>
            {Object.keys(statusClass).map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
      </div>

      {error && !isLoading && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {isLoading ? <Loader text="Loading your orders..." /> : orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
          <PackageCheck className="mx-auto h-10 w-10 text-stone-300" />
          <h2 className="mt-4 font-serif text-xl font-semibold text-stone-800">No sales to show yet</h2>
          <p className="mt-2 text-sm text-stone-500">Orders containing your books will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order._id} className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs text-stone-500">Order #{order._id.slice(-8).toUpperCase()}</p>
                  <p className="mt-1 text-sm font-semibold text-stone-800">{order.user?.name || 'BookStore customer'} <span className="font-normal text-stone-400">· {new Date(order.createdAt).toLocaleDateString()}</span></p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass[order.deliveryStatus] || 'bg-stone-100 text-stone-700'}`}>{(order.deliveryStatus || 'order_placed').replaceAll('_', ' ')}</span>
                  <span className="text-sm font-bold text-stone-900">{money(order.sellerTotal)}</span>
                </div>
              </div>
              <div className="grid gap-5 px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.65fr)]">
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item._id || item.book} className="flex items-center gap-3">
                      <img src={item.coverImage} alt="" className="h-14 w-10 rounded-md object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-stone-800">{item.title}</p>
                        <p className="text-xs text-stone-500">{item.author} · Qty {item.quantity}</p>
                      </div>
                      <span className="text-sm font-medium text-stone-700">{money(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                {order.shippingAddress && (
                  <div className="rounded-xl bg-stone-50 p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-stone-500"><MapPin className="h-3.5 w-3.5" /> Ship to</p>
                    <p className="mt-2 text-sm font-semibold text-stone-800">{order.shippingAddress.fullName}</p>
                    <p className="mt-1 text-xs leading-5 text-stone-600">
                      {order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}, {order.shippingAddress.country}
                    </p>
                    <p className="mt-1 text-xs text-stone-500">{order.shippingAddress.phone}</p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
