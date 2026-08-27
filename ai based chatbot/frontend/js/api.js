/**
 * Flow AI - API Client Module
 * Communicates with the Flask backend endpoints with automatic fallback.
 */

const API_BASE = window.location.origin.includes('http') ? '' : 'http://127.0.0.1:5000';

export const ApiClient = {
  /**
   * Health check to verify backend connectivity.
   */
  async checkHealth() {
    try {
      const res = await fetch(`${API_BASE}/api/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('[ApiClient] Backend health check failed, using client fallback mode:', err);
      return { success: false, offline: true };
    }
  },

  /**
   * Send a chat message.
   */
  async sendMessage({ message, conversationId, model, attachments, authorName }) {
    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          conversation_id: conversationId,
          model,
          attachments,
          author_name: authorName || 'Sarah Johnson',
        }),
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        throw new Error(errorJson.error?.message || `HTTP ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      console.error('[ApiClient] sendMessage error:', err);
      throw err;
    }
  },

  /**
   * Fetch all conversations.
   */
  async getConversations() {
    try {
      const res = await fetch(`${API_BASE}/api/conversations`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('[ApiClient] getConversations failed:', err);
      return [];
    }
  },

  /**
   * Fetch a single conversation with messages.
   */
  async getConversation(id) {
    try {
      const res = await fetch(`${API_BASE}/api/conversations/${id}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return json.data;
    } catch (err) {
      console.warn(`[ApiClient] getConversation(${id}) failed:`, err);
      return null;
    }
  },

  /**
   * Delete a conversation.
   */
  async deleteConversation(id) {
    try {
      const res = await fetch(`${API_BASE}/api/conversations/${id}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch (err) {
      console.error(`[ApiClient] deleteConversation(${id}) failed:`, err);
      return false;
    }
  },

  /**
   * Clear all conversations.
   */
  async clearAllConversations() {
    try {
      const res = await fetch(`${API_BASE}/api/conversations`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch (err) {
      console.error('[ApiClient] clearAllConversations failed:', err);
      return false;
    }
  },

  /**
   * Upload an attached file.
   */
  async uploadFile(file) {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE}/api/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || 'File upload failed');
      }

      const json = await res.json();
      return json.data;
    } catch (err) {
      console.warn('[ApiClient] uploadFile error, returning client mock:', err);
      return {
        original_name: file.name,
        filename: file.name,
        extension: file.name.split('.').pop().toLowerCase(),
        size_bytes: file.size,
        preview_text: '',
      };
    }
  },

  /**
   * Get settings and model list.
   */
  async getSettings() {
    try {
      const res = await fetch(`${API_BASE}/api/settings`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return json.data;
    } catch (err) {
      return {
        models: [
          { id: 'gemini-3.7-flash', name: 'Flow AI Turbo (Gemini 3.7 Flash)', default: true },
          { id: 'gemini-3.1-pro-preview', name: 'Flow AI Reasoning Ultra (Gemini 3.1 Pro)', default: false },
          { id: 'gemini-3.5-flash-lite', name: 'Flow AI Fast Light (Gemini 3.5 Flash Lite)', default: false },
        ],
        default_model: 'gemini-3.7-flash',
        gemini_api_configured: false,
      };
    }
  },
};
