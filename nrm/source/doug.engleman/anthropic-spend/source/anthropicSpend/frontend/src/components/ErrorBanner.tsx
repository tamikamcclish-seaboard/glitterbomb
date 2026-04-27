interface Props { message: string; onDismiss: () => void; }
export function ErrorBanner({ message, onDismiss }: Props) {
  return (
    <div className="bg-red-50 border-b border-red-200 px-6 py-2 flex items-center gap-2">
      <span className="material-icons text-red-600 text-sm">error</span>
      <span className="text-sm text-red-700 flex-1">{message}</span>
      <button onClick={onDismiss} className="text-red-400 hover:text-red-600">
        <span className="material-icons text-sm">close</span>
      </button>
    </div>
  );
}
