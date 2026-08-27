/**
 * Flow AI - Conversational AI Interface JavaScript
 * Implements interactive features: chat streaming, history search, theme toggle,
 * sidebar state, quick cards, modals, file attachments, and active conversation management.
 */

document.addEventListener('DOMContentLoaded', () => {
  // -------------------------------------------------------------------------
  // 1. DOM Elements Reference
  // -------------------------------------------------------------------------
  const body = document.body;
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');
  const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
  const logoutIconBtn = document.getElementById('logout-icon-btn');

  const newChatBtn = document.getElementById('new-chat-btn');
  const historyContainer = document.getElementById('history-container');
  const clearAllHistoryBtn = document.getElementById('clear-all-history-btn');
  const historyItems = document.querySelectorAll('.history-item');
  const noSearchResults = document.getElementById('no-search-results');

  const searchInput = document.getElementById('search-input');
  const searchClearBtn = document.getElementById('search-clear-btn');

  const userProfileMenuBtn = document.getElementById('user-profile-menu-btn');
  const userDropdown = document.getElementById('user-dropdown');
  const dropdownLogout = document.getElementById('dropdown-logout');

  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeText = document.getElementById('theme-text');
  const themeIcon = document.getElementById('theme-icon');

  const welcomeSection = document.getElementById('welcome-section');
  const actionCards = document.querySelectorAll('.action-card');
  const chatScrollArea = document.getElementById('chat-scroll-area');
  const messagesContainer = document.getElementById('messages-container');
  const typingIndicator = document.getElementById('typing-indicator');

  const chatTextarea = document.getElementById('chat-textarea');
  const sendBtn = document.getElementById('send-btn');
  const attachFileBtn = document.getElementById('attach-file-btn');
  const hiddenFileInput = document.getElementById('hidden-file-input');
  const attachmentBar = document.getElementById('attachment-bar');
  const attachedFilename = document.getElementById('attached-filename');
  const removeAttachmentBtn = document.getElementById('remove-attachment-btn');

  const micBtn = document.getElementById('mic-btn');
  const voiceModal = document.getElementById('voice-modal');
  const stopVoiceBtn = document.getElementById('stop-voice-btn');

  const settingsBtn = document.getElementById('settings-btn');
  const settingsModal = document.getElementById('settings-modal');
  const closeSettingsBtn = document.getElementById('close-settings-btn');
  const saveSettingsBtn = document.getElementById('save-settings-btn');

  const toastContainer = document.getElementById('toast-container');

  // Active state
  let isAiResponding = false;
  let attachedFile = null;
  let activeChatId = null;

  // Conversation Memories Storage
  const chatMemories = {};

  function updateHistoryVisibility() {
    const items = document.querySelectorAll('.history-item');
    const noHistoryMsg = document.getElementById('no-history-msg');
    const todayGroup = document.getElementById('today-history-group');
    const clearBtn = document.getElementById('clear-all-history-btn');

    if (items.length === 0) {
      if (noHistoryMsg) noHistoryMsg.classList.remove('hidden');
      if (todayGroup) todayGroup.classList.add('hidden');
      if (clearBtn) clearBtn.classList.add('hidden');
    } else {
      if (noHistoryMsg) noHistoryMsg.classList.add('hidden');
      if (todayGroup) todayGroup.classList.remove('hidden');
      if (clearBtn) clearBtn.classList.remove('hidden');
    }
  }

  updateHistoryVisibility();

  // -------------------------------------------------------------------------
  // 2. Helper Functions
  // -------------------------------------------------------------------------
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  function scrollToBottom() {
    chatScrollArea.scrollTop = chatScrollArea.scrollHeight;
  }

  function autoResizeTextarea() {
    chatTextarea.style.height = 'auto';
    chatTextarea.style.height = Math.min(chatTextarea.scrollHeight, 120) + 'px';
  }

  // -------------------------------------------------------------------------
  // 3. Theme Switcher (Light / Dark)
  // -------------------------------------------------------------------------
  function initTheme() {
    const savedTheme = localStorage.getItem('flowai_theme') || 'light';
    if (savedTheme === 'dark') {
      body.classList.add('dark-theme');
      body.classList.remove('light-theme');
      themeToggleBtn.setAttribute('aria-checked', 'true');
      themeText.textContent = 'Dark Theme';
      themeIcon.innerHTML = `<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path>`;
    } else {
      body.classList.add('light-theme');
      body.classList.remove('dark-theme');
      themeToggleBtn.setAttribute('aria-checked', 'false');
      themeText.textContent = 'Light Theme';
      themeIcon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
    }
  }

  themeToggleBtn.addEventListener('click', () => {
    const isDark = body.classList.contains('dark-theme');
    if (isDark) {
      localStorage.setItem('flowai_theme', 'light');
      showToast('Switched to Light Theme', 'info');
    } else {
      localStorage.setItem('flowai_theme', 'dark');
      showToast('Switched to Dark Theme', 'info');
    }
    initTheme();
  });

  initTheme();

  // -------------------------------------------------------------------------
  // 4. Sidebar & Mobile Overlay Logic
  // -------------------------------------------------------------------------
  function toggleSidebar() {
    sidebar.classList.toggle('mobile-open');
    sidebarOverlay.classList.toggle('active');
  }

  sidebarToggleBtn.addEventListener('click', toggleSidebar);
  sidebarOverlay.addEventListener('click', toggleSidebar);

  logoutIconBtn.addEventListener('click', () => {
    showToast('Logged out of Flow AI session.', 'warning');
  });

  // -------------------------------------------------------------------------
  // 5. User Profile Dropdown Menu
  // -------------------------------------------------------------------------
  userProfileMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    userDropdown.classList.toggle('hidden');
    const isExpanded = !userDropdown.classList.contains('hidden');
    userProfileMenuBtn.setAttribute('aria-expanded', isExpanded);
  });

  document.addEventListener('click', (e) => {
    if (!userDropdown.contains(e.target) && !userProfileMenuBtn.contains(e.target)) {
      userDropdown.classList.add('hidden');
      userProfileMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  dropdownLogout.addEventListener('click', () => {
    userDropdown.classList.add('hidden');
    showToast('Logged out of Sarah Johnson session', 'warning');
  });

  // -------------------------------------------------------------------------
  // 6. Past History Search & Active Conversation Switcher
  // -------------------------------------------------------------------------
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (query.length > 0) {
      searchClearBtn.classList.remove('hidden');
    } else {
      searchClearBtn.classList.add('hidden');
    }

    let matchCount = 0;
    const groups = historyContainer.querySelectorAll('.history-group');

    groups.forEach(group => {
      let groupHasMatch = false;
      const items = group.querySelectorAll('.history-item');

      items.forEach(item => {
        const titleText = item.querySelector('.chat-title').textContent.toLowerCase();
        if (titleText.includes(query)) {
          item.classList.remove('hidden');
          groupHasMatch = true;
          matchCount++;
        } else {
          item.classList.add('hidden');
        }
      });

      if (groupHasMatch) {
        group.classList.remove('hidden');
      } else {
        group.classList.add('hidden');
      }
    });

    if (matchCount === 0 && query.length > 0) {
      noSearchResults.classList.remove('hidden');
    } else {
      noSearchResults.classList.add('hidden');
    }
  });

  searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.dispatchEvent(new Event('input'));
    searchInput.focus();
  });

  // Load selected history conversation into chat view
  function loadConversation(chatId) {
    activeChatId = chatId;
    document.querySelectorAll('.history-item').forEach(item => {
      if (item.dataset.id === chatId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    const memory = chatMemories[chatId];
    messagesContainer.innerHTML = '';

    if (memory && memory.length > 0) {
      welcomeSection.classList.add('hidden');
      memory.forEach(msg => {
        if (msg.role === 'user') {
          renderUserMessage(msg.text);
        } else {
          renderAiMessage(msg.text);
        }
      });
    } else {
      welcomeSection.classList.remove('hidden');
    }

    scrollToBottom();
    if (window.innerWidth < 768 && sidebar.classList.contains('mobile-open')) {
      toggleSidebar();
    }
  }

  function setupHistoryItem(item) {
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('chat-delete-btn')) {
        e.stopPropagation();
        const title = item.querySelector('.chat-title').textContent;
        const chatId = item.dataset.id;
        delete chatMemories[chatId];
        const wasActive = item.classList.contains('active') || activeChatId === chatId;
        item.remove();
        if (wasActive) {
          activeChatId = null;
          messagesContainer.innerHTML = '';
          welcomeSection.classList.remove('hidden');
        }
        updateHistoryVisibility();
        showToast(`Deleted "${title}"`, 'info');
        return;
      }
      loadConversation(item.dataset.id);
    });
  }

  document.querySelectorAll('.history-item').forEach(setupHistoryItem);

  if (clearAllHistoryBtn) {
    clearAllHistoryBtn.addEventListener('click', () => {
      document.querySelectorAll('.history-item').forEach(item => item.remove());
      Object.keys(chatMemories).forEach(key => delete chatMemories[key]);
      activeChatId = null;
      messagesContainer.innerHTML = '';
      welcomeSection.classList.remove('hidden');
      updateHistoryVisibility();
      showToast('All past conversations removed', 'info');
    });
  }

  // -------------------------------------------------------------------------
  // 7. New Chat Action
  // -------------------------------------------------------------------------
  newChatBtn.addEventListener('click', () => {
    activeChatId = null;
    document.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
    messagesContainer.innerHTML = '';
    welcomeSection.classList.remove('hidden');
    chatTextarea.value = '';
    autoResizeTextarea();

    showToast('New Chat session started', 'info');
    if (window.innerWidth < 768 && sidebar.classList.contains('mobile-open')) {
      toggleSidebar();
    }
  });

  // -------------------------------------------------------------------------
  // 8. Quick Action Cards Interaction
  // -------------------------------------------------------------------------
  actionCards.forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.dataset.prompt;
      if (prompt) {
        chatTextarea.value = prompt;
        autoResizeTextarea();
        handleSendMessage();
      }
    });
  });

  // -------------------------------------------------------------------------
  // 9. File Attachment & Mic Interactivity
  // -------------------------------------------------------------------------
  attachFileBtn.addEventListener('click', () => {
    hiddenFileInput.click();
  });

  hiddenFileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      attachedFile = e.target.files[0];
      attachedFilename.textContent = attachedFile.name;
      attachmentBar.classList.remove('hidden');
      showToast(`Attached file: ${attachedFile.name}`, 'info');
    }
  });

  removeAttachmentBtn.addEventListener('click', () => {
    attachedFile = null;
    hiddenFileInput.value = '';
    attachmentBar.classList.add('hidden');
    showToast('Attachment removed', 'info');
  });

  // Mic Voice Modal
  micBtn.addEventListener('click', () => {
    voiceModal.classList.remove('hidden');
  });

  stopVoiceBtn.addEventListener('click', () => {
    voiceModal.classList.add('hidden');
    chatTextarea.value = "Draft a social media post highlighting Flow AI features and key capabilities...";
    autoResizeTextarea();
    showToast('Voice transcription added to input', 'info');
  });

  voiceModal.addEventListener('click', (e) => {
    if (e.target === voiceModal) {
      voiceModal.classList.add('hidden');
    }
  });

  // -------------------------------------------------------------------------
  // 10. Settings Modal Logic
  // -------------------------------------------------------------------------
  settingsBtn.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
  });

  closeSettingsBtn.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
  });

  saveSettingsBtn.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
    showToast('Settings saved successfully', 'info');
  });

  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
      settingsModal.classList.add('hidden');
    }
  });

  // -------------------------------------------------------------------------
  // 11. Message Sending & Streaming Simulation Logic
  // -------------------------------------------------------------------------
  chatTextarea.addEventListener('input', autoResizeTextarea);

  chatTextarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  sendBtn.addEventListener('click', handleSendMessage);

  function renderUserMessage(text, fileName = null) {
    const row = document.createElement('div');
    row.className = 'message-row user-row';

    let fileSnippet = '';
    if (fileName) {
      fileSnippet = `
        <div class="file-chip" style="margin-top: 0.5rem;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path></svg>
          <span>${fileName}</span>
        </div>
      `;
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
        ${escapeHtml(text)}
        ${fileSnippet}
      </div>
    `;

    messagesContainer.appendChild(row);
    scrollToBottom();
  }

  function renderAiMessage(text) {
    const row = document.createElement('div');
    row.className = 'message-row ai-row';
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
          <span class="author-role ai-role">AI</span>
        </div>
      </div>
      <div class="bubble ai-bubble">${formatMarkdown(text)}</div>
    `;

    messagesContainer.appendChild(row);
    scrollToBottom();
    return row.querySelector('.ai-bubble');
  }

  function handleSendMessage() {
    const text = chatTextarea.value.trim();
    if (!text && !attachedFile) return;
    if (isAiResponding) return;

    // Create a new active chat history item if in a fresh session
    if (!activeChatId) {
      const newChatId = 'chat-' + Date.now();
      activeChatId = newChatId;
      chatMemories[newChatId] = [];

      const rawTitle = text || 'New Conversation';
      const title = rawTitle.length > 24 ? rawTitle.slice(0, 24) + '...' : rawTitle;

      const todayList = document.getElementById('today-history-list');
      if (todayList) {
        const newItem = document.createElement('li');
        newItem.className = 'history-item active';
        newItem.dataset.id = newChatId;
        newItem.innerHTML = `
          <svg class="chat-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
          <span class="chat-title">${escapeHtml(title)}</span>
          <button class="chat-delete-btn" title="Delete conversation">&times;</button>
        `;
        setupHistoryItem(newItem);
        todayList.insertBefore(newItem, todayList.firstChild);
        updateHistoryVisibility();
      }
    }

    if (activeChatId && chatMemories[activeChatId]) {
      chatMemories[activeChatId].push({ role: 'user', name: 'Sarah', text: text });
    }

    // Hide welcome card section once user starts messaging
    welcomeSection.classList.add('hidden');

    const filename = attachedFile ? attachedFile.name : null;
    renderUserMessage(text || `[Uploaded file: ${filename}]`, filename);

    // Reset input fields
    chatTextarea.value = '';
    autoResizeTextarea();
    attachedFile = null;
    hiddenFileInput.value = '';
    attachmentBar.classList.add('hidden');

    // Show typing indicator
    isAiResponding = true;
    typingIndicator.classList.remove('hidden');
    scrollToBottom();

    // Generate contextual AI response with streaming delay
    const responseText = generateSmartAiResponse(text);

    setTimeout(() => {
      typingIndicator.classList.add('hidden');
      streamAiResponse(responseText, () => {
        isAiResponding = false;
        if (activeChatId && chatMemories[activeChatId]) {
          chatMemories[activeChatId].push({ role: 'ai', name: 'Flow AI', text: responseText });
        }
      });
    }, 1200);
  }

  function streamAiResponse(fullText, onComplete) {
    const bubbleElement = renderAiMessage('');
    let index = 0;
    const words = fullText.split(' ');

    const timer = setInterval(() => {
      if (index < words.length) {
        const currentWords = words.slice(0, index + 1).join(' ');
        bubbleElement.innerHTML = formatMarkdown(currentWords);
        scrollToBottom();
        index++;
      } else {
        clearInterval(timer);
        if (onComplete) onComplete();
      }
    }, 40);
  }

  function generateSmartAiResponse(input) {
    const lower = input.toLowerCase();

    if (lower.includes('social') || lower.includes('post') || lower.includes('campaign')) {
      return "Here is a high-converting social post draft for Flow AI:\n\n🚀 **Unlock Seamless Workflow with Flow AI**\nTransform how you brainstorm, write, analyze, and learn with an intelligent conversational workspace designed for modern teams.\n\n✨ **Highlights:**\n• Real-time contextual assistance\n• One-click data analysis\n• Sleek, responsive SaaS design\n\n#FlowAI #ArtificialIntelligence #Productivity #TechDesign";
    }

    if (lower.includes('idea') || lower.includes('concept') || lower.includes('brainstorm')) {
      return "Here are 3 innovative creative concepts:\n\n1. **Dynamic Content Hub**: Automate personalized email sequences based on reader engagement metrics.\n2. **Interactive UI Walkthrough**: Use animated micro-interactions to showcase AI capability highlights.\n3. **Smart Analytics Dashboard**: Instantly summarize complex reports into 3 key executive bullet points.";
    }

    if (lower.includes('data') || lower.includes('analyze') || lower.includes('insights')) {
      return "📊 **Data Insights Summary:**\n- **User Growth:** +34% MoM increase in active sessions.\n- **Primary Intent:** 48% content creation, 32% data extraction, 20% quick guides.\n- **Key Takeaway:** Enhancing card quick-prompts will boost session retention by ~18%.";
    }

    if (lower.includes('skill') || lower.includes('guide') || lower.includes('learn')) {
      return "📘 **Quick Guide: UI/UX Principles for AI Interfaces**\n1. **Instant Visual Feedback:** Always display glowing state changes during AI execution.\n2. **Clutter-Free Canvas:** Keep inputs docked with full focus on chat history readability.\n3. **Responsive Consistency:** Maintain crisp 4-card grids on desktop and fluid single columns on mobile.";
    }

    return `I've processed your request regarding: "${input}".\n\nFlow AI is fully calibrated to help you draft posts, analyze documents, or build out new creative concepts. Let me know if you'd like me to refine this further!`;
  }

  function formatMarkdown(str) {
    let html = escapeHtml(str);
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
});
