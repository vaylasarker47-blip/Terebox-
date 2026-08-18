import React from 'react';
import { KeyRound, Server, Film, CheckCircle2 } from 'lucide-react';
import { ResolutionStage } from '../types';

interface LoadingIndicatorProps {
  stage: ResolutionStage;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({ stage }) => {
  const stages = [
    {
      id: 'token',
      label: '1. Dynamic Token',
      description: 'Generating millisecond timestamp & requesting authorization token',
      icon: KeyRound,
    },
    {
      id: 'resolving',
      label: '2. Querying Resolver',
      description: 'Querying resolver endpoint with X-Request-Token verification',
      icon: Server,
    },
    {
      id: 'streaming',
      label: '3. Stream Extraction',
      description: 'Extracting HLS m3u8 playlist manifest and video parameters',
      icon: Film,
    },
  ];

  const getStageIndex = (s: ResolutionStage) => {
    switch (s) {
      case 'token':
        return 0;
      case 'resolving':
        return 1;
      case 'streaming':
      case 'ready':
        return 2;
      default:
        return 0;
    }
  };

  const currentIndex = getStageIndex(stage);

  return (
    <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl text-center">
      {/* Central Spinner */}
      <div className="relative w-16 h-16 mx-auto mb-5 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
        <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
        <Film className="w-6 h-6 text-blue-400 animate-pulse" />
      </div>

      <h3 className="text-lg font-bold text-slate-100 mb-1">
        Resolving TeraBox Media Stream...
      </h3>
      <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto mb-6">
        Securely validating URL parameters and negotiating authorized stream endpoints.
      </p>

      {/* Step indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
        {stages.map((st, idx) => {
          const Icon = st.icon;
          const isDone = idx < currentIndex;
          const isActive = idx === currentIndex;

          return (
            <div
              key={st.id}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                isActive
                  ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                  : isDone
                  ? 'bg-slate-950/60 border-slate-800 text-emerald-400'
                  : 'bg-slate-950/30 border-slate-800/40 text-slate-600'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-blue-400 animate-bounce' : 'text-slate-600'
                    }`}
                  />
                )}
                <span className="text-xs font-semibold">{st.label}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">
                {st.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
