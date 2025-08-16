/**
 * Popup logic and settings management for ChatGPT Export Extension
 * Requirements: 3.3, 3.4, 5.3
 */

import type { ExportSettings, ChromeMessage, ChromeResponse } from '../types/types';
import {
  exportToMarkdown,
  exportToJSON,
  downloadFile,
  generateExportFilename,
  getMimeType,
} from '../utils/export';

// DOM element references
let formatRadios: NodeListOf<HTMLInputElement>;
let exportButton: HTMLButtonElement;
let statusElement: HTMLElement;
let errorElement: HTMLElement;
let warningElement: HTMLElement;

/**
 * Load settings from Chrome storage
 * Requirements: 3.3 - Settings persistence across browser sessions
 */
export async function loadSettings(): Promise<ExportSettings> {
  try {
    const result = await chrome.storage.sync.get(['settings']);
    const settings: ExportSettings = result['settings'] || { format: 'md' };
    return settings;
  } catch (error) {
    console.error('Failed to load settings:', error);
    // Return default settings on error
    return { format: 'md' };
  }
}

/**
 * Save settings to Chrome storage
 * Requirements: 3.3 - Settings persistence across browser sessions
 */
export async function saveSettings(settings: ExportSettings): Promise<void> {
  try {
    await chrome.storage.sync.set({ settings });
  } catch (error) {
    console.error('Failed to save settings:', error);
    showError('Failed to save settings. Please try again.');
  }
}

/**
 * Handle export button click - communicate with content script
 * Requirements: 3.4 - Export execution, 5.3 - Error handling
 */
export async function handleExport(): Promise<void> {
  try {
    // Update UI to show export in progress
    setExportButtonState(true);
    showStatus('Exporting conversation...');
    clearError();
    clearWarning();

    // Get current settings
    const settings = await getCurrentSettings();

    // Get active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.id) {
      throw new Error('No active tab found. Please refresh the page and try again.');
    }

    if (!tab.url) {
      throw new Error('Unable to access current page. Please refresh and try again.');
    }

    // Validate domain first
    if (!tab.url.includes('chatgpt.com')) {
      throw new Error(
        'This extension only works on chatgpt.com. Please navigate to ChatGPT first.'
      );
    }

    // Validate domain and page content via content script
    let domainValidation;
    try {
      domainValidation = await validateCurrentDomain(tab.id);
    } catch (error) {
      throw new Error('Unable to connect to page content. Please refresh the page and try again.');
    }

    if (!domainValidation) {
      throw new Error(
        'This extension only works on ChatGPT conversation pages. Please navigate to a conversation first.'
      );
    }

    // Send export message to content script
    const message: ChromeMessage = {
      action: 'export',
      data: { settings },
    };

    let response: ChromeResponse;
    try {
      response = await chrome.tabs.sendMessage(tab.id, message);
    } catch (error) {
      throw new Error('Unable to access page content. Please refresh the page and try again.');
    }

    if (response.success && response.data) {
      console.log('Conversation data extracted:', response.data);
      console.log(`Found ${response.data.length} messages`);

      // Validate that we have messages to export
      if (!response.data || response.data.length === 0) {
        throw new Error('No conversation messages found. Please start a conversation first.');
      }

      // Generate export content based on selected format
      const messages = response.data;
      let content: string;
      let filename: string;
      let mimeType: string;

      try {
        if (settings.format === 'json') {
          const exportData = exportToJSON(messages);
          content = JSON.stringify(exportData, null, 2);
          filename = generateExportFilename('json');
          mimeType = getMimeType('json');
        } else {
          content = exportToMarkdown(messages);
          filename = generateExportFilename('md');
          mimeType = getMimeType('md');
        }
      } catch (error) {
        throw new Error('Failed to generate export content. Please try again.');
      }

      // Trigger download
      try {
        downloadFile(content, filename, mimeType);
      } catch (error) {
        throw new Error(
          'Failed to download file. Please check your browser settings and try again.'
        );
      }

      showStatus(
        `Successfully exported ${messages.length} messages as ${settings.format.toUpperCase()}!`
      );
      // Auto-clear success message after 5 seconds
      setTimeout(() => clearStatus(), 5000);
    } else {
      // Handle specific error messages from content script
      const errorMessage = response.error || 'Export failed for unknown reason';
      throw new Error(errorMessage);
    }
  } catch (error) {
    console.error('Export failed:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'Export failed. Please try again.';
    showError(errorMessage);
  } finally {
    setExportButtonState(false);
  }
}

/**
 * Update UI based on current domain and state
 * Requirements: 5.3 - Domain-based state management
 */
export async function updateUI(): Promise<void> {
  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.id || !tab.url) {
      disableExport('Unable to access current tab. Please refresh the page and try again.');
      return;
    }

    // Check if we're on ChatGPT domain
    const isValidDomain = tab.url.includes('chatgpt.com');

    if (!isValidDomain) {
      disableExport(
        'This extension only works on chatgpt.com. Please navigate to ChatGPT to use this extension.'
      );
      return;
    }

    // Try to validate the page content via content script
    try {
      const domainValidation = await validateCurrentDomain(tab.id);
      if (!domainValidation) {
        disableExport(
          'Unable to access ChatGPT page content. Please refresh the page and try again.'
        );
        return;
      }
    } catch (error) {
      // Content script might not be loaded yet, show warning but allow functionality
      console.warn('Content script validation failed:', error);
      showWarning(
        'Extension may not work properly. Please refresh the page if you encounter issues.'
      );
    }

    // Enable export functionality
    enableExport();

    // Load and apply saved settings
    const settings = await loadSettings();
    applySettingsToUI(settings);
  } catch (error) {
    console.error('Failed to update UI:', error);
    disableExport('Failed to initialize extension. Please refresh the page and try again.');
  }
}

/**
 * Get current settings from UI
 */
function getCurrentSettings(): ExportSettings {
  const selectedFormat = document.querySelector('input[name="format"]:checked') as HTMLInputElement;
  return {
    format: (selectedFormat?.value as 'md' | 'json') || 'md',
  };
}

/**
 * Apply settings to UI elements
 */
function applySettingsToUI(settings: ExportSettings): void {
  const formatRadio = document.querySelector(
    `input[name="format"][value="${settings.format}"]`
  ) as HTMLInputElement;
  if (formatRadio) {
    formatRadio.checked = true;
  }
}

/**
 * Validate current domain via content script
 */
async function validateCurrentDomain(tabId: number): Promise<boolean> {
  try {
    const message: ChromeMessage = { action: 'validateDomain' };
    const response: ChromeResponse = await chrome.tabs.sendMessage(tabId, message);

    if (response.success && response.data) {
      // Check both domain and page validity
      return response.data.isValidDomain && response.data.isValidPage;
    }

    return false;
  } catch (error) {
    console.error('Domain validation failed:', error);
    // If content script is not available, we can't validate
    throw error;
  }
}

/**
 * Enable export functionality
 */
function enableExport(): void {
  if (exportButton) {
    exportButton.disabled = false;
    exportButton.textContent = 'Export Conversation';
  }
  clearError();
  clearWarning();
}

/**
 * Disable export functionality with message
 */
function disableExport(message: string): void {
  if (exportButton) {
    exportButton.disabled = true;
    exportButton.textContent = 'Export Unavailable';
  }
  showError(message);
}

/**
 * Set export button loading state
 */
function setExportButtonState(loading: boolean): void {
  if (exportButton) {
    exportButton.disabled = loading;
    exportButton.textContent = loading ? 'Exporting...' : 'Export Conversation';
  }
}

/**
 * Show status message
 */
function showStatus(message: string): void {
  if (statusElement) {
    statusElement.textContent = message;
    statusElement.style.display = 'block';
  }
}

/**
 * Clear status message
 */
function clearStatus(): void {
  if (statusElement) {
    statusElement.textContent = '';
    statusElement.style.display = 'none';
  }
}

/**
 * Show error message
 */
function showError(message: string): void {
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';
  }
}

/**
 * Clear error message
 */
function clearError(): void {
  if (errorElement) {
    errorElement.textContent = '';
    errorElement.style.display = 'none';
  }
}

/**
 * Show warning message
 */
function showWarning(message: string): void {
  if (warningElement) {
    warningElement.textContent = message;
    warningElement.style.display = 'block';
  }
}

/**
 * Clear warning message
 */
function clearWarning(): void {
  if (warningElement) {
    warningElement.textContent = '';
    warningElement.style.display = 'none';
  }
}

/**
 * Handle format selection change
 */
function handleFormatChange(): void {
  const settings = getCurrentSettings();
  saveSettings(settings).catch(error => {
    console.error('Failed to save format selection:', error);
  });
}

/**
 * Initialize popup when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('ChatGPT Export Extension popup loaded');

  // Get DOM element references
  formatRadios = document.querySelectorAll('input[name="format"]');
  exportButton = document.getElementById('export-btn') as HTMLButtonElement;
  statusElement = document.getElementById('export-status') as HTMLElement;
  errorElement = document.getElementById('error-message') as HTMLElement;
  warningElement = document.getElementById('warning-message') as HTMLElement;

  // Add event listeners
  if (exportButton) {
    exportButton.addEventListener('click', handleExport);
  }

  // Add format change listeners
  formatRadios.forEach(radio => {
    radio.addEventListener('change', handleFormatChange);
  });

  // Initialize UI state
  await updateUI();
});
