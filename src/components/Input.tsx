import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`w-full bg-canvas text-ink border border-hairline rounded-pill px-5 py-2.5 text-sm font-apple-text outline-none transition-all placeholder:text-ink-muted-48 focus:border-primary focus:ring-1 focus:ring-primary ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''} ${className}`}
          {...props}
        />
        {error && <span className="text-xs text-red-500 px-2 mt-0.5">{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          className={`w-full bg-canvas text-ink border border-hairline rounded-lg px-4 py-3 text-sm font-apple-text outline-none transition-all placeholder:text-ink-muted-48 focus:border-primary focus:ring-1 focus:ring-primary min-h-[100px] resize-y ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''} ${className}`}
          {...props}
        />
        {error && <span className="text-xs text-red-500 px-2 mt-0.5">{error}</span>}
      </div>
    );
  }
);

TextArea.displayName = 'TextArea';

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, options, error, className = '', ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
            {label}
          </label>
        )}
        <div className="relative w-full">
          <select
            ref={ref}
            className={`w-full bg-canvas text-ink border border-hairline rounded-pill px-5 py-2.5 pr-10 text-sm font-apple-text outline-none appearance-none cursor-pointer transition-all focus:border-primary focus:ring-1 focus:ring-primary ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''} ${className}`}
            {...props}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-ink-muted-48">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 9l-7 7-7-7"
              ></path>
            </svg>
          </div>
        </div>
        {error && <span className="text-xs text-red-500 px-2 mt-0.5">{error}</span>}
      </div>
    );
  }
);

Select.displayName = 'Select';
