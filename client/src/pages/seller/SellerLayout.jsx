import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, LayoutDashboard, Menu, Package, Store, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/seller', icon: LayoutDashboard, label: 'Overview', end: true },
  { to: '/seller/books', icon: BookOpen, label: 'My inventory' },
  { to: '/seller/orders', icon: Package, label: 'Sales & orders' },
];

export default function SellerLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="seller-shell flex min-h-screen">
      <aside className={`seller-sidebar fixed inset-y-0 left-0 z-40 flex w-64 flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:static lg:translate-x-0`}>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-2 text-lg font-bold text-white">
            <Store className="h-5 w-5 text-amber-300" />
            Book<span className="text-amber-300">Store</span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-100">Seller</span>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close menu" className="text-white/70 hover:text-white lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-white/10 px-6 py-5">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/45">Your workspace</p>
          <p className="mt-2 truncate text-sm font-semibold text-white">{user?.name}</p>
          <p className="truncate text-xs text-white/55">{user?.email}</p>
        </div>

        <nav className="flex-1 space-y-1 px-4 py-6">
          {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${isActive ? 'bg-amber-400 text-stone-950 shadow-lg shadow-amber-950/15' : 'text-white/65 hover:bg-white/10 hover:text-white'}`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="mx-4 mb-5 flex items-center gap-2 rounded-xl px-4 py-3 text-left text-sm text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to bookstore
        </button>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-stone-950/50 lg:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="seller-mobile-header flex h-14 items-center gap-3 px-4 lg:hidden">
          <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-stone-700 hover:bg-stone-100">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold text-stone-900">Seller workspace</span>
        </header>
        <main className="seller-content flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
