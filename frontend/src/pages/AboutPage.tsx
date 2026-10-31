import React from 'react';
import { 
  BookOpen, 
  Layers, 
  Compass, 
  ShieldAlert, 
  Sparkles,
  Code
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="p-8 max-w-5xl mx-auto space-y-10">
      {/* Page Title */}
      <div className="space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono">
          <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
          <span>Research & Engineering Documentation</span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          System Architecture, Mathematical Formulation & Methodology
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
          An academic visual computing and biomechanics analysis platform engineered to extract 
          2D kinematic trajectories from monocular video footage.
        </p>
      </div>

      {/* Core Objectives */}
      <div className="p-6 rounded-2xl bg-[#0d1322] border border-white/5 space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
          <Compass className="w-4 h-4 text-indigo-400" />
          <span>Project Objective</span>
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          The goal of the <strong>Human Motion Analyzer</strong> is to demonstrate how deep-learning 
          landmark estimators and vector geometry algorithms can be combined into a responsive, desktop-friendly 
          research dashboard. By processing user-submitted movement recordings (such as squats, gait, or resistance exercises), 
          the system extracts time-series joint angles, measures ranges of motion (ROM), and visualizes bilateral symmetry.
        </p>
      </div>

      {/* Mathematical Formulation */}
      <div className="p-6 rounded-2xl bg-[#0d1322] border border-white/5 space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
          <Code className="w-4 h-4 text-cyan-400" />
          <span>Vector Geometry Angle Calculation</span>
        </h3>

        <p className="text-xs text-slate-300 leading-relaxed">
          For any anatomical joint with vertex $B$ connected to adjacent landmarks $A$ and $C$ 
          (such as Shoulder $A$, Elbow $B$, and Wrist $C$), the planar angle $\theta$ is formulated 
          via Euclidean vector algebra:
        </p>

        {/* Math Block Card */}
        <div className="p-4 rounded-xl bg-black/50 border border-white/10 font-mono text-xs space-y-2 text-indigo-200">
          <div>1. Compute limb directional vectors:</div>
          <div className="pl-4 text-slate-300">
            <strong>u</strong> = A - B = (x_A - x_B, y_A - y_B)<br/>
            <strong>v</strong> = C - B = (x_C - x_B, y_C - y_B)
          </div>
          <div>2. Calculate Euclidean dot product and L2 magnitudes:</div>
          <div className="pl-4 text-slate-300">
            <strong>u</strong> &bull; <strong>v</strong> = u_x &bull; v_x + u_y &bull; v_y<br/>
            ||<strong>u</strong>|| = sqrt(u_x&sup2; + u_y&sup2;), &nbsp; ||<strong>v</strong>|| = sqrt(v_x&sup2; + v_y&sup2;)
          </div>
          <div>3. Evaluate clamped inverse cosine:</div>
          <div className="pl-4 text-cyan-300">
            cos(&theta;) = clamp( (<strong>u</strong> &bull; <strong>v</strong>) / (||<strong>u</strong>|| &bull; ||<strong>v</strong>||), -1.0, 1.0 )<br/>
            &theta; (degrees) = arccos( cos(&theta;) ) &times; (180 / &pi;)
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          <strong>Numerical Precision & Degeneracy Safeguards:</strong> Floating point precision can yield 
          dot product ratios such as $1.0000000002$, which would cause undefined mathematical errors in standard 
          inverse cosine functions. Strict clamping to $[-1.0, 1.0]$ guarantees finite angles in the range $[0.0^\circ, 180.0^\circ]$. 
          If any vector length drops below $10^{-6}$ (coincident joints) or if landmark visibility falls below the 
          user-configured threshold, the measurement is marked as invalid rather than fabricating false numbers.
        </p>
      </div>

      {/* Landmark Topology */}
      <div className="p-6 rounded-2xl bg-[#0d1322] border border-white/5 space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
          <Layers className="w-4 h-4 text-violet-400" />
          <span>33-Node BlazePose Landmark Topology</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <span className="font-semibold text-indigo-300">Upper Body Keypoints</span>
            <ul className="space-y-1 text-slate-400 font-mono text-[11px]">
              <li>&bull; Left / Right Shoulders (Indices 11, 12)</li>
              <li>&bull; Left / Right Elbows (Indices 13, 14)</li>
              <li>&bull; Left / Right Wrists (Indices 15, 16)</li>
              <li>&bull; Left / Right Hands (Indices 17, 18, 19, 20)</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <span className="font-semibold text-cyan-300">Lower Body Keypoints</span>
            <ul className="space-y-1 text-slate-400 font-mono text-[11px]">
              <li>&bull; Left / Right Hips (Indices 23, 24)</li>
              <li>&bull; Left / Right Knees (Indices 25, 26)</li>
              <li>&bull; Left / Right Ankles (Indices 27, 28)</li>
              <li>&bull; Left / Right Heels & Feet (Indices 29, 30, 31, 32)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Academic Limitations */}
      <div className="p-6 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
        <h3 className="text-sm font-semibold text-amber-200 flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          <span>Known Limitations & Scientific Integrity</span>
        </h3>

        <ul className="space-y-2 text-xs text-amber-300/80 leading-relaxed list-disc list-inside">
          <li>
            <strong>Planar Foreshortening:</strong> Because estimation is performed from monocular 2D video frames, 
            movements occurring outside the camera's orthogonal plane (e.g. rotation in transverse plane) will suffer 
            geometric foreshortening.
          </li>
          <li>
            <strong>Non-Clinical Scope:</strong> This system does not use calibrated multi-camera infrared mocap rigs 
            (like Vicon or Qualisys) and is intended solely for educational, research, and portfolio demonstrations.
          </li>
          <li>
            <strong>Occlusion & Clothing:</strong> Heavy winter jackets or self-occlusion (limbs crossing behind torso) 
            can reduce confidence scores, in which case the system safely drops unconfident measurements.
          </li>
        </ul>
      </div>

      {/* Future Research Scope */}
      <div className="p-6 rounded-2xl bg-[#0d1322] border border-white/5 space-y-3">
        <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Future Research Scope</span>
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Future extensions could incorporate multi-view camera calibration for true 3D triangulated joint coordinates, 
          SMPL parametric mesh fitting for body volume estimation, and dynamic inverse physics models to estimate joint torques 
          and ground reaction forces.
        </p>
      </div>
    </div>
  );
};
