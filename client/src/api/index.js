import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('bookstore_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth endpoints
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
};

// Books endpoints
export const booksAPI = {
  getAll: (params, config) => API.get('/books', { ...config, params }),
  getFeatured: () => API.get('/books/featured'),
  getById: (id) => API.get(`/books/${id}`),
  create: (data) => API.post('/books', data),
  update: (id, data) => API.put(`/books/${id}`, data),
  delete: (id) => API.delete(`/books/${id}`),
  uploadCover: (file) => {
    const formData = new FormData();
    formData.append('cover', file);
    return API.post('/books/images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Categories endpoints
export const categoriesAPI = {
  getAll: () => API.get('/categories'),
  getById: (id) => API.get(`/categories/${id}`),
  create: (data) => API.post('/categories', data),
  update: (id, data) => API.put(`/categories/${id}`, data),
  delete: (id) => API.delete(`/categories/${id}`),
};

// Cart endpoints
export const cartAPI = {
  get: () => API.get('/cart'),
  add: (data) => API.post('/cart', data),
  update: (itemId, data) => API.put(`/cart/${itemId}`, data),
  remove: (itemId) => API.delete(`/cart/${itemId}`),
  clear: () => API.delete('/cart'),
};

// Orders endpoints
export const ordersAPI = {
  create: (data) => API.post('/orders', data),
  completeDemoPayment: (id) => API.put(`/orders/${id}/pay`),
  getMyOrders: (params) => API.get('/orders', { params }),
  getById: (id) => API.get(`/orders/${id}`),
  cancel: (id) => API.put(`/orders/${id}/cancel`),
};

// Reviews endpoints
export const reviewsAPI = {
  getByBook: (bookId, params) => API.get(`/reviews/book/${bookId}`, { params }),
  create: (data) => API.post('/reviews', data),
  delete: (id) => API.delete(`/reviews/${id}`),
};

// User endpoints
export const usersAPI = {
  getProfile: () => API.get('/users/profile'),
  updateProfile: (data) => API.put('/users/profile', data),
  updatePassword: (data) => API.put('/users/password', data),
};

// Admin endpoints
export const adminAPI = {
  getStats: () => API.get('/admin/stats'),
  getBooks: (params) => API.get('/admin/books', { params }),
  updateBookWorkflow: (id, data) => API.put(`/admin/books/${id}/workflow`, data),
  getDeliveryPersonnel: (params) => API.get('/admin/delivery-personnel', { params }),
  getAvailableDeliveryPersonnel: () => API.get('/admin/delivery-personnel/available'),
  createDeliveryPerson: (data) => API.post('/admin/delivery-personnel', data),
  getDeliveryPerson: (id) => API.get(`/admin/delivery-personnel/${id}`),
  updateDeliveryPerson: (id, data) => API.put(`/admin/delivery-personnel/${id}`, data),
  removeDeliveryPerson: (id) => API.delete(`/admin/delivery-personnel/${id}`),
  getUsers: (params) => API.get('/admin/users', { params }),
  updateUser: (id, data) => API.put(`/admin/users/${id}`, data),
  removeUser: (id) => API.delete(`/admin/users/${id}`),
  getOrders: (params) => API.get('/admin/orders', { params }),
  updateOrder: (id, data) => API.put(`/admin/orders/${id}`, data),
};

export const sellerAPI = {
  getStats: () => API.get('/seller/stats'),
  getBooks: (params) => API.get('/seller/books', { params }),
  getOrders: (params) => API.get('/seller/orders', { params }),
};

export const deliveryAPI = {
  getOrders: (params) => API.get('/delivery/orders', { params }),
  updateStatus: (id, deliveryStatus, note = '') => API.put(`/delivery/orders/${id}/status`, { deliveryStatus, note }),
};

export default API;
