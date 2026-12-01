import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Truck, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ordersAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { notify as toast } from '../components/common/notifications';

const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery', icon: '💵', desc: 'Pay when your order arrives' },
  { id: 'card', label: 'Credit / Debit Card', icon: '💳', desc: 'Simulated — no real charges' },
  { id: 'upi', label: 'UPI Payment', icon: '📱', desc: 'Google Pay, PhonePe, Paytm' },
  { id: 'netbanking', label: 'Net Banking', icon: '🏦', desc: 'All major banks supported' },
];

export default function Checkout() {
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || '',
    country: user?.address?.country || 'India',
  });

  const items = cart?.items || [];
  const subtotal = cart?.totalPrice || 0;
  const shipping = subtotal > 500 ? 0 : 49;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + shipping + tax;

  const handleAddressChange = (e) => {
    setAddress((a) => ({ ...a, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    setLoading(true);
    try {
      const orderData = {
        items: items.map((item) => ({
          book: item.book._id,
          quantity: item.quantity,
        })),
        shippingAddress: address,
        paymentMethod,
      };
      const { data } = await ordersAPI.create(orderData);
      await clearCart();
      if (paymentMethod === 'cod') {
        toast.success('Order placed successfully!');
        navigate(`/order-confirmation/${data.order._id}`);
      } else {
        navigate(`/payment/${data.order._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-stone-900 mb-8" style={{ fontFamily: 'Playfair Display, serif' }}>Checkout</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left: Shipping + Payment */}
          <div className="lg:col-span-3 space-y-6">
            {/* Shipping Address */}
            <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-stone-900 mb-4 flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-600" /> Shipping Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { name: 'fullName', label: 'Full Name', col: 'sm:col-span-2' },
                  { name: 'phone', label: 'Phone Number' },
                  { name: 'street', label: 'Street Address', col: 'sm:col-span-2' },
                  { name: 'city', label: 'City' },
                  { name: 'state', label: 'State' },
                  { name: 'zipCode', label: 'ZIP / Postal Code' },
                  { name: 'country', label: 'Country' },
                ].map(({ name, label, col }) => (
                  <div key={name} className={col || ''}>
                    <label className="block text-sm font-medium text-stone-700 mb-1">{label}</label>
                    <input
                      type="text"
                      name={name}
                      value={address[name]}
                      onChange={handleAddressChange}
                      required
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 text-sm transition-all"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-stone-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-600" /> Payment Method
              </h2>
              <div className="space-y-3">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      paymentMethod === method.id
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-gray-200 hover:border-amber-300 hover:bg-amber-50/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                      className="accent-amber-600"
                    />
                    <span className="text-2xl">{method.icon}</span>
                    <div>
                      <p className="font-medium text-stone-800 text-sm">{method.label}</p>
                      <p className="text-xs text-stone-500">{method.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-stone-500 bg-gray-50 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-green-500" />
                Payments are simulated for demo purposes. No real charges will be made.
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm sticky top-24">
              <h2 className="text-lg font-bold text-stone-900 mb-4">Order Summary</h2>
              <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                {items.map((item) => (
                  <div key={item._id} className="flex gap-3">
                    <img
                      src={item.book?.coverImage}
                      alt={item.book?.title}
                      className="w-12 h-16 object-cover rounded-lg shrink-0"
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/48x64/F0EBE3/8B4513?text=B'; }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-800 line-clamp-1">{item.book?.title}</p>
                      <p className="text-xs text-stone-500">Qty: {item.quantity}</p>
                      <p className="text-sm font-bold text-amber-800">₹{(item.price * item.quantity).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 pt-4 space-y-2 text-sm text-stone-600">
                <div className="flex justify-between"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Shipping</span><span className={shipping === 0 ? 'text-green-600' : ''}>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span></div>
                <div className="flex justify-between"><span>Tax (5%)</span><span>₹{tax}</span></div>
                <div className="flex justify-between font-bold text-stone-900 text-base border-t border-gray-100 pt-2">
                  <span>Total</span>
                  <span>₹{total.toLocaleString()}</span>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 rounded-xl mt-5 transition-all shadow-md hover:shadow-lg disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : null}
                {loading ? 'Placing Order...' : `Place Order · ₹${total.toLocaleString()}`}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
