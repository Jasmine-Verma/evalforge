'use client';

import { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  loading?: boolean;
}

const VARIANTS = {
  primary: 'bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50 shadow-sm',
  secondary: 'border hover:opacity-80 disabled:opacity-40',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:opacity-50',
  ghost: 'hover:opacity-80 disabled:opacity-40',
};

const SIZES = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm' };

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  children,
  disabled,
  className = '',
  style,
  ...props
}: ButtonProps) {
  const secondaryStyle = variant === 'secondary'
    ? { background: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--text-primary)' }
    : variant === 'ghost'
    ? { color: 'var(--text-secondary)', background: 'transparent' }
    : {};

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center gap-2 font-medium rounded-lg transition-all cursor-pointer ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      style={{ ...secondaryStyle, ...style }}
      {...props}
    >
      {loading && (
        <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {children}
    </button>
  );
}
