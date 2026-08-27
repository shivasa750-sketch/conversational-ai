/**
 * Flow AI - Main Application Bootstrap Module
 */

import { ApiClient } from './api.js';
import { ChatManager } from './chat.js';
import { UIManager } from './ui.js';

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Initialize UI & Chat Modules
  UIManager.init();
  ChatManager.init({
    containerId: 'messages-container',
    scrollAreaId: 'chat-scroll-area',
    typingIndicatorId: 'typing-indicator',
  });

  // 2. DOM Elements Reference
  const welcomeSection = document.getElementById('welcome-section');
  const chatTextarea = document.getElementById('chat-textarea');
  const sendBtn = document.getElementById('send-btn');
  const newChatBtn = document.getElementById('new-chat-btn');
  const actionCards = document.querySelectorAll('.action-card');

  const historyContainer = document.getElementById('history-container');
  const todayHistoryList = document.getElementById('today-history-list');
  const clearAllHistoryBtn = document.getElementById('clear-all-history-btn');
  const searchInput = document.getElementById('search-input');
  const searchClearBtn = document.getElementById('search-clear-btn');

  const attachFileBtn = document.getElementById('attach-file-btn');
  const hiddenFileInput = document.getElementById('hidden-file-input');
  const attachmentBar = document.getElementById('attachment-bar');
  const attachedFilename = document.getElementById('attached-filename');
  const removeAttachmentBtn = document.getElementById('remove-attachment-btn');

  const micBtn = document.getElementById('mic-btn');
  const stopVoiceBtn = document.getElementById('stop-voice-btn');

  const userProfileMenuBtn = document.getElementById('user-profile-menu-btn');
  const userDropdown = document.getElementById('user-dropdown');
  const dropdownLogout = document.getElementById('dropdown-logout');
  const logoutIconBtn = document.getElementById('logout-icon-btn');

  const settingsBtn = document.getElementById('settings-btn');
  const settingsModal = document.getElementById('settings-modal');
  const closeSettingsBtn = document.getElementById('close-settings-btn');
  const saveSettingsBtn = document.getElementById('save-settings-btn');

  // Application State
  let activeChatId = null;
  let isAiResponding = false;
  let attachedFileData = null;
  let selectedModel = 'gemini-3.7-flash';
  let conversationsCache = [];

  // 3. Auto-resize Textarea
  function autoResizeTextarea() {
    chatTextarea.style.height = 'auto';
    chatTextarea.style.height = Math.min(chatTextarea.scrollHeight, 120) + 'px';
  }
  chatTextarea.addEventListener('input', autoResizeTextarea);

  // 4. Update History List UI
  function updateHistoryUI(convList) {
    conversationsCache = convList || [];
    todayHistoryList.innerHTML = '';

    const noHistoryMsg = document.getElementById('no-history-msg');
    const todayGroup = document.getElementById('today-history-group');

    if (conversationsCache.length === 0) {
      if (noHistoryMsg) noHistoryMsg.classList.remove('hidden');
      if (todayGroup) todayGroup.classList.add('hidden');
      if (clearAllHistoryBtn) clearAllHistoryBtn.classList.add('hidden');
      return;
    }

    if (noHistoryMsg) noHistoryMsg.classList.add('hidden');
    if (todayGroup) todayGroup.classList.remove('hidden');
    if (clearAllHistoryBtn) clearAllHistoryBtn.classList.remove('hidden');

    conversationsCache.forEach(conv => {
      const li = document.createElement('li');
      li.className = `history-item ${conv.id === activeChatId ? 'active' : ''}`;
      li.dataset.id = conv.id;
      li.innerHTML = `
        <svg class="chat-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
        <span class="chat-title">${ChatManager.escapeHtml(conv.title || 'Conversation')}</span>
        <button class="chat-delete-btn" title="Delete conversation">&times;</button>
      `;

      li.addEventListener('click', async (e) => {
        if (e.target.classList.contains('chat-delete-btn')) {
          e.stopPropagation();
          await deleteConversation(conv.id);
          return;
        }
        await loadConversation(conv.id);
      });

      todayHistoryList.appendChild(li);
    });
  }

  // 5. Load and Switch Active Conversation
  async function loadConversation(id) {
    if (isAiResponding) return;
    activeChatId = id;
    document.querySelectorAll('.history-item').forEach(item => {
      item.classList.toggle('active', item.dataset.id === id);
    });

    const conv = await ApiClient.getConversation(id);
    ChatManager.clearMessages();

    if (conv && conv.messages && conv.messages.length > 0) {
      welcomeSection.classList.add('hidden');
      conv.messages.forEach(msg => {
        if (msg.role === 'user') {
          ChatManager.renderUserMessage(msg.content, msg.attachments);
        } else {
          ChatManager.renderAiMessage(msg.content, { intent: { primary_intent: msg.intent } });
        }
      });
    } else {
      welcomeSection.classList.remove('hidden');
    }

    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (window.innerWidth < 768 && sidebar && sidebar.classList.contains('mobile-open')) {
      sidebar.classList.remove('mobile-open');
      overlay.classList.remove('active');
    }
  }

  // 6. Delete Single Conversation
  async function deleteConversation(id) {
    const success = await ApiClient.deleteConversation(id);
    if (success) {
      conversationsCache = conversationsCache.filter(c => c.id !== id);
      if (activeChatId === id) {
        activeChatId = null;
        ChatManager.clearMessages();
        welcomeSection.classList.remove('hidden');
      }
      updateHistoryUI(conversationsCache);
      UIManager.showToast('Conversation deleted', 'info');
    }
  }

  // 7. Clear All Conversations
  if (clearAllHistoryBtn) {
    clearAllHistoryBtn.addEventListener('click', async () => {
      await ApiClient.clearAllConversations();
      conversationsCache = [];
      activeChatId = null;
      ChatManager.clearMessages();
      welcomeSection.classList.remove('hidden');
      updateHistoryUI([]);
      UIManager.showToast('All conversations removed', 'info');
    });
  }

  // 8. New Chat Session
  newChatBtn.addEventListener('click', () => {
    activeChatId = null;
    document.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
    ChatManager.clearMessages();
    welcomeSection.classList.remove('hidden');
    chatTextarea.value = '';
    autoResizeTextarea();
    attachedFileData = null;
    attachmentBar.classList.add('hidden');
    UIManager.showToast('New Chat session started', 'info');
  });

  // 9. Quick Action Cards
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

  // 10. Message Sending Handler
  async function handleSendMessage() {
    const text = chatTextarea.value.trim();
    if (!text && !attachedFileData) return;
    if (isAiResponding) return;

    welcomeSection.classList.add('hidden');

    const currentAttachment = attachedFileData;
    const attachments = currentAttachment ? [currentAttachment] : [];

    ChatManager.renderUserMessage(text || `[Attached: ${currentAttachment.original_name}]`, attachments);

    // Reset input fields
    chatTextarea.value = '';
    autoResizeTextarea();
    attachedFileData = null;
    hiddenFileInput.value = '';
    attachmentBar.classList.add('hidden');

    isAiResponding = true;
    ChatManager.showTyping();

    try {
      const response = await ApiClient.sendMessage({
        message: text,
        conversationId: activeChatId,
        model: selectedModel,
        attachments: attachments,
        authorName: 'Sarah Johnson',
      });

      ChatManager.hideTyping();

      if (response && response.data) {
        const { conversation_id, ai_message, intent } = response.data;
        activeChatId = conversation_id;

        // Stream or render response
        ChatManager.streamText(ai_message.content, { intent }, () => {
          isAiResponding = false;
        });

        // Refresh conversation history list
        const updatedList = await ApiClient.getConversations();
        updateHistoryUI(updatedList);
      }
    } catch (err) {
      ChatManager.hideTyping();
      isAiResponding = false;
      ChatManager.renderAiMessage(`⚠️ **An error occurred:** ${err.message || 'Could not connect to backend server.'}`);
      UIManager.showToast('Failed to send message', 'error');
    }
  }

  // Keyboard shortcut Enter to send
  chatTextarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  sendBtn.addEventListener('click', handleSendMessage);

  // 11. File Upload Handling
  attachFileBtn.addEventListener('click', () => hiddenFileInput.click());

  hiddenFileInput.addEventListener('change', async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      UIManager.showToast(`Uploading ${file.name}...`, 'info');
      const uploaded = await ApiClient.uploadFile(file);
      attachedFileData = uploaded;
      attachedFilename.textContent = uploaded.original_name || file.name;
      attachmentBar.classList.remove('hidden');
      UIManager.showToast(`File attached: ${file.name}`, 'info');
    }
  });

  removeAttachmentBtn.addEventListener('click', () => {
    attachedFileData = null;
    hiddenFileInput.value = '';
    attachmentBar.classList.add('hidden');
    UIManager.showToast('Attachment removed', 'info');
  });

  // 12. Voice Recording Integration
  let voiceText = '';
  micBtn.addEventListener('click', () => {
    voiceText = '';
    UIManager.startVoiceRecording((transcript) => {
      voiceText = transcript;
    });
  });

  stopVoiceBtn.addEventListener('click', () => {
    UIManager.stopVoiceRecording();
    if (voiceText) {
      chatTextarea.value = voiceText;
      autoResizeTextarea();
      UIManager.showToast('Voice transcription added to input', 'info');
    }
  });

  // 13. Search Conversation Filter
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (query.length > 0) {
      searchClearBtn.classList.remove('hidden');
    } else {
      searchClearBtn.classList.add('hidden');
    }

    const items = todayHistoryList.querySelectorAll('.history-item');
    let matchCount = 0;

    items.forEach(item => {
      const title = item.querySelector('.chat-title').textContent.toLowerCase();
      if (title.includes(query)) {
        item.classList.remove('hidden');
        matchCount++;
      } else {
        item.classList.add('hidden');
      }
    });

    const noSearchMsg = document.getElementById('no-search-results');
    if (noSearchMsg) {
      if (matchCount === 0 && query.length > 0) {
        noSearchMsg.classList.remove('hidden');
      } else {
        noSearchMsg.classList.add('hidden');
      }
    }
  });

  searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.dispatchEvent(new Event('input'));
    searchInput.focus();
  });

  // 14. User Profile Dropdown
  userProfileMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    userDropdown.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!userDropdown.contains(e.target) && !userProfileMenuBtn.contains(e.target)) {
      userDropdown.classList.add('hidden');
    }
  });

  dropdownLogout.addEventListener('click', () => {
    userDropdown.classList.add('hidden');
    UIManager.showToast('Logged out of Sarah Johnson session', 'warning');
  });

  logoutIconBtn.addEventListener('click', () => {
    UIManager.showToast('Logged out of Flow AI session', 'warning');
  });

  // 15. Settings Modal
  settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  saveSettingsBtn.addEventListener('click', () => {
    const modelSelect = settingsModal.querySelector('select');
    if (modelSelect) {
      selectedModel = modelSelect.value;
    }
    settingsModal.classList.add('hidden');
    UIManager.showToast('Settings saved successfully', 'info');
  });

  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.classList.add('hidden');
  });

  // 16. Initial Data Fetch
  try {
    const health = await ApiClient.checkHealth();
    if (health.success && health.data?.gemini_api_connected) {
      UIManager.showToast('Connected to Google Gemini Engine 🚀', 'info');
    } else {
      UIManager.showToast('Flow AI Local Engine Ready 💡', 'info');
    }

    const conversations = await ApiClient.getConversations();
    updateHistoryUI(conversations);
  } catch (err) {
    console.warn('Initial data load error:', err);
  }
});
