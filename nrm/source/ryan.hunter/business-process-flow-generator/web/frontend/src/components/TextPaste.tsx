import { useState } from 'react';
import { pasteText } from '../api';
import type { DiagramData } from '../App';

interface TextPasteProps {
  onProcessStart: () => void;
  onProcessSuccess: (diagram: DiagramData) => void;
  onProcessError: (error: string) => void;
}

const MAX_CHARS = 5000;

export default function TextPaste({
  onProcessStart,
  onProcessSuccess,
  onProcessError,
}: TextPasteProps) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleProcess = async () => {
    if (!text.trim()) {
      onProcessError('Please paste some text before generating a diagram.');
      return;
    }

    setLoading(true);
    onProcessStart();

    try {
      const response = await pasteText(text);
      if (response.success && response.diagramId) {
        onProcessSuccess({
          id: response.diagramId,
          svg: response.diagramSvg,
          vdx: response.diagramVdx,
          inputType: 'paste',
          inputPreview: text.substring(0, 100),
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

  const charCount = text.length;
  const percentage = (charCount / MAX_CHARS) * 100;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Paste Text</h2>
        <p className="text-gray-600">
          Copy-paste meeting notes, requirements, or process descriptions. Maximum 5,000 characters.
        </p>
      </div>

      <div>
        <label className="form-label">Paste your text below:</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.substring(0, MAX_CHARS))}
          placeholder="Describe your process workflow here..."
          className="input-field h-48 resize-none font-mono"
        />
        <div className="mt-2 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            {charCount} / {MAX_CHARS} characters
          </p>
          <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-primary transition-all duration-200"
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        <p className="font-medium mb-2">💡 Tips for best results:</p>
        <ul className="space-y-1 list-disc list-inside">
          <li>Include role names (HR, Manager, Finance)</li>
          <li>Mention action verbs (approve, reject, review, forward)</li>
          <li>Describe decision points ("if approved, then...")</li>
          <li>Use clear, step-by-step language</li>
        </ul>
      </div>

      <div className="flex gap-4">
        <button
          onClick={() => setText('')}
          className="btn-secondary flex-1"
        >
          🗑️ Clear
        </button>
        <button
          onClick={handleProcess}
          disabled={loading || !text.trim()}
          className="btn-primary flex-1"
        >
          {loading ? '⏳ Processing...' : '► Generate Diagram'}
        </button>
      </div>
    </div>
  );
}
