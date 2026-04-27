import { useState } from 'react';
import FileUploader from './FileUploader';
import TextPaste from './TextPaste';
import ChatInput from './ChatInput';
import type { DiagramData } from '../App';

interface DashboardProps {
  onProcessStart: () => void;
  onProcessSuccess: (diagram: DiagramData) => void;
  onProcessError: (error: string) => void;
}

export default function Dashboard({
  onProcessStart,
  onProcessSuccess,
  onProcessError,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'chat'>('upload');

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex gap-4 border-b border-gray-200">
        {(['upload', 'paste', 'chat'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-brand-primary text-brand-primary'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab === 'upload' && '📄 Upload Document'}
            {tab === 'paste' && '📋 Paste Text'}
            {tab === 'chat' && '💬 Chat Description'}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="card min-h-96">
        {activeTab === 'upload' && (
          <FileUploader
            onProcessStart={onProcessStart}
            onProcessSuccess={onProcessSuccess}
            onProcessError={onProcessError}
          />
        )}
        {activeTab === 'paste' && (
          <TextPaste
            onProcessStart={onProcessStart}
            onProcessSuccess={onProcessSuccess}
            onProcessError={onProcessError}
          />
        )}
        {activeTab === 'chat' && (
          <ChatInput
            onProcessStart={onProcessStart}
            onProcessSuccess={onProcessSuccess}
            onProcessError={onProcessError}
          />
        )}
      </div>
    </div>
  );
}
