import { useRef, useState } from 'react';
import { uploadFile } from '../api';
import type { DiagramData } from '../App';

interface FileUploaderProps {
  onProcessStart: () => void;
  onProcessSuccess: (diagram: DiagramData) => void;
  onProcessError: (error: string) => void;
}

export default function FileUploader({
  onProcessStart,
  onProcessSuccess,
  onProcessError,
}: FileUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileSelect = (file: File) => {
    const validTypes = ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    if (!validTypes.includes(file.type)) {
      onProcessError('Invalid file type. Please upload a PDF, TXT, DOCX, or XLSX file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onProcessError('File is too large. Maximum size is 10 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setLoading(true);
    onProcessStart();

    try {
      const response = await uploadFile(selectedFile);
      if (response.success && response.diagramId) {
        onProcessSuccess({
          id: response.diagramId,
          svg: response.diagramSvg,
          vdx: response.diagramVdx,
          inputType: 'upload',
          inputPreview: selectedFile.name,
        });
      } else {
        onProcessError(response.error || 'Failed to generate diagram');
      }
    } catch (error) {
      onProcessError(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Upload Document</h2>
        <p className="text-gray-600">
          Supported formats: PDF, TXT, DOCX, XLSX (Max 10 MB)
        </p>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragOver
            ? 'border-brand-primary bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <div className="text-4xl mb-4">📥</div>
        <p className="text-lg font-medium mb-2">Drag and drop your file here</p>
        <p className="text-gray-600 mb-6">or</p>
        <button
          onClick={() => inputRef.current?.click()}
          className="btn-primary"
        >
          📂 Choose File
        </button>
        <input
          ref={inputRef}
          type="file"
          onChange={handleInputChange}
          className="hidden"
          accept=".pdf,.txt,.docx,.xlsx"
        />
      </div>

      {selectedFile && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">✓ {selectedFile.name}</p>
              <p className="text-sm text-gray-600">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
            <button
              onClick={() => setSelectedFile(null)}
              className="btn-secondary px-3 py-1 text-sm"
            >
              ✕ Remove
            </button>
          </div>
          <button
            onClick={handleUpload}
            disabled={loading}
            className="btn-primary w-full mt-4"
          >
            {loading ? '⏳ Processing...' : '► Generate Diagram'}
          </button>
        </div>
      )}
    </div>
  );
}
