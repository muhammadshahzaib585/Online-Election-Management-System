import React from 'react';
import { useToastStore, type Toast } from '../../stores/toastStore';
import { X, CheckCircle, AlertTriangle, Info, XCircle } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
};

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onDismiss }) => {
  const iconMap = {
    success: <CheckCircle className="w-5 h-5 text-emerald-500" />,
    error: <XCircle className="w-5 h-5 text-red-500" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-500" />,
    info: <Info className="w-5 h-5 text-cyan-500" />,
  };

  const borderMap = {
    success: 'border-emerald-100 dark:border-emerald-900/30',
    error: 'border-red-100 dark:border-red-900/30',
    warning: 'border-amber-100 dark:border-amber-900/30',
    info: 'border-cyan-100 dark:border-cyan-900/30',
  };

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 p-4 bg-white dark:bg-slate-800 border ${borderMap[toast.type]} rounded-xl shadow-lg animate-page-enter`}
      style={{ animationDuration: '200ms', animationFillMode: 'forwards' }}
    >
      <div className="flex-shrink-0 mt-0.5">{iconMap[toast.type]}</div>
      <div className="flex-grow">
        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {toast.title}
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="flex-shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
