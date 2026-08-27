/**
 * Flow AI - Chat Rendering & Message Formatting Module
 */

export const ChatManager = {
  container: null,
  scrollArea: null,
  typingIndicator: null,

  init({ containerId, scrollAreaId, typingIndicatorId }) {
    this.container = document.getElementById(containerId);
    this.scrollArea = document.getElementById(scrollAreaId);
    this.typingIndicator = document.getElementById(typingIndicatorId);
  },

  scrollToBottom() {
    if (this.scrollArea) {
      this.scrollArea.scrollTop = this.scrollArea.scrollHeight;
    }
  },

  showTyping() {
    if (this.typingIndicator) {
      this.typingIndicator.classList.remove('hidden');
      this.scrollToBottom();
    }
  },

  hideTyping() {
    if (this.typingIndicator) {
      this.typingIndicator.classList.add('hidden');
    }
  },

  clearMessages() {
    if (this.container) {
      this.container.innerHTML = '';
    }
  },

  renderUserMessage(text, attachments = []) {
    if (!this.container) return;

    const row = document.createElement('div');
    row.className = 'message-row user-row';

    let attachmentHtml = '';
    if (attachments && attachments.length > 0) {
      attachmentHtml = attachments.map(att => `
        <div class="file-chip" style="margin-top: 0.5rem; display: inline-flex;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><polyline points="13 2 13 9 20 9"></polyline></svg>
          <span>${this.escapeHtml(att.original_name || att.name || 'attachment')}</span>
        </div>
      `).join('');
    }

    row.innerHTML = `
      <div class="user-meta">
        <img src="assets/sarah.jpg" alt="Sarah" class="msg-avatar">
        <div class="msg-author-info">
          <span class="author-name">Sarah</span>
          <span class="author-role user-role">User</span>
        </div>
      </div>
      <div class="bubble user-bubble">
        <div class="msg-content">${this.escapeHtml(text)}</div>
        ${attachmentHtml}
      </div>
    `;

    this.container.appendChild(row);
    this.scrollToBottom();
  },

  renderAiMessage(text, meta = {}) {
    if (!this.container) return null;

    const row = document.createElement('div');
    row.className = 'message-row ai-row';

    const intentBadge = meta.intent?.primary_intent 
      ? `<span class="intent-tag">${meta.intent.primary_intent.replace('_', ' ')}</span>` 
      : '';

    row.innerHTML = `
      <div class="ai-meta">
        <div class="ai-avatar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M7 8H16M7 12H13M7 16H10" stroke="#00F2FE" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
        </div>
        <div class="msg-author-info">
          <span class="author-name">Flow AI</span>
          <span class="author-role ai-role">AI Assistant</span>
          ${intentBadge}
        </div>
      </div>
      <div class="bubble ai-bubble">
        <div class="msg-content">${this.formatMarkdown(text)}</div>
        <div class="msg-actions">
          <button class="msg-action-btn copy-msg-btn" title="Copy response">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            <span>Copy</span>
          </button>
        </div>
      </div>
    `;

    // Copy event listener
    const copyBtn = row.querySelector('.copy-msg-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.querySelector('span').textContent = 'Copied!';
          setTimeout(() => {
            copyBtn.querySelector('span').textContent = 'Copy';
          }, 2000);
        });
      });
    }

    this.container.appendChild(row);
    this.scrollToBottom();
    return row.querySelector('.msg-content');
  },

  streamText(fullText, meta = {}, onComplete = null) {
    const bubbleElement = this.renderAiMessage('', meta);
    if (!bubbleElement) {
      if (onComplete) onComplete();
      return;
    }

    const words = fullText.split(' ');
    let index = 0;

    const interval = setInterval(() => {
      if (index < words.length) {
        const chunk = words.slice(0, index + 1).join(' ');
        bubbleElement.innerHTML = this.formatMarkdown(chunk);
        this.scrollToBottom();
        index++;
      } else {
        clearInterval(interval);
        bubbleElement.innerHTML = this.formatMarkdown(fullText);
        this.scrollToBottom();
        if (onComplete) onComplete();
      }
    }, 28);
  },

  formatMarkdown(str) {
    if (!str) return '';

    // Handle code blocks ```lang ... ```
    let html = str.replace(/```([a-zA-Z]*)\n([\s\S]*?)```/g, (match, lang, code) => {
      const escapedCode = this.escapeHtml(code.trim());
      return `<pre class="code-block"><div class="code-header"><span>${lang || 'code'}</span><button class="copy-code-btn" onclick="navigator.clipboard.writeText(this.parentElement.nextElementSibling.textContent)">Copy</button></div><code>${escapedCode}</code></pre>`;
    });

    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Italic
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    // Inline code `code`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Headings ###
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    // Bullet lists
    html = html.replace(/^\s*[-•]\s+(.*$)/gim, '<li>$1</li>');
    // Wrap consecutive <li> into <ul>
    html = html.replace(/(<li>.*<\/li>(\n| )*)+/g, '<ul>$&</ul>');
    // Newlines
    html = html.replace(/\n/g, '<br>');
    // Clean up br after headings/code/lists
    html = html.replace(/<\/h[1-3]><br>/g, (m) => m.slice(0, -4));
    html = html.replace(/<\/pre><br>/g, '</pre>');
    html = html.replace(/<\/ul><br>/g, '</ul>');

    return html;
  },

  escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },
};
