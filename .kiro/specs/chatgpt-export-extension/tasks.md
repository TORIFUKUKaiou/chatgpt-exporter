# Implementation Plan

- [x] 1. Set up project structure and development environment
  - Create Chrome extension directory structure with TypeScript support
  - Set up build configuration with esbuild for fast TypeScript compilation
  - Configure TypeScript with strict type checking
  - _Requirements: 4.1, 4.3_

- [x] 2. Create Chrome extension manifest and basic structure
  - Write manifest.json with Manifest V3 specification
  - Configure permissions for activeTab and storage
  - Set up domain restrictions for chatgpt.com only
  - _Requirements: 5.1, 5.2_

- [x] 3. Implement TypeScript type definitions
  - Define ConversationMessage interface with role and content
  - Define ExportSettings interface for format selection
  - Define ExportData interface with conversations and metadata
  - Create Chrome extension API type definitions
  - _Requirements: 4.2, 2.2_

- [x] 4. Create basic popup interface HTML structure
  - Design popup.html with format selection radio buttons
  - Add Export button and status message areas
  - Create basic semantic HTML structure for functionality
  - Implement English-only UI text
  - _Requirements: 1.1, 3.1, 3.2, 6.1_

- [x] 5. Implement popup logic and settings management
  - Create popup.ts with format selection handling
  - Implement loadSettings() and saveSettings() functions using Chrome storage
  - Add handleExport() function to communicate with content script
  - Implement updateUI() for domain-based state management
  - _Requirements: 3.3, 3.4, 5.3_

- [x] 6. Implement 闘魂-inspired CSS design
  - Style popup.css for inspiring 闘魂 design that moves users to tears ("むせび泣く")
  - Implement design that embodies Antonio Inoki's 闘魂 philosophy (CRITICAL: NOT "fighting spirit" - the struggle against oneself)
  - Create visual elements that represent 克己 (self-conquest) and inner struggle against one's own weaknesses
  - Design that reflects 王陽明's teaching: "山中の賊を破るは易く、心中の賊を破るは難し"
  - Use primary color scheme: Black (Strong Style, Antonio Inoki's trunks/shoes) and Red (燃える闘魂, burning inner fire)
  - Create typography and layout that evokes profound emotional response and self-reflection
  - Design must pass "emotional response test" - users should feel overwhelming emotion and connection to self-improvement
  - Integrate design with functional elements from popup.ts
  - _Requirements: 7.1, 7.2_

- [x] 7. Implement DOM parsing utilities
  - Create dom-parser.ts with message identification functions
  - Implement parseConversation() to find data-message-author-role elements
  - Create extractUserMessage() for .whitespace-pre-wrap content extraction
  - Create extractAssistantMessage() for .markdown.prose p[data-start] parsing
  - Handle HTML cleaning and <br> tag conversion to line breaks
  - _Requirements: 1.3, 2.2_

- [x] 8. Implement content script for ChatGPT page interaction
  - Create content.ts with DOM interaction logic
  - Implement validateDomain() to ensure chatgpt.com execution
  - Add message passing between popup and content script
  - Integrate DOM parsing utilities for conversation extraction
  - Handle edge cases like loading states and empty conversations
  - _Requirements: 1.2, 5.1_

- [x] 9. Create export functionality utilities
  - Implement exportToMarkdown() with ## conversations header and ### user/### assistant format
  - Implement exportToJSON() with conversations array and metadata
  - Add downloadFile() function to trigger browser downloads
  - Handle timestamp extraction (optional if not available from DOM)
  - _Requirements: 1.3, 2.2_

- [x] 10. Implement Chrome storage utilities
  - Create storage.ts with type-safe storage interface
  - Implement default value handling for settings
  - Add error handling for Chrome storage API failures
  - Ensure settings persistence across browser sessions
  - _Requirements: 3.3_

- [x] 11. Integrate all components and implement error handling
  - Connect popup, content script, and background service worker
  - Implement comprehensive error handling for DOM parsing failures
  - Add user-friendly error messages for export failures (all in English)
  - Handle domain validation and disable functionality on non-ChatGPT sites
  - Display appropriate English error messages when button clicked on non-ChatGPT sites
  - _Requirements: 5.3, 6.1_

- [x] 12. Create background service worker
  - Implement background.ts for extension lifecycle management
  - Handle extension installation and updates
  - Manage cross-component communication if needed
  - _Requirements: 4.1_

- [x] 13. Implement comprehensive testing
  - Create unit tests for DOM parsing functions
  - Test export format generation with mock conversation data
  - Test storage operations and settings persistence
  - Verify error handling scenarios
  - _Requirements: 4.1_

- [x] 14. Test end-to-end functionality
  - Test complete export flow on actual ChatGPT conversations
  - Verify Markdown format output matches requirements specification
  - Verify JSON format output with correct metadata structure
  - Test format selection and settings persistence
  - Test domain restrictions and error handling
  - _Requirements: 1.3, 2.2, 3.4, 5.1, 5.3_

- [x] 15. Optimize performance and finalize build
  - Optimize DOM parsing for large conversations
  - Implement memory management for efficient processing
  - Configure production build with code minification
  - Prepare extension package for distribution
  - _Requirements: 4.3_
