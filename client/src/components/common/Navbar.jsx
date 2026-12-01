import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, Search, Menu, X, User, LogOut, LayoutDashboard, Package, BookOpen, ChevronDown, Store, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, isSeller, isDeliveryBoy, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpenForLocation, setMobileOpenForLocation] = useState(null);
  const mobileOpen = mobileOpenForLocation === location.key;
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isAdmin) return null;

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/books?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate('/');
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-white shadow-md' : 'bg-white/95 backdrop-blur-sm'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 bg-gradient-to-br from-amber-700 to-amber-500 rounded-lg flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold" style={{ fontFamily: 'Playfair Display, serif', color: '#8B4513' }}>
              Book<span className="text-amber-500">Store</span>
            </span>
          </Link>

          {/* Desktop Search */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-8">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books, authors..."
                className="w-full pl-4 pr-10 py-2 rounded-full border border-amber-200 bg-amber-50/50 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent text-sm transition-all"
              />
              <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-600 hover:text-amber-800 transition-colors">
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/books" className="text-sm font-medium text-gray-700 hover:text-amber-700 transition-colors">Browse</Link>
            <Link to="/books?featured=true" className="text-sm font-medium text-gray-700 hover:text-amber-700 transition-colors">Featured</Link>

            {/* Cart */}
            <Link to="/cart" className="relative p-2 rounded-full hover:bg-amber-50 transition-colors">
              <ShoppingCart className="w-5 h-5 text-gray-700" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-600 text-white text-xs rounded-full flex items-center justify-center font-bold">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </Link>

            {/* User Menu */}
            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-amber-200 hover:bg-amber-50 transition-colors"
                >
                  <div className="w-7 h-7 bg-gradient-to-br from-amber-700 to-amber-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-gray-700 max-w-24 truncate">{user.name.split(' ')[0]}</span>
                  <ChevronDown className={`w-3 h-3 text-gray-500 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-2 animate-fade-in">
                    {!isAdmin && !isDeliveryBoy && (
                      <>
                        <Link to="/profile" className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-amber-50 hover:text-amber-700 transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <User className="w-4 h-4" /> My Profile
                        </Link>
                        <Link to="/orders" className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-amber-50 hover:text-amber-700 transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <Package className="w-4 h-4" /> My Orders
                        </Link>
                      </>
                    )}
                    {isAdmin && (
                      <>
                        <Link to="/admin" className="flex items-center gap-2 px-4 py-2 text-sm text-amber-700 hover:bg-amber-50 font-medium transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                        </Link>
                      </>
                    )}
                    {isSeller && (
                      <>
                        {!isAdmin && <div className="my-1 border-t border-gray-100" />}
                        <Link to="/seller" className="flex items-center gap-2 px-4 py-2 text-sm text-amber-700 hover:bg-amber-50 font-medium transition-colors" onClick={() => setUserMenuOpen(false)}>
                          <Store className="w-4 h-4" /> Seller Workspace
                        </Link>
                      </>
                    )}
                    {isDeliveryBoy && (
                      <Link to="/delivery" className="flex items-center gap-2 px-4 py-2 text-sm text-amber-700 hover:bg-amber-50 font-medium transition-colors" onClick={() => setUserMenuOpen(false)}>
                        <Truck className="w-4 h-4" /> Delivery Dashboard
                      </Link>
                    )}
                    {(!isAdmin || isSeller) && <div className="my-1 border-t border-gray-100" />}
                    <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full transition-colors">
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-amber-700 transition-colors">Login</Link>
                <Link to="/register" className="px-4 py-1.5 bg-gradient-to-r from-amber-700 to-amber-500 text-white text-sm font-medium rounded-full hover:from-amber-800 hover:to-amber-600 transition-all shadow-md hover:shadow-lg">
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile: cart + hamburger */}
          <div className="flex md:hidden items-center gap-3">
            <Link to="/cart" className="relative p-1.5">
              <ShoppingCart className="w-5 h-5 text-gray-700" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-600 text-white text-xs rounded-full flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
            <button onClick={() => setMobileOpenForLocation(mobileOpen ? null : location.key)} className="p-1.5 rounded-md text-gray-700">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden pb-4 border-t border-gray-100 animate-fade-in">
            <form onSubmit={handleSearch} className="pt-3 pb-2">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search books, authors..."
                  className="w-full pl-4 pr-10 py-2 rounded-full border border-amber-200 bg-amber-50/50 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
                <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-600">
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>
            <div className="flex flex-col gap-1">
              <Link to="/books" className="px-2 py-2 text-sm font-medium text-gray-700 hover:text-amber-700">Browse Books</Link>
              <Link to="/books?featured=true" className="px-2 py-2 text-sm font-medium text-gray-700 hover:text-amber-700">Featured</Link>
              {isAuthenticated ? (
                <>
                  {!isDeliveryBoy && <Link to="/profile" className="px-2 py-2 text-sm text-gray-700">My Profile</Link>}
                  {!isDeliveryBoy && <Link to="/orders" className="px-2 py-2 text-sm text-gray-700">My Orders</Link>}
                  {isAdmin && <Link to="/admin" className="px-2 py-2 text-sm text-amber-700 font-medium">Admin Dashboard</Link>}
                  {isSeller && <Link to="/seller" className="px-2 py-2 text-sm text-amber-700 font-medium">Seller Workspace</Link>}
                  {isDeliveryBoy && <Link to="/delivery" className="px-2 py-2 text-sm text-amber-700 font-medium">Delivery Dashboard</Link>}
                  <button onClick={handleLogout} className="px-2 py-2 text-sm text-red-600 text-left">Logout</button>
                </>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" className="flex-1 text-center py-2 border border-amber-300 rounded-full text-sm text-amber-700">Login</Link>
                  <Link to="/register" className="flex-1 text-center py-2 bg-amber-600 text-white rounded-full text-sm">Sign Up</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
