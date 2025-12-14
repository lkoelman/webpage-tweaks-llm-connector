// Content Script - Runs on web pages
import type {
  ChromeMessage,
  MessageResponse,
  PageAnalysis,
  PageInfo,
  ExtensionSettings
} from '../types';

console.log('Tweeks OSS Extension content script loaded');

// State management
let isFeatureEnabled: boolean = false;
const extensionElements: Set<HTMLElement> = new Set();

// Initialize content script
initialize();

function initialize(): void {
  // Load settings from storage
  chrome.storage.sync.get(['autoMode'], (result: Partial<ExtensionSettings>) => {
    if (result.autoMode) {
      enableFeature();
    }
  });

  // Listen for messages from popup and background
  chrome.runtime.onMessage.addListener(handleMessage);

  // Add extension indicator
  addExtensionIndicator();
}

function handleMessage(
  message: ChromeMessage,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: MessageResponse) => void
): boolean {
  console.log('Content script received message:', message);

  switch (message.action) {
    case 'ping':
      sendResponse({ success: true });
      break;

    case 'analyzePage': {
      const analysis = analyzePage();
      sendResponse({ success: true, data: analysis });
      break;
    }

    case 'toggleFeature':
      toggleFeature();
      sendResponse({ success: true, enabled: isFeatureEnabled });
      break;

    case 'getPageInfo': {
      const pageInfo = getPageInfo();
      sendResponse({ success: true, data: pageInfo });
      break;
    }

    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }

  return true; // Keep message channel open for async response
}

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

  // Send analysis to background script
  chrome.runtime.sendMessage({
    action: 'pageAnalyzed',
    data: analysis
  } as ChromeMessage);

  return analysis;
}

function toggleFeature(): void {
  if (isFeatureEnabled) {
    disableFeature();
  } else {
    enableFeature();
  }
}

function enableFeature(): void {
  if (isFeatureEnabled) return;

  isFeatureEnabled = true;

  // Add feature styles
  addFeatureStyles();

  // Add feature elements
  addFeatureElements();

  // Add event listeners
  addFeatureEventListeners();

  console.log('Feature enabled');

  // Notify background script
  chrome.runtime.sendMessage({
    action: 'featureToggled',
    enabled: true,
    url: window.location.href
  } as ChromeMessage);
}

function disableFeature(): void {
  if (!isFeatureEnabled) return;

  isFeatureEnabled = false;

  // Remove feature styles
  removeFeatureStyles();

  // Remove feature elements
  removeFeatureElements();

  // Remove event listeners
  removeFeatureEventListeners();

  console.log('Feature disabled');

  // Notify background script
  chrome.runtime.sendMessage({
    action: 'featureToggled',
    enabled: false,
    url: window.location.href
  } as ChromeMessage);
}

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

function removeFeatureStyles(): void {
  const style = document.getElementById('tweeks-extension-styles');
  if (style) {
    style.remove();
    extensionElements.delete(style as HTMLElement);
  }

  // Remove highlight classes
  document.querySelectorAll('.tweeks-highlight').forEach(el => {
    el.classList.remove('tweeks-highlight');
  });
}

function addFeatureElements(): void {
  // Create info panel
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

function removeFeatureElements(): void {
  extensionElements.forEach(element => {
    if (element.parentNode) {
      element.parentNode.removeChild(element);
    }
  });
  extensionElements.clear();
}

function addFeatureEventListeners(): void {
  // Add hover highlighting
  document.addEventListener('mouseover', highlightElement);
  document.addEventListener('mouseout', unhighlightElement);
}

function removeFeatureEventListeners(): void {
  document.removeEventListener('mouseover', highlightElement);
  document.removeEventListener('mouseout', unhighlightElement);
}

function highlightElement(event: MouseEvent): void {
  if (!isFeatureEnabled) return;
  const target = event.target as HTMLElement;
  if (extensionElements.has(target)) return;

  target.classList.add('tweeks-highlight');
}

function unhighlightElement(event: MouseEvent): void {
  if (!isFeatureEnabled) return;
  const target = event.target as HTMLElement;
  if (extensionElements.has(target)) return;

  target.classList.remove('tweeks-highlight');
}

function addExtensionIndicator(): void {
  // Add a small indicator that the extension is loaded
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

  // Fade out after 3 seconds
  setTimeout(() => {
    indicator.style.opacity = '0.3';
  }, 3000);
}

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
