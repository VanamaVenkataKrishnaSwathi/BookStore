import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, ArrowLeft, BookOpen, Calendar, Building, Hash, Star, Tag } from 'lucide-react';
import { booksAPI, reviewsAPI } from '../api';
import StarRating from '../components/common/StarRating';
import Loader from '../components/common/Loader';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { notify as toast } from '../components/common/notifications';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();

  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submitting, setSubmitting] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [bookResult, reviewsResult] = await Promise.allSettled([
          booksAPI.getById(id),
          reviewsAPI.getByBook(id),
        ]);
        if (bookResult.status === 'fulfilled') {
          setBook(bookResult.value.data.book);
        } else {
          toast.error(bookResult.reason.response?.data?.message || 'Could not load this book');
        }
        if (reviewsResult.status === 'fulfilled') {
          setReviews(reviewsResult.value.data.reviews || []);
        } else {
          toast.error(reviewsResult.reason.response?.data?.message || 'Could not load book reviews');
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load book details');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast.error('Please login to add items to cart');
      navigate('/login');
      return;
    }
    addToCart(book._id, quantity);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please login to submit a review');
      return;
    }
    try {
      setSubmitting(true);
      const { data } = await reviewsAPI.create({ book: id, ...reviewForm });
      setReviews((prev) => [data.review, ...prev]);
      setReviewForm({ rating: 5, title: '', comment: '' });
      // Update book rating
      setBook((prev) => ({
        ...prev,
        numReviews: prev.numReviews + 1,
      }));
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Loading book details..." />;
  if (!book) return (
    <div className="text-center py-20">
      <div className="text-6xl mb-4">📕</div>
      <h2 className="text-2xl font-bold text-stone-800 mb-2">Book not found</h2>
      <Link to="/books" className="text-amber-600 hover:underline">Back to books</Link>
    </div>
  );

  const displayPrice = book.discountedPrice || book.price;
  const discount = book.discountedPrice
    ? Math.round(((book.price - book.discountedPrice) / book.price) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-stone-600 hover:text-amber-700 mb-6 text-sm transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid md:grid-cols-5 gap-10 mb-12">
        {/* Cover Image */}
        <div className="md:col-span-2">
          <div className="sticky top-24">
            <div className="relative bg-amber-50 rounded-2xl overflow-hidden shadow-xl aspect-[3/4] max-w-sm mx-auto md:mx-0">
              <img
                src={book.coverImage}
                alt={book.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = `https://via.placeholder.com/300x400/F0EBE3/8B4513?text=${encodeURIComponent(book.title)}`;
                }}
              />
              {discount > 0 && (
                <div className="absolute top-3 left-3 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full">
                  {discount}% OFF
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Book Info */}
        <div className="md:col-span-3">
          <div className="mb-2">
            <span className="text-xs text-amber-600 font-semibold uppercase tracking-widest">{book.genre}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-stone-900 mb-2 leading-tight" style={{ fontFamily: 'Playfair Display, serif' }}>
            {book.title}
          </h1>
          <p className="text-xl text-stone-600 mb-4">by <span className="font-medium text-amber-800">{book.author}</span></p>

          <div className="flex items-center gap-3 mb-5">
            <StarRating rating={book.rating} size="md" />
            <span className="text-stone-600 text-sm">{book.rating.toFixed(1)}</span>
            <span className="text-stone-400 text-sm">({book.numReviews} reviews)</span>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-4xl font-bold text-amber-800">₹{displayPrice}</span>
            {book.discountedPrice && (
              <>
                <span className="text-xl text-stone-400 line-through">₹{book.price}</span>
                <span className="bg-red-100 text-red-600 text-sm font-semibold px-2 py-0.5 rounded-full">Save ₹{book.price - book.discountedPrice}</span>
              </>
            )}
          </div>

          {/* Stock */}
          {book.stock > 0 ? (
            <div className="flex items-center gap-2 text-green-600 text-sm mb-5">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              In Stock ({book.stock} available)
            </div>
          ) : (
            <div className="flex items-center gap-2 text-red-600 text-sm mb-5">
              <span className="w-2 h-2 bg-red-500 rounded-full" />
              Out of Stock
            </div>
          )}

          {/* Quantity + Add to Cart */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center border border-amber-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-stone-700 font-bold transition-colors"
              >−</button>
              <span className="px-5 py-2 font-semibold text-stone-800">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(book.stock, q + 1))}
                className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-stone-700 font-bold transition-colors"
              >+</button>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={book.stock === 0}
              className="flex-1 flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-md hover:shadow-lg btn-primary"
            >
              <ShoppingCart className="w-5 h-5" />
              {book.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </div>

          {/* Book Metadata */}
          <div className="grid grid-cols-2 gap-3 p-4 bg-amber-50 rounded-2xl border border-amber-100">
            {[
            { icon: Tag, label: 'Category', value: book.category?.name || 'N/A' },
            { icon: Tag, label: 'Condition', value: (book.condition || 'good').replaceAll('_', ' ') },
            { icon: Building, label: 'Publisher', value: book.publisher || 'N/A' },
              { icon: Calendar, label: 'Published', value: book.publishedDate ? new Date(book.publishedDate).getFullYear() : 'N/A' },
              { icon: BookOpen, label: 'Pages', value: book.pages ? `${book.pages} pages` : 'N/A' },
              { icon: Hash, label: 'ISBN', value: book.isbn || 'N/A' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-2">
                <Icon className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-stone-500">{label}</p>
                  <p className="text-sm font-medium text-stone-800 truncate">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-white rounded-2xl border border-amber-100 p-6 mb-8 shadow-sm">
        <h2 className="text-xl font-bold text-stone-900 mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>About This Book</h2>
        <p className="text-stone-700 leading-relaxed">{book.description}</p>
      </div>

      {/* Reviews Section */}
      <div className="bg-white rounded-2xl border border-amber-100 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-stone-900 mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
          Reader Reviews ({reviews.length})
        </h2>

        {/* Write Review Form */}
        {isAuthenticated && (
          <form onSubmit={handleReviewSubmit} className="mb-8 p-5 bg-amber-50 rounded-xl border border-amber-100">
            <h3 className="font-semibold text-stone-800 mb-4">Write a Review</h3>
            <div className="mb-3">
              <label className="block text-sm text-stone-600 mb-1">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                    className="text-2xl transition-transform hover:scale-125"
                  >
                    {star <= reviewForm.rating ? '★' : '☆'}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              placeholder="Review title..."
              value={reviewForm.title}
              onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-4 py-2 mb-3 border border-amber-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm"
              required
            />
            <textarea
              placeholder="Share your thoughts about this book..."
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
              rows={3}
              className="w-full px-4 py-2 mb-3 border border-amber-200 rounded-xl focus:outline-none focus:border-amber-500 text-sm resize-none"
              required
            />
            <button
              type="submit"
              disabled={submitting}
              className="bg-amber-600 hover:bg-amber-700 text-white font-medium px-6 py-2 rounded-xl transition-colors disabled:opacity-70 text-sm"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-stone-500">
            <Star className="w-10 h-10 mx-auto mb-2 text-amber-200" />
            <p>No reviews yet. Be the first to review!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review._id} className="border-b border-gray-100 pb-4 last:border-0">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 bg-amber-200 rounded-full flex items-center justify-center text-amber-800 font-bold text-sm">
                    {review.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <p className="font-medium text-stone-800 text-sm">{review.user?.name || 'Anonymous'}</p>
                    <StarRating rating={review.rating} size="sm" />
                  </div>
                  <span className="ml-auto text-xs text-stone-400">
                    {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <h4 className="font-semibold text-stone-800 text-sm mb-1">{review.title}</h4>
                <p className="text-stone-600 text-sm leading-relaxed">{review.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
