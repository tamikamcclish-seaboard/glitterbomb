export default function ProcessingState({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="card text-center space-y-6">
      <div className="text-5xl animate-spin">⏳</div>
      <div>
        <h2 className="text-2xl font-semibold mb-2">Analyzing Your Content...</h2>
        <p className="text-gray-600">
          We're extracting process entities and generating your diagram.
        </p>
      </div>
      <div className="w-full max-w-md mx-auto">
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-brand-primary animate-pulse" />
        </div>
        <p className="text-sm text-gray-600 mt-3">Estimated time: 10-20 seconds</p>
      </div>
      <div className="space-y-2 text-left text-sm text-gray-700 max-w-md mx-auto">
        <p>✓ Content loaded</p>
        <p>⏳ Identifying actors and roles...</p>
        <p>•••  Parsing workflow steps...</p>
        <p>•••  Detecting decision points...</p>
      </div>
      <button
        onClick={onCancel}
        className="btn-secondary"
      >
        ✕ Cancel
      </button>
    </div>
  );
}
