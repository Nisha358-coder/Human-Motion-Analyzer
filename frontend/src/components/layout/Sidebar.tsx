import React from 'react';
import { 
  LayoutDashboard, 
  Activity, 
  LineChart, 
  History, 
  BookOpen, 
  Server, 
  Sparkles,
  Layers
} from 'lucide-react';
import { PageId } from '../../types';

interface SidebarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  hasActiveAnalysis: boolean;
  backendOnline: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  hasActiveAnalysis,
  backendOnline
}) => {
  const navItems: { id: PageId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'analysis', label: 'Motion Analysis', icon: <Activity className="w-4 h-4" />, badge: 'Upload' },
    { id: 'results', label: 'Results Dashboard', icon: <LineChart className="w-4 h-4" />, badge: hasActiveAnalysis ? 'Active' : undefined },
    { id: 'history', label: 'Results History', icon: <History className="w-4 h-4" /> },
    { id: 'about', label: 'About / Methodology', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'status', label: 'System Status', icon: <Server className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-64 bg-[#090d16] border-r border-white/5 flex flex-col shrink-0 select-none">
      {/* Brand & Logo */}
      <div className="p-5 border-b border-white/5 flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
          <Layers className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center space-x-1.5">
            <span className="font-semibold text-white tracking-tight text-sm">MOTION ANALYZER</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-medium">v1.0</span>
          </div>
          <p className="text-[11px] text-slate-400 font-normal">Visual Computing Research</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold text-slate-300 tracking-wider uppercase">
          Workspace
        </div>

        {navItems.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className={isActive ? 'text-indigo-400' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                  item.badge === 'Active'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-white/5 text-slate-400'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Research Lab Badge & Status Footer */}
      <div className="p-4 border-t border-white/5 bg-black/20">
        <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5 mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-slate-300 flex items-center space-x-1.5">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>Inference Engine</span>
            </span>
            <span className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-rose-500'}`} />
          </div>
          <p className="text-[10px] text-slate-300 leading-relaxed font-mono">
            BlazePose 33-Node + Vector Geometry
          </p>
        </div>

        <div className="text-[10px] text-slate-400 text-center font-mono">
          B.Tech CSE Capstone Project
        </div>
      </div>
    </aside>
  );
};

