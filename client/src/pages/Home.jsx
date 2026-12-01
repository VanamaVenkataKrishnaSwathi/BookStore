import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, BookOpen, Star, TrendingUp, Award } from 'lucide-react';
import { booksAPI, categoriesAPI } from '../api';
import BookCard from '../components/book/BookCard';
import Loader from '../components/common/Loader';

const categoryIcons = {
  fiction: '📚',
  'non-fiction': '🔍',
  'science-technology': '🔬',
  romance: '💝',
  'childrens-books': '🌟',
  'self-help': '💡',
};

export default function Home() {
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [booksRes, catsRes] = await Promise.all([
          booksAPI.getFeatured(),
          categoriesAPI.getAll(),
        ]);
        setFeaturedBooks(booksRes.data.books || []);
        setCategories(catsRes.data.categories || []);
      } catch (err) {
        setLoadError(err.response?.data?.message || 'Store content could not be loaded. Check the server connection and try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/books?search=${encodeURIComponent(searchQuery.trim())}`);
  };
  const stats = [
    { icon: BookOpen, label: 'Curated categories', value: categories.length || '—' },
    { icon: Star, label: 'Featured titles', value: featuredBooks.length || '—' },
    { icon: TrendingUp, label: 'Free delivery over', value: '₹500' },
    { icon: Award, label: 'Ways to pay', value: '4' },
  ];

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="hero-gradient relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 left-10 text-9xl">📖</div>
          <div className="absolute top-20 right-20 text-7xl">📚</div>
          <div className="absolute bottom-10 left-1/4 text-8xl">✍️</div>
        </div>
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              A reading list for every kind of reader
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-stone-900 leading-tight mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
              Discover Your Next
              <span className="block gradient-text">Favourite Book</span>
            </h1>
            <p className="text-lg text-stone-600 mb-8 leading-relaxed">
              Browse stories and ideas across every genre. Find a timeless classic, a new favorite, or the perfect book to give.
            </p>
            {/* Search Bar */}
            <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mb-8">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, author, or genre..."
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-amber-200 bg-white focus:outline-none focus:border-amber-500 text-stone-800 shadow-sm text-base"
                />
              </div>
              <button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 py-4 rounded-2xl transition-all shadow-md hover:shadow-lg btn-primary whitespace-nowrap">
                Search
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {['Fiction', 'Self-Help', 'Technology', 'Romance', 'Biography'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => navigate(`/books?search=${tag}`)}
                  className="px-4 py-1.5 bg-white border border-amber-200 text-stone-700 text-sm rounded-full hover:bg-amber-50 hover:border-amber-400 transition-all"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
          <div className="hero-shelf relative mx-auto hidden h-[430px] w-full max-w-[500px] items-center justify-center overflow-hidden lg:flex">
            <div className="hero-shelf-glow absolute inset-10 rounded-full" />
            <div className="absolute right-8 top-8 rounded-2xl border border-white/80 bg-white/75 px-4 py-3 shadow-lg backdrop-blur">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-700">A good place to begin</p>
              <p className="mt-1 font-serif text-lg font-semibold text-stone-800">Find your next chapter</p>
            </div>
            {featuredBooks.length > 0 ? featuredBooks.slice(0, 3).map((book, index) => (
              <Link
                key={book._id}
                to={`/books/${book._id}`}
                className={`hero-book hero-book-${index + 1} absolute overflow-hidden rounded-xl bg-white p-2 shadow-2xl transition duration-300 hover:-translate-y-3 hover:rotate-0`}
                aria-label={`View ${book.title} by ${book.author}`}
              >
                <img src={book.coverImage} alt={book.title} className="h-full w-full rounded-lg object-cover" />
              </Link>
            )) : (
              <div className="hero-book-placeholder relative flex h-64 w-48 items-center justify-center rounded-2xl border border-white/70 bg-gradient-to-br from-amber-200 to-orange-400 p-6 text-center shadow-2xl">
                <div>
                  <BookOpen className="mx-auto h-12 w-12 text-white" />
                  <p className="mt-4 font-serif text-xl font-bold text-white">Your next story is waiting</p>
                </div>
              </div>
            )}
            <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-stone-700 shadow-lg">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Handpicked reads for every mood
            </div>
          </div>
        </div>
      </section>

      {loadError && (
        <div role="alert" className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError}</p>
        </div>
      )}

      {/* Stats */}
      <section className="bg-amber-700 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map(({ icon: Icon, label, value }) => (
              <div key={label} className="text-center">
                <div className="flex justify-center mb-2">
                  <div className="w-10 h-10 bg-amber-600 rounded-xl flex items-center justify-center">
                    <Icon className="w-5 h-5 text-amber-100" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-white">{value}</div>
                <div className="text-amber-200 text-sm">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>Browse by Category</h2>
            <p className="text-stone-500 mt-1">Find the perfect book in your favourite genre</p>
          </div>
          <Link to="/books" className="flex items-center gap-1 text-amber-700 font-medium hover:text-amber-800 text-sm">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.length ? categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/books?category=${cat.slug}`}
              className="category-card bg-white rounded-2xl p-5 text-center border border-amber-100 shadow-sm hover:shadow-md hover:border-amber-300 transition-all"
            >
              <div className="text-4xl mb-3">{categoryIcons[cat.slug] || '📖'}</div>
              <h3 className="font-semibold text-stone-800 text-sm">{cat.name}</h3>
              {cat.bookCount !== undefined && (
                <p className="text-xs text-amber-600 mt-1">{cat.bookCount} books</p>
              )}
            </Link>
          )) : !loading && <p className="col-span-full rounded-2xl bg-white p-8 text-center text-sm text-stone-500">Categories will appear here once the catalog is ready.</p>}
        </div>
      </section>

      {/* Featured Books */}
      <section className="py-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-stone-900" style={{ fontFamily: 'Playfair Display, serif' }}>Featured Books</h2>
            <p className="text-stone-500 mt-1">Hand-picked selections for avid readers</p>
          </div>
          <Link to="/books?featured=true" className="flex items-center gap-1 text-amber-700 font-medium hover:text-amber-800 text-sm">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loading ? (
          <Loader text="Loading featured books..." />
        ) : (
          featuredBooks.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-5">
              {featuredBooks.slice(0, 8).map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
          ) : <p className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500">Featured books will appear here as soon as they're available.</p>
        )}
      </section>

      {/* CTA Banner */}
      <section className="bg-gradient-to-r from-stone-900 to-amber-900 py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
            Ready to Start Reading?
          </h2>
          <p className="text-amber-200 mb-8 text-lg">
            Join thousands of readers and explore our entire collection. Free shipping on orders above ₹500.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/books" className="bg-amber-500 hover:bg-amber-400 text-white font-semibold px-8 py-3 rounded-full transition-all shadow-md hover:shadow-lg inline-flex items-center gap-2">
              <BookOpen className="w-5 h-5" /> Browse All Books
            </Link>
            <Link to="/register" className="bg-white/10 hover:bg-white/20 text-white font-semibold px-8 py-3 rounded-full border border-white/30 transition-all inline-flex items-center gap-2">
              Create Account
            </Link>
          </div>
        </div>
      </section>
      <section className="border-t border-amber-100 bg-white px-4 py-12">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-5 rounded-3xl bg-amber-50 px-6 py-7 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">For independent booksellers</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-stone-900">Bring your bookshelf to more readers.</h2>
          </div>
          <Link to="/register?role=seller" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-700">
            Start selling <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
