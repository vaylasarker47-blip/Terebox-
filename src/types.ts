export interface VideoSource {
  quality: string;
  format: string;
  is_hls: boolean;
  stream_url: string;
  direct_url?: string | null;
}

export interface ResolveResult {
  success: boolean;
  title: string;
  author: string;
  format: string;
  quality: string;
  size: string | null;
  is_hls: boolean;
  stream_url: string;
  direct_download_url?: string | null;
  thumbnail?: string | null;
  videos?: VideoSource[];
  resolvedAt?: number;
}

export interface HistoryItem {
  id: string;
  url: string;
  title: string;
  author: string;
  format: string;
  quality: string;
  is_hls: boolean;
  stream_url: string;
  direct_download_url?: string | null;
  timestamp: number;
}

export type ResolutionStage = 'idle' | 'token' | 'resolving' | 'streaming' | 'ready' | 'error';
