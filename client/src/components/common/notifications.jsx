import { toast } from 'react-hot-toast';
import NotificationToast from './NotificationToast';

const activeNotifications = new Map();
const activeAlerts = new Set();
const DEFAULT_DURATION = 4200;

const showAlert = (variant, message, options = {}) => {
  const text = String(message);
  const dedupeKey = `${variant}:${options.title || ''}:${text}`;
  if (activeAlerts.has(dedupeKey)) return;
  activeAlerts.add(dedupeKey);
  window.dispatchEvent(new CustomEvent('bookstore:notification-alert', {
    detail: {
      message: text,
      title: options.title || (variant === 'error' ? 'Something went wrong' : 'Please note'),
      variant,
    },
  }));
  window.setTimeout(() => activeAlerts.delete(dedupeKey), 4500);
};

const dismiss = (id) => {
  toast.dismiss(id);
  for (const [key, activeId] of activeNotifications) {
    if (activeId === id) activeNotifications.delete(key);
  }
};

const getTitle = (type, message) => {
  if (type === 'success' && /welcome/i.test(message)) return 'Welcome';
  if (type === 'success' && /cart/i.test(message)) return 'Cart updated';
  if (type === 'success' && /order/i.test(message)) return 'Order update';
  if (type === 'error') return 'Something went wrong';
  if (type === 'warning') return 'Please note';
  if (type === 'loading') return 'Working';
  return type === 'success' ? 'Success' : 'Information';
};

const show = (type, message, options = {}) => {
  const text = String(message);
  const title = options.title || getTitle(type, text);
  const dedupeKey = `${type}:${title}:${text}`;
  if (activeNotifications.has(dedupeKey)) return activeNotifications.get(dedupeKey);

  const id = `bookstore-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const duration = options.duration ?? DEFAULT_DURATION;
  activeNotifications.set(dedupeKey, id);

  toast.custom(
    (item) => (
      <NotificationToast
        id={item.id}
        type={type}
        title={title}
        message={text}
        visible={item.visible}
        onDismiss={() => dismiss(item.id)}
      />
    ),
    { id, duration }
  );
  if (Number.isFinite(duration)) {
    window.setTimeout(() => activeNotifications.delete(dedupeKey), duration + 500);
  }
  return id;
};

export const notify = {
  success: (message, options) => show('success', message, options),
  error: (message, options) => showAlert('error', message, options),
  warning: (message, options) => showAlert('warning', message, options),
  info: (message, options) => show('info', message, options),
  loading: (message, options) => show('loading', message, { duration: Infinity, ...options }),
  dismiss,
};
