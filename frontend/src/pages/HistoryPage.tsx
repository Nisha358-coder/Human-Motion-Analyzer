import React, { useState } from 'react';
import { 
  History, 
  Trash2, 
  ExternalLink, 
  Video, 
  Calendar, 
  Clock, 
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { AnalysisHistoryItem, PageId } from '../types';
import { deleteAnalysis } from '../services/api';

interface HistoryPageProps {
  history: AnalysisHistoryItem[];
  onSelectAnalysis: (id: string) => void;
  onRefreshHistory: () => void;
  onNavigate: (page: PageId) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  history,
  onSelectAnalysis,
  onRefreshHistory,
  onNavigate
}) => {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteAnalysis(id);
      onRefreshHistory();
      setDeleteConfirmId(null);
    } catch (err: any) {
      alert(`Failed to delete analysis: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Kinematic Session History</h2>
          <p className="text-xs text-slate-400">
            Stored motion capture records and cached biometric artifacts in SQLite.
          </p>
        </div>

        <button
          onClick={onRefreshHistory}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/10 text-xs font-medium self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
          <span>Refresh Records</span>
        </button>
      </div>

      {history.length === 0 ? (
        <div className="p-16 rounded-2xl bg-[#0d1322] border border-white/5 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-white/5 flex items-center justify-center text-slate-400">
            <History className="w-8 h-8 opacity-40" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white">No Motion Captures Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Your previous video analyses will appear here once you run pose estimation.
            </p>
          </div>
          <button
            onClick={() => onNavigate('analysis')}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30"
          >
            Start First Analysis
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {history.map((item) => {
            const isConfirming = deleteConfirmId === item.id;
            const isDeleting = deletingId === item.id;

            return (
              <div 
                key={item.id}
                className="rounded-xl bg-[#0d1322] border border-white/5 overflow-hidden hover:border-indigo-500/30 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail */}
                  <div className="aspect-video w-full bg-slate-900 border-b border-white/5 relative overflow-hidden group">
                    {item.thumbnail_url ? (
                      <img 
                        src={item.thumbnail_url} 
                        alt={item.filename}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Video className="w-8 h-8 opacity-40" />
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-sm text-[10px] font-mono text-white">
                      {item.duration_sec}s
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-3">
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold text-white truncate" title={item.filename}>
                        {item.filename}
                      </h4>
                      <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-400">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{new Date(item.created_at).toLocaleDateString()}</span>
                        <span>&bull;</span>
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>

                    {/* Stats pill grid */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="p-2 rounded bg-black/40 border border-white/5">
                        <span className="text-slate-400 block text-[9px]">TOTAL FRAMES</span>
                        <span className="text-white font-medium">{item.total_frames}</span>
                      </div>
                      <div className="p-2 rounded bg-black/40 border border-white/5">
                        <span className="text-slate-400 block text-[9px]">TRACKING RATE</span>
                        <span className="text-emerald-400 font-medium">{item.detection_rate_pct}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="p-4 pt-0">
                  {isConfirming ? (
                    <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 space-y-2">
                      <div className="flex items-center space-x-1.5 text-[11px] text-rose-300 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                        <span>Delete analysis and video files?</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          disabled={isDeleting}
                          onClick={() => handleDelete(item.id)}
                          className="flex-1 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-medium"
                        >
                          {isDeleting ? 'Deleting...' : 'Yes, Delete'}
                        </button>
                        <button
                          disabled={isDeleting}
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-300 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2 pt-2 border-t border-white/5">
                      <button
                        onClick={() => onSelectAnalysis(item.id)}
                        className="flex-1 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-medium border border-indigo-500/30 flex items-center justify-center space-x-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Inspect Dashboard</span>
                      </button>

                      <button
                        onClick={() => setDeleteConfirmId(item.id)}
                        className="p-1.5 rounded-lg bg-white/[0.02] hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-white/5 transition-colors"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
