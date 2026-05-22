import React from 'react';

interface LoadingSkeletonProps {
  type?: 'card' | 'table' | 'metrics' | 'wizard';
  count?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ type = 'card', count = 3 }) => {
  const arr = Array.from({ length: count });

  if (type === 'metrics') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {arr.map((_, i) => (
          <div key={i} className="bg-white dark:bg-brandSurface-dark p-6 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm animate-pulse">
            <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-4"></div>
            <div className="h-8 w-16 bg-slate-350 bg-slate-200 dark:bg-slate-700 rounded mb-2"></div>
            <div className="h-3 w-32 bg-slate-150 bg-slate-200 dark:bg-slate-700 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className="bg-white dark:bg-brandSurface-dark rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm overflow-hidden animate-pulse">
        <div className="h-12 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-brandBorder-dark px-6 flex items-center">
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded"></div>
        </div>
        <div className="p-6 space-y-4">
          {arr.map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <div className="h-4 w-48 bg-slate-200 dark:bg-slate-700 rounded"></div>
              <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded"></div>
              <div className="h-4 w-12 bg-slate-200 dark:bg-slate-700 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'wizard') {
    return (
      <div className="max-w-3xl mx-auto bg-white dark:bg-brandSurface-dark p-8 rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm animate-pulse space-y-6">
        <div className="h-6 w-48 bg-slate-200 dark:bg-slate-700 rounded"></div>
        <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded"></div>
        <div className="space-y-3 pt-4">
          <div className="h-10 w-full bg-slate-100 dark:bg-slate-850 rounded bg-slate-200 dark:bg-slate-700"></div>
          <div className="h-10 w-full bg-slate-100 dark:bg-slate-850 rounded bg-slate-200 dark:bg-slate-700"></div>
          <div className="h-24 w-full bg-slate-100 dark:bg-slate-850 rounded bg-slate-200 dark:bg-slate-700"></div>
        </div>
      </div>
    );
  }

  // Card Skeleton
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {arr.map((_, i) => (
        <div key={i} className="bg-white dark:bg-brandSurface-dark rounded-2xl border border-slate-100 dark:border-brandBorder-dark shadow-sm overflow-hidden animate-pulse">
          <div className="h-48 bg-slate-200 dark:bg-slate-700 w-full"></div>
          <div className="p-6 space-y-3">
            <div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
            <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-700 rounded"></div>
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded"></div>
            <div className="h-4 w-2/3 bg-slate-200 dark:bg-slate-700 rounded"></div>
            <div className="h-10 w-full bg-slate-200 dark:bg-slate-700 rounded-xl pt-2"></div>
          </div>
        </div>
      ))}
    </div>
  );
};
