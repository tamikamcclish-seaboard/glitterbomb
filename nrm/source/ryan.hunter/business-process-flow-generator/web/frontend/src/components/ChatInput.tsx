import { useState } from 'react';
import { chatDescription } from '../api';
import type { DiagramData } from '../App';

interface ChatInputProps {
  onProcessStart: () => void;
  onProcessSuccess: (diagram: DiagramData) => void;
  onProcessError: (error: string) => void;
}

const MAX_CHARS = 1000;

export default function ChatInput({
  onProcessStart,
  onProcessSuccess,
  onProcessError,
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!message.trim()) {
      onProcessError('Please describe your process before sending.');
      return;
    }

    setLoading(true);
    onProcessStart();

    try {
      const response = await chatDescription(message);
      if (response.success && response.diagramId) {
        onProcessSuccess({
          id: response.diagramId,
          svg: response.diagramSvg,
          vdx: response.diagramVdx,
          inputType: 'chat',
          inputPreview: message.substring(0, 100),
        });
        setMessage('');
      } else {
        onProcessError(response.error || 'Failed to generate diagram');
      }
    } catch (error) {
      onProcessError(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && e.ctrlKey && !loading) {
      handleSend();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Describe Your Process</h2>
        <p className="text-gray-600">
          Tell us about your workflow in natural language. We'll automatically extract the process and generate a diagram.
        </p>
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
        <p className="font-medium text-gray-900">How it works:</p>
        <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
          <li>Describe your workflow using natural language</li>
          <li>Include role names and action verbs</li>
          <li>Mention decision points or branches</li>
          <li>We'll generate a diagram instantly</li>
        </ol>
        <div className="mt-4 pt-4 border-t border-gray-300">
          <p className="text-sm font-medium text-gray-900 mb-2">Example:</p>
          <p className="text-sm text-gray-700 italic">
            "A vendor sends a purchase request to our Procurement team. They check budget availability. If approved, Finance processes the PO. If rejected, Vendor is notified."
          </p>
        </div>
      </div>

      <div>
        <label className="form-label">Your process description:</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.substring(0, MAX_CHARS))}
          onKeyDown={handleKeyDown}
          placeholder="Describe your workflow here... (Ctrl+Enter to send)"
          className="input-field h-32 resize-none font-mono"
        />
        <div className="mt-2 text-right text-sm text-gray-600">
          {message.length} / {MAX_CHARS} characters
        </div>
      </div>

      <button
        onClick={handleSend}
        disabled={loading || !message.trim()}
        className="btn-primary w-full"
      >
        {loading ? '⏳ Processing...' : '► Send & Generate Diagram'}
      </button>
    </div>
  );
}
