# ChatGPT Export Extension

A Chrome extension to export ChatGPT conversations in Markdown or JSON format.

## Development Setup

### Prerequisites

- Node.js (v22 or higher)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### Development

1. Build the extension:
   ```bash
   npm run build
   ```

2. For development with auto-rebuild:
   ```bash
   npm run dev
   ```

3. Type checking:
   ```bash
   npm run type-check
   ```

### Loading the Extension

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" and select the `dist` folder

## Project Structure

```
src/
├── types/          # TypeScript type definitions
├── popup/          # Extension popup interface
├── content/        # Content script for ChatGPT pages
├── background/     # Background service worker
└── utils/          # Utility functions
    ├── storage.ts  # Chrome storage utilities
    ├── export.ts   # Export functionality
    └── dom-parser.ts # DOM parsing utilities
```

## Build System

- **TypeScript**: Strict type checking enabled
- **esbuild**: Fast bundling and compilation
- **Target**: ES2020 for modern Chrome support

## Features

- Export ChatGPT conversations to Markdown format
- Export ChatGPT conversations to JSON format
- 闘魂-inspired design philosophy
- Works only on chatgpt.com domain
- Persistent format preferences