/**
 * Flow AI - UI & Interaction Controller Module
 */

export const UIManager = {
  toastContainer: null,
  recognition: null,
  isRecording: false,

  init() {
    this.toastContainer = document.getElementById('toast-container');
    this.initTheme();
    this.initSidebar();
    this.initSpeechRecognition();
  },

  showToast(message, type = 'info') {
    if (!this.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
      <span>${message}</span>
    `;
    this.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },

  initTheme() {
    const body = document.body;
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const themeText = document.getElementById('theme-text');
    const themeIcon = document.getElementById('theme-icon');

    const applyTheme = (theme) => {
      if (theme === 'dark') {
        body.classList.add('dark-theme');
        body.classList.remove('light-theme');
        if (themeToggleBtn) themeToggleBtn.setAttribute('aria-checked', 'true');
        if (themeText) themeText.textContent = 'Dark Theme';
        if (themeIcon) {
          themeIcon.innerHTML = `<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path>`;
        }
      } else {
        body.classList.add('light-theme');
        body.classList.remove('dark-theme');
        if (themeToggleBtn) themeToggleBtn.setAttribute('aria-checked', 'false');
        if (themeText) themeText.textContent = 'Light Theme';
        if (themeIcon) {
          themeIcon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
        }
      }
    };

    const saved = localStorage.getItem('flowai_theme') || 'light';
    applyTheme(saved);

    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const next = body.classList.contains('dark-theme') ? 'light' : 'dark';
        localStorage.setItem('flowai_theme', next);
        applyTheme(next);
        this.showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'info');
      });
    }
  },

  initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const toggleBtn = document.getElementById('sidebar-toggle-btn');

    const toggle = () => {
      if (sidebar) sidebar.classList.toggle('mobile-open');
      if (overlay) overlay.classList.toggle('active');
    };

    if (toggleBtn) toggleBtn.addEventListener('click', toggle);
    if (overlay) overlay.addEventListener('click', toggle);
  },

  initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
    }
  },

  startVoiceRecording(onTranscript, onStateChange) {
    const voiceModal = document.getElementById('voice-modal');
    const transcriptEl = document.getElementById('voice-transcript');
    if (voiceModal) voiceModal.classList.remove('hidden');

    if (!this.recognition) {
      if (transcriptEl) {
        transcriptEl.textContent = 'Speech recognition not supported in this browser. Simulated recording active.';
      }
      setTimeout(() => {
        onTranscript("Draft a social media post highlighting Flow AI features and key capabilities...");
      }, 1500);
      return;
    }

    try {
      this.recognition.start();
      this.isRecording = true;
      if (onStateChange) onStateChange(true);

      this.recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            onTranscript(event.results[i][0].transcript);
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        if (transcriptEl && interim) {
          transcriptEl.textContent = `"${interim}"`;
        }
      };

      this.recognition.onerror = (e) => {
        console.warn('Speech recognition error:', e);
        this.stopVoiceRecording();
      };
    } catch (e) {
      console.warn('Could not start recognition:', e);
    }
  },

  stopVoiceRecording() {
    const voiceModal = document.getElementById('voice-modal');
    if (voiceModal) voiceModal.classList.add('hidden');

    if (this.recognition && this.isRecording) {
      this.recognition.stop();
      this.isRecording = false;
    }
  },
};
