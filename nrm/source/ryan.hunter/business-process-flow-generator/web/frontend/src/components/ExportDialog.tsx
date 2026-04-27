interface ExportDialogProps {
  onConfirm: () => void;
  onCancel: () => void;
  isLoading: boolean;
}

export default function ExportDialog({
  onConfirm,
  onCancel,
  isLoading,
}: ExportDialogProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="card max-w-md">
        <h3 className="text-xl font-semibold mb-4">Export Diagram</h3>
        <p className="text-gray-600 mb-6">
          Your diagram will be exported as a Visio-compatible .vdx file. You can open and edit it in Microsoft Visio or other compatible software.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm text-blue-800">
          <p className="font-medium mb-2">💡 What is .vdx?</p>
          <p>Visio XML format — fully editable in Microsoft Visio, freely available for sharing and collaboration.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="btn-success flex-1"
          >
            {isLoading ? '⏳ Exporting...' : '✓ Export'}
          </button>
        </div>
      </div>
    </div>
  );
}
