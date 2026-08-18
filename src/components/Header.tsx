import React from 'react';
import { PlayCircle, ShieldCheck, Terminal, Sparkles } from 'lucide-react';

interface HeaderProps {
  onOpenFastApiModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenFastApiModal }) => {
  return (
    <header className="w-full border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <PlayCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-slate-100 tracking-tight">TeraBox</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Stream Resolver
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              HLS Player & Metadata Extractor for Public Content
            </p>
          </div>
        </div>

        {/* Right tools */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Authorized Token Flow</span>
          </div>

          <button
            onClick={onOpenFastApiModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-medium transition-all"
            title="View FastAPI Backend Architecture"
          >
            <Terminal className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">FastAPI Backend</span>
          </button>
        </div>
      </div>
    </header>
  );
};
