// Content script placeholder - will be implemented in later tasks
// This file is created as part of the project structure setup

import type { ConversationMessage } from '../types/types';

// Placeholder functions to be implemented in task 8
export function validateDomain(): boolean {
  // TODO: Implement in task 8
  return window.location.hostname === 'chatgpt.com';
}

export function parseConversation(): ConversationMessage[] {
  // TODO: Implement in task 8
  return [];
}

// Basic initialization placeholder
console.log('ChatGPT Export Extension content script loaded');