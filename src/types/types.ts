// TypeScript type definitions for the ChatGPT Export Extension

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string; // Optional, only if available from DOM
}

export interface ExportSettings {
  format: 'md' | 'json';
}

export interface ExportData {
  conversations: ConversationMessage[];
  metadata: {
    exportedAt: string;
    userLabel: 'user';
    assistantLabel: 'assistant';
  };
}

// Chrome extension specific types
export interface ChromeMessage {
  action: 'export' | 'getConversation' | 'checkDomain';
  data?: any;
}

export interface ChromeResponse {
  success: boolean;
  data?: any;
  error?: string;
}