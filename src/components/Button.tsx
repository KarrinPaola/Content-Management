import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'dark' | 'pearl' | 'danger';
  children: React.ReactNode;
}

export function Button({ variant = 'primary', children, className = '', ...props }: ButtonProps) {
  const baseStyle = "active-scale transition-all inline-flex items-center justify-center font-apple-text outline-none select-none";
  
  let variantStyle = "";
  switch (variant) {
    case 'primary':
      variantStyle = "bg-primary text-white rounded-pill px-6 py-2.5 text-sm font-medium hover:bg-primary-focus focus:ring-2 focus:ring-primary-focus/30";
      break;
    case 'secondary':
      variantStyle = "bg-transparent text-primary border border-primary rounded-pill px-6 py-2.5 text-sm font-medium hover:bg-primary/5 focus:ring-2 focus:ring-primary/20";
      break;
    case 'dark':
      variantStyle = "bg-ink text-white rounded-sm px-4 py-2 text-xs hover:bg-ink-muted-80 focus:ring-2 focus:ring-ink-muted-48/30";
      break;
    case 'pearl':
      variantStyle = "bg-surface-pearl text-ink-muted-80 border border-divider-soft rounded-md px-3.5 py-1.5 text-xs hover:bg-divider-soft focus:ring-2 focus:ring-divider-soft/50";
      break;
    case 'danger':
      variantStyle = "bg-red-600 text-white rounded-pill px-6 py-2.5 text-sm font-medium hover:bg-red-700 focus:ring-2 focus:ring-red-500/30";
      break;
  }

  return (
    <button className={`${baseStyle} ${variantStyle} ${className}`} {...props}>
      {children}
    </button>
  );
}
