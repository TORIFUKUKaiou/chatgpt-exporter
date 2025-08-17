# Design Document

## Overview

ChatGPT Export Extension is a Chrome extension that allows users to export ChatGPT conversations from chatgpt.com in either Markdown (.md) or JSON (.json) format. The extension provides a simple popup interface with format selection.

## Architecture

The extension follows the Chrome Extension Manifest V3 architecture with the following components:

```
chatgpt-export-extension/
├── manifest.json          # Extension manifest
├── popup/
│   ├── popup.html         # Popup UI
│   ├── popup.ts           # Popup logic
│   └── popup.css          # Popup styles
├── content/
│   └── content.ts         # Content script for DOM interaction
├── background/
│   └── background.ts      # Service worker
├── types/
│   └── types.ts           # TypeScript type definitions
└── utils/
    ├── storage.ts         # Chrome storage utilities
    ├── export.ts          # Export functionality
    └── dom-parser.ts      # DOM parsing utilities
```

## Components and Interfaces

### 1. Popup Interface (popup.ts)

The popup provides the main user interface with the following elements:

- Format selection radio buttons (.md/.json)
- Export button
- Status/error messages
- **All text and UI elements in English** (global accessibility requirement)
- **闘魂-inspired design** that embodies self-conquest and inner struggle

**Language Requirements:**

- All popup menus, buttons, and messages must be displayed in English
- No Japanese language switching functionality required
- English-only interface for worldwide accessibility

**Design Philosophy - 闘魂 (NOT Fighting Spirit):**

- Embodies Antonio Inoki's 闘魂 concept: "闘魂とは己に打ち克つこと、そして闘いを通じて己の魂を磨いていくこと"
- Represents struggle against oneself, NOT external enemies or "fighting spirit"
- Reflects 克己 (self-conquest) and 王陽明's teaching: "山中の賊を破るは易く、心中の賊を破るは難し"
- Creates emotional response that moves users to tears through beauty and depth
- Visual elements represent inner struggle and personal growth
- Design evokes self-reflection and determination to overcome one's own weaknesses
- Users should feel overwhelming emotion and "むせび泣く" (sob with emotion) from the design's beauty

**Key Design Colors:**

- **Black**: Representing Strong Style, Antonio Inoki's signature black trunks and ring shoes
- **Red**: Representing "燃える闘魂" (burning fighting soul), the fire of inner determination

**Key Functions:**

- `loadSettings()`: Load saved format preference from Chrome storage
- `saveSettings()`: Save current format preference to Chrome storage
- `handleExport()`: Trigger export process via content script
- `updateUI()`: Update interface based on current tab domain

### 2. Content Script (content.ts)

Handles DOM interaction on chatgpt.com pages:

- Parses conversation messages from the DOM
- Extracts message content and role information
- Communicates with popup via Chrome messaging API

**Key Functions:**

- `parseConversation()`: Extract conversation data from DOM
- `identifyMessageRole()`: Determine if message is from user or assistant
- `extractMessageContent()`: Get clean text content from message elements
- `validateDomain()`: Ensure script runs only on chatgpt.com

### 3. Export Utilities (utils/export.ts)

Handles data formatting and file generation:

- Converts conversation data to Markdown format
- Converts conversation data to JSON format
- Triggers file download

**Key Functions:**

- `exportToMarkdown()`: Generate Markdown format with `## conversations` header and `### user`/`### assistant` sections
- `exportToJSON()`: Generate JSON format
- `downloadFile()`: Trigger browser download

### 4. Storage Utilities (utils/storage.ts)

Manages Chrome extension storage:

- Save/load user preferences
- Handle default values
- Provide type-safe storage interface

### 5. Domain Validation and Error Handling

**Domain Restriction Logic:**

- Extension functionality limited to chatgpt.com domain only
- Browser action button disabled on non-ChatGPT sites when possible
- If button is clicked on non-ChatGPT sites (due to timing issues), display appropriate error message
- Content scripts only inject on chatgpt.com pages

## Data Models

### ConversationMessage Interface

```typescript
interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string; // Optional, only if available from DOM
}
```

### ExportSettings Interface

```typescript
interface ExportSettings {
  format: 'md' | 'json';
}
```

### ExportData Interface

```typescript
interface ExportData {
  conversations: ConversationMessage[];
  metadata: {
    exportedAt: string;
    userLabel: 'user';
    assistantLabel: 'assistant';
  };
}
```

**Note on Timestamps**: If timestamps cannot be extracted from HTML DOM structure, they should be omitted from the JSON output. The timestamp field is optional in the ConversationMessage interface.

## DOM Parsing Strategy

**Reference Document**: sample_real.html contains the actual ChatGPT HTML structure (415KB+ file)
**Important**: This file is in .gitignore for Git management but should be referenced by AI IDE for implementation

Based on ChatGPT's current structure analysis from sample_real.html, the content script will:

1. **Identify Message Elements**: Find all elements with `data-message-author-role` attribute
2. **Determine Message Role**: Extract the role value from `data-message-author-role` attribute (user/assistant) - this is the authoritative source for role determination
3. **Extract Message Content**:
   - User messages: Extract text from `.whitespace-pre-wrap` elements
   - Assistant messages: Extract text from `p[data-start]` elements within `.markdown.prose`
   - Clean HTML tags while preserving meaningful formatting
   - Convert `<br>` tags to line breaks
   - Combine multiple paragraphs within a single message
4. **Content Processing**:
   - Remove unnecessary HTML attributes (data-start, data-end, etc.)
   - Preserve text content and line breaks
   - Handle special characters and encoding
5. **Handle Edge Cases**: Skip empty messages, handle loading states, manage incomplete content

**DOM Structure Analysis** (based on sample_real.html):

**Confirmed**: The `data-message-author-role` attribute DOES exist on the message container elements. The correct structure is:

```html
<!-- User Message Structure -->
<div
  data-message-author-role="user"
  data-message-id="4af54f0d-3fba-4d7d-97e1-4cb258597e73"
  dir="auto"
  class="min-h-8 text-message relative flex w-full flex-col items-end gap-2 text-start break-words whitespace-normal [.text-message+&]:mt-5"
>
  <div class="flex w-full flex-col gap-1 empty:hidden items-end rtl:items-start">
    <div
      class="user-message-bubble-color relative max-w-[var(--user-chat-width,70%)] rounded-[18px] px-4 py-1.5 data-[multiline]:py-3"
    >
      <div class="whitespace-pre-wrap">"こんにちは。これはテストです。"</div>
    </div>
  </div>
</div>

<!-- Assistant Message Structure -->
<div
  data-message-author-role="assistant"
  data-message-id="45dd8d0d-0b23-473a-a0a1-49866bca74a3"
  dir="auto"
  class="min-h-8 text-message relative flex w-full flex-col items-end gap-2 text-start break-words whitespace-normal [.text-message+&]:mt-5"
>
  <div class="flex w-full flex-col gap-1 empty:hidden first:pt-[3px]">
    <div class="markdown prose dark:prose-invert w-full break-words light markdown-new-styling">
      <p data-start="0" data-end="37">
        こんにちは！テスト了解です。<br />では早速、魂を揺さぶる一言から始めましょう。
      </p>
      <p data-start="39" data-end="88">
        「少年よ、大志を抱け。されど心中の賊を破るは難し。勇気と挑戦の一歩を踏み出せば、道は必ず拓ける。」
      </p>
      <p data-start="90" data-end="195">さて、ここからはご要望どおり...</p>
    </div>
  </div>
</div>
```

**CORRECT DOM Selectors**:

```typescript
const SELECTORS = {
  // Primary selectors - CONFIRMED WORKING
  messageElements: '[data-message-author-role]',
  userMessages: '[data-message-author-role="user"]',
  assistantMessages: '[data-message-author-role="assistant"]',

  // Content extraction selectors
  userContent: '.whitespace-pre-wrap',
  assistantContent: '.markdown.prose p[data-start]',
  markdownContainer:
    '.markdown.prose.dark\\:prose-invert.w-full.break-words.light.markdown-new-styling',
};
```

**Content Extraction Strategy** (validated approach):

1. **Message Identification**: Use `data-message-author-role` attribute (confirmed present)
2. **User Content**: Extract text from `.whitespace-pre-wrap` elements
3. **Assistant Content**: Extract text from `p[data-start]` elements within `.markdown.prose`
4. **Role Determination**: Direct from `data-message-author-role` attribute value

## Export Formats

### Markdown Format

```markdown
## conversations

### user

[User message content]

### assistant

[Assistant response content]

### user

[Next user message]
```

### JSON Format

```json
{
  "conversations": [
    {
      "role": "user",
      "content": "[User message content]",
      "timestamp": "2024-01-01T12:00:00Z"
    },
    {
      "role": "assistant",
      "content": "[Assistant response content]",
      "timestamp": "2024-01-01T12:01:00Z"
    }
  ],
  "metadata": {
    "exportedAt": "2024-01-01T12:05:00Z",
    "userLabel": "user",
    "assistantLabel": "assistant"
  }
}
```

## Error Handling

### Domain Validation

- Check if current tab is on chatgpt.com
- Disable browser action button on other domains when possible
- If button is clicked on non-ChatGPT sites (due to timing issues), show appropriate error message in English
- Show appropriate error messages in popup (all in English)

### DOM Parsing Errors

- Handle cases where conversation elements are not found
- Provide fallback parsing strategies
- Show user-friendly error messages

### Export Errors

- Handle empty conversations
- Validate data before export
- Provide retry mechanisms

### Storage Errors

- Handle Chrome storage API failures
- Provide default values when settings can't be loaded
- Show appropriate error messages

## Testing Strategy

### Unit Tests

- Test export format generation
- Test DOM parsing utilities
- Test storage operations
- Test data validation

### Integration Tests

- Test popup-content script communication
- Test end-to-end export flow
- Test settings persistence

### Manual Testing

- Test on different ChatGPT conversation types
- Test with various conversation lengths
- Test error scenarios (no conversation, network issues)
- Test on different browser versions

### Test Data

- Create mock conversation data for testing
- Test with conversations containing:
  - Code blocks
  - Lists and formatting
  - Long messages
  - Special characters
  - Empty messages

## Security Considerations

### Content Security Policy

- Ensure all scripts comply with Manifest V3 CSP
- Use proper script loading mechanisms
- Avoid inline scripts and eval()

### Data Privacy

- Process data locally only
- No external API calls
- No data transmission to external servers
- Clear data handling in privacy policy

### Permissions

- Request minimal necessary permissions
- Use activeTab permission for current tab access
- Request storage permission for settings

## Performance Considerations

### DOM Parsing Optimization

- Use efficient selectors
- Minimize DOM traversal
- Cache frequently accessed elements
- Handle large conversations efficiently

### Memory Management

- Clean up event listeners
- Avoid memory leaks in content scripts
- Efficient data structures for large conversations

### File Generation

- Stream large exports to avoid memory issues
- Provide progress feedback for large conversations
- Optimize string concatenation for Markdown generation

## Browser Compatibility

### Chrome Extension APIs

- Use Manifest V3 APIs
- Handle API deprecations
- Test on different Chrome versions

### DOM API Usage

- Use standard DOM APIs
- Handle browser differences
- Provide fallbacks for older browsers

## Future Enhancements

### Additional Export Formats

- PDF export
- HTML export
- CSV export for data analysis

### Advanced Features

- Conversation filtering by date
- Selective message export
- Batch export of multiple conversations
- Export scheduling

### UI Improvements

- Dark mode support
- Keyboard shortcuts
- Progress indicators
- Export history

## Implementation Notes

### DOM Structure Analysis Strategy

Based on the requirements example, the implementation should focus on:

1. **Primary Strategy**: Use `data-message-author-role` attributes as the main identification method
2. **Content Extraction**: Handle structured content with `data-start` and `data-end` attributes
3. **HTML Processing**: Clean HTML while preserving meaningful formatting

### Content Processing Details

**CORRECT Message Processing** (based on actual HTML structure):

**User Message Processing**:

```typescript
// Target: <div data-message-author-role="user" data-message-id="..." class="min-h-8 text-message...">
//   <div class="flex w-full flex-col gap-1 empty:hidden items-end rtl:items-start">
//     <div class="user-message-bubble-color...">
//       <div class="whitespace-pre-wrap">"こんにちは。これはテストです。"</div>
//     </div>
//   </div>
// </div>

function extractUserMessage(element: HTMLElement): string {
  const contentElement = element.querySelector('.whitespace-pre-wrap');
  return contentElement?.textContent?.trim() || '';
}
```

**Assistant Message Processing**:

```typescript
// Target: <div data-message-author-role="assistant" data-message-id="..." class="min-h-8 text-message...">
//   <div class="flex w-full flex-col gap-1 empty:hidden first:pt-[3px]">
//     <div class="markdown prose dark:prose-invert w-full break-words light markdown-new-styling">
//       <p data-start="0" data-end="37">こんにちは！テスト了解です。<br>では早速...</p>
//       <p data-start="39" data-end="88">「少年よ、大志を抱け...</p>
//     </div>
//   </div>
// </div>

function extractAssistantMessage(element: HTMLElement): string {
  const markdownContainer = element.querySelector('.markdown.prose');
  if (!markdownContainer) return '';

  const paragraphs = markdownContainer.querySelectorAll('p[data-start]');
  const textParts: string[] = [];

  paragraphs.forEach(p => {
    let text = p.innerHTML;
    // Convert <br> tags to line breaks
    text = text.replace(/<br\s*\/?>/gi, '\n');
    // Remove HTML tags
    text = text.replace(/<[^>]*>/g, '');
    // Clean up whitespace
    text = text.trim();
    if (text) textParts.push(text);
  });

  return textParts.join('\n\n');
}
```

**CORRECT Processing Steps**:

1. **Find All Message Elements**: `document.querySelectorAll('[data-message-author-role]')`
2. **Extract Role**: `element.getAttribute('data-message-author-role')`
3. **Extract Content**: Use role-specific extraction method
4. **Clean Content**: Remove HTML attributes, convert `<br>` to line breaks
5. **Build Conversation Array**: Create array of {role: 'user'|'assistant', content: string}

### Implementation Validation Results

**Status**: ✅ **CONFIRMED WORKING** - Design Validated Against Actual HTML

**Key Findings from Actual HTML Analysis**:

- ✅ `data-message-author-role` attributes confirmed to exist in actual ChatGPT HTML
- ✅ User message structure with `.whitespace-pre-wrap` class confirmed
- ✅ Assistant message structure with `.markdown.prose` container confirmed
- ✅ `<p data-start="..." data-end="...">` elements confirmed present
- ✅ HTML processing strategy validated for `<br>` tag conversion

**Risk Assessment**:

- **Technical Feasibility**: 95/100 - Fully implementable with validated selectors
- **DOM Structure Stability**: Medium risk - Fallback selectors recommended
- **Requirements Compliance**: FULL - All requirements can be implemented as specified

### Error Handling Strategy

**Primary Error Scenarios**:

1. **No Messages Found**: Validate `data-message-author-role` elements exist
2. **Content Loading**: Handle cases where content is still loading/streaming
3. **DOM Structure Changes**: Implement fallback parsing strategies
4. **Large Conversations**: Memory management for 1000+ messages
5. **Export Failures**: Clear error messages and retry mechanisms

**Fallback Strategy**:

```typescript
// Primary selector
let messages = document.querySelectorAll('[data-message-author-role]');

// Fallback if primary fails
if (messages.length === 0) {
  messages = document.querySelectorAll('.group.w-full');
  // Additional fallback logic...
}
```

## 闘魂 Design Philosophy

### Core Design Principles

**闘魂 Concept** (CRITICAL: NOT "fighting spirit" - this is a mistranslation):

- Represents the struggle against oneself, not external enemies
- The opponent is always oneself, never others
- Embodies 克己 (self-conquest) - overcoming one's own weaknesses
- Reflects Antonio Inoki's philosophy: "闘魂とは己に打ち克つこと、そして闘いを通じて己の魂を磨いていくこと"
- Incorporates 王陽明's wisdom: "山中の賊を破るは易く、心中の賊を破るは難し"
- Aligns with 大山康晴永世名人's favored concept of 克己 (self-conquest)

### Emotional Design Requirements

**Mandatory Emotional Response**:

- Users MUST feel overwhelming emotion when viewing the popup
- Design must move users to tears ("むせび泣く") through its beauty and depth
- Users should experience profound emotional connection to the concept of self-improvement
- The design should evoke the same emotional response as Antonio Inoki's philosophy
- Visual elements must inspire users to confront their own inner struggles

### Visual Design Elements

**Primary Color Scheme** (Requirements-Based):

- **Black**: Representing Strong Style, Antonio Inoki's signature black trunks and ring shoes
- **Red**: Representing "燃える闘魂" (burning fighting soul), the fire of inner determination and self-conquest

**Color Palette**:

- Deep black as primary color (Strong Style heritage)
- Burning red accents (inner fire of self-improvement)
- Subtle gradients between black and red representing the journey of self-conquest
- Colors that inspire determination for inner struggle, not external conflict

**Typography**:

- Strong, resolute fonts that convey inner strength
- Clean hierarchy that guides users through self-reflection
- Text spacing that allows for contemplation and introspection
- English-only text (global accessibility requirement)

**Layout Philosophy**:

- Minimalist design that removes distractions from inner focus
- Essential elements only that support the user's journey of self-conquest
- Visual balance representing harmony between struggle and inner peace
- Interface that embodies the concept of facing oneself

**Emotional Impact Requirements**:

- Design elements that move users to tears through beauty and profound meaning
- Visual metaphors for personal growth and self-improvement
- Interface that inspires users to reflect on their own inner struggles
- Every visual element should reinforce the concept of 克己 (self-conquest)

### Implementation Guidelines

**CSS Design Approach**:

- Black and red color scheme as primary palette
- Subtle animations representing inner transformation and growth
- Visual elements symbolizing overcoming internal obstacles
- Depth and contemplation through thoughtful layering
- Ensure functional requirements are met while inspiring profound emotional response

**User Experience Philosophy**:

- Interface should feel like a sacred moment of self-reflection
- Every interaction reinforces the concept of inner struggle and self-improvement
- Design should empower users to face their own internal challenges
- Visual feedback that celebrates victories over oneself
- All text and messages in English for global accessibility

**Mandatory Design Validation**:

- Design must pass the "emotional response test" - does it move users to tears?
- Visual elements must clearly represent self-conquest, not external conflict
- Color scheme must honor Antonio Inoki's Strong Style heritage (black) and burning inner determination (red)
