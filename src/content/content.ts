/**
 * Content script for ChatGPT Export Extension
 * Handles DOM interaction on chatgpt.com pages
 * Requirements: 1.2, 5.1
 */

import { 
  parseConversation, 
  validateChatGPTPage, 
  isConversationLoaded,
  getConversationStats,
  ConversationMemoryManager,
  ConversationPerformanceMonitor
} from '../utils/dom-parser';
import { ChromeMessage, ChromeResponse, ConversationMessage, ExportError } from '../types/types';

/**
 * Validate that we're on the correct domain (chatgpt.com)
 * Requirements: 5.1 - Domain restriction
 */
function validateDomain(): boolean {
  const hostname = window.location.hostname;
  return hostname === 'chatgpt.com' || hostname.endsWith('.chatgpt.com');
}

/**
 * Wait for conversation content to be loaded
 * Handles loading states and dynamic content
 */
async function waitForConversationLoad(maxWaitTime: number = 5000): Promise<boolean> {
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWaitTime) {
    if (isConversationLoaded()) {
      return true;
    }
    
    // Wait 100ms before checking again
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return false;
}

/**
 * Extract conversation data from the current page
 * Handles edge cases like loading states and empty conversations
 */
async function extractConversationData(): Promise<ConversationMessage[]> {
  // First validate we're on the right domain
  if (!validateDomain()) {
    throw new Error('This extension only works on chatgpt.com. Please navigate to ChatGPT first.');
  }
  
  // Wait for content to load if needed
  const isLoaded = await waitForConversationLoad();
  if (!isLoaded) {
    throw new Error('Conversation content is still loading. Please wait a moment and try again.');
  }
  
  // Validate we're on a ChatGPT page with conversation content
  if (!validateChatGPTPage()) {
    throw new Error('No conversation found on this page. Please navigate to a ChatGPT conversation first.');
  }
  
  // Get conversation statistics to check for content
  const stats = getConversationStats();
  if (!stats.hasContent) {
    throw new Error('No conversation messages found. Please start a conversation with ChatGPT first.');
  }
  
  // Parse the conversation with detailed error handling and performance monitoring
  let messages: ConversationMessage[];
  try {
    ConversationPerformanceMonitor.start('conversation_parsing');
    messages = parseConversation();
    ConversationPerformanceMonitor.end('conversation_parsing');
    
    // Clean up memory for large conversations
    if (messages.length > 100) {
      ConversationMemoryManager.cleanup();
    }
  } catch (error) {
    console.error('DOM parsing failed:', error);
    throw new Error('Failed to parse conversation content. The page may still be loading or the structure has changed.');
  }
  
  if (messages.length === 0) {
    throw new Error('No conversation messages could be extracted. Please refresh the page and try again.');
  }
  
  // Validate message content
  const validMessages = messages.filter(msg => msg.content && msg.content.trim().length > 0);
  if (validMessages.length === 0) {
    throw new Error('All conversation messages appear to be empty. Please check the conversation and try again.');
  }
  
  if (validMessages.length < messages.length) {
    console.warn(`Filtered out ${messages.length - validMessages.length} empty messages`);
  }
  
  return validMessages;
}

/**
 * Handle messages from popup script
 * Implements message passing between popup and content script
 */
async function handleMessage(
  message: ChromeMessage,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: ChromeResponse) => void
): Promise<void> {
  try {
    console.log('Content script received message:', message.action);
    
    switch (message.action) {
      case 'export':
        try {
          // Extract conversation data for export
          const conversationData = await extractConversationData();
          console.log(`Successfully extracted ${conversationData.length} messages`);
          
          sendResponse({
            success: true,
            data: conversationData
          });
        } catch (error) {
          console.error('Export extraction failed:', error);
          const errorMessage = error instanceof Error ? error.message : 'Failed to extract conversation data';
          
          sendResponse({
            success: false,
            error: errorMessage
          });
        }
        break;
        
      case 'validateDomain':
        try {
          // Validate current domain and page
          const isValidDomain = validateDomain();
          const isValidPage = isValidDomain && validateChatGPTPage();
          const stats = isValidDomain ? getConversationStats() : null;
          
          console.log('Domain validation result:', { isValidDomain, isValidPage, stats });
          
          sendResponse({
            success: true,
            data: {
              isValidDomain,
              isValidPage,
              stats
            }
          });
        } catch (error) {
          console.error('Domain validation error:', error);
          sendResponse({
            success: false,
            error: 'Failed to validate page content'
          });
        }
        break;
        
      default:
        console.warn('Unknown message action:', message.action);
        sendResponse({
          success: false,
          error: `Unknown action: ${message.action}. Please refresh the page and try again.`
        });
    }
  } catch (error) {
    // Handle unexpected errors
    console.error('Unexpected error in message handler:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
    
    sendResponse({
      success: false,
      error: `Content script error: ${errorMessage}`
    });
  }
}

/**
 * Initialize content script
 * Set up message listeners and perform initial validation
 */
function initializeContentScript(): void {
  // Only initialize if we're on the correct domain
  if (!validateDomain()) {
    console.log('ChatGPT Export Extension: Not on chatgpt.com, content script inactive');
    return;
  }
  
  console.log('ChatGPT Export Extension: Content script initialized on chatgpt.com');
  
  // Set up message listener for communication with popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Handle async operations properly
    handleMessage(message, sender, sendResponse);
    
    // Return true to indicate we'll send a response asynchronously
    return true;
  });
  
  // Perform initial page validation
  const isValidPage = validateChatGPTPage();
  const stats = getConversationStats();
  
  console.log('ChatGPT Export Extension: Page validation result:', {
    isValidPage,
    stats
  });
}

/**
 * Handle dynamic content loading
 * ChatGPT uses dynamic loading, so we need to handle page changes
 */
function handleDynamicContent(): void {
  // Listen for navigation changes (SPA routing)
  let currentUrl = window.location.href;
  
  const observer = new MutationObserver(() => {
    if (window.location.href !== currentUrl) {
      currentUrl = window.location.href;
      console.log('ChatGPT Export Extension: Page navigation detected');
      
      // Re-validate page after navigation
      setTimeout(() => {
        const isValidPage = validateChatGPTPage();
        const stats = getConversationStats();
        
        console.log('ChatGPT Export Extension: Post-navigation validation:', {
          isValidPage,
          stats
        });
      }, 1000); // Wait for content to load
    }
  });
  
  // Observe changes to the document
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

/**
 * Error handling for uncaught errors
 */
function setupErrorHandling(): void {
  window.addEventListener('error', (event) => {
    console.error('ChatGPT Export Extension: Uncaught error in content script:', event.error);
  });
  
  window.addEventListener('unhandledrejection', (event) => {
    console.error('ChatGPT Export Extension: Unhandled promise rejection in content script:', event.reason);
  });
}

// Initialize the content script when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initializeContentScript();
    handleDynamicContent();
    setupErrorHandling();
  });
} else {
  // DOM is already ready
  initializeContentScript();
  handleDynamicContent();
  setupErrorHandling();
}

// Export functions for testing purposes
export {
  validateDomain,
  extractConversationData,
  handleMessage,
  waitForConversationLoad
};