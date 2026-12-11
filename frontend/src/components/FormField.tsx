import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

/** A labelled input with an inline error message wired up for screen readers. */
export function FormField({ label, error, hint, id, className = '', ...inputProps }: FormFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      <input
        id={inputId}
        className="field-input"
        aria-invalid={!!error}
        aria-describedby={error || hint ? messageId : undefined}
        {...inputProps}
      />
      {(error || hint) && (
        <p id={messageId} className={`mt-1.5 text-xs ${error ? 'text-rose-600' : 'text-slate-500'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
