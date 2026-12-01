import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/common/Loader';

export function ShopperRoute({ children }) {
  const { isAuthenticated, isAdmin, isDeliveryBoy, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  if (isDeliveryBoy) return <Navigate to="/delivery" replace />;
  return children;
}

export function StorefrontRoute({ children }) {
  const { isAdmin, isDeliveryBoy, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  if (isDeliveryBoy) return <Navigate to="/delivery" replace />;
  return children;
}

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

export function SellerRoute({ children }) {
  const { isAuthenticated, isSeller, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!isSeller) return <Navigate to="/" replace />;
  return children;
}

export function DeliveryBoyRoute({ children }) {
  const { isAuthenticated, isDeliveryBoy, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!isDeliveryBoy) return <Navigate to="/" replace />;
  return children;
}

export function GuestRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (isAuthenticated) {
    const home = {
      admin: '/admin',
      seller: '/seller',
      delivery_boy: '/delivery',
    }[user.role] || '/';
    return <Navigate to={home} replace />;
  }
  return children;
}
