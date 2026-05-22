import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl shadow-sm max-w-lg mx-auto my-8">
      {/* Custom Vector Illustration */}
      <svg
        className="w-40 h-40 text-indigo-500/20 dark:text-indigo-400/10 mb-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1}
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
        <circle
          cx="12"
          cy="10"
          r="2"
          strokeWidth={1.5}
          className="text-indigo-600 dark:text-indigo-400 animate-pulse"
        />
      </svg>

      <h3 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white mb-2">
        {title}
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed mb-6">
        {description}
      </p>

      {action && <div className="flex justify-center">{action}</div>}
    </div>
  );
};
