/**
 * Comprehensive test suite for storage utilities
 * Tests Chrome storage operations and settings persistence
 * Requirements: 4.1 - Test storage operations and settings persistence
 */

import { describe, test, expect, beforeEach, vi } from 'vitest';
import ChromeStorageManager, { StorageUtils, StorageEventManager, StorageError } from '../storage';
import type { ExportSettings } from '../../types/types';

describe('ChromeStorageManager', () => {
  beforeEach(() => {
    // Reset Chrome storage mocks
    vi.clearAllMocks();
    global.chrome.runtime.lastError = null;
  });

  describe('loadSettings', () => {
    test('should load valid settings from storage', async () => {
      const mockSettings: ExportSettings = { format: 'json' };
      global.chrome.storage.local.get = vi.fn().mockResolvedValue({
        exportSettings: mockSettings,
      });

      const result = await ChromeStorageManager.loadSettings();

      expect(result).toEqual(mockSettings);
      expect(global.chrome.storage.local.get).toHaveBeenCalledWith('exportSettings');
    });

    test('should return default settings when no settings exist', async () => {
      global.chrome.storage.local.get = vi.fn().mockResolvedValue({});
      global.chrome.storage.local.set = vi.fn().mockResolvedValue(undefined);

      const result = await ChromeStorageManager.loadSettings();

      expect(result).toEqual({ format: 'md' });
      expect(global.chrome.storage.local.set).toHaveBeenCalledWith({
        exportSettings: { format: 'md' },
      });
    });

    test('should return default settings for invalid stored settings', async () => {
      const invalidSettings = { format: 'invalid' };
      global.chrome.storage.local.get = vi.fn().mockResolvedValue({
        exportSettings: invalidSettings,
      });
      global.chrome.storage.local.set = vi.fn().mockResolvedValue(undefined);

      const result = await ChromeStorageManager.loadSettings();

      expect(result).toEqual({ format: 'md' });
    });

    test('should handle Chrome storage API errors', async () => {
      global.chrome.storage.local.get = vi.fn().mockRejectedValue(new Error('Storage error'));

      const result = await ChromeStorageManager.loadSettings();

      expect(result).toEqual({ format: 'md' });
    });

    test('should handle missing Chrome storage API', async () => {
      const originalChrome = global.chrome;
      global.chrome = {} as any;

      const result = await ChromeStorageManager.loadSettings();

      expect(result).toEqual({ format: 'md' });

      global.chrome = originalChrome;
    });
  });

  describe('saveSettings', () => {
    test('should save valid settings successfully', async () => {
      const settings: ExportSettings = { format: 'json' };
      global.chrome.storage.local.set = vi.fn().mockResolvedValue(undefined);

      const result = await ChromeStorageManager.saveSettings(settings);

      expect(result).toBe(true);
      expect(global.chrome.storage.local.set).toHaveBeenCalledWith({
        exportSettings: settings,
      });
    });

    test('should reject invalid settings', async () => {
      const invalidSettings = { format: 'invalid' } as any;

      const result = await ChromeStorageManager.saveSettings(invalidSettings);

      expect(result).toBe(false);
      expect(global.chrome.storage.local.set).not.toHaveBeenCalled();
    });

    test('should handle Chrome storage API errors', async () => {
      const settings: ExportSettings = { format: 'md' };
      global.chrome.storage.local.set = vi.fn().mockRejectedValue(new Error('Storage error'));

      const result = await ChromeStorageManager.saveSettings(settings);

      expect(result).toBe(false);
    });

    test('should handle missing Chrome storage API', async () => {
      const originalChrome = global.chrome;
      global.chrome = {} as any;
      const settings: ExportSettings = { format: 'md' };

      const result = await ChromeStorageManager.saveSettings(settings);

      expect(result).toBe(false);

      global.chrome = originalChrome;
    });
  });

  describe('clearSettings', () => {
    test('should clear settings successfully', async () => {
      global.chrome.storage.local.remove = vi.fn().mockResolvedValue(undefined);

      const result = await ChromeStorageManager.clearSettings();

      expect(result).toBe(true);
      expect(global.chrome.storage.local.remove).toHaveBeenCalledWith('exportSettings');
    });

    test('should handle Chrome storage API errors', async () => {
      global.chrome.storage.local.remove = vi.fn().mockRejectedValue(new Error('Storage error'));

      const result = await ChromeStorageManager.clearSettings();

      expect(result).toBe(false);
    });

    test('should handle missing Chrome storage API', async () => {
      const originalChrome = global.chrome;
      global.chrome = {} as any;

      const result = await ChromeStorageManager.clearSettings();

      expect(result).toBe(false);

      global.chrome = originalChrome;
    });
  });

  describe('getAllStoredData', () => {
    test('should retrieve all stored data successfully', async () => {
      const mockData = {
        exportSettings: { format: 'md' },
        otherData: 'test',
      };
      global.chrome.storage.local.get = vi.fn().mockResolvedValue(mockData);

      const result = await ChromeStorageManager.getAllStoredData();

      expect(result).toEqual(mockData);
      expect(global.chrome.storage.local.get).toHaveBeenCalledWith(null);
    });

    test('should handle Chrome storage API errors', async () => {
      global.chrome.storage.local.get = vi.fn().mockRejectedValue(new Error('Storage error'));

      const result = await ChromeStorageManager.getAllStoredData();

      expect(result).toEqual({});
    });

    test('should handle missing Chrome storage API', async () => {
      const originalChrome = global.chrome;
      global.chrome = {} as any;

      const result = await ChromeStorageManager.getAllStoredData();

      expect(result).toEqual({});

      global.chrome = originalChrome;
    });
  });

  describe('isStorageAvailable', () => {
    test('should return true when Chrome storage is available', () => {
      const result = ChromeStorageManager.isStorageAvailable();

      expect(result).toBe(true);
    });

    test('should return false when Chrome storage is not available', () => {
      const originalChrome = global.chrome;
      global.chrome = {} as any;

      const result = ChromeStorageManager.isStorageAvailable();

      expect(result).toBe(false);

      global.chrome = originalChrome;
    });
  });
});

describe('StorageUtils', () => {
  describe('getDefaultSettings', () => {
    test('should return default settings', () => {
      const result = StorageUtils.getDefaultSettings();

      expect(result).toEqual({ format: 'md' });
    });

    test('should return a new object each time', () => {
      const result1 = StorageUtils.getDefaultSettings();
      const result2 = StorageUtils.getDefaultSettings();

      expect(result1).not.toBe(result2);
      expect(result1).toEqual(result2);
    });
  });

  describe('sanitizeSettings', () => {
    test('should sanitize valid settings', () => {
      const settings = { format: 'json' as const };
      const result = StorageUtils.sanitizeSettings(settings);

      expect(result).toEqual({ format: 'json' });
    });

    test('should use default for invalid format', () => {
      const settings = { format: 'invalid' as any };
      const result = StorageUtils.sanitizeSettings(settings);

      expect(result).toEqual({ format: 'md' });
    });

    test('should handle empty settings object', () => {
      const result = StorageUtils.sanitizeSettings({});

      expect(result).toEqual({ format: 'md' });
    });

    test('should handle undefined format', () => {
      const settings = { format: undefined as any };
      const result = StorageUtils.sanitizeSettings(settings);

      expect(result).toEqual({ format: 'md' });
    });
  });

  describe('createStorageError', () => {
    test('should create storage error with message', () => {
      const result = StorageUtils.createStorageError('Test error');

      expect(result).toEqual({
        type: 'STORAGE',
        message: 'Test error',
      });
    });

    test('should create storage error with details', () => {
      const details = { code: 'ERR001' };
      const result = StorageUtils.createStorageError('Test error', details);

      expect(result).toEqual({
        type: 'STORAGE',
        message: 'Test error',
        details,
      });
    });
  });
});

describe('StorageError', () => {
  test('should create storage error with correct properties', () => {
    const error = new StorageError('Test error');

    expect(error.name).toBe('StorageError');
    expect(error.type).toBe('STORAGE');
    expect(error.message).toBe('Test error');
    expect(error.details).toBeUndefined();
  });

  test('should create storage error with details', () => {
    const details = { code: 'ERR001' };
    const error = new StorageError('Test error', details);

    expect(error.details).toEqual(details);
  });

  test('should be instance of Error', () => {
    const error = new StorageError('Test error');

    expect(error).toBeInstanceOf(Error);
  });
});

describe('StorageEventManager', () => {
  beforeEach(() => {
    // Reset event manager state
    (StorageEventManager as any).listeners = [];
    vi.clearAllMocks();
  });

  describe('addListener', () => {
    test('should add listener and set up Chrome event listener', () => {
      const callback = vi.fn();
      global.chrome.storage.onChanged.addListener = vi.fn();

      StorageEventManager.addListener(callback);

      expect(global.chrome.storage.onChanged.addListener).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });

    test('should handle missing Chrome storage events API', () => {
      const originalOnChanged = global.chrome.storage.onChanged;
      global.chrome.storage.onChanged = undefined as any;
      const callback = vi.fn();

      // Should not throw
      expect(() => StorageEventManager.addListener(callback)).not.toThrow();

      global.chrome.storage.onChanged = originalOnChanged;
    });

    test('should only add Chrome listener once for multiple callbacks', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      global.chrome.storage.onChanged.addListener = vi.fn();

      StorageEventManager.addListener(callback1);
      StorageEventManager.addListener(callback2);

      expect(global.chrome.storage.onChanged.addListener).toHaveBeenCalledTimes(1);
    });
  });

  describe('removeListener', () => {
    test('should remove listener and Chrome event listener when no more listeners', () => {
      const callback = vi.fn();
      global.chrome.storage.onChanged.addListener = vi.fn();
      global.chrome.storage.onChanged.removeListener = vi.fn();

      StorageEventManager.addListener(callback);
      StorageEventManager.removeListener(callback);

      expect(global.chrome.storage.onChanged.removeListener).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });

    test('should not remove Chrome listener if other listeners exist', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      global.chrome.storage.onChanged.addListener = vi.fn();
      global.chrome.storage.onChanged.removeListener = vi.fn();

      StorageEventManager.addListener(callback1);
      StorageEventManager.addListener(callback2);
      StorageEventManager.removeListener(callback1);

      expect(global.chrome.storage.onChanged.removeListener).not.toHaveBeenCalled();
    });

    test('should handle removing non-existent listener', () => {
      const callback = vi.fn();

      // Should not throw
      expect(() => StorageEventManager.removeListener(callback)).not.toThrow();
    });
  });

  describe('handleStorageChange', () => {
    test('should notify listeners of settings changes', () => {
      const callback = vi.fn();
      global.chrome.storage.onChanged.addListener = vi.fn();

      StorageEventManager.addListener(callback);

      // Simulate Chrome storage change
      const changes = {
        exportSettings: {
          oldValue: { format: 'md' },
          newValue: { format: 'json' },
        },
      };

      // Get the handler function that was passed to Chrome
      const chromeHandler = global.chrome.storage.onChanged.addListener.mock.calls[0][0];
      chromeHandler(changes, 'local');

      expect(callback).toHaveBeenCalledWith(changes.exportSettings);
    });

    test('should ignore changes from non-local storage areas', () => {
      const callback = vi.fn();
      global.chrome.storage.onChanged.addListener = vi.fn();

      StorageEventManager.addListener(callback);

      const changes = {
        exportSettings: {
          oldValue: { format: 'md' },
          newValue: { format: 'json' },
        },
      };

      const chromeHandler = global.chrome.storage.onChanged.addListener.mock.calls[0][0];
      chromeHandler(changes, 'sync');

      expect(callback).not.toHaveBeenCalled();
    });

    test('should ignore changes to non-settings keys', () => {
      const callback = vi.fn();
      global.chrome.storage.onChanged.addListener = vi.fn();

      StorageEventManager.addListener(callback);

      const changes = {
        otherKey: {
          oldValue: 'old',
          newValue: 'new',
        },
      };

      const chromeHandler = global.chrome.storage.onChanged.addListener.mock.calls[0][0];
      chromeHandler(changes, 'local');

      expect(callback).not.toHaveBeenCalled();
    });

    test('should handle listener errors gracefully', () => {
      const errorCallback = vi.fn().mockImplementation(() => {
        throw new Error('Listener error');
      });
      const goodCallback = vi.fn();
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      global.chrome.storage.onChanged.addListener = vi.fn();

      StorageEventManager.addListener(errorCallback);
      StorageEventManager.addListener(goodCallback);

      const changes = {
        exportSettings: {
          oldValue: { format: 'md' },
          newValue: { format: 'json' },
        },
      };

      const chromeHandler = global.chrome.storage.onChanged.addListener.mock.calls[0][0];
      chromeHandler(changes, 'local');

      expect(errorCallback).toHaveBeenCalled();
      expect(goodCallback).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith(
        'Error in storage change listener:',
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });
});

describe('Integration tests', () => {
  test('should handle complete settings lifecycle', async () => {
    // Mock successful storage operations
    global.chrome.storage.local.get = vi.fn().mockResolvedValue({});
    global.chrome.storage.local.set = vi.fn().mockResolvedValue(undefined);
    global.chrome.storage.local.remove = vi.fn().mockResolvedValue(undefined);

    // Load default settings
    const defaultSettings = await ChromeStorageManager.loadSettings();
    expect(defaultSettings).toEqual({ format: 'md' });

    // Save new settings
    const newSettings: ExportSettings = { format: 'json' };
    const saveResult = await ChromeStorageManager.saveSettings(newSettings);
    expect(saveResult).toBe(true);

    // Mock the new settings being returned
    global.chrome.storage.local.get = vi.fn().mockResolvedValue({
      exportSettings: newSettings,
    });

    // Load the saved settings
    const loadedSettings = await ChromeStorageManager.loadSettings();
    expect(loadedSettings).toEqual(newSettings);

    // Clear settings
    const clearResult = await ChromeStorageManager.clearSettings();
    expect(clearResult).toBe(true);
  });

  test('should handle storage errors gracefully throughout lifecycle', async () => {
    // Mock storage errors
    global.chrome.storage.local.get = vi.fn().mockRejectedValue(new Error('Storage error'));
    global.chrome.storage.local.set = vi.fn().mockRejectedValue(new Error('Storage error'));
    global.chrome.storage.local.remove = vi.fn().mockRejectedValue(new Error('Storage error'));

    // All operations should handle errors gracefully
    const loadResult = await ChromeStorageManager.loadSettings();
    expect(loadResult).toEqual({ format: 'md' });

    const saveResult = await ChromeStorageManager.saveSettings({ format: 'json' });
    expect(saveResult).toBe(false);

    const clearResult = await ChromeStorageManager.clearSettings();
    expect(clearResult).toBe(false);
  });
});
