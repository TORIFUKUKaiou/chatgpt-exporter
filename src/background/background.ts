/**
 * Background service worker for ChatGPT Export Extension
 * Handles extension lifecycle and cross-component communication
 * Requirements: 4.1, 5.3 - Error handling and component integration
 */

/**
 * Handle extension installation and updates
 */
chrome.runtime.onInstalled.addListener(details => {
  console.log('ChatGPT Export Extension installed/updated:', details.reason);

  if (details.reason === 'install') {
    console.log('Extension installed for the first time');
  } else if (details.reason === 'update') {
    console.log('Extension updated from version:', details.previousVersion);
  }
});

/**
 * Handle extension startup
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('ChatGPT Export Extension started');
});

/**
 * Handle browser action click (fallback for when popup fails to load)
 */
chrome.action.onClicked.addListener(async tab => {
  console.log('Browser action clicked on tab:', tab.url);

  // Check if we're on a valid domain
  if (!tab.url || !tab.url.includes('chatgpt.com')) {
    // Show notification for invalid domain
    try {
      await chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icon.png',
        title: 'ChatGPT Export Extension',
        message: 'This extension only works on chatgpt.com. Please navigate to ChatGPT first.',
      });
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
    return;
  }

  // If we're on a valid domain but the popup didn't open, there might be an issue
  console.log('Browser action clicked on valid domain - popup should have opened');
});

/**
 * Handle messages from other extension components
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message, 'from:', sender);

  // Handle cross-component communication if needed
  if (message.action === 'backgroundPing') {
    sendResponse({ success: true, message: 'Background service worker is active' });
    return true;
  }

  // Handle error reporting from other components
  if (message.action === 'reportError') {
    console.error(
      'Error reported from',
      sender.tab ? 'content script' : 'popup',
      ':',
      message.error
    );
    // Could implement error tracking/reporting here
    sendResponse({ success: true });
    return true;
  }

  return false;
});

/**
 * Handle tab updates to manage extension state
 */
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Only process when the page has finished loading
  if (changeInfo.status !== 'complete' || !tab.url) {
    return;
  }

  // Check if we're navigating to/from ChatGPT
  const isChatGPT = tab.url.includes('chatgpt.com');

  if (isChatGPT) {
    console.log('Navigated to ChatGPT page:', tab.url);
    // Enable browser action
    chrome.action.enable(tabId);
  } else {
    console.log('Navigated away from ChatGPT:', tab.url);
    // Disable browser action for non-ChatGPT pages
    chrome.action.disable(tabId);
  }
});

/**
 * Handle tab activation to update extension state
 */
chrome.tabs.onActivated.addListener(async activeInfo => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);

    if (tab.url && tab.url.includes('chatgpt.com')) {
      chrome.action.enable(activeInfo.tabId);
    } else {
      chrome.action.disable(activeInfo.tabId);
    }
  } catch (error) {
    console.error('Failed to update extension state on tab activation:', error);
  }
});

/**
 * Handle extension errors
 */
chrome.runtime.onSuspend.addListener(() => {
  console.log('ChatGPT Export Extension suspended');
});

/**
 * Global error handler for unhandled errors
 */
self.addEventListener('error', event => {
  console.error('Unhandled error in background script:', event.error);
});

/**
 * Global handler for unhandled promise rejections
 */
self.addEventListener('unhandledrejection', event => {
  console.error('Unhandled promise rejection in background script:', event.reason);
});

console.log('ChatGPT Export Extension background service worker loaded and initialized');
