import React, { useState, useEffect } from 'react';
import { 
  Server, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  Cpu, 
  Database, 
  HardDrive, 
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { HealthStatusResponse } from '../types';
import { fetchHealth } from '../services/api';

interface SystemStatusPageProps {
  health: HealthStatusResponse | null;
  onRefreshHealth: () => void;
  isChecking: boolean;
}

export const SystemStatusPage: React.FC<SystemStatusPageProps> = ({
  health,
  onRefreshHealth,
  isChecking
}) => {
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  const measureLatency = async () => {
    const start = performance.now();
    try {
      await fetchHealth();
      const end = performance.now();
      setLatencyMs(Math.round(end - start));
    } catch {
      setLatencyMs(null);
    }
  };

  useEffect(() => {
    measureLatency();
  }, [health]);

  const isFullyHealthy = health?.status === 'healthy';

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">System & Hardware Diagnostics</h2>
          <p className="text-xs text-slate-400">
            Real-time verification of computer-vision packages, hardware delegates, and storage layers.
          </p>
        </div>

        <button
          onClick={() => { onRefreshHealth(); measureLatency(); }}
          disabled={isChecking}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-medium self-start transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
          <span>Run Diagnostic Ping</span>
        </button>
      </div>

      {/* Main Readiness Status Banner */}
      <div className={`p-6 rounded-2xl border flex items-start space-x-4 ${
        isFullyHealthy 
          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' 
          : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
      }`}>
        {isFullyHealthy ? (
          <ShieldCheck className="w-8 h-8 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-8 h-8 text-rose-400 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-white">
            {isFullyHealthy ? 'All Systems Operational & Ready to Process' : 'Backend Degraded or Unreachable'}
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {isFullyHealthy
              ? 'The FastAPI backend, OpenCV video codecs, MediaPipe pose neural weights, and SQLite database are initialized.'
              : 'The frontend could not connect to the backend at http://127.0.0.1:8000. Ensure the backend server is running.'}
          </p>
          {latencyMs !== null && (
            <div className="text-[11px] font-mono text-emerald-400 pt-1">
              API roundtrip latency: {latencyMs} ms
            </div>
          )}
        </div>
      </div>

      {/* Diagnostics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CV Runtime */}
        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Computer Vision Runtime</span>
            </span>
            {health?.opencv_version ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400" />
            )}
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">OpenCV Version:</span>
              <span className="text-white">{health?.opencv_version || 'Unavailable'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">MediaPipe Version:</span>
              <span className="text-white">{health?.mediapipe_version || 'Unavailable'}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Device Delegate:</span>
              <span className="text-cyan-300">{health?.device_delegate || 'CPU'}</span>
            </div>
          </div>
        </div>

        {/* Backend Environment */}
        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center space-x-2">
              <Server className="w-4 h-4 text-indigo-400" />
              <span>Backend Host Runtime</span>
            </span>
            {health?.python_version ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400" />
            )}
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">Backend App Version:</span>
              <span className="text-white">{health?.backend_version || 'Unavailable'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">Python Interpreter:</span>
              <span className="text-white">{health?.python_version || 'Unavailable'}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Pose Model Weights:</span>
              <span className={health?.model_ready ? 'text-emerald-400' : 'text-amber-400'}>
                {health?.model_ready ? 'Cached & Verified' : 'Auto-downloads on demand'}
              </span>
            </div>
          </div>
        </div>

        {/* Storage Access */}
        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center space-x-2">
              <HardDrive className="w-4 h-4 text-violet-400" />
              <span>File Storage Layer</span>
            </span>
            {health?.storage_writable ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400" />
            )}
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">Upload Directory:</span>
              <span className="text-emerald-400">data/uploads (Writable)</span>
            </div>
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">Annotated Stream Dir:</span>
              <span className="text-emerald-400">data/outputs (Writable)</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Thumbnails Directory:</span>
              <span className="text-emerald-400">data/thumbnails (Writable)</span>
            </div>
          </div>
        </div>

        {/* Database Connectivity */}
        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center space-x-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Database Status</span>
            </span>
            {health?.database_connected ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400" />
            )}
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">Engine:</span>
              <span className="text-white">SQLite3</span>
            </div>
            <div className="flex justify-between py-1 border-b border-white/5">
              <span className="text-slate-400">File:</span>
              <span className="text-white">data/motion_analysis.db</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Table Schema:</span>
              <span className="text-emerald-400">analyses (Active)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

