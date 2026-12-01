import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import ConfirmDialogContext from './confirmDialogStore';

const VARIANTS = {
  confirm: { Icon: AlertTriangle, className: 'confirm' },
  warning: { Icon: AlertTriangle, className: 'warning' },
  error: { Icon: CircleAlert, className: 'error' },
  success: { Icon: CheckCircle2, className: 'success' },
  info: { Icon: Info, className: 'info' },
};

export function ConfirmDialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolveRef = useRef(null);

  const openDialog = useCallback((mode, message, options = {}) => new Promise((resolve) => {
    if (resolveRef.current) resolveRef.current(false);
    resolveRef.current = resolve;
    setDialog({
      mode,
      message,
      title: options.title || (mode === 'alert' ? 'Notice' : 'Please confirm'),
      confirmLabel: mode === 'alert' ? (options.buttonLabel || 'OK') : (options.confirmLabel || 'Continue'),
      cancelLabel: options.cancelLabel || 'Cancel',
      variant: options.variant || (options.danger ? 'error' : 'confirm'),
    });
  }), []);
  const confirm = useCallback((message, options) => openDialog('confirm', message, options), [openDialog]);
  const alert = useCallback((message, options) => openDialog('alert', message, options), [openDialog]);

  const close = useCallback((confirmed) => {
    resolveRef.current?.(confirmed);
    resolveRef.current = null;
    setDialog(null);
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dialog, close]);

  useEffect(() => {
    const showAlert = (event) => {
      const { message, title, variant } = event.detail;
      openDialog('alert', message, { title, variant });
    };
    window.addEventListener('bookstore:notification-alert', showAlert);
    return () => window.removeEventListener('bookstore:notification-alert', showAlert);
  }, [openDialog]);

  return (
    <ConfirmDialogContext.Provider value={{ confirm, alert }}>
      {children}
      {dialog && (
        <div
          className="confirm-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close(false);
          }}
        >
          <section
            className={`confirm-dialog confirm-dialog-${VARIANTS[dialog.variant]?.className || 'confirm'}`}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
          >
            <button type="button" className="confirm-dialog-close" aria-label="Close dialog" onClick={() => close(false)}>
              <X aria-hidden="true" />
            </button>
            <div className="confirm-dialog-icon">
              {(() => {
                const Icon = VARIANTS[dialog.variant]?.Icon || AlertTriangle;
                return <Icon aria-hidden="true" />;
              })()}
            </div>
            <h2 id="confirm-dialog-title">{dialog.title}</h2>
            <p id="confirm-dialog-message">{dialog.message}</p>
            <div className="confirm-dialog-actions">
              {dialog.mode === 'confirm' && (
                <button type="button" className="confirm-dialog-cancel" onClick={() => close(false)} autoFocus>
                  {dialog.cancelLabel}
                </button>
              )}
              <button
                type="button"
                className={`confirm-dialog-submit ${dialog.variant === 'error' ? 'is-danger' : dialog.variant === 'warning' ? 'is-warning' : dialog.variant === 'success' ? 'is-success' : ''}`}
                onClick={() => close(true)}
                autoFocus={dialog.mode === 'alert'}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </section>
        </div>
      )}
    </ConfirmDialogContext.Provider>
  );
}
