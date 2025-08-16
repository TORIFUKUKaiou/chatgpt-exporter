# DOM Parser Refactoring Implementation Tasks - Phase 1: Simple File Splitting

## 🎯 Overview

Transform `src/utils/dom/index.ts` into 5 separate files through simple copy-paste operations. Each step must pass validation before proceeding.

## 📋 Task Validation Criteria

Each task is complete only when ALL pass:
- ✅ `npm run type-check` (TypeScript compilation)
- ✅ `npm run test` (All tests pass)
- ✅ `npm run build` (Production build succeeds)

## 🚀 Phase 1: Simple File Splitting Tasks

### Task 1.1: Setup and Import Path Migration
**Objective**: Create directory structure and migrate import paths first

**Steps**:
- [x] Create backup: `cp src/utils/dom-parser.ts src/utils/dom-parser.ts.backup`
- [x] Create directory: `mkdir -p src/utils/dom`
- [x] Copy original to new location: `cp src/utils/dom-parser.ts src/utils/dom/index.ts`
- [x] Find all current imports: `grep -r "from.*dom-parser" src/`
- [x] Update `src/utils/export.ts`: Change `from './dom-parser'` to `from './dom'`
- [x] Update all test files: Change `from '../dom-parser'` to `from '../dom'`
- [x] Update any other files found by grep
- [x] Verify migration works: `npm run type-check && npm run test && npm run build`
- [x] Check file sizes: `wc -l src/utils/dom-parser.ts src/utils/dom/index.ts`

**Files to Update**:
- [x] `src/utils/export.ts`
- [x] All test files in `src/utils/__tests__/`
- [x] Any other files found by grep

**Validation**:
- [x] ✅ `npm run type-check`
- [x] ✅ `npm run test`
- [x] ✅ `npm run build`
- [x] ✅ Backup file created: `src/utils/dom-parser.ts.backup`
- [x] ✅ New directory created: `src/utils/dom/`
- [x] ✅ Base file created: `src/utils/dom/index.ts`
- [x] ✅ All imports updated to use `./dom`

**Expected Duration**: 1 hour

---

### Task 1.2: Create types.ts
**Objective**: Extract all type definitions to separate file

**Content to Extract**:
- All `interface` declarations
- All `type` declarations  
- All `const` declarations for constants
- All `enum` declarations

**Steps**:
- [x] Create `src/utils/dom/types.ts`
- [x] Copy all type definitions from `index.ts`
- [x] Add necessary imports to `types.ts`
- [x] Remove copied content from `index.ts`
- [x] Add `import` statements to `index.ts` for used types
- [x] Run validation commands

**Files Modified**:
- [x] `src/utils/dom/types.ts` (new)
- [x] `src/utils/dom/index.ts` (remove types, add imports)

**Validation**:
- [x] ✅ `npm run type-check`
- [x] ✅ `npm run test`
- [x] ✅ `npm run build`

**Expected Duration**: 1 hour

---

### Task 1.3: Create selectors.ts ✅ COMPLETED
**Objective**: Extract selector strategies and related functions

**Content to Extract**:
- `SELECTOR_STRATEGIES` constant
- `SELECTORS` constant
- `trySelectors` function
- `trySelectorsAll` function
- `trySelector` function
- `tryAllSelectorStrategies` function
- All selector-related helper functions

**Steps**:
- [x] Create `src/utils/dom/selectors.ts`
- [x] Copy selector-related code from `index.ts`
- [x] Add necessary imports to `selectors.ts`
- [x] Remove copied content from `index.ts`
- [x] Add `import` statements to `index.ts` for used functions
- [x] Run validation commands

**Additional Work Completed**:
- [x] Created `src/utils/dom/monitoring.ts` to resolve circular dependencies
- [x] Moved `ConversationPerformanceMonitor` and `DOMParsingLogger` classes to monitoring.ts
- [x] Updated imports and re-exports in index.ts

**Files Modified**:
- [x] `src/utils/dom/selectors.ts` (new)
- [x] `src/utils/dom/monitoring.ts` (new - for circular dependency resolution)
- [x] `src/utils/dom/index.ts` (remove selectors, add imports, re-export monitoring classes)

**Validation**:
- [x] ✅ `npm run type-check`
- [x] ✅ `npm run test` (300 tests passed)
- [x] ✅ `npm run build`

**Actual Duration**: 3 hours (including circular dependency resolution)

---

### Task 1.4: Create extraction.ts
**Objective**: Extract message extraction functions

**Content to Extract**:
- `extractUserMessage` function
- `extractAssistantMessage` function
- `extractUserMessageWithFallback` function
- `extractAssistantMessageWithFallback` function
- All related helper functions for message extraction

**Steps**:
- [x] Create `src/utils/dom/extraction.ts`
- [x] Copy message extraction functions from `index.ts`
- [x] Add necessary imports to `extraction.ts`
- [x] Remove copied content from `index.ts`
- [x] Add `import` statements to `index.ts` for used functions
- [x] Run validation commands

**Files Modified**:
- [x] `src/utils/dom/extraction.ts` (new)
- [x] `src/utils/dom/index.ts` (remove extraction, add imports)

**Validation**:
- [x] ✅ `npm run type-check`
- [x] ✅ `npm run test`
- [x] ✅ `npm run build`

**Expected Duration**: 2 hours

---

### Task 1.5: Create conversation.ts
**Objective**: Extract conversation processing functions

**Content to Extract**:
- ~~`parseConversation` function~~ ※ これは、extraction.ts に移動している
- `getConversationStats` function
- `validateChatGPTPage` function
- `isConversationLoaded` function
- All conversation-level processing functions

**Steps**:
- [ ] Create `src/utils/dom/conversation.ts`
- [ ] Copy conversation functions from `index.ts`
- [ ] Add necessary imports to `conversation.ts`
- [ ] Remove copied content from `index.ts`
- [ ] Add `import` statements to `index.ts` for used functions
- [ ] Run validation commands

**Files Modified**:
- [ ] `src/utils/dom/conversation.ts` (new)
- [ ] `src/utils/dom/index.ts` (remove conversation, add imports)

**Validation**:
- [ ] ✅ `npm run type-check`
- [ ] ✅ `npm run test`
- [ ] ✅ `npm run build`

**Expected Duration**: 2 hours

---

### Task 1.6: Create utils.ts
**Objective**: Extract utility functions

**Content to Extract**:
- `htmlToMarkdown` function
- `processWhitespaceAndLineBreaks` function
- `decodeHtmlEntities` function
- `enhancedTextCleanup` function
- All other utility and helper functions

**Steps**:
- [ ] Create `src/utils/dom/utils.ts`
- [ ] Copy utility functions from `index.ts`
- [ ] Add necessary imports to `utils.ts`
- [ ] Remove copied content from `index.ts`
- [ ] Add `import` statements to `index.ts` for used functions
- [ ] Run validation commands

**Files Modified**:
- [ ] `src/utils/dom/utils.ts` (new)
- [ ] `src/utils/dom/index.ts` (remove utils, add imports)

**Validation**:
- [ ] ✅ `npm run type-check`
- [ ] ✅ `npm run test`
- [ ] ✅ `npm run build`

**Expected Duration**: 2 hours

---

### Task 1.7: Finalize index.ts
**Objective**: Clean up index.ts and add re-exports

**Steps**:
- [ ] Verify all code has been moved to appropriate files
- [ ] Add re-export statements for all public functions
- [ ] Remove any remaining unused code
- [ ] Organize imports and exports clearly
- [ ] Run final validation

**Files Modified**:
- [ ] `src/utils/dom/index.ts` (final cleanup and re-exports)

**Validation**:
- [ ] ✅ `npm run type-check`
- [ ] ✅ `npm run test`
- [ ] ✅ `npm run build`
- [ ] ✅ All public functions available from `./dom`

**Expected Duration**: 1 hour

---

### Task 1.8: Final Cleanup
**Objective**: Remove original file and final validation

**Steps**:
- [ ] Verify all code has been moved to appropriate files
- [ ] Verify all tests pass with new structure
- [ ] Remove original file: `rm src/utils/dom-parser.ts`
- [ ] Run final validation

**Validation**:
- [ ] ✅ `npm run type-check`
- [ ] ✅ `npm run test`
- [ ] ✅ `npm run build`
- [ ] ✅ Original `dom-parser.ts` removed
- [ ] ✅ All functionality preserved

**Expected Duration**: 30 minutes

---

## 📁 Expected Final Structure

```
src/utils/dom/
├── index.ts          # Re-exports all public functions (~50-100 lines)
├── types.ts          # All type definitions (~200-400 lines)
├── selectors.ts      # Selector strategies (~400-800 lines)
├── extraction.ts     # Message extraction (~800-1200 lines)
├── conversation.ts   # Conversation processing (~600-1000 lines)
├── utils.ts          # Utility functions (~800-1500 lines)
└── index.ts.backup   # Original backup file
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

## ✅ Success Criteria

### File Organization Success:
- [ ] 5 new files created with logical separation
- [ ] Each file has clear, single responsibility
- [ ] Original functionality completely preserved

### Functional Success:
- [ ] `npm run type-check` passes
- [ ] `npm run test` passes (all existing tests)
- [ ] `npm run build` passes
- [ ] No runtime errors

### API Compatibility Success:
- [ ] All existing imports continue to work
- [ ] All public functions available from `./dom`
- [ ] No breaking changes to any consumer code

## 📝 Implementation Notes

### Copy-Paste Guidelines:
1. Copy entire functions including all comments
2. Copy any helper functions used only by that function
3. Copy any constants used only by that function
4. Do NOT modify function logic

### Import Management:
1. Import only what is actually used in each file
2. Use relative imports for local modules
3. Maintain existing external imports
4. Avoid circular dependencies

### Validation After Each Task:
```bash
npm run type-check && npm run test && npm run build
```

---

**This phase focuses purely on file organization through copy-paste operations, ensuring zero functional changes while creating a foundation for future improvements.** 🔥
