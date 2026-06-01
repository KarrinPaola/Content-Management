import React from 'react';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function Modal({ isOpen, onClose, title, children, footer, className = '' }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm transition-opacity">
      <div 
        className={`bg-canvas w-full max-w-lg border border-divider-soft rounded-lg overflow-hidden flex flex-col max-h-[90vh] shadow-2xl transition-transform transform scale-100 ${className}`}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-divider-soft">
          <h3 className="text-lg font-semibold text-ink font-apple-display">
            {title}
          </h3>
          <button 
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-surface-pearl border border-divider-soft text-ink-muted-80 hover:bg-divider-soft transition-colors outline-none focus:ring-2 focus:ring-primary/30"
            aria-label="Close modal"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-5 overflow-y-auto flex-1 font-apple-text text-sm text-ink leading-relaxed">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-divider-soft bg-surface-pearl flex justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
