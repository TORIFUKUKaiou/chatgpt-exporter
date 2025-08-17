# Project Structure & Organization

## Source Code Organization

```
src/
├── types/              # TypeScript type definitions
│   └── types.ts        # Core interfaces (ConversationMessage, ExportSettings, etc.)
├── popup/              # Extension popup interface
│   ├── popup.html      # Popup UI structure
│   ├── popup.css       # Popup styling
│   └── popup.ts        # Popup logic and settings management
├── content/            # Content script for ChatGPT pages
│   └── content.ts      # DOM interaction and message handling
├── background/         # Background service worker
│   └── background.ts   # Extension lifecycle and API handling
└── utils/              # Shared utility functions
    ├── storage.ts      # Chrome storage utilities
    ├── export.ts       # Export functionality (Markdown/JSON)
    ├── dom-parser.ts   # DOM parsing utilities
    └── __tests__/      # Unit tests for utilities
```

## Build Output Structure

```
dist/
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── content/
│   └── content.js
├── background/
│   └── background.js
└── manifest.json
```

## Key Architecture Patterns

### Chrome Extension Architecture

- **Popup**: User interface for format selection and export triggering
- **Content Script**: Injected into chatgpt.com pages for DOM access
- **Background**: Service worker for downloads and storage management
- **Message Passing**: Communication between popup, content, and background scripts

### Code Organization Principles

- **Type Safety**: All interfaces defined in `src/types/types.ts`
- **Utility Functions**: Shared logic in `src/utils/` with comprehensive tests
- **Path Aliases**: Use `@/` for src root, `@/types/`, `@/utils/` imports
- **Single Responsibility**: Each module has a focused purpose

### Testing Structure

- Unit tests in `src/utils/__tests__/` directory
- Test setup in `setup.ts` for jsdom configuration
- Coverage reports generated in `coverage/` directory
- E2E tests for full workflow validation

## File Naming Conventions

- TypeScript files: `kebab-case.ts`
- Test files: `kebab-case.test.ts`
- HTML/CSS: `kebab-case.html`, `kebab-case.css`
- Build outputs: Match source structure in `dist/`

## Import/Export Patterns

- Use ES6 imports/exports consistently
- Import types with `import type` syntax
- Utilize path aliases for cleaner imports
- Export utilities as named exports, not default
