import { useState } from 'react';
import { exportDiagram } from '../api';
import ExportDialog from './ExportDialog';
import type { DiagramData } from '../App';

interface DiagramPreviewProps {
  diagram: DiagramData;
  onBack: () => void;
  onError: (error: string) => void;
}

export default function DiagramPreview({
  diagram,
  onBack,
  onError,
}: DiagramPreviewProps) {
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await exportDiagram(diagram.id);
      if (response.success && response.vdxFile) {
        // Create download link
        const url = URL.createObjectURL(response.vdxFile);
        const link = document.createElement('a');
        link.href = url;
        link.download = `diagram-${diagram.id}.vdx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setShowExportDialog(false);
        setTimeout(onBack, 1500);
      } else {
        onError(response.error || 'Export failed');
      }
    } catch (error) {
      onError(`Export error: ${error instanceof Error ? error.message : 'Unknown'}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold">✅ Diagram Generated</h2>
          <button
            onClick={onBack}
            className="btn-secondary px-3 py-1 text-sm"
          >
            ← Back
          </button>
        </div>
        <p className="text-gray-600 mb-6">
          Your process flow diagram has been successfully generated. You can preview it below and export to Visio format.
        </p>

        {/* Input Preview */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-xs text-gray-600 uppercase font-semibold mb-2">
            {diagram.inputType === 'upload' && '📄 Uploaded File'}
            {diagram.inputType === 'paste' && '📋 Pasted Text'}
            {diagram.inputType === 'chat' && '💬 Chat Description'}
          </p>
          <p className="text-gray-900 line-clamp-2">{diagram.inputPreview}</p>
        </div>

        {/* Diagram Preview (SVG) */}
        <div className="border border-gray-300 rounded-lg p-6 bg-white mb-6 max-h-96 overflow-auto">
          <div
            dangerouslySetInnerHTML={{ __html: diagram.svg }}
            className="w-full h-full"
          />
        </div>

        {/* Export Button */}
        <button
          onClick={() => setShowExportDialog(true)}
          className="btn-success w-full text-lg py-3"
        >
          📥 Export to Visio (.vdx)
        </button>
      </div>

      {showExportDialog && (
        <ExportDialog
          onConfirm={handleExport}
          onCancel={() => setShowExportDialog(false)}
          isLoading={exporting}
        />
      )}
    </div>
  );
}
