import React, { useState } from 'react';
import { Clipboard, ArrowRight, X, Link2, Sparkles } from 'lucide-react';

interface UrlInputBoxProps {
  url: string;
  setUrl: (val: string) => void;
  onResolve: (urlToResolve?: string) => void;
  isLoading: boolean;
}

const SAMPLE_LINKS = [
  {
    name: 'Sample Video 1',
    url: 'https://terabox.app/s/1BOOMEX_DEMO_SAMPLE',
  },
  {
    name: 'Sample Video 2',
    url: 'https://1024tera.com/s/1NATURE_STREAM_4K',
  },
];

export const UrlInputBox: React.FC<UrlInputBoxProps> = ({
  url,
  setUrl,
  onResolve,
  isLoading,
}) => {
  const [pasteNotice, setPasteNotice] = useState(false);

  const handlePaste = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const clipboardText = await navigator.clipboard.readText();
        if (clipboardText) {
          setUrl(clipboardText.trim());
          setPasteNotice(true);
          setTimeout(() => setPasteNotice(false), 2000);
        }
      }
    } catch (err) {
      console.warn('Clipboard read permission denied or unavailable:', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || isLoading) return;
    onResolve();
  };

  return (
    <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-7 shadow-xl shadow-slate-950/40 relative overflow-hidden">
      {/* Decorative backdrop glow */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 rounded-full bg-blue-500/5 blur-3xl pointer-events-none" />

      <div className="mb-5">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-100 mb-1 flex items-center gap-2">
          <span>Resolve TeraBox Video</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 font-medium border border-blue-500/20">
            Public & Authorized
          </span>
        </h2>
        <p className="text-sm text-slate-400">
          Paste a public TeraBox share link to extract stream metadata and play in full HD HLS.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative flex items-center">
          <div className="absolute left-4 text-slate-500 pointer-events-none">
            <Link2 className="w-5 h-5" />
          </div>

          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://terabox.com/s/1... or https://1024tera.com/s/..."
            className="w-full bg-slate-950/80 border border-slate-700/80 hover:border-slate-600 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 rounded-xl pl-11 pr-28 sm:pr-32 py-4 text-slate-100 placeholder-slate-500 text-sm sm:text-base transition-all outline-none"
            disabled={isLoading}
            autoFocus
          />

          {/* Action buttons inside input */}
          <div className="absolute right-2.5 flex items-center gap-1.5">
            {url && (
              <button
                type="button"
                onClick={() => setUrl('')}
                className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 rounded-lg transition-colors"
                title="Clear input"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handlePaste}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700 active:scale-95 border border-slate-700/60 rounded-lg transition-all"
              title="Paste from clipboard"
            >
              <Clipboard className="w-3.5 h-3.5 text-blue-400" />
              <span>{pasteNotice ? 'Pasted!' : 'Paste'}</span>
            </button>
          </div>
        </div>

        {/* Submit button & samples */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center flex-wrap gap-2 text-xs text-slate-400">
            <span className="text-slate-500 font-medium">Quick Test:</span>
            {SAMPLE_LINKS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setUrl(sample.url);
                  onResolve(sample.url);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-blue-300 border border-slate-700/50 transition-colors cursor-pointer flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-blue-400" />
                <span>{sample.name}</span>
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!url.trim() || isLoading}
            className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base shadow-lg shadow-blue-600/25 transition-all cursor-pointer min-h-[48px]"
          >
            <span>Resolve Video</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
