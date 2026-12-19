import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function ToastContainer({ toasts }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type || 'info'}`}>
          {toast.type === 'success' && <CheckCircle2 size={17} />}
          {toast.type === 'error' && <AlertCircle size={17} />}
          {(!toast.type || toast.type === 'info') && <Info size={17} />}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
