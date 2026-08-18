import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { UrlInputBox } from './components/UrlInputBox';
import { LoadingIndicator } from './components/LoadingIndicator';
import { VideoPlayer } from './components/VideoPlayer';
import { VideoInfoCard } from './components/VideoInfoCard';
import { ErrorMessage } from './components/ErrorMessage';
import { RecentList } from './components/RecentList';
import { FastApiGuideModal } from './components/FastApiGuideModal';
import { ResolveResult, HistoryItem, ResolutionStage } from './types';

const STORAGE_KEY = 'terabox_resolver_recent_history';

export default function App() {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [stage, setStage] = useState<ResolutionStage>('idle');
  const [result, setResult] = useState<ResolveResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | undefined>(undefined);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isFastApiModalOpen, setIsFastApiModalOpen] = useState(false);

  const playerCardRef = useRef<HTMLDivElement | null>(null);
  const inputSectionRef = useRef<HTMLDivElement | null>(null);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Failed to read recent history:', e);
    }
  }, []);

  // Save history to localStorage
  const saveToHistory = (item: ResolveResult, sourceUrl: string) => {
    try {
      const historyItem: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        url: sourceUrl,
        title: item.title,
        author: item.author,
        format: item.format,
        quality: item.quality,
        is_hls: item.is_hls,
        stream_url: item.stream_url,
        direct_download_url: item.direct_download_url,
        timestamp: Date.now(),
      };

      const updated = [historyItem, ...history.filter((h) => h.url !== sourceUrl)].slice(0, 8);
      setHistory(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save to history:', e);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleResolve = async (urlToResolve?: string) => {
    const targetUrl = (urlToResolve || url).trim();

    if (!targetUrl) {
      setError('Please provide a valid TeraBox URL.');
      setErrorDetails(undefined);
      return;
    }

    setIsLoading(true);
    setError(null);
    setErrorDetails(undefined);
    setResult(null);
    setStage('token');

    try {
      // Stage 1 -> 2 progression for visual clarity
      setTimeout(() => setStage('resolving'), 600);
      setTimeout(() => setStage('streaming'), 1400);

      const response = await fetch('/api/resolve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: targetUrl }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.detail || `Server returned HTTP ${response.status}`);
      }

      setStage('ready');
      setResult(data);
      saveToHistory(data, targetUrl);

      // Scroll smoothly to player
      setTimeout(() => {
        if (playerCardRef.current) {
          playerCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 200);
    } catch (err: any) {
      setStage('error');
      setError(err.message || 'An unexpected error occurred while resolving the link.');
      setErrorDetails(err.details || undefined);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlay = () => {
    if (playerCardRef.current) {
      playerCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const videoEl = playerCardRef.current.querySelector('video');
      if (videoEl) {
        videoEl.play().catch(() => {});
      }
    }
  };

  const handleResolveAnother = () => {
    setResult(null);
    setError(null);
    setUrl('');
    setStage('idle');
    if (inputSectionRef.current) {
      inputSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectRecent = (item: HistoryItem) => {
    setUrl(item.url);
    setResult({
      success: true,
      title: item.title,
      author: item.author,
      format: item.format,
      quality: item.quality,
      size: null,
      is_hls: item.is_hls,
      stream_url: item.stream_url,
      direct_download_url: item.direct_download_url,
    });
    setError(null);
    setTimeout(() => {
      if (playerCardRef.current) {
        playerCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      {/* Header */}
      <Header onOpenFastApiModal={() => setIsFastApiModalOpen(true)} />

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
        {/* Input section */}
        <div ref={inputSectionRef}>
          <UrlInputBox
            url={url}
            setUrl={setUrl}
            onResolve={handleResolve}
            isLoading={isLoading}
          />
        </div>

        {/* Loading Indicator */}
        {isLoading && <LoadingIndicator stage={stage} />}

        {/* Error Alert */}
        {error && !isLoading && (
          <ErrorMessage
            error={error}
            details={errorDetails}
            onRetry={() => handleResolve()}
          />
        )}

        {/* Video Player & Info Card (When resolved) */}
        {result && !isLoading && (
          <div ref={playerCardRef} className="flex flex-col gap-6 scroll-mt-20">
            {/* HTML5 + HLS Player */}
            <VideoPlayer
              streamUrl={result.stream_url}
              isHls={result.is_hls}
              title={result.title}
              thumbnail={result.thumbnail}
              autoPlay={false}
            />

            {/* Video Info Card */}
            <VideoInfoCard
              data={result}
              onPlay={handlePlay}
              onResolveAnother={handleResolveAnother}
            />
          </div>
        )}

        {/* Recent Resolutions */}
        <RecentList
          history={history}
          onSelect={handleSelectRecent}
          onClear={clearHistory}
        />
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-800/80 bg-slate-950 py-6 mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>TeraBox Stream Resolver • Supports public video streams with authorized token session</p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsFastApiModalOpen(true)}
              className="text-slate-400 hover:text-blue-400 transition-colors"
            >
              Backend Specs
            </button>
            <span>•</span>
            <span>HLS.js Playback Engine</span>
          </div>
        </div>
      </footer>

      {/* FastAPI Architecture Guide Modal */}
      <FastApiGuideModal
        isOpen={isFastApiModalOpen}
        onClose={() => setIsFastApiModalOpen(false)}
      />
    </div>
  );
}
