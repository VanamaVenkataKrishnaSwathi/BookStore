import { AlertCircle, CheckCircle2, Info, LoaderCircle, X, XCircle } from 'lucide-react';

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertCircle,
  info: Info,
  loading: LoaderCircle,
};

export default function NotificationToast({ type, title, message, visible, onDismiss }) {
  const Icon = ICONS[type] || Info;

  return (
    <article className={`notification-toast notification-toast-${type} ${visible ? 'is-visible' : 'is-leaving'}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="notification-toast-icon">
        <Icon className={type === 'loading' ? 'notification-spinner' : ''} aria-hidden="true" />
      </span>
      <span className="notification-toast-copy">
        <strong>{title}</strong>
        <span>{message}</span>
      </span>
      <button type="button" className="notification-toast-close" aria-label="Dismiss notification" onClick={onDismiss}>
        <X aria-hidden="true" />
      </button>
    </article>
  );
}
