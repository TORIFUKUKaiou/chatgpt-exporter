# DOM Parser Refactoring Implementation Tasks

## 🎯 Overview

Transform the monolithic `src/utils/dom-parser.ts` (5,511 lines) into a world-class modular architecture through systematic, incremental refactoring. Each task must pass all validation criteria before proceeding to the next.

## 📋 Task Validation Criteria

Each task is considered complete only when ALL of the following pass:
- ✅ `npm run type-check` (TypeScript compilation)
- ✅ `npm run test` (All 300+ tests pass)
- ✅ `npm run build` (Production build succeeds)
- ✅ **Manual browser testing** (when specified)
- ✅ Performance benchmarks maintained or improved

## 🚀 Phase 1: Infrastructure Setup

### Task 1.1: Create Directory Structure
**Objective**: Establish the new modular directory structure

**Steps**:
1. Create `src/utils/dom/` directory
2. Create subdirectories: `core/`, `processing/`, `conversation/`, `performance/`
3. Create placeholder `index.ts` files in each directory

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 30 minutes

---

### Task 1.2: Extract Core Type Definitions
**Objective**: Create centralized type definitions for all modules

**Steps**:
1. Create `src/utils/dom/core/types.ts`
2. Extract all interfaces and types from `dom-parser.ts`
3. Organize types by functional area
4. Update imports in `dom-parser.ts` to use new types file

**Files Modified**:
- `src/utils/dom/core/types.ts` (new)
- `src/utils/dom-parser.ts` (imports only)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 2 hours

---

### Task 1.3: Create Main Index File
**Objective**: Establish public API re-export structure

**Steps**:
1. Create `src/utils/dom/index.ts`
2. Re-export all current public functions from `dom-parser.ts`
3. Update one test file to import from new location
4. Verify backward compatibility

**Files Modified**:
- `src/utils/dom/index.ts` (new)
- One test file for validation

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 1 hour

---

## 🔧 Phase 2: Core Module Extraction

### Task 2.1: Extract Selector Strategies Module
**Objective**: Move selector strategy system to dedicated module

**Functions to Extract**:
- `SELECTOR_STRATEGIES` constant
- `tryAllSelectorStrategies()`
- `trySelector()`
- `trySelectors()`
- `trySelectorsAll()`

**Steps**:
1. Create `src/utils/dom/core/selector-strategies.ts`
2. Move selector-related functions and constants
3. Update imports in `dom-parser.ts`
4. Ensure all tests pass

**Files Modified**:
- `src/utils/dom/core/selector-strategies.ts` (new, ~400 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`
- 🌐 **BROWSER TEST REQUIRED**: Verify ChatGPT conversation detection works

**Expected Duration**: 4 hours

---

### Task 2.2: Extract Element Extraction Module
**Objective**: Move low-level element extraction utilities

**Functions to Extract**:
- `extractTextContent()`
- `extractFromContentElements()`
- Basic element manipulation utilities

**Steps**:
1. Create `src/utils/dom/core/element-extraction.ts`
2. Move element extraction functions
3. Update dependencies and imports
4. Verify extraction accuracy

**Files Modified**:
- `src/utils/dom/core/element-extraction.ts` (new, ~450 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`
- 🌐 **BROWSER TEST REQUIRED**: Verify text extraction quality

**Expected Duration**: 5 hours

---

### Task 2.3: Extract Role Detection Module
**Objective**: Move message role detection logic

**Functions to Extract**:
- `extractMessageRole()`
- `detectRoleHeuristically()`
- `extractRoleFromParent()`
- `extractRoleFromSiblings()`
- `detectRoleByPosition()`

**Steps**:
1. Create `src/utils/dom/core/role-detection.ts`
2. Move role detection functions
3. Update imports and dependencies
4. Verify role detection accuracy

**Files Modified**:
- `src/utils/dom/core/role-detection.ts` (new, ~350 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`
- 🌐 **BROWSER TEST REQUIRED**: Verify user/assistant message detection

**Expected Duration**: 4 hours

---

## 🔄 Phase 3: Processing Module Extraction

### Task 3.1: Extract Text Processing Module
**Objective**: Move core text processing and cleanup functions

**Functions to Extract**:
- `cleanupText()`
- `decodeHtmlEntities()`
- `enhancedTextCleanup()`
- `aggressiveTextCleanup()`

**Steps**:
1. Create `src/utils/dom/processing/text-processing.ts`
2. Move text processing functions
3. Update imports throughout codebase
4. Verify text quality

**Files Modified**:
- `src/utils/dom/processing/text-processing.ts` (new, ~500 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 5 hours

---

### Task 3.2: Extract Markdown Conversion Module
**Objective**: Move HTML to Markdown conversion system

**Functions to Extract**:
- `htmlToMarkdown()`
- `MARKDOWN_CONVERSION_RULES`
- `convertTablesToMarkdown()`
- `processNestedLists()`
- `preprocessNestedStrongTags()`

**Steps**:
1. Create `src/utils/dom/processing/markdown-conversion.ts`
2. Move markdown conversion functions and rules
3. Update imports and test the degration fix
4. Verify markdown output quality

**Files Modified**:
- `src/utils/dom/processing/markdown-conversion.ts` (new, ~400 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test` (especially degration-fix-strong-tags.test.ts)
- ✅ `npm run build`
- 🌐 **BROWSER TEST REQUIRED**: Verify Markdown export quality, especially strong tag handling

**Expected Duration**: 6 hours

---

### Task 3.3: Extract Whitespace Handling Module
**Objective**: Move whitespace and line break processing

**Functions to Extract**:
- `processWhitespaceAndLineBreaks()`
- `normalizeLineBreaks()`
- `convertHtmlLineBreaks()`
- `preserveIntentionalLineBreaks()`
- `processSpaces()`
- `enhancedWhitespaceProcessing()`

**Steps**:
1. Create `src/utils/dom/processing/whitespace-handling.ts`
2. Move whitespace processing functions
3. Update imports and dependencies
4. Verify whitespace handling accuracy

**Files Modified**:
- `src/utils/dom/processing/whitespace-handling.ts` (new, ~300 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 4 hours

---

### Task 3.4: Extract Quote Processing Module
**Objective**: Move quote normalization and processing

**Functions to Extract**:
- `processQuotes()`
- `normalizeQuoteTypes()`
- `removeUnnecessarySurroundingQuotes()`
- `enhancedQuoteProcessing()`

**Steps**:
1. Create `src/utils/dom/processing/quote-processing.ts`
2. Move quote processing functions
3. Update imports and dependencies
4. Verify quote handling accuracy

**Files Modified**:
- `src/utils/dom/processing/quote-processing.ts` (new, ~250 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 3 hours

---

## 💬 Phase 4: Conversation Module Extraction

### Task 4.1: Extract Message Parsing Module
**Objective**: Move individual message parsing functions

**Functions to Extract**:
- `extractUserMessage()`
- `extractAssistantMessage()`
- `extractUserMessageWithFallback()`
- `extractAssistantMessageWithFallback()`
- `extractMessageId()`

**Steps**:
1. Create `src/utils/dom/conversation/message-parsing.ts`
2. Move message parsing functions
3. Update imports and dependencies
4. Verify message extraction accuracy

**Files Modified**:
- `src/utils/dom/conversation/message-parsing.ts` (new, ~400 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`
- 🌐 **BROWSER TEST REQUIRED**: Verify complete message parsing functionality

**Expected Duration**: 5 hours

---

### Task 4.2: Extract Conversation Builder Module
**Objective**: Move conversation-level assembly functions

**Functions to Extract**:
- `parseConversation()`
- `parseConversationWithFallback()`
- `validateChatGPTPage()`
- `isConversationLoaded()`

**Steps**:
1. Create `src/utils/dom/conversation/conversation-builder.ts`
2. Move conversation building functions
3. Update imports and dependencies
4. Verify full conversation parsing

**Files Modified**:
- `src/utils/dom/conversation/conversation-builder.ts` (new, ~350 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`
- 🌐 **BROWSER TEST REQUIRED**: Verify complete conversation export (Markdown & JSON)

**Expected Duration**: 4 hours

---

### Task 4.3: Extract Validation and Stats Modules
**Objective**: Move validation and statistics functions

**Functions to Extract**:
- `getConversationStats()`
- `getDebugInfo()`
- `testSelectorStrategy()`
- Validation utilities

**Steps**:
1. Create `src/utils/dom/conversation/validation.ts`
2. Create `src/utils/dom/conversation/stats.ts`
3. Move validation and statistics functions
4. Update imports and dependencies

**Files Modified**:
- `src/utils/dom/conversation/validation.ts` (new, ~200 lines)
- `src/utils/dom/conversation/stats.ts` (new, ~150 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 3 hours

---

## 📊 Phase 5: Performance Module Extraction

### Task 5.1: Extract Performance Monitoring Module
**Objective**: Move performance metrics and monitoring

**Functions to Extract**:
- Performance monitoring utilities
- Metrics collection functions
- Timing measurement functions

**Steps**:
1. Create `src/utils/dom/performance/monitoring.ts`
2. Move performance monitoring functions
3. Update imports and dependencies
4. Verify performance tracking works

**Files Modified**:
- `src/utils/dom/performance/monitoring.ts` (new, ~250 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 3 hours

---

### Task 5.2: Extract Logging Module
**Objective**: Move debug logging and error reporting

**Functions to Extract**:
- Debug logging functions
- Error reporting utilities
- Log formatting functions

**Steps**:
1. Create `src/utils/dom/performance/logging.ts`
2. Move logging functions
3. Update imports and dependencies
4. Verify logging functionality

**Files Modified**:
- `src/utils/dom/performance/logging.ts` (new, ~200 lines)
- `src/utils/dom-parser.ts` (remove extracted code)
- `src/utils/dom/index.ts` (add re-exports)

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 2 hours

---

## 🔄 Phase 6: Integration and Cleanup

### Task 6.1: Update All Import Statements
**Objective**: Update imports throughout the codebase

**Steps**:
1. Update all imports in test files
2. Update imports in other utility files
3. Update imports in main application files
4. Verify no broken imports remain

**Files Modified**:
- All test files in `src/utils/__tests__/`
- `src/utils/export.ts`
- `src/content/content.ts`
- Any other files importing from dom-parser

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`

**Expected Duration**: 3 hours

---

### Task 6.2: Remove Original dom-parser.ts
**Objective**: Remove the monolithic file and finalize migration

**Steps**:
1. Verify all functions have been extracted
2. Verify all tests pass with new structure
3. Remove `src/utils/dom-parser.ts`
4. Update any remaining references

**Files Modified**:
- `src/utils/dom-parser.ts` (deleted)
- Any remaining import references

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`
- 🌐 **COMPREHENSIVE BROWSER TEST REQUIRED**: Full end-to-end testing

**Expected Duration**: 2 hours

---

### Task 6.3: Performance Validation and Optimization
**Objective**: Ensure no performance regression

**Steps**:
1. Run performance benchmarks
2. Compare with baseline metrics
3. Optimize any performance issues
4. Document performance improvements

**Validation**:
- ✅ `npm run type-check`
- ✅ `npm run test`
- ✅ `npm run build`
- ✅ Performance benchmarks meet or exceed baseline
- 🌐 **PERFORMANCE TEST REQUIRED**: Verify parsing speed on large conversations

**Expected Duration**: 4 hours

---

## 📋 Browser Testing Requirements

### Critical Browser Test Points

**Task 2.1 Browser Test**: Selector Strategies
- Load ChatGPT conversation page
- Verify conversation messages are detected
- Test with different conversation lengths
- Verify fallback strategies work

**Task 2.2 Browser Test**: Element Extraction
- Verify text content extraction quality
- Test with various message types (code, tables, lists)
- Check for missing or corrupted content

**Task 2.3 Browser Test**: Role Detection
- Verify user messages are correctly identified
- Verify assistant messages are correctly identified
- Test with mixed conversation types

**Task 3.2 Browser Test**: Markdown Conversion
- Export conversation to Markdown
- Verify strong tag degration fix works
- Check table conversion quality
- Verify code block handling

**Task 4.1 Browser Test**: Message Parsing
- Test individual message extraction
- Verify content quality and completeness
- Test with edge cases (empty messages, special characters)

**Task 4.2 Browser Test**: Conversation Building
- Export full conversation to Markdown
- Export full conversation to JSON
- Verify metadata is correct
- Test with large conversations (50+ messages)

**Task 6.2 Comprehensive Browser Test**: Full Integration
- Complete end-to-end testing
- Test all export formats
- Verify performance is acceptable
- Test error handling and edge cases

## 🎯 Success Metrics

### Quantitative Metrics
- **File Size Reduction**: 5,511 lines → ~3,500 lines (distributed)
- **Module Count**: 1 file → 12 focused modules
- **Max Module Size**: ≤ 500 lines per module
- **Test Coverage**: Maintain 100% coverage
- **Performance**: No regression in parsing speed

### Qualitative Metrics
- **Maintainability**: Easier to understand and modify
- **Extensibility**: Simpler to add new features
- **Debugging**: Faster issue identification and resolution
- **Code Review**: More focused and effective reviews
- **Developer Experience**: Improved onboarding and productivity

## ⚠️ Risk Mitigation

### High-Risk Tasks
- **Task 2.1**: Selector strategies are critical for ChatGPT compatibility
- **Task 3.2**: Markdown conversion affects export quality
- **Task 4.2**: Conversation building is the core functionality

### Mitigation Strategies
- **Incremental Testing**: Validate each step thoroughly
- **Rollback Plans**: Each task can be independently reverted
- **Performance Monitoring**: Continuous benchmarking
- **Browser Testing**: Manual verification at critical points

## 🔥 Toukon Philosophy Integration

This refactoring embodies the **Toukon (闘魂)** philosophy:
- **Overcome Technical Debt**: Transform monolithic code into excellence
- **Polish the Architecture**: Elevate structure to world standards  
- **Unwavering Commitment**: Complete transformation without compromise
- **Deliver True Value**: Create maintainable, scalable foundation

---

**Total Estimated Duration**: 60-80 hours across 6 phases
**Critical Path**: Core module extraction (Phase 2) and conversation modules (Phase 4)
**Success Criteria**: All tasks pass validation, browser tests confirm functionality, performance maintained**

**With Toukon spirit, we will transform this codebase into a world-class architecture!** 🔥
