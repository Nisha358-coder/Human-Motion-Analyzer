import { AnalysisResultResponse, AnalysisHistoryItem, HealthStatusResponse } from '../types';

const API_BASE = '/api';

export async function fetchHealth(): Promise<HealthStatusResponse> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) {
    throw new Error(`Health check failed with status: ${res.status}`);
  }
  return res.json();
}

export async function fetchHistory(): Promise<AnalysisHistoryItem[]> {
  const res = await fetch(`${API_BASE}/history`);
  if (!res.ok) {
    throw new Error(`Failed to fetch history: ${res.status}`);
  }
  return res.json();
}

export async function fetchAnalysisById(id: string): Promise<AnalysisResultResponse> {
  const res = await fetch(`${API_BASE}/analysis/${id}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch analysis' }));
    throw new Error(err.detail || `Analysis fetch failed: ${res.status}`);
  }
  return res.json();
}

export async function deleteAnalysis(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/history/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete analysis' }));
    throw new Error(err.detail || `Delete failed: ${res.status}`);
  }
}

export async function analyzeVideo(
  file: File,
  sampleStride: number = 1,
  confidenceThreshold: number = 0.5
): Promise<AnalysisResultResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const url = `${API_BASE}/analyze?sample_stride=${sampleStride}&confidence_threshold=${confidenceThreshold}`;
  const res = await fetch(url, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Video analysis failed' }));
    throw new Error(err.detail || `Analysis failed: ${res.status}`);
  }

  return res.json();
}

export function getExportDownloadUrl(id: string, format: 'json' | 'csv'): string {
  return `${API_BASE}/analysis/${id}/export?format=${format}`;
}

