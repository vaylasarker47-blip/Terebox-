import React from 'react';
import { AlertCircle, RefreshCw, HelpCircle } from 'lucide-react';

interface ErrorMessageProps {
  error: string;
  details?: string;
  onRetry: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  error,
  details,
  onRetry,
}) => {
  return (
    <div className="w-full bg-red-950/20 border border-red-500/30 rounded-2xl p-5 sm:p-6 shadow-xl text-left">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0 mt-0.5">
          <AlertCircle className="w-5 h-5 text-red-400" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-red-200 mb-1">
            Resolution Error
          </h3>
          <p className="text-sm text-red-300/90 leading-relaxed mb-3">
            {error || 'Unable to resolve the provided TeraBox URL.'}
          </p>

          {details && (
            <div className="p-3 rounded-lg bg-red-950/40 border border-red-900/40 font-mono text-xs text-red-300/80 mb-3 break-all">
              {details}
            </div>
          )}

          {/* Helpful suggestions */}
          <div className="text-xs text-slate-400 space-y-1 mb-4">
            <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1">
              <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
              <span>Common troubleshooting steps:</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-slate-400">
              <li>Ensure the TeraBox link is set to <strong>Public</strong> (not password-protected or private).</li>
              <li>Verify the share link is valid (e.g., <code>https://terabox.com/s/...</code> or <code>https://1024tera.com/s/...</code>).</li>
              <li>Single-use signed streams may expire after a short duration and require re-resolving.</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
