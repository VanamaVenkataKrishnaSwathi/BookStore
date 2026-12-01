import { useEffect, useState } from 'react';
import { LogOut, MapPin, PackageCheck, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notify as toast } from '../../components/common/notifications';
import { deliveryAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import { useConfirmDialog, useAlertDialog } from '../../components/common/useConfirmDialog';

const LABELS = {
  delivery_boy_assigned: 'Pickup from admin',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  delivery_failed: 'Delivery failed',
};

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function DeliveryDashboard() {
  const { user, logout } = useAuth();
  const confirm = useConfirmDialog();
  const alert = useAlertDialog();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  useEffect(() => {
    let active = true;
    deliveryAPI.getOrders()
      .then(({ data }) => {
        if (!active) return;
        setOrders(data.orders || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not load assigned deliveries.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const updateStatus = async (order, deliveryStatus) => {
    const actionLabel = LABELS[deliveryStatus];
    const confirmed = await confirm(
      `Update order #${order._id.slice(-8).toUpperCase()} to "${actionLabel}"?`,
      {
        title: deliveryStatus === 'delivery_failed' ? 'Report delivery issue' : 'Confirm delivery update',
        confirmLabel: deliveryStatus === 'delivery_failed' ? 'Confirm issue' : 'Confirm update',
        variant: deliveryStatus === 'delivery_failed' ? 'warning' : 'confirm',
      }
    );
    if (!confirmed) return;

    try {
      setUpdatingId(order._id);
      const { data } = await deliveryAPI.updateStatus(order._id, deliveryStatus);
      setOrders((current) => current.map((item) => item._id === order._id ? data.order : item));
      toast.success(`Order marked ${LABELS[deliveryStatus].toLowerCase()}`);
    } catch (err) {
      await alert(err.response?.data?.message || 'Could not update delivery status', {
        title: 'Delivery update failed',
        variant: 'error',
      });
    } finally {
      setUpdatingId('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-4 sm:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">BookStore</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-stone-900">Delivery dashboard</h1>
          <p className="mt-1 text-sm text-stone-500">Signed in as {user?.name}</p>
        </div>
        <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><Truck className="h-5 w-5" /></div>
          <div>
            <h2 className="font-semibold text-stone-900">Your assigned orders</h2>
            <p className="text-sm text-stone-500">Update delivery progress as you complete each step.</p>
          </div>
        </div>

        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {loading ? <Loader text="Loading assigned deliveries..." /> : orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
            <PackageCheck className="mx-auto h-10 w-10 text-stone-300" />
            <p className="mt-4 font-medium text-stone-700">No deliveries assigned</p>
            <p className="mt-1 text-sm text-stone-500">New orders assigned by the administrator will appear here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article key={order._id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs text-stone-500">Order #{order._id.slice(-8).toUpperCase()}</p>
                    <p className="mt-1 font-semibold text-stone-900">{order.deliveryStatus?.replaceAll('_', ' ')}</p>
                  </div>
                  <span className="font-bold text-amber-800">{money(order.totalPrice)}</span>
                </div>

                <div className="grid gap-5 pt-4 sm:grid-cols-2">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-800">Customer</h3>
                    <p className="mt-1 text-sm text-stone-700">{order.shippingAddress?.fullName || order.user?.name}</p>
                    <p className="text-sm text-stone-500">{order.shippingAddress?.phone}</p>
                    <p className="mt-2 flex items-start gap-2 text-sm leading-5 text-stone-600">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      {order.shippingAddress && `${order.shippingAddress.street}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}, ${order.shippingAddress.country}`}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-stone-800">Items</h3>
                    <ul className="mt-1 space-y-1 text-sm text-stone-600">
                      {order.items.map((item) => <li key={item._id || item.book}>{item.title} · Qty {item.quantity}</li>)}
                    </ul>
                  </div>
                </div>

                {order.deliveryStatus === 'delivery_boy_assigned' && (
                  <div className="mt-5 flex justify-end">
                    <button type="button" disabled={updatingId === order._id} onClick={() => updateStatus(order, 'out_for_delivery')} className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60">
                      {updatingId === order._id ? 'Updating…' : 'Picked up — start delivery'}
                    </button>
                  </div>
                )}
                {order.deliveryStatus === 'out_for_delivery' && (
                  <div className="mt-5 flex flex-wrap justify-end gap-2">
                    <button type="button" disabled={updatingId === order._id} onClick={() => updateStatus(order, 'delivery_failed')} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
                      Mark delivery failed
                    </button>
                    <button type="button" disabled={updatingId === order._id} onClick={() => updateStatus(order, 'delivered')} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                      Mark delivered
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
