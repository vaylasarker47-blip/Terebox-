import React, { useState } from 'react';
import {
  Download,
  RotateCcw,
  Play,
  User,
  Layers,
  FileCode,
  HardDrive,
  Radio,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { ResolveResult } from '../types';

interface VideoInfoCardProps {
  data: ResolveResult;
  onPlay: () => void;
  onResolveAnother: () => void;
}

export const VideoInfoCard: React.FC<VideoInfoCardProps> = ({
  data,
  onPlay,
  onResolveAnother,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyStream = async () => {
    if (!data.stream_url) return;
    try {
      await navigator.clipboard.writeText(data.stream_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Copy error:', err);
    }
  };

  // Only render download button when a valid direct download URL is present
  const hasDirectDownload = Boolean(
    data.direct_download_url &&
      data.direct_download_url.startsWith('http') &&
      !data.direct_download_url.includes('.m3u8')
  );

  return (
    <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-7 shadow-xl">
      {/* Top badges */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wide">
          {data.format || 'MP4'}
        </span>

        {data.is_hls && (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1">
            <Radio className="w-3 h-3 animate-pulse" />
            <span>HLS Adaptive Stream</span>
          </span>
        )}

        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          {data.quality || 'HD Quality'}
        </span>
      </div>

      {/* Title */}
      <h2 className="text-xl sm:text-2xl font-bold text-slate-100 mb-2 leading-snug break-words">
        {data.title || 'TeraBox Shared Video'}
      </h2>

      {/* Author & Source */}
      <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 mb-5">
        <User className="w-4 h-4 text-slate-500" />
        <span>Contributor:</span>
        <span className="text-slate-200 font-medium">{data.author || 'TeraBox Contributor'}</span>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-950/60 border border-slate-800/80 rounded-xl mb-6 text-xs">
        <div className="flex flex-col gap-1">
          <span className="text-slate-500 flex items-center gap-1">
            <HardDrive className="w-3.5 h-3.5" />
            <span>File Size / Quality</span>
          </span>
          <span className="font-semibold text-slate-200">{data.quality || data.size || 'HD Stream'}</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-slate-500 flex items-center gap-1">
            <FileCode className="w-3.5 h-3.5" />
            <span>Container Format</span>
          </span>
          <span className="font-semibold text-slate-200 uppercase">{data.format || 'MP4'}</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-slate-500 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Streaming Type</span>
          </span>
          <span className="font-semibold text-slate-200">
            {data.is_hls ? 'HLS / M3U8' : 'Direct Progressive'}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-slate-500 flex items-center gap-1">
            <Radio className="w-3.5 h-3.5" />
            <span>Playback Engine</span>
          </span>
          <span className="font-semibold text-emerald-400">HTML5 + HLS.js</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Play control */}
        <button
          type="button"
          onClick={onPlay}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-semibold text-sm transition-all shadow-md shadow-blue-600/20 cursor-pointer min-h-[44px]"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Play Video</span>
        </button>

        {/* Download Button (Rendered ONLY when API returns legitimate direct-download URL) */}
        {hasDirectDownload && data.direct_download_url && (
          <a
            href={data.direct_download_url}
            target="_blank"
            rel="noreferrer noopener"
            download={data.title || 'video.mp4'}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-semibold text-sm transition-all shadow-md shadow-emerald-600/20 min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>Download Video</span>
          </a>
        )}

        {/* Copy Stream URL */}
        {data.stream_url && (
          <button
            type="button"
            onClick={handleCopyStream}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white font-medium text-sm border border-slate-700 transition-all cursor-pointer min-h-[44px]"
            title="Copy stream URL"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400">Copied Link!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-400" />
                <span>Copy Stream URL</span>
              </>
            )}
          </button>
        )}

        {/* Download Another Media button */}
        <button
          type="button"
          onClick={onResolveAnother}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800/60 hover:bg-slate-800 active:scale-95 text-slate-300 hover:text-white font-medium text-sm border border-slate-700/60 transition-all ml-auto cursor-pointer min-h-[44px]"
        >
          <RotateCcw className="w-4 h-4 text-blue-400" />
          <span>Download Another Media</span>
        </button>
      </div>
    </div>
  );
};
