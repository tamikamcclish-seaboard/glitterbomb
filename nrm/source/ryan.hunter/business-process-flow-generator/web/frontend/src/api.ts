// API wrapper for frontend calls to backend
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface UploadResponse {
  success: boolean;
  diagramId: string;
  diagramSvg: string;
  diagramVdx?: string;
  error?: string;
}

export interface ChatResponse {
  success: boolean;
  diagramId: string;
  diagramSvg: string;
  diagramVdx?: string;
  error?: string;
}

export interface ExportResponse {
  success: boolean;
  vdxFile?: Blob;
  error?: string;
}

export interface DiagramListResponse {
  success: boolean;
  diagrams: Array<{
    id: string;
    inputType: 'upload' | 'paste' | 'chat';
    inputPreview: string;
    createdAt: string;
    diagramSvg: string;
  }>;
  error?: string;
}

// Upload file
export async function uploadFile(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_URL}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    return {
      success: false,
      diagramId: '',
      diagramSvg: '',
      error: error.error || 'Upload failed. Please try again.',
    };
  }

  return response.json();
}

// Paste text
export async function pasteText(text: string): Promise<UploadResponse> {
  const response = await fetch(`${API_URL}/paste`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const error = await response.json();
    return {
      success: false,
      diagramId: '',
      diagramSvg: '',
      error: error.error || 'Processing failed. Please try again.',
    };
  }

  return response.json();
}

// Chat description
export async function chatDescription(description: string): Promise<ChatResponse> {
  const response = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  });

  if (!response.ok) {
    const error = await response.json();
    return {
      success: false,
      diagramId: '',
      diagramSvg: '',
      error: error.error || 'Chat processing failed. Please try again.',
    };
  }

  return response.json();
}

// List recent diagrams
export async function listDiagrams(): Promise<DiagramListResponse> {
  const response = await fetch(`${API_URL}/diagrams`, {
    method: 'GET',
  });

  if (!response.ok) {
    return {
      success: false,
      diagrams: [],
      error: 'Failed to load diagrams.',
    };
  }

  return response.json();
}

// Export diagram to Visio
export async function exportDiagram(diagramId: string): Promise<ExportResponse> {
  const response = await fetch(`${API_URL}/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ diagramId }),
  });

  if (!response.ok) {
    const error = await response.json();
    return {
      success: false,
      error: error.error || 'Export failed. Please try again.',
    };
  }

  const blob = await response.blob();
  return {
    success: true,
    vdxFile: blob,
  };
}
