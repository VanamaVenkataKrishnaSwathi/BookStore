import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle, MapPin, CreditCard } from 'lucide-react';
import { ordersAPI } from '../api';
import Loader from '../components/common/Loader';

const STATUS_STEPS = [
  { id: 'order_placed', label: 'Order placed' },
  { id: 'order_confirmed', label: 'Confirmed' },
  { id: 'ready_for_delivery', label: 'Ready' },
  { id: 'delivery_boy_assigned', label: 'Assigned' },
  { id: 'out_for_delivery', label: 'Out for delivery' },
  { id: 'delivered', label: 'Delivered' },
];

const getDeliveryStatus = (order) => order.deliveryStatus || ({
  pending: 'order_placed',
  processing: 'order_confirmed',
  shipped: 'out_for_delivery',
  delivered: 'delivered',
  cancelled: 'cancelled',
}[order.orderStatus] || 'order_placed');

export default function OrderConfirmation() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersAPI.getById(id)
      .then(({ data }) => setOrder(data.order))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader text="Loading order..." />;
  if (!order) return <div className="text-center py-20"><p className="text-stone-500">Order not found</p></div>;

  const deliveryStatus = getDeliveryStatus(order);
  const currentStep = STATUS_STEPS.findIndex((step) => step.id === deliveryStatus);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Success Header */}
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <h1 className="text-3xl font-bold text-stone-900 mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>Order Confirmed!</h1>
        <p className="text-stone-600">Thank you for your order. We'll start processing it right away.</p>
        <p className="text-sm text-amber-700 font-medium mt-2">Order ID: #{order._id.slice(-8).toUpperCase()}</p>
      </div>

      {/* Order Status */}
      <div className="bg-white rounded-2xl border border-amber-100 p-6 mb-6 shadow-sm">
        <h2 className="font-bold text-stone-900 mb-5">Order Status</h2>
        <div className="flex items-center gap-0">
          {STATUS_STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center flex-1 last:flex-none">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                index <= currentStep ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {index < currentStep ? '✓' : index + 1}
              </div>
              <span className="sr-only">{step.label}</span>
              {index < STATUS_STEPS.length - 1 && (
                <div className={`flex-1 h-1 mx-1 rounded ${index < currentStep ? 'bg-amber-600' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2">
          {STATUS_STEPS.map((step) => (
            <span key={step.id} className="text-[10px] text-stone-500">{step.label}</span>
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold text-amber-800">Current status: {deliveryStatus.replaceAll('_', ' ')}</p>
        {order.deliveryBoy && <p className="mt-1 text-xs text-stone-500">Delivery by {order.deliveryBoy.name}{order.deliveryBoy.phone ? ` · ${order.deliveryBoy.phone}` : ''}</p>}
      </div>

      {/* Items */}
      <div className="bg-white rounded-2xl border border-amber-100 p-6 mb-6 shadow-sm">
        <h2 className="font-bold text-stone-900 mb-4">Items Ordered</h2>
        <div className="space-y-3">
          {order.items.map((item, i) => (
            <div key={i} className="flex gap-3 py-2 border-b border-gray-100 last:border-0">
              <img
                src={item.coverImage}
                alt={item.title}
                className="w-14 h-20 object-cover rounded-lg shadow-sm"
                onError={(e) => { e.target.src = 'https://via.placeholder.com/56x80/F0EBE3/8B4513?text=Book'; }}
              />
              <div className="flex-1">
                <p className="font-medium text-stone-800">{item.title}</p>
                <p className="text-sm text-stone-500">{item.author}</p>
                <p className="text-xs text-stone-500">Qty: {item.quantity}</p>
                <p className="text-xs text-stone-500 capitalize">Condition: {(item.condition || 'good').replaceAll('_', ' ')}</p>
              </div>
              <p className="font-bold text-amber-800">₹{(item.price * item.quantity).toLocaleString()}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between text-stone-600"><span>Items</span><span>₹{order.itemsPrice}</span></div>
          <div className="flex justify-between text-stone-600"><span>Shipping</span><span>{order.shippingPrice === 0 ? 'FREE' : `₹${order.shippingPrice}`}</span></div>
          <div className="flex justify-between text-stone-600"><span>Tax</span><span>₹{order.taxPrice}</span></div>
          <div className="flex justify-between font-bold text-stone-900 text-base border-t border-gray-100 pt-2">
            <span>Total</span><span>₹{order.totalPrice}</span>
          </div>
        </div>
      </div>

      {/* Shipping + Payment */}
      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
          <h3 className="font-semibold text-stone-900 mb-3 flex items-center gap-2"><MapPin className="w-4 h-4 text-amber-600" /> Shipping To</h3>
          <div className="text-sm text-stone-600 space-y-0.5">
            <p className="font-medium text-stone-800">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.street}</p>
            <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}</p>
            <p>{order.shippingAddress.country}</p>
            <p>📞 {order.shippingAddress.phone}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
          <h3 className="font-semibold text-stone-900 mb-3 flex items-center gap-2"><CreditCard className="w-4 h-4 text-amber-600" /> Payment</h3>
          <div className="text-sm text-stone-600 space-y-1">
            <p><span className="font-medium">Method:</span> {order.paymentMethod.toUpperCase()}</p>
            <p><span className="font-medium">Status:</span> <span className={`font-semibold ${order.paymentStatus === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>{order.paymentStatus}</span></p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link to="/orders" className="px-8 py-3 bg-amber-600 text-white font-semibold rounded-full hover:bg-amber-700 transition-colors text-center">
          View All Orders
        </Link>
        <Link to="/books" className="px-8 py-3 border border-amber-300 text-amber-700 font-semibold rounded-full hover:bg-amber-50 transition-colors text-center">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
