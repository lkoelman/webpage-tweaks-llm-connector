# Tweeks OSS Extension

A comprehensive Chrome extension boilerplate built with **TypeScript** and Manifest V3, featuring a popup interface, content scripts, and background service worker.

## Features

- **TypeScript** - Full TypeScript support with type safety and IntelliSense
- **Manifest V3** - Latest Chrome extension standard
- **Modern Build System** - Webpack-based build process with development and production modes
- **Popup Interface** - Clean, modern UI with dark mode support  
- **Content Scripts** - Interact with web pages with full type safety
- **Background Service Worker** - Handle events and manage state
- **Storage API** - Persistent settings and data with typed interfaces
- **Context Menu** - Right-click menu integration
- **Notifications** - User feedback system
- **Development Tools** - ESLint, Prettier, TypeScript compiler, and build scripts

## Project Structure

```
tweeks-oss-extension/
├── manifest.json           # Extension configuration
├── package.json           # Development dependencies and scripts
├── tsconfig.json          # TypeScript configuration
├── webpack.config.js      # Webpack build configuration
├── src/                   # TypeScript source files
│   ├── background/
│   │   └── background.ts  # Background service worker
│   ├── content/
│   │   └── content.ts     # Content script for web pages
│   ├── popup/
│   │   └── popup.ts       # Popup functionality
│   └── types/
│       └── index.ts       # TypeScript type definitions
├── dist/                  # Compiled JavaScript output
│   ├── background/
│   ├── content/
│   └── popup/
├── popup/
│   ├── popup.html         # Extension popup interface
│   └── popup.css          # Popup styling
├── styles/
│   └── content.css        # Styles injected into web pages
├── icons/
│   ├── icon16.png         # 16x16 icon
│   ├── icon32.png         # 32x32 icon
│   ├── icon48.png         # 48x48 icon
│   ├── icon128.png        # 128x128 icon
│   ├── create-png-icons.py # Icon generation script
│   └── generate-icons.sh   # SVG icon generation
└── .github/
    └── copilot-instructions.md # Development guidelines
```

### Different Execution Context

The background service worker runs in a separate JavaScript context from:

- Popup - Runs in extension popup window
- Content Scripts - Run in web page context

### Service Worker Lifecycle

Unlike traditional background pages, Manifest V3 uses service workers that are:

- Event-driven - Only active when needed
- Non-persistent - Can be terminated and restarted
- Isolated - Cannot access DOM directly

### Security & Permissions

Background scripts have different permission levels:

- Full access to Chrome extension APIs
- Cannot access web page content directly
- Act as a secure intermediary


```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Popup UI      │◄──►│  Background SW   │◄──►│  Content Script │
│  (popup.ts)     │    │  (background.ts) │    │  (content.ts)   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │                       │                       │
        ▼                       ▼                       ▼
   User Interface         Extension APIs           Web Page DOM
   - Settings UI          - Storage                - Element analysis
   - Action buttons       - Notifications          - Page interaction
   - Status display       - Context menus          - Visual effects
```

### Why Separate Background Script?

When you click "Analyze Current Page" in your popup:

1. Popup → Sends message to Content Script (via tabs API)
2. Content Script → Analyzes page and sends results to Background
3. Background → Stores analysis data, shows notification, updates badge
4. Background → Can forward results back to Popup if still open

Without the background service worker, you'd lose the ability to:

- Persist data when popup closes
- Show notifications
- Update the extension badge
- Handle browser events
- Maintain state across browser sessions


## Development Setup

### Prerequisites

- **Node.js** (v16 or higher)
- **npm** (v8 or higher) 
- **Google Chrome** (latest version)

### Installation

1. **Clone or download** this repository
2. **Install dependencies:**
   ```bash
   npm install
   ```

### Development Workflow

1. **Start development with watch mode:**
   ```bash
   npm run watch
   ```
   This will automatically rebuild TypeScript files when they change.

2. **Build for development:**
   ```bash
   npm run build:dev
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

4. **Format code:**
   ```bash
   npm run format
   ```

5. **Lint and fix issues:**
   ```bash
   npm run lint:fix
   ```

6. **Package for distribution:**
   ```bash
   npm run pack
   ```

## TypeScript Development

This extension is built with TypeScript for enhanced development experience:

- **Type Safety** - Catch errors at compile-time
- **IntelliSense** - Full autocomplete and documentation
- **Refactoring** - Safe code transformations
- **Chrome Extension Types** - Full typing for Chrome APIs via `@types/chrome`

### Key TypeScript Features

- **Strict Type Checking** - Ensures code quality and prevents runtime errors
- **Custom Type Definitions** - Extension-specific interfaces in `src/types/`
- **Chrome API Typing** - Full IntelliSense support for all Chrome extension APIs
- **Module System** - Clean import/export syntax with tree shaking

## Loading the Extension in Chrome

### Method 1: Developer Mode (Recommended for Development)

1. **Open Chrome** and navigate to `chrome://extensions/`
2. **Enable Developer mode** (toggle in top-right corner)
3. **Click "Load unpacked"**
4. **Select the project folder** (`tweeks-oss-extension/`)
5. **The extension should appear** with a blue "T" icon

### Method 2: Packed Extension

1. **Package the extension:**
   ```bash
   npm run pack
   ```
2. **Go to** `chrome://extensions/`
3. **Drag and drop** the generated `.zip` file

## Testing the Extension

### Basic Functionality Test

1. **Click the extension icon** in the Chrome toolbar
2. **Verify popup opens** with the interface
3. **Click "Analyze Current Page"** to test content script communication
4. **Click "Toggle Feature"** to test page interaction
5. **Right-click on any page** to see context menu options

### Feature Testing

#### Popup Interface
- ✅ Opens when clicking extension icon
- ✅ Displays current page analysis
- ✅ Settings persist between sessions
- ✅ Dark mode support

#### Content Script
- ✅ Loads on all web pages
- ✅ Shows small indicator (bottom-left corner)
- ✅ Responds to popup messages
- ✅ Highlights elements on hover (when enabled)

#### Background Service Worker  
- ✅ Handles installation and updates
- ✅ Creates context menu items
- ✅ Manages notifications
- ✅ Stores analysis data

### Debug Mode

1. **Open Chrome DevTools** (`F12`)
2. **Check Console** for extension logs
3. **Inspect popup:** Right-click popup → "Inspect"
4. **Service worker logs:** Extensions page → "service worker" link

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Build TypeScript, lint, and format check (production) |
| `npm run build:dev` | Build TypeScript in development mode |
| `npm run build:ts` | Build TypeScript for production (minified) |
| `npm run watch` | Watch TypeScript files and rebuild on changes |
| `npm run lint` | Run ESLint on TypeScript source files |
| `npm run lint:fix` | Auto-fix ESLint issues |
| `npm run format` | Format all files with Prettier |
| `npm run format:check` | Check if files are formatted |
| `npm run pack` | Create distribution ZIP file |
| `npm run clean` | Remove built files |
| `npm run dev` | Development helper message |
| `npm run test` | Test information |

## VS Code Integration

The project includes VS Code tasks for common operations:

- **Build Extension** (`Ctrl+Shift+P` → "Tasks: Run Task")
- **Build TypeScript (Dev)**
- **Watch TypeScript** (continuous rebuild)
- **Package Extension**
- **Lint & Fix** 
- **Format Code**

## Architecture Overview

### Manifest V3 Components

1. **Background Service Worker**
   - Event-driven, non-persistent
   - Handles extension lifecycle
   - Manages storage and notifications

2. **Content Scripts**
   - Run in the context of web pages
   - Can access and modify page content
   - Communicate with background and popup

3. **Popup Action**
   - Browser action interface
   - Temporary UI that opens/closes
   - Communicates with content scripts and background

### Communication Flow

```
Background Service Worker ←→ Content Scripts
        ↕                      ↕
    Storage API           Page Content
        ↕                      ↕  
   Popup Interface ←→ Extension User
```

## Customization

### Icons

Replace placeholder icons in the `icons/` folder:
- Use PNG format
- Maintain size requirements (16x16, 32x32, 48x48, 128x128)
- Update `manifest.json` paths if needed

### Permissions

Edit `manifest.json` to add/remove permissions:
```json
{
  "permissions": [
    "storage",
    "activeTab",
    "notifications"  // Add new permissions here
  ]
}
```

### Styling

- **Popup styles:** Edit `popup/popup.css`
- **Content styles:** Edit `styles/content.css`
- **Dark mode:** Already supported via CSS media queries

## Troubleshooting

### Common Issues

**Extension not loading:**
- Check `manifest.json` syntax
- Verify all file paths exist
- Look for console errors

**Popup not opening:**
- Ensure `popup.html` exists
- Check for JavaScript errors
- Verify popup dimensions

**Content script not working:**
- Check host permissions in manifest
- Verify content script paths
- Look for injection errors

**Build failures:**
- Run `npm install` to ensure dependencies
- Check ESLint and Prettier configurations
- Verify Node.js version compatibility

### Getting Help

1. **Check browser console** for error messages
2. **Use Chrome's extension debugging** tools
3. **Review manifest.json** for configuration issues
4. **Check file permissions** and paths

## Distribution

### Chrome Web Store

1. **Create developer account** at Chrome Web Store
2. **Package extension:** `npm run pack`
3. **Upload ZIP file** to Chrome Web Store
4. **Fill out store listing** details
5. **Submit for review**

### Manual Distribution

1. **Package extension:** `npm run pack` 
2. **Share ZIP file** with users
3. **Users load via** Developer Mode

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Run tests: `npm run build`
5. Submit pull request

---

**Happy coding! 🚀**