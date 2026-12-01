import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { cartAPI } from '../api';
import { useAuth } from './AuthContext';
import { notify as toast } from '../components/common/notifications';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], totalPrice: 0 });
  const [loading, setLoading] = useState(false);
  const cartRequest = useRef(null);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], totalPrice: 0 });
      return;
    }
    if (cartRequest.current) return cartRequest.current;
    const request = (async () => {
      try {
        setLoading(true);
        const { data } = await cartAPI.get();
        setCart(data.cart);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load your cart');
      } finally {
        setLoading(false);
      }
    })();
    cartRequest.current = request;
    try {
      await request;
    } finally {
      if (cartRequest.current === request) cartRequest.current = null;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = useCallback(async (bookId, quantity = 1) => {
    try {
      const { data } = await cartAPI.add({ bookId, quantity });
      setCart(data.cart);
      toast.success('Added to cart!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  }, []);

  const updateQuantity = useCallback(async (itemId, quantity) => {
    try {
      const { data } = await cartAPI.update(itemId, { quantity });
      setCart(data.cart);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update quantity');
    }
  }, []);

  const removeFromCart = useCallback(async (itemId) => {
    try {
      const { data } = await cartAPI.remove(itemId);
      setCart(data.cart);
      toast.success('Removed from cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove item');
    }
  }, []);

  const clearCart = useCallback(async () => {
    try {
      await cartAPI.clear();
      setCart({ items: [], totalPrice: 0 });
    } catch (err) {
      console.error('Clear cart error:', err);
    }
  }, []);

  const cartCount = cart.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <CartContext.Provider value={{ cart, loading, addToCart, updateQuantity, removeFromCart, clearCart, cartCount, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
