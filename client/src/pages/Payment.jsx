import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle, CreditCard, ShieldCheck } from 'lucide-react';
import { notify as toast } from '../components/common/notifications';
import { ordersAPI } from '../api';
import Loader from '../components/common/Loader';

const PAYMENT_LABELS = {
  card: 'Credit / Debit Card',
  upi: 'UPI Payment',
  netbanking: 'Net Banking',
};

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    ordersAPI.getById(id)
      .then(({ data }) => setOrder(data.order))
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Could not load this order');
        navigate('/orders', { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handlePayment = async () => {
    setPaying(true);
    try {
      await ordersAPI.completeDemoPayment(id);
      toast.success('Demo payment completed successfully!');
      navigate(`/order-confirmation/${id}`, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment could not be completed');
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <Loader text="Loading payment..." />;
  if (!order) return null;

  const isPaid = order.paymentStatus === 'paid';

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <div className="bg-white rounded-2xl border border-amber-100 p-6 sm:p-8 shadow-sm">
        <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
          {isPaid
            ? <CheckCircle className="w-7 h-7 text-green-600" />
            : <CreditCard className="w-7 h-7 text-amber-700" />}
        </div>
        <h1 className="text-2xl font-bold text-stone-900 text-center mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
          {isPaid ? 'Payment complete' : 'Complete your payment'}
        </h1>
        <p className="text-sm text-stone-600 text-center mb-6">
          {isPaid
            ? 'This order has already been paid.'
            : `Pay securely using ${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}.`}
        </p>

        <div className="rounded-xl bg-amber-50 p-4 mb-5">
          <div className="flex justify-between text-sm text-stone-600">
            <span>Order #{order._id.slice(-8).toUpperCase()}</span>
            <span>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</span>
          </div>
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-amber-100">
            <span className="font-semibold text-stone-800">Amount due</span>
            <span className="text-xl font-bold text-amber-800">₹{order.totalPrice.toLocaleString()}</span>
          </div>
        </div>

        {!isPaid && (
          <div className="flex items-start gap-2 text-xs text-stone-600 bg-gray-50 rounded-xl p-3 mb-5">
            <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
            <p>This is a demo payment flow. No card, bank, or UPI details are collected and no real money is charged.</p>
          </div>
        )}

        {isPaid ? (
          <Link
            to={`/order-confirmation/${id}`}
            className="block w-full text-center bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            View order confirmation
          </Link>
        ) : (
          <button
            type="button"
            onClick={handlePayment}
            disabled={paying}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-70"
          >
            {paying ? 'Processing payment...' : `Pay ₹${order.totalPrice.toLocaleString()}`}
          </button>
        )}
      </div>
    </div>
  );
}
