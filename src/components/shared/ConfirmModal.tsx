import React from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning'
}) => {
  if (!isOpen) return null;

  const buttonColors = {
    danger: 'bg-red-650 bg-red-600 hover:bg-red-500 hover:shadow-red-200 dark:shadow-none focus:ring-red-200 text-white',
    warning: 'bg-amber-600 hover:bg-amber-500 hover:shadow-amber-250 dark:shadow-none focus:ring-amber-200 text-white',
    info: 'bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-250 dark:shadow-none focus:ring-indigo-200 text-white'
  };

  const iconColors = {
    danger: 'bg-red-50 text-red-550 dark:bg-red-950/20 text-red-500',
    warning: 'bg-amber-50 text-amber-550 dark:bg-amber-950/20 text-amber-500',
    info: 'bg-indigo-50 text-indigo-550 dark:bg-indigo-950/20 text-indigo-500'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />
      
      {/* Modal Card */}
      <div 
        className="relative bg-white dark:bg-brandSurface-dark rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 dark:border-brandBorder-dark z-10 animate-page-enter"
        style={{ animationDuration: '150ms' }}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${iconColors[type]}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-grow">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">
              {title}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-350 font-semibold rounded-xl text-sm transition-colors active:scale-[0.98]"
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-5 py-2 font-semibold rounded-xl text-sm transition-all focus:outline-none focus:ring-4 active:scale-[0.98] ${buttonColors[type]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
