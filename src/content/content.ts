/**
 * CONTENT SCRIPT - Web Page Integration Layer
 * 
 * This script runs in the context of web pages and serves as the bridge between
 * the extension and the DOM. It handles:
 * - Direct DOM manipulation and analysis
 * - Page element highlighting and interaction
 * - Visual features that overlay on web content
 * - Communication with popup and background scripts
 * 
 * EXECUTION CONTEXT: Web page context (can access page DOM)
 * LIFETIME: Matches the web page lifetime (injected on page load)
 * PERMISSIONS: Can access page DOM but limited access to Chrome APIs
 * SECURITY: Isolated from page scripts via Chrome's content script isolation
 */

import type {
  ChromeMessage,
  MessageResponse,
  PageAnalysis,
  PageInfo,
  ExtensionSettings
} from '../types';

console.log('Tweeks OSS Extension content script loaded');

// State management for content script features
let isFeatureEnabled: boolean = false;
const extensionElements: Set<HTMLElement> = new Set(); // Track elements added by extension

// Initialize content script when loaded
initialize();

/**
 * Initialize the content script
 * Sets up message listeners, loads settings, and adds visual indicators
 */
function initialize(): void {
  // Load extension settings and auto-enable if configured
  chrome.storage.sync.get(['autoMode'], (result: Partial<ExtensionSettings>) => {
    if (result.autoMode) {
      enableFeature();
    }
  });

  // Set up message listener for communication with popup and background scripts
  chrome.runtime.onMessage.addListener(handleMessage);

  // Add subtle visual indicator that extension is loaded
  addExtensionIndicator();
}

/**
 * Handle incoming messages from popup and background scripts
 * 
 * MESSAGE TYPES:
 * - 'ping': Health check to verify content script is responsive
 * - 'analyzePage': Perform DOM analysis and return statistics
 * - 'toggleFeature': Enable/disable visual highlighting feature
 * - 'getPageInfo': Return general page information
 * 
 * @param message - The message object containing action and data
 * @param _sender - Information about the message sender (unused)
 * @param sendResponse - Callback function to send response back
 * @returns true to indicate async response (keeps message channel open)
 */
function handleMessage(
  message: ChromeMessage,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: MessageResponse) => void
): boolean {
  console.log('Content script received message:', message);

  switch (message.action) {
    case 'ping':
      // Health check - confirms content script is loaded and responsive
      sendResponse({ success: true });
      break;

    case 'analyzePage': {
      // Perform comprehensive DOM analysis
      const analysis = analyzePage();
      sendResponse({ success: true, data: analysis });
      break;
    }

    case 'toggleFeature':
      // Enable/disable visual highlighting feature
      toggleFeature();
      sendResponse({ success: true, enabled: isFeatureEnabled });
      break;

    case 'getPageInfo': {
      // Return general page information
      const pageInfo = getPageInfo();
      sendResponse({ success: true, data: pageInfo });
      break;
    }

    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }

  return true; // Keep message channel open for async response
}

/**
 * Analyze the current page's DOM structure and content
 * 
 * Gathers comprehensive statistics about page elements:
 * - Total element count
 * - Specific element types (images, links, forms, scripts)
 * - Page metadata (URL, title)
 * 
 * Results are sent to background script for storage and potential notifications
 * 
 * @returns PageAnalysis object containing all gathered statistics
 */
function analyzePage(): PageAnalysis {
  const analysis: PageAnalysis = {
    url: window.location.href,
    title: document.title,
    elements: document.querySelectorAll('*').length,
    images: document.querySelectorAll('img').length,
    links: document.querySelectorAll('a').length,
    forms: document.querySelectorAll('form').length,
    scripts: document.querySelectorAll('script').length,
    timestamp: new Date().toISOString()
  };

  console.log('Page analysis:', analysis);

  // Notify background script of analysis completion
  // Background script will handle data storage and notifications
  chrome.runtime.sendMessage({
    action: 'pageAnalyzed',
    data: analysis
  } as ChromeMessage);

  return analysis;
}

/**
 * Toggle the visual highlighting feature on/off
 * Switches between enabled and disabled states
 */
function toggleFeature(): void {
  if (isFeatureEnabled) {
    disableFeature();
  } else {
    enableFeature();
  }
}

/**
 * Enable the visual highlighting feature
 * 
 * FEATURE COMPONENTS:
 * 1. CSS styles for element highlighting
 * 2. Information panel showing page stats
 * 3. Mouse event listeners for hover effects
 * 4. Background script notification
 */
function enableFeature(): void {
  if (isFeatureEnabled) return;

  isFeatureEnabled = true;

  // Add CSS styles for visual effects
  addFeatureStyles();

  // Add UI elements (info panel)
  addFeatureElements();

  // Set up mouse interaction listeners
  addFeatureEventListeners();

  console.log('Feature enabled');

  // Notify background script of feature state change
  chrome.runtime.sendMessage({
    action: 'featureToggled',
    enabled: true,
    url: window.location.href
  } as ChromeMessage);
}

/**
 * Disable the visual highlighting feature
 * 
 * CLEANUP PROCESS:
 * 1. Remove injected CSS styles
 * 2. Remove added UI elements
 * 3. Remove mouse event listeners
 * 4. Background script notification
 */
function disableFeature(): void {
  if (!isFeatureEnabled) return;

  isFeatureEnabled = false;

  // Clean up injected styles
  removeFeatureStyles();

  // Clean up added UI elements
  removeFeatureElements();

  // Clean up event listeners
  removeFeatureEventListeners();

  console.log('Feature disabled');

  // Notify background script of feature state change
  chrome.runtime.sendMessage({
    action: 'featureToggled',
    enabled: false,
    url: window.location.href
  } as ChromeMessage);
}

/**
 * Inject CSS styles for visual highlighting effects
 * Styles are added to page head and tracked for cleanup
 */
function addFeatureStyles(): void {
  const styleId = 'tweeks-extension-styles';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    .tweeks-highlight {
      outline: 2px solid #007acc !important;
      outline-offset: 2px !important;
      transition: outline 0.2s ease !important;
    }
    
    .tweeks-info-panel {
      position: fixed;
      top: 20px;
      right: 20px;
      background: white;
      border: 1px solid #ccc;
      border-radius: 8px;
      padding: 16px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 10000;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 14px;
      max-width: 300px;
    }
    
    .tweeks-info-panel h3 {
      margin: 0 0 8px 0;
      color: #333;
      font-size: 16px;
    }
    
    .tweeks-info-panel p {
      margin: 4px 0;
      color: #666;
    }
  `;

  document.head.appendChild(style);
  extensionElements.add(style);
}

/**
 * Remove injected CSS styles and highlight classes
 * Cleans up all visual modifications made to the page
 */
function removeFeatureStyles(): void {
  const style = document.getElementById('tweeks-extension-styles');
  if (style) {
    style.remove();
    extensionElements.delete(style as HTMLElement);
  }

  // Remove highlight classes from all elements
  document.querySelectorAll('.tweeks-highlight').forEach(el => {
    el.classList.remove('tweeks-highlight');
  });
}

/**
 * Add UI elements to the page (information panel)
 * Creates floating panel with page statistics
 */
function addFeatureElements(): void {
  // Create floating information panel
  const infoPanel = document.createElement('div');
  infoPanel.id = 'tweeks-info-panel';
  infoPanel.className = 'tweeks-info-panel';
  infoPanel.innerHTML = `
    <h3>Tweeks Extension Active</h3>
    <p><strong>URL:</strong> ${window.location.hostname}</p>
    <p><strong>Elements:</strong> ${document.querySelectorAll('*').length}</p>
    <p><strong>Time:</strong> ${new Date().toLocaleTimeString()}</p>
  `;

  document.body.appendChild(infoPanel);
  extensionElements.add(infoPanel);
}

/**
 * Remove all UI elements added by the extension
 * Cleans up DOM modifications
 */
function removeFeatureElements(): void {
  extensionElements.forEach(element => {
    if (element.parentNode) {
      element.parentNode.removeChild(element);
    }
  });
  extensionElements.clear();
}

/**
 * Add mouse event listeners for hover highlighting
 * Enables interactive element highlighting on mouseover
 */
function addFeatureEventListeners(): void {
  // Enable hover highlighting for page elements
  document.addEventListener('mouseover', highlightElement);
  document.addEventListener('mouseout', unhighlightElement);
}

/**
 * Remove mouse event listeners
 * Disables interactive highlighting
 */
function removeFeatureEventListeners(): void {
  document.removeEventListener('mouseover', highlightElement);
  document.removeEventListener('mouseout', unhighlightElement);
}

/**
 * Add highlight styling to hovered element
 * Skips extension-added elements to prevent self-highlighting
 * 
 * @param event - Mouse event containing target element
 */
function highlightElement(event: MouseEvent): void {
  if (!isFeatureEnabled) return;
  const target = event.target as HTMLElement;
  
  // Skip highlighting extension-created elements
  if (extensionElements.has(target)) return;

  target.classList.add('tweeks-highlight');
}

/**
 * Remove highlight styling from element
 * 
 * @param event - Mouse event containing target element
 */
function unhighlightElement(event: MouseEvent): void {
  if (!isFeatureEnabled) return;
  const target = event.target as HTMLElement;
  
  // Skip extension-created elements
  if (extensionElements.has(target)) return;

  target.classList.remove('tweeks-highlight');
}

/**
 * Add subtle visual indicator that extension is loaded
 * Creates small colored dot in corner of page
 */
function addExtensionIndicator(): void {
  // Create subtle indicator dot
  const indicator = document.createElement('div');
  indicator.id = 'tweeks-extension-indicator';
  indicator.style.cssText = `
    position: fixed;
    bottom: 20px;
    left: 20px;
    width: 8px;
    height: 8px;
    background: #007acc;
    border-radius: 50%;
    z-index: 9999;
    opacity: 0.7;
    transition: opacity 0.3s ease;
  `;
  indicator.title = 'Tweeks OSS Extension Loaded';

  document.body.appendChild(indicator);

  // Automatically fade out after 3 seconds
  setTimeout(() => {
    indicator.style.opacity = '0.3';
  }, 3000);
}

/**
 * Gather general information about the current page
 * 
 * @returns PageInfo object containing page metadata and viewport info
 */
function getPageInfo(): PageInfo {
  return {
    url: window.location.href,
    title: document.title,
    domain: window.location.hostname,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight
    }
  };
}
