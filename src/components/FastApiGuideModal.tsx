import React, { useState } from 'react';
import { X, Terminal, Check, Copy, Code2, Server, Shield } from 'lucide-react';

interface FastApiGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FastApiGuideModal: React.FC<FastApiGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const runCommand = `pip install -r requirements.txt\nuvicorn app:app --host 0.0.0.0 --port 8000`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Server className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100">
              Python FastAPI Backend Architecture
            </h3>
            <p className="text-xs text-slate-400">
              Complete standalone backend with dynamic token generation & rate limiting
            </p>
          </div>
        </div>

        {/* Overview */}
        <div className="space-y-4 text-xs sm:text-sm text-slate-300">
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
            <h4 className="font-semibold text-slate-200 mb-2 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>Token Flow & Architecture Details</span>
            </h4>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400 text-xs">
              <li><strong>Dynamic Timestamp:</strong> Requests <code>https://getindevice.com/api/token/?_t=Date.now()</code> dynamically per request.</li>
              <li><strong>Session Extraction:</strong> Extracts <code>token</code> from response body and passes it via <code>X-Request-Token</code> header to <code>https://getindevice.com/api/download/</code>.</li>
              <li><strong>Safe Normalization:</strong> Never leaks internal tokens or cookies to the frontend client.</li>
              <li><strong>HLS Stream Compatibility:</strong> Resolves adaptive <code>.m3u8</code> manifests and direct video streams.</li>
            </ul>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-blue-400" />
                <span>Running FastAPI Locally (Port 8000)</span>
              </span>
              <button
                onClick={() => copyToClipboard(runCommand, 'run')}
                className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
              >
                {copiedCode === 'run' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode === 'run' ? 'Copied' : 'Copy Command'}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto">
              {runCommand}
            </pre>
          </div>

          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300">
            <strong>Project Files Provided:</strong> <code>app.py</code>, <code>requirements.txt</code>, <code>templates/index.html</code>, <code>static/style.css</code>, <code>static/app.js</code>.
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
