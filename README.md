# ChatGPT Export Extension 🔥

A Chrome extension to export ChatGPT conversations in Markdown or JSON format.  
Built with **Toukon** (闘魂) philosophy - the unwavering will to overcome oneself and deliver true value.

> **Toukon Export** - Not mere data output, but an artistic masterpiece that beautifully preserves users' intellectual property.

## 🎯 For Software Engineers

This extension is designed for developers who understand the value of owning their data and prefer to build from source. No Chrome Web Store distribution - build it yourself, use at your own responsibility.

## 🚀 Quick Start

### Prerequisites

- **Node.js** v22 or higher
- **npm** (comes with Node.js)
- **Chrome** browser with developer mode enabled

### Installation & Build

```bash
# 1. Clone the repository
git clone <repository-url>
cd chatgpt-export-extension

# 2. Install dependencies
npm install

# 3. Build the extension
npm run build

# 4. Load in Chrome
# Open chrome://extensions/
# Enable "Developer mode" (top right toggle)
# Click "Load unpacked" and select the `dist/` folder
```

### Development Workflow

```bash
# Development with auto-rebuild (recommended for active development)
npm run dev

# Type checking (run before commits)
npm run type-check

# Run tests
npm run test

# Full validation (type-check + test + build)
npm run validate

# Create distribution package
npm run package
```

### Loading the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **"Developer mode"** (toggle in top right)
3. Click **"Load unpacked"**
4. Select the `dist/` folder from your project directory
5. The extension icon should appear in your Chrome toolbar

### Using the Extension

1. Navigate to `https://chatgpt.com/`
2. Open any conversation
3. Click the extension icon in the toolbar
4. Choose your export format (Markdown or JSON)
5. Click "Export Conversation"
6. Your conversation will be downloaded automatically

## 🏗️ Architecture & Technology Stack

### Core Technologies

- **Language**: TypeScript with strict type checking (ES2020 target)
- **Platform**: Chrome Extension Manifest V3
- **Build Tool**: esbuild for fast bundling and compilation
- **Testing**: Vitest with jsdom environment and v8 coverage
- **Target Domain**: chatgpt.com exclusively

### Project Structure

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
    ├── dom/            # Modular DOM parsing utilities
    │   ├── index.ts        # Public API and re-exports
    │   ├── types.ts        # DOM-specific type definitions
    │   ├── selectors.ts    # Selector strategies and DOM queries
    │   ├── extraction.ts   # Message extraction and parsing logic
    │   ├── conversation.ts # Conversation-level processing
    │   ├── monitoring.ts   # Performance monitoring and logging
    │   └── memory.ts       # Memory management utilities
    └── __tests__/      # Unit tests for utilities
```

### Build Output Structure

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

## ✨ Features

### Core Functionality

- **Markdown Export**: Clean, readable format with proper structure preservation
- **JSON Export**: Structured data format for programmatic processing
- **Robust DOM Parsing**: Multiple selector strategies with fallback mechanisms
- **Performance Optimized**: Handles large conversations efficiently (<13ms for 100 messages)
- **Memory Efficient**: Adaptive batch processing with 50MB memory threshold

### Advanced Capabilities

- **HTML to Markdown Conversion**: 20+ conversion rules including tables, code blocks, lists
- **Text Quality Enhancement**: HTML entity processing, whitespace normalization
- **Selector Strategy System**: Resilient to ChatGPT DOM structure changes
- **Persistent Settings**: User preferences stored via Chrome storage API
- **Security First**: Minimal permissions, chatgpt.com domain restriction

### Quality Assurance

- **118 Comprehensive Tests**: Full coverage of parsing, export, and performance
- **Type Safety**: Strict TypeScript configuration with comprehensive type checking
- **Performance Benchmarks**: Validated against real-world conversation sizes
- **Error Handling**: Graceful degradation with detailed logging

## 🛠️ Available Commands

```bash
# Development
npm run dev              # Watch mode with auto-rebuild
npm run build:dev        # Development build
npm run build            # Production build

# Testing
npm run test             # Run tests once
npm run test:watch       # Watch mode testing
npm run test:coverage    # Generate coverage report

# Code Formatting
npm run format           # Format all code with Prettier (TypeScript, JavaScript, Markdown, CSS, HTML)
npm run format:check     # Check if code is properly formatted (useful for CI/CD)

# Quality Assurance
npm run type-check       # TypeScript type checking
npm run validate         # Full validation (type-check + test + build)

# Packaging
npm run package          # Clean, build, and package extension
npm run analyze          # Build analysis and optimization report
npm run clean            # Remove dist directory
```

## 🔧 Development Guidelines

### Code Organization Principles

- **Type Safety**: All interfaces defined in `src/types/types.ts`
- **Utility Functions**: Shared logic in `src/utils/` with comprehensive tests
- **Path Aliases**: Use `@/` for src root, `@/types/`, `@/utils/` imports
- **Single Responsibility**: Each module has a focused purpose

### Code Formatting Guidelines

- **Prettier Integration**: Use `npm run format` to format all code consistently
- **Supported File Types**: TypeScript, JavaScript, Markdown, CSS, HTML
- **Pre-commit Formatting**: Run `npm run format:check` to verify formatting
- **Configuration**: Project uses single quotes, 2-space indentation, 100-char line width
- **Philosophy**: Equivalent to Elixir's `mix format` - zero configuration, consistent results

### Chrome Extension Architecture

- **Popup**: User interface for format selection and export triggering
- **Content Script**: Injected into chatgpt.com pages for DOM access
- **Background**: Service worker for downloads and storage management
- **Message Passing**: Communication between popup, content, and background scripts

## 🔒 Security & Permissions

The extension requests minimal permissions:

- `activeTab`: Access to the current ChatGPT tab
- `storage`: Save user preferences
- `downloads`: Save exported files
- `notifications`: User feedback
- `host_permissions`: Limited to `https://chatgpt.com/*`

## 🎨 Design Philosophy

**"Toukon Export"** embodies the philosophy of 闘魂 (Toukon) - the unwavering will to overcome oneself and deliver true value. This isn't just a data export tool; it's an artistic masterpiece that beautifully preserves users' intellectual property.

> **Toukon (闘魂)**: The unwavering will to overcome oneself, and to polish one's soul through struggle—not against others, but against the weakness within.

## 🤝 Contributing

This project follows strict quality standards:

1. All code must pass `npm run validate`
2. Maintain 100% TypeScript strict mode compliance
3. Add tests for new functionality
4. Follow existing code organization patterns
5. Respect the Toukon philosophy in implementation

## 📄 License

MIT License - Build, modify, and use at your own responsibility.
