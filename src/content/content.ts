/**
 * Content script for ChatGPT Export Extension
 * Handles DOM interaction on chatgpt.com pages
 * Requirements: 1.2, 5.1
 */

import { 
  parseConversation, 
  validateChatGPTPage, 
  isConversationLoaded,
  getConversationStats 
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
    throw new Error('This extension only works on chatgpt.com');
  }
  
  // Wait for content to load if needed
  const isLoaded = await waitForConversationLoad();
  if (!isLoaded) {
    throw new Error('Conversation content is still loading. Please wait and try again.');
  }
  
  // Validate we're on a ChatGPT page with conversation content
  if (!validateChatGPTPage()) {
    throw new Error('No conversation found on this page. Please navigate to a ChatGPT conversation.');
  }
  
  // Get conversation statistics to check for content
  const stats = getConversationStats();
  if (!stats.hasContent) {
    throw new Error('No conversation messages found. Please start a conversation first.');
  }
  
  // Parse the conversation
  const messages = parseConversation();
  
  if (messages.length === 0) {
    throw new Error('Unable to extract conversation messages. The page structure may have changed.');
  }
  
  return messages;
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
    switch (message.action) {
      case 'export':
        // Extract conversation data for export
        const conversationData = await extractConversationData();
        sendResponse({
          success: true,
          data: conversationData
        });
        break;
        
      case 'validateDomain':
        // Validate current domain
        const isValidDomain = validateDomain();
        const isValidPage = isValidDomain && validateChatGPTPage();
        
        sendResponse({
          success: true,
          data: {
            isValidDomain,
            isValidPage,
            stats: isValidDomain ? getConversationStats() : null
          }
        });
        break;
        
      default:
        sendResponse({
          success: false,
          error: `Unknown action: ${message.action}`
        });
    }
  } catch (error) {
    // Handle errors and send appropriate response
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    sendResponse({
      success: false,
      error: errorMessage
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