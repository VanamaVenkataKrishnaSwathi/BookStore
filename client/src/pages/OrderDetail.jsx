import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, Truck, CheckCircle, XCircle, Clock, MapPin, CreditCard } from 'lucide-react';
import { ordersAPI } from '../api';
import Loader from '../components/common/Loader';
import { useConfirmDialog } from '../components/common/useConfirmDialog';
import { notify as toast } from '../components/common/notifications';

const STATUS_STEPS = [
  { id: 'order_placed', label: 'Placed' },
  { id: 'order_confirmed', label: 'Confirmed' },
  { id: 'ready_for_delivery', label: 'Ready' },
  { id: 'delivery_boy_assigned', label: 'Assigned' },
  { id: 'out_for_delivery', label: 'Out for delivery' },
  { id: 'delivered', label: 'Delivered' },
];

const STATUS_COLORS = {
  order_placed: 'bg-yellow-100 text-yellow-800',
  order_confirmed: 'bg-blue-100 text-blue-800',
  ready_for_delivery: 'bg-indigo-100 text-indigo-800',
  delivery_boy_assigned: 'bg-violet-100 text-violet-800',
  out_for_delivery: 'bg-amber-100 text-amber-800',
  delivered: 'bg-green-100 text-green-800',
  delivery_failed: 'bg-orange-100 text-orange-800',
  returned: 'bg-stone-100 text-stone-700',
  cancelled: 'bg-red-100 text-red-800',
};

const STATUS_ICONS = {
  order_placed: Clock,
  order_confirmed: Package,
  ready_for_delivery: Package,
  delivery_boy_assigned: Truck,
  out_for_delivery: Truck,
  delivered: CheckCircle,
  delivery_failed: XCircle,
  returned: Package,
  cancelled: XCircle,
};

const getDeliveryStatus = (order) => order.deliveryStatus || ({
  pending: 'order_placed',
  processing: 'order_confirmed',
  shipped: 'out_for_delivery',
  delivered: 'delivered',
  cancelled: 'cancelled',
}[order.orderStatus] || 'order_placed');

export default function OrderDetail() {
  const confirm = useConfirmDialog();
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    ordersAPI.getById(id)
      .then(({ data }) => setOrder(data.order))
      .catch(() => navigate('/orders'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleCancel = async () => {
    if (!(await confirm('Are you sure you want to cancel this order?', {
      title: 'Cancel order',
      confirmLabel: 'Cancel order',
      danger: true,
    }))) return;
    try {
      setCancelling(true);
      const { data } = await ordersAPI.cancel(id);
      setOrder(data.order);
      toast.success('Order cancelled successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Loader text="Loading order details..." />;
  if (!order) return null;

  const deliveryStatus = getDeliveryStatus(order);
  const StatusIcon = STATUS_ICONS[deliveryStatus] || Package;
  const stepIndex = STATUS_STEPS.findIndex((step) => step.id === deliveryStatus);
  const isCancelled = deliveryStatus === 'cancelled';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate('/orders')} className="flex items-center gap-2 text-stone-600 hover:text-amber-700 text-sm transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            Order #{order._id.slice(-8).toUpperCase()}
          </h1>
          <p className="text-stone-500 text-sm mt-1">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-1.5 rounded-full capitalize ${STATUS_COLORS[deliveryStatus] || 'bg-gray-100 text-gray-700'}`}>
            <StatusIcon className="w-4 h-4" />
            {deliveryStatus.replaceAll('_', ' ')}
          </span>
          {(order.orderStatus === 'pending' || order.orderStatus === 'processing') && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="text-sm text-red-600 border border-red-200 px-4 py-1.5 rounded-full hover:bg-red-50 transition-colors disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      {/* Progress Tracker */}
      {!isCancelled && (
        <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm mb-6">
          <h2 className="text-base font-bold text-stone-900 mb-5">Order Progress</h2>
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 right-0 top-5 h-1 bg-gray-100 -z-0">
              <div
                className="h-full bg-amber-500 transition-all duration-500"
                style={{ width: stepIndex >= 0 ? `${(stepIndex / (STATUS_STEPS.length - 1)) * 100}%` : '0%' }}
              />
            </div>
            {STATUS_STEPS.map((step, i) => {
              const Icon = STATUS_ICONS[step.id];
              const done = i <= stepIndex;
              return (
                <div key={step.id} className="flex flex-col items-center gap-2 z-10">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${done ? 'bg-amber-500 text-white shadow-md' : 'bg-gray-100 text-gray-400'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] text-center font-medium ${done ? 'text-amber-700' : 'text-gray-400'}`}>{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {order.deliveryHistory?.length > 0 && (
        <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm mb-6">
          <h2 className="text-base font-bold text-stone-900 mb-4">Tracking updates</h2>
          <ol className="space-y-4">
            {[...order.deliveryHistory].reverse().map((event, index) => (
              <li key={`${event.status}-${event.updatedAt}-${index}`} className="flex gap-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-stone-800">{event.status.replaceAll('_', ' ')}</p>
                  {event.note && <p className="text-xs text-stone-500">{event.note}</p>}
                  <p className="text-xs text-stone-400">{new Date(event.updatedAt).toLocaleString('en-IN')}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {/* Order Items */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
            <h2 className="text-base font-bold text-stone-900 mb-4">Order Items</h2>
            <div className="space-y-4">
              {order.items.map((item, i) => (
                <div key={i} className="flex gap-4">
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    className="w-14 h-20 object-cover rounded-xl shadow-sm shrink-0"
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/56x80/F0EBE3/8B4513?text=Book'; }}
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-stone-900 text-sm truncate">{item.title}</h3>
                    <p className="text-xs text-stone-500 mb-1">by {item.author}</p>
                    <p className="text-xs text-stone-500">Qty: {item.quantity}</p>
                    <p className="text-xs text-stone-500 capitalize">Condition: {(item.condition || 'good').replaceAll('_', ' ')}</p>
                    <Link
                      to={`/books/${item.book}`}
                      className="text-xs text-amber-600 hover:underline"
                    >
                      View Book
                    </Link>
                  </div>
                  {order.deliveryBoy && (
                    <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
                      <h2 className="text-base font-bold text-stone-900 mb-2 flex items-center gap-2"><Truck className="w-4 h-4 text-amber-600" /> Delivery contact</h2>
                      <p className="text-sm text-stone-700">{order.deliveryBoy.name}</p>
                      {order.deliveryBoy.phone && <p className="text-sm text-stone-500">{order.deliveryBoy.phone}</p>}
                    </div>
                  )}
                  <div className="text-right shrink-0">
                    <p className="font-bold text-amber-800 text-sm">₹{(item.price * item.quantity).toLocaleString()}</p>
                    <p className="text-xs text-stone-400">₹{item.price} each</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
            <h2 className="text-base font-bold text-stone-900 mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-600" /> Shipping Address
            </h2>
            {order.shippingAddress && (
              <div className="text-sm text-stone-700 leading-relaxed">
                <p className="font-semibold">{order.shippingAddress.fullName}</p>
                <p>{order.shippingAddress.street}</p>
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}</p>
                <p>{order.shippingAddress.country}</p>
                {order.shippingAddress.phone && <p className="text-stone-500 mt-1">📞 {order.shippingAddress.phone}</p>}
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
            <h2 className="text-base font-bold text-stone-900 mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm text-stone-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{order.totalPrice?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-green-600">FREE</span>
              </div>
              <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-stone-900 text-base">
                <span>Total</span>
                <span>₹{order.totalPrice?.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
            <h2 className="text-base font-bold text-stone-900 mb-3 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-600" /> Payment
            </h2>
            <p className="text-sm text-stone-700 capitalize">{order.paymentMethod?.replace(/_/g, ' ')}</p>
            <p className={`text-xs mt-1 font-medium ${order.isPaid ? 'text-green-600' : 'text-yellow-600'}`}>
              {order.isPaid ? '✓ Paid' : 'Pending'}
            </p>
            {!order.isPaid && order.paymentMethod !== 'cod' && !isCancelled && (
              <Link to={`/payment/${order._id}`} className="mt-3 inline-flex rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700">
                Complete payment
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
