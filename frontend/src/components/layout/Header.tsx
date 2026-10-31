import React from 'react';
import { 
  Wifi, 
  WifiOff, 
  PlusCircle, 
  RefreshCw,
  Cpu
} from 'lucide-react';
import { PageId } from '../../types';

interface HeaderProps {
  currentPage: PageId;
  backendOnline: boolean;
  backendChecking: boolean;
  onRefreshHealth: () => void;
  onNewAnalysis: () => void;
  activeAnalysisFilename?: string;
}

const pageTitles: Record<PageId, { title: string; subtitle: string }> = {
  overview: {
    title: 'Research Overview',
    subtitle: 'High-throughput computer-vision motion analysis dashboard'
  },
  analysis: {
    title: 'Motion Analysis Engine',
    subtitle: 'Upload, sample frames, detect 33 skeletal landmarks and compute joint kinematics'
  },
  results: {
    title: 'Kinematic Results Dashboard',
    subtitle: 'Interactive joint angles over time, range of motion, and bilateral symmetry metrics'
  },
  history: {
    title: 'Results History',
    subtitle: 'Persistent repository of previous motion capture analyses'
  },
  about: {
    title: 'Methodology & Mathematics',
    subtitle: 'Vector geometry formulations, BlazePose landmark topology, and academic limitations'
  },
  status: {
    title: 'System Diagnostics',
    subtitle: 'Live hardware delegate, OpenCV, MediaPipe runtime verification'
  }
};

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  backendOnline,
  backendChecking,
  onRefreshHealth,
  onNewAnalysis,
  activeAnalysisFilename
}) => {
  const currentInfo = pageTitles[currentPage] || { title: 'Motion Analyzer', subtitle: '' };

  return (
    <header className="h-16 border-b border-white/5 bg-[#090d16]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Title & context */}
      <div>
        <div className="flex items-center space-x-2">
          <h1 className="text-sm font-semibold text-white tracking-tight">{currentInfo.title}</h1>
          {activeAnalysisFilename && currentPage === 'results' && (
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 max-w-xs truncate">
              {activeAnalysisFilename}
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-400">{currentInfo.subtitle}</p>
      </div>

      {/* Action Controls & Real-time Connection Status */}
      <div className="flex items-center space-x-3">
        {/* Backend live status indicator */}
        <div 
          onClick={onRefreshHealth}
          title="Click to re-verify backend API health"
          className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-mono cursor-pointer transition-colors ${
            backendOnline 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20' 
              : 'bg-rose-500/10 border-rose-500/20 text-rose-300 hover:bg-rose-500/20'
          }`}
        >
          {backendChecking ? (
            <RefreshCw className="w-3 h-3 animate-spin text-slate-400" />
          ) : backendOnline ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-rose-400" />
          )}
          <span>{backendOnline ? 'BACKEND 8000 ONLINE' : 'BACKEND OFFLINE'}</span>
        </div>

        {/* Mode pill */}
        <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/5 text-[11px] text-slate-300">
          <Cpu className="w-3 h-3 text-cyan-400" />
          <span className="font-mono">2D Kinematics</span>
        </div>

        {/* Primary action */}
        {currentPage !== 'analysis' && (
          <button
            onClick={onNewAnalysis}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-all shadow-sm shadow-indigo-600/30"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Analysis</span>
          </button>
        )}
      </div>
    </header>
  );
};
