export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-spin rounded-full border-2 border-gray-200 border-t-blue-600 ${className}`} />
  );
}

export function LoadingOverlay({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
      <Spinner className="h-6 w-6" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-start gap-3">
      <div className="text-red-500 mt-0.5">⚠</div>
      <div className="flex-1">
        <p className="text-sm text-red-700 font-medium">Error loading data</p>
        <p className="text-xs text-red-500 mt-0.5">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="text-xs text-red-600 underline hover:no-underline"
        >
          Retry
        </button>
      )}
    </div>
  );
}
