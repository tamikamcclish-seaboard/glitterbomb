interface Props { type: 'success' | 'error'; message: string; }
export function ValidationStatusBadge({ type, message }: Props) {
  const isError = type === 'error';
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${isError ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
      <span className="material-icons text-sm">{isError ? 'error' : 'check_circle'}</span>
      {message}
    </div>
  );
}
