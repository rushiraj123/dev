import { AlertIcon } from './icons';

export function ErrorAlert({ message, className = '' }: { message: string; className?: string }) {
  return (
    <div role="alert" className={`flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-100 ${className}`}>
      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
