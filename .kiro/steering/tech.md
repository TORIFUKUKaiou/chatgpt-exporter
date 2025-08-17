# Technology Stack & Build System

## Core Technologies

- **Language**: TypeScript with strict type checking (ES2020 target)
- **Platform**: Chrome Extension Manifest V3
- **Build Tool**: esbuild for fast bundling and compilation
- **Testing**: Vitest with jsdom environment and v8 coverage
- **Target Domain**: chatgpt.com exclusively

## TypeScript Configuration

- Strict mode enabled with comprehensive type checking
- Path aliases: `@/*` for src root, `@/types/*`, `@/utils/*`
- Chrome extension types included
- ES2020 target for modern Chrome support

## Build System

Uses custom esbuild configuration with production optimizations:

- Tree shaking and minification in production
- Source maps in development only
- CSS minification for static assets
- File size reporting in production builds

## Common Commands

```bash
# Development
npm run dev              # Watch mode with auto-rebuild
npm run build:dev        # Development build
npm run build            # Production build

# Testing
npm run test             # Run tests once
npm run test:watch       # Watch mode testing
npm run test:coverage    # Generate coverage report

# Quality Assurance
npm run type-check       # TypeScript type checking
npm run validate         # Full validation (type-check + test + build)

# Packaging
npm run package          # Clean, build, and package extension
npm run analyze          # Build analysis and optimization report
npm run clean            # Remove dist directory
```

## Development Workflow

1. Use `npm run dev` for active development with watch mode
2. Run `npm run validate` before commits
3. Use `npm run package` to create distribution-ready extension
4. Load unpacked extension from `dist/` folder in Chrome

## Dependencies

- **Runtime**: No runtime dependencies (Chrome APIs only)
- **Development**: esbuild, TypeScript, Vitest, jsdom, Chrome types
