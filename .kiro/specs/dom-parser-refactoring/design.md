# DOM Parser Refactoring Design Document - Phase 1: Simple File Splitting

## 🎯 Phase 1 Objective

Transform the current `src/utils/dom/index.ts` (large monolithic file) into 5 separate files through simple copy-paste operations, maintaining 100% functional compatibility.

## 📁 Target Directory Structure

```
src/utils/dom/
├── index.ts          # Main entry point - re-exports all functions
├── types.ts          # All type definitions, interfaces, constants
├── selectors.ts      # Selector strategies and related functions
├── extraction.ts     # extractUserMessage, extractAssistantMessage functions
├── conversation.ts   # parseConversation, getConversationStats functions
└── utils.ts          # All other helper functions and utilities
```

## 🔧 File Splitting Strategy

### `types.ts` - Type Definitions

**Content to extract:**

- All `interface` declarations
- All `type` declarations
- All `const` declarations for constants
- All `enum` declarations

**Estimated size:** ~200-300 lines

### `selectors.ts` - Selector Strategies

**Content to extract:**

- `SELECTOR_STRATEGIES` constant
- `SELECTORS` constant
- `trySelectors` function
- `trySelectorsAll` function
- `trySelector` function
- `tryAllSelectorStrategies` function
- All selector-related helper functions

**Estimated size:** ~400-600 lines

### `extraction.ts` - Message Extraction

**Content to extract:**

- `extractUserMessage` function
- `extractAssistantMessage` function
- `extractUserMessageWithFallback` function
- `extractAssistantMessageWithFallback` function
- All related helper functions for message extraction

**Estimated size:** ~800-1000 lines

### `conversation.ts` - Conversation Processing

**Content to extract:**

- `parseConversation` function
- `getConversationStats` function
- `validateChatGPTPage` function
- `isConversationLoaded` function
- All conversation-level processing functions

**Estimated size:** ~600-800 lines

### `utils.ts` - Utility Functions

**Content to extract:**

- `htmlToMarkdown` function
- `processWhitespaceAndLineBreaks` function
- `decodeHtmlEntities` function
- `enhancedTextCleanup` function
- All other utility and helper functions

**Estimated size:** ~800-1200 lines

### `index.ts` - Public API

**Content:**

- Import all functions from other modules
- Re-export all public functions
- Maintain exact same public interface

**Estimated size:** ~50-100 lines

## 🔄 Migration Process

### Step 1: Backup and Setup

```bash
# Create backup
cp src/utils/dom/index.ts src/utils/dom/index.ts.backup

# Verify current state works
npm run type-check && npm run test && npm run build
```

### Step 2: Create Individual Files

1. Create `types.ts` - copy all type definitions
2. Create `selectors.ts` - copy selector-related code
3. Create `extraction.ts` - copy message extraction code
4. Create `conversation.ts` - copy conversation processing code
5. Create `utils.ts` - copy remaining utility functions

### Step 3: Update index.ts

- Remove copied code from `index.ts`
- Add imports from new files
- Add re-exports for public API

### Step 4: Fix Imports

- Add necessary imports to each new file
- Ensure all dependencies are properly imported
- Update any circular dependency issues

### Step 5: Validation

```bash
npm run type-check  # Must pass
npm run test        # Must pass (all tests)
npm run build       # Must pass
```

## 🚫 Constraints

### Absolutely No Changes To:

- Function logic or behavior
- Function signatures (parameters, return types)
- Test expectations
- Public API surface

### Allowed Changes Only:

- File organization
- Import statements
- Export statements
- Moving code between files

## 📋 Copy-Paste Guidelines

### When Copying Functions:

1. Copy the entire function including all comments
2. Copy any helper functions used only by that function
3. Copy any constants used only by that function
4. Do NOT modify the function logic

### When Copying Types:

1. Copy the entire type definition including comments
2. Copy any related types used only by that type
3. Maintain exact same naming and structure

### When Adding Imports:

1. Import only what is actually used in the file
2. Use relative imports for local modules
3. Maintain existing external imports

## ✅ Success Criteria

### File Organization Success:

- [ ] 5 files created with logical separation
- [ ] Each file has clear, single responsibility
- [ ] No file exceeds reasonable size (flexible limit)

### Functional Success:

- [ ] `npm run type-check` passes
- [ ] `npm run test` passes (all existing tests)
- [ ] `npm run build` passes
- [ ] No runtime errors in extension

### API Compatibility Success:

- [ ] All existing imports continue to work
- [ ] All public functions available from `./dom`
- [ ] No breaking changes to any consumer code

## 📝 Implementation Notes

### Import Path Updates:

```typescript
// Existing code using:
import { extractUserMessage } from './dom-parser';

// Will continue to work via:
import { extractUserMessage } from './dom'; // index.ts re-exports
```

### Dependency Management:

- Each file imports only what it needs
- Circular dependencies avoided through careful organization
- External dependencies (like Chrome APIs) maintained

### Code Organization:

- Related functions grouped together
- Helper functions placed near their primary users
- Constants placed with their primary consumers

---

**This phase focuses purely on file organization through copy-paste operations, ensuring zero functional changes while creating a foundation for future improvements.** 🔥
