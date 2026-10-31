import React, { useState } from 'react';
import { 
  Activity, 
  UploadCloud, 
  CheckCircle2, 
  Clock, 
  Video, 
  Layers, 
  ArrowRight, 
  ShieldAlert,
  ChevronRight,
  TrendingUp,
  Cpu,
  Compass
} from 'lucide-react';
import { AnalysisHistoryItem, PageId } from '../types';

interface OverviewPageProps {
  onNavigate: (page: PageId) => void;
  history: AnalysisHistoryItem[];
  onSelectAnalysis: (id: string) => void;
  onFileDrop: (file: File) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  onNavigate,
  history,
  onSelectAnalysis,
  onFileDrop
}) => {
  const [isDragging, setIsDragging] = useState(false);

  // Compute live aggregate stats from genuine history
  const totalAnalyses = history.length;
  const totalFrames = history.reduce((acc, cur) => acc + (cur.total_frames || 0), 0);
  const totalDuration = history.reduce((acc, cur) => acc + (cur.duration_sec || 0), 0);
  const avgDetectionRate = totalAnalyses > 0
    ? (history.reduce((acc, cur) => acc + (cur.detection_rate_pct || 0), 0) / totalAnalyses).toFixed(1)
    : '0.0';

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      onFileDrop(file);
      onNavigate('analysis');
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      onFileDrop(file);
      onNavigate('analysis');
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Hero Banner */}
      <div className="relative rounded-2xl bg-gradient-to-r from-indigo-950/40 via-slate-900/60 to-slate-950/80 border border-indigo-500/20 p-8 overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>Computer Vision & Biomechanical Kinematics</span>
          </div>

          <h2 className="text-3xl font-bold text-white tracking-tight leading-tight">
            Automated Human Pose Estimation & Joint-Angle Kinematic Analysis
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            Upload movement recordings to extract 33 anatomical landmarks in 2D space, 
            compute planar joint-angle trajectories using vector geometry, and evaluate bilateral symmetry 
            in a visual-computing research interface.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('analysis')}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-600/30"
            >
              <Activity className="w-4 h-4" />
              <span>Start Motion Analysis</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>

            <button
              onClick={() => onNavigate('about')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-sm font-medium border border-white/10 transition-all"
            >
              <Compass className="w-4 h-4 text-cyan-400" />
              <span>Explore Methodology</span>
            </button>
          </div>
        </div>
      </div>

      {/* Aggregate Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Completed Analyses</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">{totalAnalyses}</div>
          <p className="text-[11px] text-slate-300">Recorded in local SQLite store</p>
        </div>

        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Frames Processed</span>
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">{totalFrames.toLocaleString()}</div>
          <p className="text-[11px] text-slate-300">Video frames analyzed via OpenCV</p>
        </div>

        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Duration</span>
            <Clock className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">{totalDuration.toFixed(1)}s</div>
          <p className="text-[11px] text-slate-300">Kinematic footage tracked</p>
        </div>

        <div className="p-5 rounded-xl bg-[#0d1322] border border-white/5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Mean Tracking Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-300">{avgDetectionRate}%</div>
          <p className="text-[11px] text-slate-300">Pose confidence reliability</p>
        </div>
      </div>

      {/* Quick Upload Drag & Drop Box */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
          isDragging 
            ? 'border-indigo-500 bg-indigo-500/10 scale-[1.005]' 
            : 'border-white/10 hover:border-indigo-500/40 bg-[#090d16]/50'
        }`}
      >
        <input
          type="file"
          id="quick-video-input"
          accept=".mp4,.avi,.mov,.webm,.mkv"
          className="hidden"
          onChange={handleFileInput}
        />
        <label htmlFor="quick-video-input" className="cursor-pointer space-y-3 block">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <UploadCloud className="w-7 h-7" />
          </div>
          <div>
            <span className="text-sm font-semibold text-white">Drag and drop a video here</span>
            <span className="text-sm text-slate-400"> or click to select from disk</span>
          </div>
          <p className="text-xs text-slate-400 font-mono">
            Supported formats: MP4, AVI, MOV, WEBM (Max 100MB)
          </p>
        </label>
      </div>

      {/* System Methodology Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-[#0d1322] border border-white/5 space-y-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-semibold text-white">33-Node Pose Estimation</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Extracts anatomical landmarks including shoulders, elbows, wrists, hips, knees, and ankles 
            with confidence visibility scoring.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-[#0d1322] border border-white/5 space-y-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-semibold text-white">Vector Geometry Engine</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Calculates planar joint angles using vector dot-products clamped with numerical precision bounds, 
            producing genuine degrees of motion without fabricated data.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-[#0d1322] border border-white/5 space-y-3">
          <div className="w-9 h-9 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-semibold text-white">Bilateral Symmetry & ROM</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Measures range of motion (ROM) and compares kinematic symmetry across left and right limbs 
            to identify movement imbalances or compensatory patterns.
          </p>
        </div>
      </div>

      {/* Recent Analyses Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white tracking-tight">Recent Analyses</h3>
            <p className="text-xs text-slate-400">Motion capture sessions stored locally</p>
          </div>
          {history.length > 0 && (
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
            >
              <span>View all ({history.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="p-10 rounded-xl bg-[#0d1322] border border-white/5 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-white/5 flex items-center justify-center text-slate-400">
              <Video className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-medium text-slate-300">No Motion Capture Records Yet</h4>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              Upload a movement video (e.g. squats, gait, bicep curls, or sports motion) 
              to generate your first kinematic analysis report.
            </p>
            <button
              onClick={() => onNavigate('analysis')}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
            >
              Upload First Video
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {history.slice(0, 3).map((item) => (
              <div
                key={item.id}
                onClick={() => onSelectAnalysis(item.id)}
                className="group p-4 rounded-xl bg-[#0d1322] border border-white/5 hover:border-indigo-500/30 transition-all cursor-pointer space-y-3"
              >
                <div className="aspect-video w-full rounded-lg bg-slate-900 border border-white/5 overflow-hidden relative">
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

                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-white truncate group-hover:text-indigo-300 transition-colors">
                    {item.filename}
                  </h4>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{item.total_frames} frames</span>
                    <span className="text-emerald-400">{item.detection_rate_pct}% detected</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Disclaimer Alert */}
      <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start space-x-3">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-300/80 leading-relaxed">
          <span className="font-semibold text-amber-200">Academic & Research Notice: </span>
          This software estimates 2D projected pose landmarks and planar angular metrics from standard camera recordings. 
          It is designed for computer-vision coursework and portfolio demonstrations, and does not claim medical diagnostic 
          accuracy or clinical certification.
        </div>
      </div>
    </div>
  );
};

