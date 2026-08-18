import React from 'react';
import { History, Play, Trash2, ExternalLink } from 'lucide-react';
import { HistoryItem } from '../types';

interface RecentListProps {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
}

export const RecentList: React.FC<RecentListProps> = ({
  history,
  onSelect,
  onClear,
}) => {
  if (history.length === 0) return null;

  return (
    <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-slate-200 font-semibold text-sm">
          <History className="w-4 h-4 text-blue-400" />
          <span>Recently Resolved Media</span>
          <span className="text-xs text-slate-500 font-normal">({history.length})</span>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-400 transition-colors"
          title="Clear recent history"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {history.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect(item)}
            className="group p-3.5 rounded-xl bg-slate-950/60 hover:bg-slate-800/60 border border-slate-800/80 hover:border-slate-700 transition-all cursor-pointer text-left flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono text-[10px] uppercase font-bold border border-blue-500/20">
                  {item.format || 'MP4'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {new Date(item.timestamp).toLocaleDateString()}
                </span>
              </div>
              <h4 className="text-xs font-semibold text-slate-200 group-hover:text-blue-300 transition-colors line-clamp-2 mb-1">
                {item.title}
              </h4>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-800/60">
              <span>{item.quality || 'HD'}</span>
              <span className="flex items-center gap-1 text-blue-400 font-medium">
                <Play className="w-3 h-3 fill-current" />
                <span>Play</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
