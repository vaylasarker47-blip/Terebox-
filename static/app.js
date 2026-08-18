document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('resolveForm');
  const urlInput = document.getElementById('teraboxUrl');
  const pasteBtn = document.getElementById('pasteBtn');
  const clearBtn = document.getElementById('clearBtn');
  const submitBtn = document.getElementById('submitBtn');
  const sampleChips = document.querySelectorAll('.sample-chip');

  const loadingState = document.getElementById('loadingState');
  const loadingStageTitle = document.getElementById('loadingStageTitle');
  const loadingStageDesc = document.getElementById('loadingStageDesc');
  const step1 = document.getElementById('step1');
  const step2 = document.getElementById('step2');
  const step3 = document.getElementById('step3');

  const errorCard = document.getElementById('errorCard');
  const errorTitle = document.getElementById('errorTitle');
  const errorMessage = document.getElementById('errorMessage');
  const errorDismissBtn = document.getElementById('errorDismissBtn');

  const resultSection = document.getElementById('resultSection');
  const videoPlayer = document.getElementById('videoPlayer');
  const playerFallback = document.getElementById('playerFallbackAlert');

  const videoTitle = document.getElementById('videoTitle');
  const videoAuthor = document.getElementById('videoAuthor');
  const videoFormat = document.getElementById('videoFormat');
  const videoHlsBadge = document.getElementById('videoHlsBadge');
  const videoQuality = document.getElementById('videoQuality');
  const videoSize = document.getElementById('videoSize');
  const streamProtocol = document.getElementById('streamProtocol');
  const streamStatus = document.getElementById('streamStatus');

  const playBtn = document.getElementById('playBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const resolveAnotherBtn = document.getElementById('resolveAnotherBtn');

  let hlsInstance = null;

  // Toggle clear button on input
  urlInput.addEventListener('input', () => {
    clearBtn.style.display = urlInput.value ? 'inline-flex' : 'none';
  });

  // Paste from clipboard
  pasteBtn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        urlInput.value = text.trim();
        clearBtn.style.display = urlInput.value ? 'inline-flex' : 'none';
        urlInput.focus();
      } else {
        urlInput.focus();
      }
    } catch (e) {
      console.warn('Clipboard read error:', e);
      urlInput.focus();
    }
  });

  // Clear button
  clearBtn.addEventListener('click', () => {
    urlInput.value = '';
    clearBtn.style.display = 'none';
    urlInput.focus();
  });

  // Sample Chips
  sampleChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      urlInput.value = chip.getAttribute('data-url') || '';
      clearBtn.style.display = 'inline-flex';
      form.requestSubmit();
    });
  });

  // Reset to resolve another
  resolveAnotherBtn.addEventListener('click', () => {
    resultSection.style.display = 'none';
    destroyPlayer();
    urlInput.value = '';
    clearBtn.style.display = 'none';
    urlInput.focus();
  });

  // Dismiss error
  errorDismissBtn.addEventListener('click', () => {
    errorCard.style.display = 'none';
  });

  // Play button click
  playBtn.addEventListener('click', () => {
    if (videoPlayer) {
      videoPlayer.play().catch((err) => {
        console.warn('Autoplay prevented:', err);
      });
      videoPlayer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  function destroyPlayer() {
    if (hlsInstance) {
      hlsInstance.destroy();
      hlsInstance = null;
    }
    if (videoPlayer) {
      videoPlayer.pause();
      videoPlayer.removeAttribute('src');
      videoPlayer.load();
    }
    playerFallback.style.display = 'none';
  }

  function setupPlayer(streamUrl, isHls) {
    destroyPlayer();

    if (!streamUrl) {
      playerFallback.style.display = 'flex';
      return;
    }

    if (isHls) {
      if (typeof Hls !== 'undefined' && Hls.isSupported()) {
        hlsInstance = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          xhrSetup: (xhr) => {
            xhr.withCredentials = false;
          },
        });
        hlsInstance.loadSource(streamUrl);
        hlsInstance.attachMedia(videoPlayer);

        hlsInstance.on(Hls.Events.ERROR, (event, data) => {
          if (data.fatal) {
            console.error('HLS fatal error:', data);
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                hlsInstance.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                hlsInstance.recoverMediaError();
                break;
              default:
                destroyPlayer();
                playerFallback.style.display = 'flex';
                break;
            }
          }
        });
      } else if (videoPlayer.canPlayType('application/vnd.apple.mpegurl')) {
        // Native Safari / iOS HLS support
        videoPlayer.src = streamUrl;
      } else {
        playerFallback.style.display = 'flex';
      }
    } else {
      // Direct MP4
      videoPlayer.src = streamUrl;
    }
  }

  // Handle Form Submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = urlInput.value.trim();

    if (!url) {
      showError('Empty URL', 'Please enter a valid TeraBox link.');
      return;
    }

    // UI Loading State
    errorCard.style.display = 'none';
    resultSection.style.display = 'none';
    loadingState.style.display = 'block';
    submitBtn.disabled = true;

    // Simulate multi-stage visual progress
    setLoadingStage('Authorizing Session...', 'Requesting dynamic token from resolver', 1);

    try {
      setTimeout(() => {
        setLoadingStage('Resolving Media Data...', 'Connecting to download resolver endpoint', 2);
      }, 500);

      setTimeout(() => {
        setLoadingStage('Preparing Video Stream...', 'Parsing HLS manifest and stream metadata', 3);
      }, 1200);

      const response = await fetch('/api/resolve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.detail || data.error || `HTTP error ${response.status}`);
      }

      // Populate UI with metadata
      videoTitle.textContent = data.title || 'TeraBox Video';
      videoAuthor.textContent = data.author || 'TeraBox Contributor';
      videoFormat.textContent = (data.format || 'mp4').toUpperCase();
      videoQuality.textContent = data.quality || 'HD';
      videoSize.textContent = data.size || data.quality || 'Not specified';
      streamProtocol.textContent = data.is_hls ? 'HLS (Adaptive Stream)' : 'Direct Video (MP4)';
      videoHlsBadge.style.display = data.is_hls ? 'inline-block' : 'none';

      // Download button check: only show if direct download URL is present
      if (data.direct_download_url && data.direct_download_url.startsWith('http')) {
        downloadBtn.href = data.direct_download_url;
        downloadBtn.style.display = 'inline-flex';
      } else {
        downloadBtn.style.display = 'none';
      }

      // Setup Video Player
      setupPlayer(data.stream_url, data.is_hls);

      // Hide loading, show results
      loadingState.style.display = 'none';
      resultSection.style.display = 'flex';
      resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      console.error('Resolve failed:', err);
      loadingState.style.display = 'none';
      showError(
        'Resolution Error',
        err.message || 'Could not resolve the TeraBox URL. Please make sure the link is public and accessible.'
      );
    } finally {
      submitBtn.disabled = false;
    }
  });

  function setLoadingStage(title, desc, stepNum) {
    loadingStageTitle.textContent = title;
    loadingStageDesc.textContent = desc;

    step1.classList.toggle('active', stepNum >= 1);
    step2.classList.toggle('active', stepNum >= 2);
    step3.classList.toggle('active', stepNum >= 3);
  }

  function showError(title, message) {
    errorTitle.textContent = title;
    errorMessage.textContent = message;
    errorCard.style.display = 'flex';
    errorCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});
