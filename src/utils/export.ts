/**
 * Export functionality utilities for ChatGPT Export Extension
 * Requirements: 1.3, 2.2
 */

import type { ConversationMessage, ExportData } from '../types/types';

/**
 * Export conversations to Markdown format
 * Format: ## conversations with ### user / ### assistant headers
 * Requirements: 1.3
 */
export function exportToMarkdown(messages: ConversationMessage[]): string {
  if (!messages || messages.length === 0) {
    return '';
  }

  const markdownParts: string[] = [];
  
  // Add main conversations header
  markdownParts.push('## conversations');
  markdownParts.push('');

  for (const message of messages) {
    // Add role header based on data-message-author-role attribute
    markdownParts.push(`### ${message.role}`);
    
    // Add message content with proper line breaks
    markdownParts.push(message.content);
    
    // Add empty line between messages for readability
    markdownParts.push('');
  }

  // Remove the last empty line and return
  return markdownParts.slice(0, -1).join('\n');
}

/**
 * Export conversations to JSON format with metadata
 * Requirements: 2.2
 */
export function exportToJSON(messages: ConversationMessage[]): ExportData {
  const exportData: ExportData = {
    conversations: messages || [],
    metadata: {
      exportedAt: new Date().toISOString(),
      userLabel: 'user',
      assistantLabel: 'assistant'
    }
  };

  return exportData;
}

/**
 * Trigger browser download of file content
 * Uses Chrome downloads API for extension compatibility
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  try {
    // Check if we're in a Chrome extension context
    if (typeof chrome !== 'undefined' && chrome.downloads) {
      // Use Chrome downloads API for extensions
      downloadFileWithChromeAPI(content, filename, mimeType);
    } else {
      // Fallback to blob download for regular web pages
      downloadFileWithBlob(content, filename, mimeType);
    }
  } catch (error) {
    console.error('Failed to download file:', error);
    throw new Error(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Download file using Chrome downloads API (for extensions)
 */
function downloadFileWithChromeAPI(content: string, filename: string, mimeType: string): void {
  // Create blob with the content
  const blob = new Blob([content], { type: mimeType });
  
  // Create temporary URL for the blob
  const url = URL.createObjectURL(blob);
  
  // Use Chrome downloads API
  chrome.downloads.download({
    url: url,
    filename: filename,
    saveAs: false // Don't show save dialog, use default download location
  }, (downloadId) => {
    if (chrome.runtime.lastError) {
      console.error('Download failed:', chrome.runtime.lastError);
      throw new Error(`Download failed: ${chrome.runtime.lastError.message}`);
    } else {
      console.log('Download started with ID:', downloadId);
      // Clean up the temporary URL after a short delay
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    }
  });
}

/**
 * Download file using blob and anchor element (fallback)
 */
function downloadFileWithBlob(content: string, filename: string, mimeType: string): void {
  // Create blob with the content
  const blob = new Blob([content], { type: mimeType });
  
  // Create temporary URL for the blob
  const url = URL.createObjectURL(blob);
  
  // Create temporary anchor element for download
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  
  // Add to DOM, click, and remove
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  
  // Clean up the temporary URL
  URL.revokeObjectURL(url);
}

/**
 * Generate filename with timestamp for exports
 */
export function generateExportFilename(format: 'md' | 'json'): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  return `chatgpt-conversation-${timestamp}.${format}`;
}

/**
 * Get appropriate MIME type for export format
 */
export function getMimeType(format: 'md' | 'json'): string {
  switch (format) {
    case 'md':
      return 'text/markdown';
    case 'json':
      return 'application/json';
    default:
      return 'text/plain';
  }
}