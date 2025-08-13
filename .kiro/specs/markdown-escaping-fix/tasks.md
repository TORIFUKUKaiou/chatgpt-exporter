# Markdown Export Escaping Fix - Tasks

## Project Overview

ChatGPT Export ExtensionのMarkdown出力において、ユーザーコンテンツに含まれるMarkdown記法をエスケープするため、コードブロック方式を実装します。基本的に4個のバッククォートを使用し、特殊ケースでは動的に個数を調整します。

## Task List

### Phase 1: Core Implementation

- [ ] 1. Implement backtick detection utility function
  - Create `findMaxConsecutiveBackticks()` function in export.ts
  - Add regex-based detection for consecutive backticks in content
  - Handle edge cases like empty strings and null values
  - Add basic unit tests for the detection function
  - _Requirements: Security fix for Markdown structure corruption_

- [ ] 2. Implement dynamic backtick count determination
  - Create `determineBacktickCount()` function in export.ts
  - Implement `Math.max(4, maxConsecutiveBackticks + 1)` logic
  - Ensure minimum 4 backticks for standard cases
  - Add validation for maximum reasonable backtick count (e.g., 20)
  - _Requirements: Flexible escaping for all content types_

- [ ] 3. Rewrite exportToMarkdown() function with code block wrapping
  - Modify existing `exportToMarkdown()` function in export.ts
  - Integrate backtick count determination for each message
  - Wrap message content with dynamic backtick code blocks
  - Maintain existing structure (## conversations, ### user/assistant)
  - Preserve empty line formatting between messages
  - _Requirements: Safe Markdown export with structure preservation_

### Phase 2: Testing and Validation

- [ ] 4. Create comprehensive test cases for edge scenarios
  - Test basic text without Markdown syntax
  - Test content with # headers that would break structure
  - Test content with 3-backtick code blocks
  - Test content with 4+ consecutive backticks
  - Test empty messages and null content
  - Test very long messages for performance
  - _Requirements: Ensure robustness across all input types_

- [ ] 5. Validate output format consistency
  - Verify ## conversations header is preserved
  - Verify ### user/assistant headers are preserved
  - Verify message content is properly escaped in code blocks
  - Verify no regression in JSON export functionality
  - Test with real ChatGPT conversation data
  - _Requirements: Maintain existing output structure while fixing escaping_

### Phase 3: Performance and Polish

- [ ] 6. Optimize backtick detection performance
  - Profile regex performance with large content
  - Optimize `findMaxConsecutiveBackticks()` if needed
  - Add early termination for common cases (no backticks)
  - Consider caching for repeated content (if applicable)
  - _Requirements: Maintain acceptable performance for large conversations_

- [ ] 7. Add error handling and logging
  - Add try-catch blocks for regex operations
  - Add console warnings for unusual backtick counts (>10)
  - Ensure graceful fallback to 4 backticks on errors
  - Add debug logging for backtick count decisions
  - _Requirements: Robust error handling and debugging support_

### Phase 4: Integration and Documentation

- [ ] 8. Update type definitions if needed
  - Review if new functions need TypeScript type exports
  - Add JSDoc comments for new utility functions
  - Ensure type safety for all new implementations
  - Update existing type definitions if modified
  - _Requirements: Maintain TypeScript type safety_

- [ ] 9. Integration testing with popup interface
  - Test complete export flow from popup to file download
  - Verify Markdown format selection still works correctly
  - Test with various conversation lengths and content types
  - Ensure no breaking changes to existing user interface
  - _Requirements: Seamless integration with existing functionality_

- [ ] 10. Final validation and cleanup
  - Remove any debug console.log statements
  - Ensure code formatting and linting compliance
  - Verify no unused imports or functions
  - Test complete extension functionality end-to-end
  - Prepare for production deployment
  - _Requirements: Production-ready code quality_

## Implementation Notes

### Key Functions to Implement
```typescript
// Utility function for backtick detection
function findMaxConsecutiveBackticks(content: string): number

// Dynamic count determination
function determineBacktickCount(content: string): number

// Updated main export function
export function exportToMarkdown(messages: ConversationMessage[]): string
```

### Expected Output Format
```markdown
## conversations

### user
````
User message content with any # headers or ```code``` safely escaped
````

### assistant
````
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
- ✅ Existing JSON export functionality unaffected
- ✅ Performance degradation < 50ms for typical conversations
- ✅ All existing tests continue to pass
- ✅ New functionality covered by comprehensive tests

---

*Tasks Document Version: 1.0*
*Created: 2025-08-13T10:33:25.533Z*
*Total Tasks: 10*
*Estimated Complexity: Medium*
