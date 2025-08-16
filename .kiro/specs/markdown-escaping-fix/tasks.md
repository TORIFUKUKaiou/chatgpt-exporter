# Markdown Export Escaping Fix - Tasks

## Project Overview

ChatGPT Export ExtensionのMarkdown出力において、ユーザーコンテンツに含まれるMarkdown記法をエスケープするため、コードブロック方式を実装します。基本的に4個のバッククォートを使用し、特殊ケースでは動的に個数を調整します。

## Task List

### Phase 1: Core Implementation

- [x] 1. Implement backtick detection utility function
  - Create `findMaxConsecutiveBackticks()` function in export.ts
  - Add regex-based detection for consecutive backticks in content
  - Handle edge cases like empty strings and null values
  - _Requirements: Security fix for Markdown structure corruption_

- [x] 2. Implement dynamic backtick count determination
  - Create `determineBacktickCount()` function in export.ts
  - Implement `Math.max(4, maxConsecutiveBackticks + 1)` logic
  - Ensure minimum 4 backticks for standard cases
  - _Requirements: Flexible escaping for all content types_

- [x] 3. Rewrite exportToMarkdown() function with code block wrapping
  - Modify existing `exportToMarkdown()` function in export.ts
  - Integrate backtick count determination for each message
  - Wrap message content with dynamic backtick code blocks
  - Maintain existing structure (## conversations, ### user/assistant)
  - Preserve empty line formatting between messages
  - _Requirements: Safe Markdown export with structure preservation_

### Phase 2: Testing and Validation

- [x] 4. Create comprehensive test cases for edge scenarios
  - Test basic text without Markdown syntax
  - Test content with # headers that would break structure
  - Test content with 3-backtick code blocks
  - Test content with 4+ consecutive backticks
  - Test empty messages and null content
  - _Requirements: Ensure robustness across all input types_

- [x] 5. Validate output format and integration
  - Verify ## conversations header is preserved
  - Verify ### user/assistant headers are preserved
  - Verify message content is properly escaped in code blocks
  - Test complete export flow from popup to file download
  - Verify JSON export functionality unaffected
  - _Requirements: Functional integration and format consistency_

## Implementation Notes

### Key Functions to Implement

```typescript
// Utility function for backtick detection
function findMaxConsecutiveBackticks(content: string): number;

// Dynamic count determination
function determineBacktickCount(content: string): number;

// Updated main export function
export function exportToMarkdown(messages: ConversationMessage[]): string;
```

### Expected Output Format

```markdown
## conversations

### user
```

User message content with any # headers or `code` safely escaped

```

### assistant
```

Assistant response content safely escaped

````
```

### Testing Priority
1. **High**: Header collision prevention (# symbols)
2. **High**: Code block collision (3+ backticks)
3. **Medium**: Performance with large conversations
4. **Low**: Extreme edge cases (20+ consecutive backticks)

### Success Criteria
- ✅ No Markdown structure corruption regardless of content
- ✅ JSON export functionality unaffected
- ✅ New functionality covered by comprehensive tests

---

*Tasks Document Version: 1.1*
*Created: 2025-08-13T10:33:25.533Z*
*Simplified: 2025-08-13T11:06:28.288Z*
*Total Tasks: 5 (reduced from 10)*
*Estimated Complexity: Low-Medium*
````
