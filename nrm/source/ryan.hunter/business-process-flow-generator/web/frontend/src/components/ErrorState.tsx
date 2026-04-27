interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export default function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="card">
      <div className="space-y-6">
        <div className="text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-semibold text-brand-error mb-2">
            Processing Failed
          </h2>
          <p className="text-gray-600">
            We encountered an issue while processing your content.
          </p>
        </div>

        <div className="error-banner">
          <p className="font-medium mb-2">Error Details:</p>
          <p className="font-mono text-sm">{message}</p>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
          <p className="font-medium text-gray-900">Troubleshooting Tips:</p>
          <ul className="space-y-2 text-sm text-gray-700 list-disc list-inside">
            <li>Check that your file or text is in a supported format</li>
            <li>Ensure your input contains clear process descriptions with roles and actions</li>
            <li>Try with a different file or simpler text</li>
            <li>Check that the backend service is running on localhost:5000</li>
          </ul>
        </div>

        <button
          onClick={onRetry}
          className="btn-primary w-full text-lg py-3"
        >
          ← Try Again
        </button>
      </div>
    </div>
  );
}
