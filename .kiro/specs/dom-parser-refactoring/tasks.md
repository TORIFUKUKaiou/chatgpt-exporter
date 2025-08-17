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

- [x] Create `src/utils/dom/conversation.ts`
- [x] Copy conversation functions from `index.ts`
- [x] Add necessary imports to `conversation.ts`
- [x] Remove copied content from `index.ts`
- [x] Add `import` statements to `index.ts` for used functions
- [x] Run validation commands

**Files Modified**:

- [x] `src/utils/dom/conversation.ts` (new)
- [x] `src/utils/dom/index.ts` (remove conversation, add imports)

**Validation**:

- [x] ✅ `npm run type-check`
- [x] ✅ `npm run test`
- [x] ✅ `npm run build`

**Expected Duration**: 2 hours

---

### Task 1.6: Create utils.ts ⏸️ PENDING

**Status**: **PENDING** - Requires proper design before implementation

**Rationale**:

- `src/utils/dom/extraction.ts` is currently 4,578 lines (155KB)
- Simple method movement without proper design would not solve the fundamental issue
- Need comprehensive architectural design for effective code organization
- Current structure is functional and stable

**Content to Extract** (when design is ready):

- `htmlToMarkdown` function
- `processWhitespaceAndLineBreaks` function
- `decodeHtmlEntities` function
- `enhancedTextCleanup` function
- All other utility and helper functions

**Prerequisites for Implementation**:

- [ ] Comprehensive design document for extraction.ts refactoring
- [ ] Clear functional boundaries and responsibilities definition
- [ ] Strategy for handling the 4,578-line extraction.ts file
- [ ] Performance impact analysis

**Decision**: Postponed until proper architectural design is completed

---

### Task 1.7: Finalize index.ts ✅ COMPLETED

**Status**: **COMPLETED** - All necessary work finished

**Completed Work**:

- [x] ✅ All code properly organized into appropriate files
- [x] ✅ Re-export statements implemented for all public functions
- [x] ✅ Clean import/export structure established
- [x] ✅ Public API maintained through `./dom` imports

**Files Modified**:

- [x] `src/utils/dom/index.ts` (final cleanup and re-exports completed)

**Validation**:

- [x] ✅ `npm run type-check`
- [x] ✅ `npm run test` (300/300 tests passing)
- [x] ✅ `npm run build`
- [x] ✅ All public functions available from `./dom`

**Actual Duration**: Completed as part of previous tasks

---

### Task 1.8: Final Cleanup ✅ COMPLETED

**Status**: **COMPLETED** - All cleanup work finished

**Completed Work**:

- [x] ✅ All code successfully moved to appropriate files
- [x] ✅ All tests pass with new modular structure
- [x] ✅ Original files removed: `src/utils/dom-parser.ts` and `src/utils/dom-parser.ts.backup`
- [x] ✅ Final validation completed successfully

**Validation**:

- [x] ✅ `npm run type-check`
- [x] ✅ `npm run test` (300/300 tests passing)
- [x] ✅ `npm run build`
- [x] ✅ Original `dom-parser.ts` files removed
- [x] ✅ All functionality preserved and working

**Actual Duration**: Completed

---

## 📁 Current Final Structure (Phase 1 Completed)

```
src/utils/dom/
├── index.ts          # Re-exports all public functions (~75 lines)
├── types.ts          # All type definitions (~136 lines)
├── selectors.ts      # Selector strategies (~450 lines)
├── extraction.ts     # Message extraction (~4,578 lines) ⚠️ LARGE FILE
├── conversation.ts   # Conversation processing (~450 lines)
├── monitoring.ts     # Performance monitoring (~292 lines)
└── memory.ts         # Memory management utilities (~65 lines)
```

**Status Summary**:

- ✅ **Completed**: Tasks 1.1-1.5, 1.7-1.8
- ⏸️ **Pending**: Task 1.6 (requires architectural design)
- ⚠️ **Issue**: `extraction.ts` is 4,578 lines and needs proper design for further splitting

## 🎯 Phase 1 Results

### ✅ Successfully Achieved:

- Modular file structure with clear separation of concerns
- All tests passing (300/300)
- Clean public API through re-exports
- Eliminated original monolithic file
- Proper TypeScript compilation and build process

### ⚠️ Remaining Challenge:

- `extraction.ts` remains very large (4,578 lines)
- Requires comprehensive architectural design for effective splitting
- Current structure is functional but not optimal for maintainability

### 🔄 Next Steps (Future Phase):

- Design comprehensive architecture for `extraction.ts` refactoring
- Define clear functional boundaries and responsibilities
- Implement proper separation based on design principles
- Maintain current functionality while improving code organization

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

## ✅ Success Criteria - Phase 1 Status

### File Organization Success:

- [x] ✅ **ACHIEVED**: 6 files created with logical separation (types, selectors, extraction, conversation, monitoring, memory)
- [x] ✅ **ACHIEVED**: Each file has clear, single responsibility (except extraction.ts)
- [x] ✅ **ACHIEVED**: Original functionality completely preserved
- [ ] ⏸️ **PENDING**: extraction.ts optimization (requires design phase)

### Functional Success:

- [x] ✅ **ACHIEVED**: `npm run type-check` passes
- [x] ✅ **ACHIEVED**: `npm run test` passes (300/300 tests)
- [x] ✅ **ACHIEVED**: `npm run build` passes
- [x] ✅ **ACHIEVED**: No runtime errors

### API Compatibility Success:

- [x] ✅ **ACHIEVED**: All existing imports continue to work
- [x] ✅ **ACHIEVED**: All public functions available from `./dom`
- [x] ✅ **ACHIEVED**: No breaking changes to any consumer code

## 🎯 Phase 1 Completion Summary

**Overall Status**: **SUBSTANTIALLY COMPLETED** with one strategic deferral

**Completed Tasks**: 1.1, 1.2, 1.3, 1.4, 1.5, 1.7, 1.8
**Pending Tasks**: 1.6 (deferred pending proper architectural design)

**Key Achievement**: Successfully transformed monolithic `dom-parser.ts` into modular structure while maintaining 100% functional compatibility and test coverage.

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
