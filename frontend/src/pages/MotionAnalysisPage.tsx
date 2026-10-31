import React, { useState, useEffect } from 'react';
import { 
  Upload, 
  FileVideo, 
  Play, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  X
} from 'lucide-react';
import { analyzeVideo } from '../services/api';
import { AnalysisResultResponse, PageId } from '../types';

interface MotionAnalysisPageProps {
  initialFile: File | null;
  onAnalysisComplete: (result: AnalysisResultResponse) => void;
  onNavigate: (page: PageId) => void;
  backendOnline: boolean;
}

export const MotionAnalysisPage: React.FC<MotionAnalysisPageProps> = ({
  initialFile,
  onAnalysisComplete,
  backendOnline
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(initialFile);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [sampleStride, setSampleStride] = useState<number>(1);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.5);
  
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const steps = [
    { title: "Uploading Video", desc: "Streaming video chunks to server" },
    { title: "Decoding Video Stream", desc: "OpenCV frame extraction & FPS validation" },
    { title: "Pose Landmark Inference", desc: "MediaPipe 33-point neural landmark tracking" },
    { title: "Vector Geometry Engine", desc: "Computing planar joint angles & symmetry" },
    { title: "Rendering Skeleton & Keyframes", desc: "Generating visual skeleton and telemetry" },
  ];

  // Set initial file if passed from overview dropzone
  useEffect(() => {
    if (initialFile) {
      handleFileSelected(initialFile);
    }
  }, [initialFile]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const handleFileSelected = (file: File) => {
    setErrorMessage(null);
    const validExts = ['.mp4', '.avi', '.mov', '.webm', '.mkv'];
    const name = file.name.toLowerCase();
    const hasValidExt = validExts.some(ext => name.endsWith(ext));

    if (!hasValidExt) {
      setErrorMessage(`Unsupported format. Allowed formats: ${validExts.join(', ')}`);
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setErrorMessage('Video file exceeds maximum 100MB limit.');
      return;
    }

    if (file.size === 0) {
      setErrorMessage('Selected video file is empty (0 bytes).');
      return;
    }

    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }

    setSelectedFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleStartAnalysis = async () => {
    if (!selectedFile) return;
    if (!backendOnline) {
      setErrorMessage("Cannot start analysis: Backend server is offline. Please start the backend on port 8000.");
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setActiveStep(0);

    // Simulate progressive step transitions for visual responsiveness while upload & inference run
    const stepInterval = setInterval(() => {
      setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 1800);

    try {
      const result = await analyzeVideo(selectedFile, sampleStride, confidenceThreshold);
      clearInterval(stepInterval);
      setActiveStep(steps.length);
      // Short delay so user perceives completion before transition
      setTimeout(() => {
        onAnalysisComplete(result);
      }, 500);
    } catch (err: any) {
      clearInterval(stepInterval);
      setIsProcessing(false);
      setErrorMessage(err.message || 'Analysis failed. Please check the video format and try again.');
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
    }
    setErrorMessage(null);
    setIsProcessing(false);
    setActiveStep(0);
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight">Motion Capture & Kinematic Inference</h2>
        <p className="text-xs text-slate-400">
          Upload a movement recording to execute real frame-by-frame 2D landmark detection and joint geometry.
        </p>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start space-x-3 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-rose-200">Analysis Error: </span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      {!selectedFile ? (
        /* Video Upload Dropzone */
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-2 border-dashed border-white/10 hover:border-indigo-500/40 rounded-2xl p-12 text-center bg-[#0d1322] transition-all space-y-4"
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Upload className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white">Select movement recording</h3>
            <p className="text-xs text-slate-400">
              Drag and drop your video file here, or browse local files
            </p>
          </div>

          <label className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer shadow-md shadow-indigo-600/30 transition-all">
            <span>Browse Files</span>
            <input
              type="file"
              accept=".mp4,.avi,.mov,.webm,.mkv"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileSelected(e.target.files[0])}
            />
          </label>

          <div className="pt-4 flex items-center justify-center space-x-6 text-[11px] text-slate-400 font-mono">
            <span>Supported: MP4, AVI, MOV, WEBM</span>
            <span>*</span>
            <span>Max size: 100MB</span>
            <span>*</span>
            <span>Suggested: 10-30s clips</span>
          </div>
        </div>
      ) : (
        /* Selected Video Configuration & Preview */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Video Preview */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl bg-[#0d1322] border border-white/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileVideo className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-white truncate max-w-sm">
                    {selectedFile.name}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                    {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                  </span>
                </div>

                {!isProcessing && (
                  <button
                    onClick={handleReset}
                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/5"
                    title="Choose different video"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Video Player Preview */}
              <div className="aspect-video w-full rounded-lg bg-black/60 overflow-hidden border border-white/5 relative">
                {videoPreviewUrl && (
                  <video
                    src={videoPreviewUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </div>

            {/* Analysis Progress Stepper (Visible when processing) */}
            {isProcessing && (
              <div className="rounded-xl bg-[#0d1322] border border-indigo-500/30 p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                    <span className="text-xs font-semibold text-white">Analyzing Video Frames...</span>
                  </div>
                  <span className="text-xs font-mono text-indigo-300">
                    Step {Math.min(activeStep + 1, steps.length)} of {steps.length}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full transition-all duration-700"
                    style={{ width: `${((activeStep + 1) / steps.length) * 100}%` }}
                  />
                </div>

                {/* Steps List */}
                <div className="space-y-2 pt-2">
                  {steps.map((st, i) => {
                    const isDone = i < activeStep;
                    const isCurrent = i === activeStep;
                    return (
                      <div 
                        key={i} 
                        className={`flex items-start space-x-3 text-xs p-2 rounded-lg transition-colors ${
                          isCurrent ? 'bg-indigo-500/10 text-white border border-indigo-500/20' : 'text-slate-500'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : isCurrent ? (
                          <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin shrink-0 mt-0.5" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-slate-700 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className={`font-medium ${isCurrent ? 'text-indigo-300' : isDone ? 'text-slate-300' : 'text-slate-400'}`}>
                            {st.title}
                          </div>
                          <div className="text-[11px] text-slate-400">{st.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Col: Parameters & Trigger */}
          <div className="space-y-4">
            <div className="rounded-xl bg-[#0d1322] border border-white/5 p-5 space-y-5">
              <div className="flex items-center space-x-2 text-xs font-semibold text-white">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span>Inference Parameters</span>
              </div>

              {/* Sampling Stride */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Frame Stride</span>
                  <span className="font-mono text-indigo-300">
                    {sampleStride === 1 ? 'Every Frame (1x)' : `Every ${sampleStride} Frames (${sampleStride}x)`}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="4"
                  step="1"
                  value={sampleStride}
                  disabled={isProcessing}
                  onChange={(e) => setSampleStride(parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <p className="text-[11px] text-slate-400">
                  Stride 1 gives maximum temporal resolution. Stride 2 is 2x faster for long videos.
                </p>
              </div>

              {/* Confidence Threshold */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Confidence Threshold</span>
                  <span className="font-mono text-cyan-300">{confidenceThreshold}</span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="0.8"
                  step="0.05"
                  value={confidenceThreshold}
                  disabled={isProcessing}
                  onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
                <p className="text-[11px] text-slate-400">
                  Minimum landmark visibility score required to compute valid joint angle.
                </p>
              </div>

              {/* Pose Model Details */}
              <div className="pt-2 border-t border-white/5 space-y-2 text-xs">
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-semibold">Model Pipeline</span>
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1 font-mono text-[11px]">
                  <div className="text-slate-300">Detector: MediaPipe Tasks</div>
                  <div className="text-slate-400">Landmarks: 33 Anatomical Keys</div>
                  <div className="text-slate-400">Math: Planar Vector Arccos</div>
                </div>
              </div>

              {/* Primary Action Button */}
              <button
                onClick={handleStartAnalysis}
                disabled={isProcessing || !backendOnline}
                className={`w-full py-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all ${
                  isProcessing
                    ? 'bg-indigo-600/50 text-indigo-200 cursor-not-allowed'
                    : !backendOnline
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                }`}
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing Frames...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>Run Biomechanical Analysis</span>
                  </>
                )}
              </button>

              {!backendOnline && (
                <p className="text-[11px] text-rose-400 text-center">
                  Backend offline. Start backend server at localhost:8000
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
