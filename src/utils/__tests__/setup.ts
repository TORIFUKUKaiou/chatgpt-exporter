/**
 * Test setup file for Vitest
 * Configures global test environment and mocks
 */

import { vi } from 'vitest';

// Mock Chrome extension APIs
const mockChrome = {
  storage: {
    local: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
      clear: vi.fn(),
    },
    onChanged: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
  },
  downloads: {
    download: vi.fn(),
  },
  runtime: {
    lastError: null,
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
  },
  tabs: {
    query: vi.fn(),
    sendMessage: vi.fn(),
  },
};

// Make chrome available globally
global.chrome = mockChrome as any;

// Mock URL.createObjectURL and URL.revokeObjectURL
global.URL.createObjectURL = vi.fn(() => 'mock-blob-url');
global.URL.revokeObjectURL = vi.fn();

// Mock Blob constructor
global.Blob = vi.fn().mockImplementation((content, options) => ({
  content,
  options,
  size: content?.[0]?.length || 0,
  type: options?.type || 'text/plain',
})) as any;

// Reset all mocks before each test
beforeEach(() => {
  vi.clearAllMocks();
  mockChrome.runtime.lastError = null;
});
