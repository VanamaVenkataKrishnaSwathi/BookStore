import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ConfirmDialogProvider } from './components/common/ConfirmDialogContext';
import AppErrorBoundary from './components/common/AppErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ShopperRoute, StorefrontRoute, AdminRoute, SellerRoute, DeliveryBoyRoute, GuestRoute } from './routes/ProtectedRoute';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';

// Pages
import Home from './pages/Home';
import Books from './pages/Books';
import BookDetail from './pages/BookDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Payment from './pages/Payment';
import OrderConfirmation from './pages/OrderConfirmation';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

// Admin pages
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';
import ManageBooks from './pages/admin/ManageBooks';
import ManageUsers from './pages/admin/ManageUsers';
import ManageOrders from './pages/admin/ManageOrders';
import ManageDeliveryPersonnel from './pages/admin/ManageDeliveryPersonnel';
import ManageCategories from './pages/admin/ManageCategories';
import SellerLayout from './pages/seller/SellerLayout';
import SellerDashboard from './pages/seller/Dashboard';
import SellerBooks from './pages/seller/ManageBooks';
import SellerOrders from './pages/seller/Orders';
import DeliveryDashboard from './pages/delivery/Dashboard';
import { useAuth } from './context/AuthContext';

function AppShell() {
  const location = useLocation();
  const { isAdmin, isDeliveryBoy } = useAuth();
  const isAdminPage = location.pathname.startsWith('/admin');
  const isDeliveryPage = location.pathname.startsWith('/delivery');
  const hideStoreChrome = isAdmin || isAdminPage || isDeliveryBoy || isDeliveryPage;

  return (
    <div className="min-h-screen flex flex-col">
      {!hideStoreChrome && <Navbar />}
      <main className={`flex-1 ${hideStoreChrome ? '' : 'pt-16'}`}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<StorefrontRoute><Home /></StorefrontRoute>} />
          <Route path="/books" element={<StorefrontRoute><Books /></StorefrontRoute>} />
          <Route path="/books/:id" element={<StorefrontRoute><BookDetail /></StorefrontRoute>} />
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

          {/* Protected routes */}
          <Route path="/cart" element={<ShopperRoute><Cart /></ShopperRoute>} />
          <Route path="/checkout" element={<ShopperRoute><Checkout /></ShopperRoute>} />
          <Route path="/payment/:id" element={<ShopperRoute><Payment /></ShopperRoute>} />
          <Route path="/order-confirmation/:id" element={<ShopperRoute><OrderConfirmation /></ShopperRoute>} />
          <Route path="/orders" element={<ShopperRoute><Orders /></ShopperRoute>} />
          <Route path="/orders/:id" element={<ShopperRoute><OrderDetail /></ShopperRoute>} />
          <Route path="/profile" element={<ShopperRoute><Profile /></ShopperRoute>} />
          <Route path="/delivery" element={<DeliveryBoyRoute><DeliveryDashboard /></DeliveryBoyRoute>} />

          {/* Admin routes */}
          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="books" element={<ManageBooks />} />
            <Route path="users" element={<ManageUsers />} />
            <Route path="orders" element={<ManageOrders />} />
            <Route path="delivery-personnel" element={<ManageDeliveryPersonnel />} />
            <Route path="categories" element={<ManageCategories />} />
          </Route>

          <Route path="/seller" element={<SellerRoute><SellerLayout /></SellerRoute>}>
            <Route index element={<SellerDashboard />} />
            <Route path="books" element={<SellerBooks />} />
            <Route path="orders" element={<SellerOrders />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!hideStoreChrome && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <CartProvider>
          <ConfirmDialogProvider>
            <Toaster
              position="bottom-left"
              gutter={12}
              containerStyle={{ zIndex: 11000, left: 24, bottom: 24 }}
            />
            <AppErrorBoundary>
              <AppShell />
            </AppErrorBoundary>
          </ConfirmDialogProvider>
        </CartProvider>
      </AuthProvider>
    </Router>
  );
}
