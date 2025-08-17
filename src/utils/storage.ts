/**
 * Chrome storage utilities for ChatGPT Export Extension
 * Provides type-safe storage interface with error handling and default values
 * Requirements: 3.3
 */

import { ExportSettings, StorageData, ExportError } from '../types/types';

// Default settings for the extension
const DEFAULT_SETTINGS: ExportSettings = {
  format: 'md', // Default to Markdown format as per requirements
};

// Storage keys
const STORAGE_KEYS = {
  SETTINGS: 'exportSettings',
} as const;

/**
 * Type-safe Chrome storage interface
 */
export class ChromeStorageManager {
  /**
   * Load export settings from Chrome storage
   * Returns default settings if none exist or on error
   */
  static async loadSettings(): Promise<ExportSettings> {
    try {
      // Check if Chrome extension APIs are available
      if (!chrome?.storage?.local) {
        console.warn('Chrome storage API not available, using default settings');
        return DEFAULT_SETTINGS;
      }

      const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
      const storedSettings = result[STORAGE_KEYS.SETTINGS] as ExportSettings | undefined;

      // Return stored settings if valid, otherwise return defaults
      if (storedSettings && isValidExportSettings(storedSettings)) {
        return storedSettings;
      }

      // If no valid settings found, save and return defaults
      await this.saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Failed to load settings from Chrome storage:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Save export settings to Chrome storage
   * Ensures settings persistence across browser sessions
   */
  static async saveSettings(settings: ExportSettings): Promise<boolean> {
    try {
      // Validate settings before saving
      if (!isValidExportSettings(settings)) {
        throw new Error('Invalid export settings provided');
      }

      // Check if Chrome extension APIs are available
      if (!chrome?.storage?.local) {
        console.warn('Chrome storage API not available, cannot save settings');
        return false;
      }

      await chrome.storage.local.set({
        [STORAGE_KEYS.SETTINGS]: settings,
      });

      return true;
    } catch (error) {
      console.error('Failed to save settings to Chrome storage:', error);
      return false;
    }
  }

  /**
   * Clear all stored settings (useful for testing or reset functionality)
   */
  static async clearSettings(): Promise<boolean> {
    try {
      if (!chrome?.storage?.local) {
        console.warn('Chrome storage API not available, cannot clear settings');
        return false;
      }

      await chrome.storage.local.remove(STORAGE_KEYS.SETTINGS);
      return true;
    } catch (error) {
      console.error('Failed to clear settings from Chrome storage:', error);
      return false;
    }
  }

  /**
   * Get all stored data (useful for debugging)
   */
  static async getAllStoredData(): Promise<StorageData> {
    try {
      if (!chrome?.storage?.local) {
        console.warn('Chrome storage API not available');
        return {};
      }

      const result = await chrome.storage.local.get(null);
      return result as StorageData;
    } catch (error) {
      console.error('Failed to get all stored data:', error);
      return {};
    }
  }

  /**
   * Check if Chrome storage is available
   */
  static isStorageAvailable(): boolean {
    return !!chrome?.storage?.local;
  }
}
/*
 *
 * Validation function for ExportSettings
 * Ensures settings conform to expected format
 */
function isValidExportSettings(settings: any): settings is ExportSettings {
  if (!settings || typeof settings !== 'object') {
    return false;
  }

  // Check if format is valid
  if (!settings.format || (settings.format !== 'md' && settings.format !== 'json')) {
    return false;
  }

  return true;
}

/**
 * Error handling utilities for storage operations
 */
export class StorageError extends Error {
  public readonly type: 'STORAGE';
  public readonly details?: any;

  constructor(message: string, details?: any) {
    super(message);
    this.name = 'StorageError';
    this.type = 'STORAGE';
    this.details = details;
  }
}

/**
 * Utility functions for common storage operations
 */
export const StorageUtils = {
  /**
   * Get default settings
   */
  getDefaultSettings(): ExportSettings {
    return { ...DEFAULT_SETTINGS };
  },

  /**
   * Validate and sanitize settings
   */
  sanitizeSettings(settings: Partial<ExportSettings>): ExportSettings {
    const sanitized: ExportSettings = {
      format:
        settings.format === 'md' || settings.format === 'json'
          ? settings.format
          : DEFAULT_SETTINGS.format,
    };

    return sanitized;
  },

  /**
   * Create storage error with consistent format
   */
  createStorageError(message: string, details?: any): ExportError {
    return {
      type: 'STORAGE',
      message,
      details,
    };
  },
};

/**
 * Storage event listener for settings changes
 * Useful for syncing settings across extension components
 */
export class StorageEventManager {
  private static listeners: Array<(changes: chrome.storage.StorageChange) => void> = [];

  /**
   * Add listener for storage changes
   */
  static addListener(callback: (changes: chrome.storage.StorageChange) => void): void {
    if (!chrome?.storage?.onChanged) {
      console.warn('Chrome storage change events not available');
      return;
    }

    this.listeners.push(callback);

    // Add Chrome storage change listener if this is the first listener
    if (this.listeners.length === 1) {
      chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));
    }
  }

  /**
   * Remove listener for storage changes
   */
  static removeListener(callback: (changes: chrome.storage.StorageChange) => void): void {
    const index = this.listeners.indexOf(callback);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }

    // Remove Chrome storage change listener if no more listeners
    if (this.listeners.length === 0 && chrome?.storage?.onChanged) {
      chrome.storage.onChanged.removeListener(this.handleStorageChange.bind(this));
    }
  }

  /**
   * Handle Chrome storage changes and notify listeners
   */
  private static handleStorageChange(
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string
  ): void {
    if (areaName !== 'local') return;

    // Check if settings changed
    const settingsChange = changes[STORAGE_KEYS.SETTINGS];
    if (settingsChange) {
      this.listeners.forEach(listener => {
        try {
          listener(settingsChange);
        } catch (error) {
          console.error('Error in storage change listener:', error);
        }
      });
    }
  }
}

// Export default instance for convenience
export default ChromeStorageManager;
