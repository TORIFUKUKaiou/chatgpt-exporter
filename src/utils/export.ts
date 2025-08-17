/**
 * Export functionality utilities for ChatGPT Export Extension
 * Requirements: 1.3, 2.2
 */

import type { ConversationMessage, ExportData } from '../types/types';

/**
 * Find the maximum number of consecutive backticks in content
 * Used for determining safe backtick count for code block escaping
 * Requirements: Security fix for Markdown structure corruption
 */
export function findMaxConsecutiveBackticks(content: string): number {
  // Handle edge cases: null, undefined, or empty strings
  if (!content || typeof content !== 'string') {
    return 0;
  }

  // Use regex to find all sequences of consecutive backticks
  const backtickMatches = content.match(/`+/g);

  // If no backticks found, return 0
  if (!backtickMatches) {
    return 0;
  }

  // Find the maximum length among all backtick sequences
  return Math.max(...backtickMatches.map(match => match.length));
}

/**
 * Determine the appropriate number of backticks for code block escaping
 * Uses minimum 4 backticks, or max consecutive backticks + 1 if higher
 * Requirements: Flexible escaping for all content types
 */
export function determineBacktickCount(content: string): number {
  // Handle edge cases: null, undefined, or empty strings
  if (!content || typeof content !== 'string') {
    return 4; // Default minimum for safety
  }

  // Find the maximum consecutive backticks in the content
  const maxConsecutiveBackticks = findMaxConsecutiveBackticks(content);

  // Return max(4, maxConsecutiveBackticks + 1) to ensure safe escaping
  return Math.max(4, maxConsecutiveBackticks + 1);
}

/**
 * Export conversations to Markdown format with code block wrapping
 * Format: ## conversations with ### user / ### assistant headers
 * Content is wrapped in dynamic backtick code blocks for safe escaping
 * Optimized for large conversations with memory management
 * Requirements: Safe Markdown export with structure preservation
 */
export function exportToMarkdown(messages: ConversationMessage[]): string {
  try {
    if (!messages || messages.length === 0) {
      throw new Error('No messages to export');
    }

    // Validate messages efficiently
    const validMessages = messages.filter(
      msg =>
        msg &&
        typeof msg === 'object' &&
        (msg.role === 'user' || msg.role === 'assistant') &&
        typeof msg.content === 'string' &&
        msg.content.trim().length > 0
    );

    if (validMessages.length === 0) {
      throw new Error('No valid messages found to export');
    }

    if (validMessages.length < messages.length) {
      console.warn(`Filtered out ${messages.length - validMessages.length} invalid messages`);
    }

    // Pre-allocate array with estimated size for better memory efficiency
    const estimatedSize = validMessages.length * 5 + 2; // 5 parts per message + header
    const markdownParts: string[] = new Array(estimatedSize);
    let partIndex = 0;

    // Add main conversations header
    markdownParts[partIndex++] = '## conversations';
    markdownParts[partIndex++] = '';

    // Process messages in batches for large conversations
    const BATCH_SIZE = 50;
    for (let batchStart = 0; batchStart < validMessages.length; batchStart += BATCH_SIZE) {
      const batchEnd = Math.min(batchStart + BATCH_SIZE, validMessages.length);

      for (let i = batchStart; i < batchEnd; i++) {
        const message = validMessages[i];

        if (!message) continue; // Skip undefined messages

        try {
          // Add role header based on data-message-author-role attribute
          markdownParts[partIndex++] = `### ${message.role}`;

          // Determine appropriate backtick count for this message content
          const backtickCount = determineBacktickCount(message.content);
          const backticks = '`'.repeat(backtickCount);

          // Wrap message content in code block with dynamic backtick count
          markdownParts[partIndex++] = backticks;
          markdownParts[partIndex++] = message.content;
          markdownParts[partIndex++] = backticks;

          // Add empty line between messages for readability
          markdownParts[partIndex++] = '';
        } catch (error) {
          console.error(`Failed to process message ${i} for Markdown export:`, error);
          // Continue with other messages
        }
      }

      // Note: Yielding control would require async function,
      // but export should be synchronous for Chrome extension compatibility
      // Batch processing provides sufficient performance optimization
    }

    if (partIndex <= 2) {
      // Only header and empty line
      throw new Error('Failed to generate any Markdown content');
    }

    // Trim array to actual size and join efficiently
    const finalParts = markdownParts.slice(0, partIndex - 1); // Remove last empty line
    return finalParts.join('\n');
  } catch (error) {
    console.error('Markdown export failed:', error);
    throw new Error(
      `Markdown export failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Export conversations to JSON format with metadata
 * Requirements: 2.2
 */
export function exportToJSON(messages: ConversationMessage[]): ExportData {
  try {
    if (!messages || messages.length === 0) {
      throw new Error('No messages to export');
    }

    // Validate and clean messages
    const validMessages = messages.filter(
      msg =>
        msg &&
        typeof msg === 'object' &&
        (msg.role === 'user' || msg.role === 'assistant') &&
        typeof msg.content === 'string' &&
        msg.content.trim().length > 0
    );

    if (validMessages.length === 0) {
      throw new Error('No valid messages found to export');
    }

    if (validMessages.length < messages.length) {
      console.warn(
        `Filtered out ${messages.length - validMessages.length} invalid messages for JSON export`
      );
    }

    const exportData: ExportData = {
      conversations: validMessages,
      metadata: {
        exportedAt: new Date().toISOString(),
        userLabel: 'user',
        assistantLabel: 'assistant',
      },
    };

    return exportData;
  } catch (error) {
    console.error('JSON export failed:', error);
    throw new Error(
      `JSON export failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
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
  try {
    // Validate inputs
    if (!content) {
      throw new Error('No content to download');
    }
    if (!filename) {
      throw new Error('No filename specified');
    }

    // Create blob with the content
    const blob = new Blob([content], { type: mimeType });

    // Create temporary URL for the blob
    const url = URL.createObjectURL(blob);

    // Use Chrome downloads API
    chrome.downloads.download(
      {
        url: url,
        filename: filename,
        saveAs: false, // Don't show save dialog, use default download location
      },
      downloadId => {
        if (chrome.runtime.lastError) {
          console.error('Chrome downloads API error:', chrome.runtime.lastError);
          URL.revokeObjectURL(url); // Clean up on error
          throw new Error(`Download failed: ${chrome.runtime.lastError.message}`);
        } else if (downloadId) {
          console.log('Download started with ID:', downloadId);
          // Clean up the temporary URL after a short delay
          setTimeout(() => {
            URL.revokeObjectURL(url);
          }, 1000);
        } else {
          console.error('Download failed: No download ID returned');
          URL.revokeObjectURL(url); // Clean up on error
          throw new Error('Download failed: No download ID returned');
        }
      }
    );
  } catch (error) {
    console.error('Failed to initiate download:', error);
    throw new Error(
      `Download initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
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
