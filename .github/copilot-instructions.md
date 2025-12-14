## Chrome Extension Project Instructions

This is a Chrome extension project with TypeScript and Manifest V3 configuration. When working on this project:

- **Use TypeScript** - All source code is written in TypeScript with full type safety
- **Use Manifest V3 APIs** and patterns
- **Follow Chrome extension security** best practices
- **Implement popup interface, content scripts, and background service worker** with TypeScript
- **Use modern JavaScript/TypeScript** features and ES modules
- **Include proper error handling** and user feedback
- **Test extension functionality** across different websites
- **Follow Chrome Web Store guidelines** for publishing

## Development Workflow

1. **Start development mode:** `npm run watch` (auto-rebuild on changes)
2. **Build for development:** `npm run build:dev`
3. **Build for production:** `npm run build`
4. **Test extension in Chrome** developer mode
5. **Verify functionality** across different web pages
6. **Check console** for any errors or warnings
7. **Ensure proper permissions** are declared in manifest

## Project Structure

- `src/` - TypeScript source files
  - `background/background.ts` - Background service worker
  - `content/content.ts` - Content scripts that run on web pages
  - `popup/popup.ts` - Extension popup functionality
  - `types/index.ts` - TypeScript type definitions
- `dist/` - Compiled JavaScript output (auto-generated)
- `popup/` - Extension popup interface (HTML/CSS)
- `icons/` - Extension icons for different sizes
- `styles/` - CSS styling files
- `manifest.json` - Extension configuration and permissions