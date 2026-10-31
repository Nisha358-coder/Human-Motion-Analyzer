import React, { useState, useMemo } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  BarChart,
  Bar
} from 'recharts';
import { 
  Activity, 
  Video, 
  FileSpreadsheet, 
  FileCode
} from 'lucide-react';
import { AnalysisResultResponse, PageId } from '../types';
import { getExportDownloadUrl } from '../services/api';

interface ResultsDashboardPageProps {
  analysis: AnalysisResultResponse | null;
  onNavigate: (page: PageId) => void;
}

export const ResultsDashboardPage: React.FC<ResultsDashboardPageProps> = ({
  analysis,
  onNavigate
}) => {
  const [selectedJoints, setSelectedJoints] = useState<Record<string, boolean>>({
    left_knee: true,
    right_knee: true,
    left_elbow: true,
    right_elbow: true,
    left_shoulder: false,
    right_shoulder: false
  });

  const [currentFrameIdx, setCurrentFrameIdx] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tablePage, setTablePage] = useState<number>(1);
  const rowsPerPage = 10;

  if (!analysis) {
    return (
      <div className="p-12 max-w-xl mx-auto text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center text-slate-400">
          <Activity className="w-8 h-8 opacity-40" />
        </div>
        <h3 className="text-base font-semibold text-white">No Active Analysis Selected</h3>
        <p className="text-xs text-slate-400">
          Run a new video analysis or choose a past session from the Results History.
        </p>
        <button
          onClick={() => onNavigate('analysis')}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
        >
          Go to Motion Analysis
        </button>
      </div>
    );
  }

  const { summary, frames, keyframes } = analysis;

  // Prepare chart data from frame metrics
  const chartData = useMemo(() => {
    return frames.map((f) => ({
      time: f.timestamp_sec,
      frame: f.frame_index,
      left_knee: f.angles.left_knee,
      right_knee: f.angles.right_knee,
      left_elbow: f.angles.left_elbow,
      right_elbow: f.angles.right_elbow,
      left_shoulder: f.angles.left_shoulder,
      right_shoulder: f.angles.right_shoulder,
      confidence: Math.round(f.confidence_score * 100),
      detected: f.person_detected
    }));
  }, [frames]);

  // Current frame data for live HUD
  const currentFrame = frames[currentFrameIdx] || frames[0] || null;

  // Filtered rows for data table
  const filteredFrames = useMemo(() => {
    if (!searchQuery) return frames;
    return frames.filter(f => 
      f.frame_index.toString().includes(searchQuery) ||
      f.timestamp_sec.toString().includes(searchQuery)
    );
  }, [frames, searchQuery]);

  const totalPages = Math.ceil(filteredFrames.length / rowsPerPage);
  const paginatedFrames = filteredFrames.slice((tablePage - 1) * rowsPerPage, tablePage * rowsPerPage);

  const toggleJoint = (key: string) => {
    setSelectedJoints(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Prepare Symmetry comparison bar data
  const symmetryBarData = [
    {
      name: 'Elbows',
      left: summary.joint_stats.left_elbow?.mean || 0,
      right: summary.joint_stats.right_elbow?.mean || 0,
      symmetry: summary.symmetry.elbow_symmetry_pct
    },
    {
      name: 'Knees',
      left: summary.joint_stats.left_knee?.mean || 0,
      right: summary.joint_stats.right_knee?.mean || 0,
      symmetry: summary.symmetry.knee_symmetry_pct
    },
    {
      name: 'Shoulders',
      left: summary.joint_stats.left_shoulder?.mean || 0,
      right: summary.joint_stats.right_shoulder?.mean || 0,
      symmetry: summary.symmetry.shoulder_symmetry_pct
    }
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Top Session Summary Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-[#0d1322] border border-white/5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-white tracking-tight">{analysis.filename}</h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              Analyzed Session
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono">
            ID: {analysis.id} &bull; Processed at {new Date(analysis.created_at).toLocaleString()}
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center space-x-3">
          <a
            href={getExportDownloadUrl(analysis.id, 'csv')}
            download
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/10 text-xs font-medium transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </a>

          <a
            href={getExportDownloadUrl(analysis.id, 'json')}
            download
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/10 text-xs font-medium transition-all"
          >
            <FileCode className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export JSON</span>
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl bg-[#0d1322] border border-white/5 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Duration</span>
          <div className="text-xl font-bold font-mono text-white">{summary.duration_sec}s</div>
          <div className="text-[10px] text-slate-300 font-mono">{summary.fps} FPS &bull; {summary.resolution}</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0d1322] border border-white/5 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Frames Sampled</span>
          <div className="text-xl font-bold font-mono text-white">{summary.processed_frames}</div>
          <div className="text-[10px] text-slate-300 font-mono">of {summary.total_frames} total frames</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0d1322] border border-white/5 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Pose Track Rate</span>
          <div className="text-xl font-bold font-mono text-emerald-300">{summary.detection_rate_pct}%</div>
          <div className="text-[10px] text-slate-300 font-mono">{summary.detected_frames} valid detections</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0d1322] border border-white/5 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Knee Symmetry</span>
          <div className="text-xl font-bold font-mono text-indigo-300">
            {summary.symmetry.knee_symmetry_pct !== null && summary.symmetry.knee_symmetry_pct !== undefined 
              ? `${summary.symmetry.knee_symmetry_pct}%` 
              : 'N/A'}
          </div>
          <div className="text-[10px] text-slate-300 font-mono">Bilateral similarity</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0d1322] border border-white/5 space-y-1 col-span-2 md:col-span-1">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Elbow Symmetry</span>
          <div className="text-xl font-bold font-mono text-cyan-300">
            {summary.symmetry.elbow_symmetry_pct !== null && summary.symmetry.elbow_symmetry_pct !== undefined 
              ? `${summary.symmetry.elbow_symmetry_pct}%` 
              : 'N/A'}
          </div>
          <div className="text-[10px] text-slate-300 font-mono">Upper limb balance</div>
        </div>
      </div>

      {/* Video & Representative Keyframes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Video / Keyframe Player */}
        <div className="lg:col-span-2 rounded-xl bg-[#0d1322] border border-white/5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Video className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-semibold text-white">Visual Kinematic Playback</span>
            </div>
            {analysis.annotated_video_url && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                Annotated Skeleton Stream
              </span>
            )}
          </div>

          <div className="aspect-video w-full rounded-lg bg-black/80 overflow-hidden border border-white/5 relative flex items-center justify-center">
            {analysis.annotated_video_url ? (
              <video
                src={analysis.annotated_video_url}
                controls
                className="w-full h-full object-contain"
                poster={analysis.thumbnail_url || undefined}
              />
            ) : analysis.thumbnail_url ? (
              <img
                src={analysis.thumbnail_url}
                alt="Representative frame"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-slate-400 text-xs font-mono">No visual stream available</div>
            )}
          </div>

          {/* Current Frame HUD Strip */}
          {currentFrame && (
            <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Frame {currentFrame.frame_index} ({currentFrame.timestamp_sec}s)</span>
                <span className={currentFrame.person_detected ? "text-emerald-400" : "text-rose-400"}>
                  {currentFrame.person_detected ? `Detected (${Math.round(currentFrame.confidence_score * 100)}% conf)` : 'No Pose Detected'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                <div className="p-1.5 rounded bg-white/[0.02] border border-white/5">
                  <span className="text-slate-400">L-Knee: </span>
                  <span className="text-indigo-300 font-semibold">{currentFrame.angles.left_knee ? `${currentFrame.angles.left_knee}°` : '--'}</span>
                </div>
                <div className="p-1.5 rounded bg-white/[0.02] border border-white/5">
                  <span className="text-slate-400">R-Knee: </span>
                  <span className="text-indigo-300 font-semibold">{currentFrame.angles.right_knee ? `${currentFrame.angles.right_knee}°` : '--'}</span>
                </div>
                <div className="p-1.5 rounded bg-white/[0.02] border border-white/5">
                  <span className="text-slate-400">L-Elbow: </span>
                  <span className="text-cyan-300 font-semibold">{currentFrame.angles.left_elbow ? `${currentFrame.angles.left_elbow}°` : '--'}</span>
                </div>
                <div className="p-1.5 rounded bg-white/[0.02] border border-white/5">
                  <span className="text-slate-400">R-Elbow: </span>
                  <span className="text-cyan-300 font-semibold">{currentFrame.angles.right_elbow ? `${currentFrame.angles.right_elbow}°` : '--'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Keyframes Carousel */}
        <div className="rounded-xl bg-[#0d1322] border border-white/5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Biomechanical Events</span>
            <span className="text-[10px] font-mono text-slate-400">{keyframes.length} keyframes</span>
          </div>

          {keyframes.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-300">
              No notable flexion extrema captured in this recording.
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[380px] pr-1">
              {keyframes.map((kf, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-2">
                  <div className="aspect-video w-full rounded bg-slate-900 overflow-hidden relative">
                    <img src={kf.image_url} alt={kf.label} className="w-full h-full object-cover" />
                    <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-sm text-[9px] font-mono text-indigo-300 border border-indigo-500/20">
                      {kf.timestamp_sec}s
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{kf.label}</span>
                    <span className="text-[10px] font-mono text-slate-400">F: {kf.frame_index}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Recharts: Joint Angle Trajectory Over Time */}
      <div className="rounded-xl bg-[#0d1322] border border-white/5 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Joint Angle Kinematics Over Time</h3>
            <p className="text-xs text-slate-400">Planar angles in degrees across movement duration</p>
          </div>

          {/* Series Toggle Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'left_knee', label: 'L-Knee', color: '#6366f1' },
              { key: 'right_knee', label: 'R-Knee', color: '#818cf8' },
              { key: 'left_elbow', label: 'L-Elbow', color: '#06b6d4' },
              { key: 'right_elbow', label: 'R-Elbow', color: '#38bdf8' },
              { key: 'left_shoulder', label: 'L-Shoulder', color: '#a855f7' },
              { key: 'right_shoulder', label: 'R-Shoulder', color: '#c084fc' },
            ].map(joint => (
              <button
                key={joint.key}
                onClick={() => toggleJoint(joint.key)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium font-mono transition-all border ${
                  selectedJoints[joint.key]
                    ? 'bg-white/10 text-white border-white/20'
                    : 'bg-transparent text-slate-400 border-white/5 hover:text-slate-300'
                }`}
                style={{
                  borderLeftColor: selectedJoints[joint.key] ? joint.color : undefined,
                  borderLeftWidth: selectedJoints[joint.key] ? '3px' : undefined
                }}
              >
                {joint.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} onMouseMove={(e) => {
              if (e && e.activeTooltipIndex !== undefined) {
                setCurrentFrameIdx(e.activeTooltipIndex);
              }
            }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
              <XAxis 
                dataKey="time" 
                stroke="#64748b" 
                fontSize={11} 
                tickFormatter={(val) => `${val}s`} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={11} 
                domain={[0, 180]} 
                tickFormatter={(val) => `${val}°`} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#090d16', 
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '0.75rem',
                  fontSize: '11px',
                  fontFamily: 'monospace'
                }} 
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />

              {selectedJoints.left_knee && (
                <Line type="monotone" dataKey="left_knee" name="Left Knee" stroke="#6366f1" strokeWidth={2} dot={false} connectNulls />
              )}
              {selectedJoints.right_knee && (
                <Line type="monotone" dataKey="right_knee" name="Right Knee" stroke="#818cf8" strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls />
              )}
              {selectedJoints.left_elbow && (
                <Line type="monotone" dataKey="left_elbow" name="Left Elbow" stroke="#06b6d4" strokeWidth={2} dot={false} connectNulls />
              )}
              {selectedJoints.right_elbow && (
                <Line type="monotone" dataKey="right_elbow" name="Right Elbow" stroke="#38bdf8" strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls />
              )}
              {selectedJoints.left_shoulder && (
                <Line type="monotone" dataKey="left_shoulder" name="Left Shoulder" stroke="#a855f7" strokeWidth={2} dot={false} connectNulls />
              )}
              {selectedJoints.right_shoulder && (
                <Line type="monotone" dataKey="right_shoulder" name="Right Shoulder" stroke="#c084fc" strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bilateral Limb Symmetry Comparison */}
      <div className="rounded-xl bg-[#0d1322] border border-white/5 p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Bilateral Limb Kinematic Comparison</h3>
          <p className="text-xs text-slate-400">Mean angle comparison between Left and Right limbs (Degrees)</p>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={symmetryBarData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} domain={[0, 180]} tickFormatter={(val) => `${val}°`} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#090d16', 
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '0.75rem',
                  fontSize: '11px',
                  fontFamily: 'monospace'
                }} 
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar dataKey="left" name="Left Limb Mean (°)" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="right" name="Right Limb Mean (°)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Range of Motion (ROM) Summary Table Grid */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Range of Motion (ROM) & Angular Statistics</h3>
          <p className="text-xs text-slate-400">Mean, min/max flexion-extension range, and standard deviations</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(summary.joint_stats).map(([jointName, stats]) => {
            const displayName = jointName.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
            const hasData = stats.valid_frames_count > 0 && stats.mean !== null;

            return (
              <div key={jointName} className="p-4 rounded-xl bg-[#0d1322] border border-white/5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{displayName}</span>
                  <span className="text-[10px] font-mono text-slate-400">{stats.valid_frames_count} frames</span>
                </div>

                {hasData ? (
                  <div className="space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Mean Angle:</span>
                      <span className="text-white font-bold">{stats.mean}°</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Min / Max:</span>
                      <span className="text-indigo-300">{stats.min}° - {stats.max}°</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Range of Motion:</span>
                      <span className="text-cyan-300 font-semibold">{stats.range_of_motion}°</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Std Dev:</span>
                      <span className="text-slate-300">±{stats.std}°</span>
                    </div>
                  </div>
                ) : (
                  <div className="py-3 text-center text-[11px] text-slate-400 italic">
                    Insufficient landmark confidence
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Frame by Frame Measurements Data Table */}
      <div className="rounded-xl bg-[#0d1322] border border-white/5 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Frame-by-Frame Kinematic Table</h3>
            <p className="text-xs text-slate-400">Raw angular measurements with timestamps</p>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="text"
              placeholder="Filter frame or time..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setTablePage(1); }}
              className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder-slate-400 font-mono focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-white/[0.02] text-slate-400 border-b border-white/5">
              <tr>
                <th className="py-2.5 px-3">Frame</th>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">L-Knee</th>
                <th className="py-2.5 px-3">R-Knee</th>
                <th className="py-2.5 px-3">L-Elbow</th>
                <th className="py-2.5 px-3">R-Elbow</th>
                <th className="py-2.5 px-3">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {paginatedFrames.map((f) => (
                <tr 
                  key={f.frame_index}
                  onClick={() => setCurrentFrameIdx(f.frame_index)}
                  className={`hover:bg-white/[0.03] cursor-pointer transition-colors ${
                    currentFrame?.frame_index === f.frame_index ? 'bg-indigo-600/10 text-white' : ''
                  }`}
                >
                  <td className="py-2 px-3 text-slate-400 font-semibold">{f.frame_index}</td>
                  <td className="py-2 px-3">{f.timestamp_sec.toFixed(2)}s</td>
                  <td className="py-2 px-3">
                    {f.person_detected ? (
                      <span className="text-emerald-400">Detected</span>
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-indigo-300">{f.angles.left_knee !== null ? `${f.angles.left_knee}°` : '--'}</td>
                  <td className="py-2 px-3 text-indigo-300">{f.angles.right_knee !== null ? `${f.angles.right_knee}°` : '--'}</td>
                  <td className="py-2 px-3 text-cyan-300">{f.angles.left_elbow !== null ? `${f.angles.left_elbow}°` : '--'}</td>
                  <td className="py-2 px-3 text-cyan-300">{f.angles.right_elbow !== null ? `${f.angles.right_elbow}°` : '--'}</td>
                  <td className="py-2 px-3">{Math.round(f.confidence_score * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 font-mono">
            <span>Showing page {tablePage} of {totalPages} ({filteredFrames.length} rows)</span>
            <div className="flex items-center space-x-1">
              <button
                disabled={tablePage === 1}
                onClick={() => setTablePage(p => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              <button
                disabled={tablePage === totalPages}
                onClick={() => setTablePage(p => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
