/**
 * TypeScript type definitions for ChatGPT Export Extension
 * Requirements: 4.2, 2.2
 */

// Core conversation message interface
export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string; // Optional, only if available from DOM
}

// Export settings interface for format selection
export interface ExportSettings {
  format: 'md' | 'json';
}

// Export data interface with conversations and metadata
export interface ExportData {
  conversations: ConversationMessage[];
  metadata: {
    exportedAt: string;
    userLabel: 'user';
    assistantLabel: 'assistant';
  };
}

// Chrome extension API type definitions
export interface ChromeMessage {
  action: 'export' | 'getSettings' | 'saveSettings' | 'validateDomain';
  data?: any;
}

export interface ChromeResponse {
  success: boolean;
  data?: any;
  error?: string;
}

// DOM parsing related types
export interface MessageElement {
  element: HTMLElement;
  role: 'user' | 'assistant';
  content: string;
}

// Storage related types
export interface StorageData {
  settings?: ExportSettings;
}

// Error handling types
export interface ExportError {
  type: 'DOM_PARSING' | 'EXPORT_GENERATION' | 'STORAGE' | 'DOMAIN_VALIDATION';
  message: string;
  details?: any;
}

// Chrome extension specific types
export interface TabInfo {
  id?: number;
  url?: string;
  title?: string;
}

// Export result types
export interface ExportResult {
  success: boolean;
  filename?: string;
  content?: string;
  error?: ExportError;
}
