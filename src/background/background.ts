/**
 * BACKGROUND SERVICE WORKER - Extension Coordinator & Event Handler
 * 
 * This service worker acts as the central hub for the Chrome extension and handles:
 * - Extension lifecycle events (install, startup, updates)
 * - Cross-component communication between popup and content scripts
 * - Persistent data storage and cleanup
 * - Browser event monitoring (tab changes, navigation)
 * - System integrations (notifications, context menus, badges)
 * - Periodic maintenance tasks
 * 
 * EXECUTION CONTEXT: Extension service worker context (isolated)
 * LIFETIME: Event-driven, can be terminated and restarted by Chrome
 * PERMISSIONS: Full access to Chrome extension APIs, no DOM access
 * SECURITY: Highest privilege level within the extension
 */

import type {
  ChromeMessage,
  ExtensionSettings,
  PageAnalysis,
  AnalysisData,
  FeatureState,
  ContextMenuId
} from '../types';

console.log('Tweeks OSS Extension background script loaded');

// ================================
// EXTENSION LIFECYCLE MANAGEMENT
// ================================

/**
 * Handle extension installation and updates
 * Sets up initial configuration and creates browser integrations
 */
chrome.runtime.onInstalled.addListener((details: chrome.runtime.InstalledDetails) => {
  console.log('Extension installed:', details);

  if (details.reason === 'install') {
    // First-time installation: set up defaults
    const defaultSettings: ExtensionSettings = {
      enableNotifications: true,
      autoMode: false,
      version: '1.0.0'
    };

    chrome.storage.sync.set(defaultSettings);

    // Set up browser integrations
    createContextMenu();

    console.log('Extension installed successfully');
  } else if (details.reason === 'update') {
    // Extension update: handle version migrations if needed
    console.log('Extension updated to version:', chrome.runtime.getManifest().version);
  }
});

/**
 * Handle browser startup
 * Re-initialize context menus and other browser integrations
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('Extension startup');
  createContextMenu();
});

// ================================
// MESSAGE HANDLING & COMMUNICATION
// ================================

/**
 * Central message handler for inter-component communication
 * 
 * COMMUNICATION FLOWS:
 * Content Script → Background: Page analysis results, feature state changes
 * Popup → Background: Extension info requests
 * Background → Content/Popup: Forwarded messages and responses
 * 
 * @param message - The message object with action and data
 * @param sender - Information about the message sender (tab, frame, etc.)
 * @param sendResponse - Function to send response back to sender
 */
chrome.runtime.onMessage.addListener(
  (
    message: ChromeMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ) => {
    console.log('Background received message:', message, 'from:', sender);

    switch (message.action) {
      case 'pageAnalyzed':
        // Content script has completed page analysis
        handlePageAnalyzed(message.data, sender);
        break;

      case 'featureToggled':
        // Content script has toggled visual feature
        handleFeatureToggled(message.enabled, message.url, sender);
        break;

      case 'getExtensionInfo':
        // Popup requesting extension metadata
        sendResponse({
          version: chrome.runtime.getManifest().version,
          name: chrome.runtime.getManifest().name
        });
        break;

      default:
        console.log('Unknown message action:', message.action);
    }

    return true; // Keep message channel open for async responses
  }
);

// ================================
// TAB MANAGEMENT & BROWSER EVENTS
// ================================

/**
 * Monitor tab updates and maintain extension state
 * Updates badge and handles navigation events
 */
chrome.tabs.onUpdated.addListener((tabId: number, changeInfo: any, tab: chrome.tabs.Tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    console.log('Tab updated:', tab.url);

    // Update extension badge for the active tab
    updateBadge(tabId);
  }
});

/**
 * Handle tab activation changes
 * Updates badge when user switches between tabs
 */
chrome.tabs.onActivated.addListener((activeInfo: any) => {
  updateBadge(activeInfo.tabId);
});

// ================================
// CONTEXT MENU INTEGRATION
// ================================

/**
 * Create right-click context menu items for the extension
 * Provides alternative access to main extension features
 */
function createContextMenu(): void {
  // Remove existing menu items to avoid duplicates
  chrome.contextMenus.removeAll(() => {
    // Create main function menu items
    chrome.contextMenus.create({
      id: 'analyzePage' as ContextMenuId,
      title: 'Analyze this page',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'toggleFeature' as ContextMenuId,
      title: 'Toggle extension feature',
      contexts: ['page']
    });

    // Add separator for visual grouping
    chrome.contextMenus.create({
      id: 'separator1' as ContextMenuId,
      type: 'separator',
      contexts: ['page']
    });

    // Settings menu item
    chrome.contextMenus.create({
      id: 'openOptions' as ContextMenuId,
      title: 'Extension settings',
      contexts: ['page']
    });
  });
}

/**
 * Handle context menu item clicks
 * Routes menu actions to appropriate content script messages
 */
chrome.contextMenus.onClicked.addListener(
  (info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab) => {
    console.log('Context menu clicked:', info.menuItemId);

    if (!tab?.id) return;

    switch (info.menuItemId as ContextMenuId) {
      case 'analyzePage':
        // Send analyze page message to content script
        chrome.tabs.sendMessage(tab.id, { action: 'analyzePage' });
        break;

      case 'toggleFeature':
        // Send toggle feature message to content script
        chrome.tabs.sendMessage(tab.id, { action: 'toggleFeature' });
        break;

      case 'openOptions':
        // Open extension settings page
        chrome.runtime.openOptionsPage();
        break;
    }
  }
);

// ================================
// VISUAL INDICATORS & UI UPDATES
// ================================

/**
 * Update the extension badge on the toolbar icon
 * Shows 'ON' when auto-mode is enabled, empty otherwise
 * 
 * @param tabId - The ID of the tab to update the badge for
 */
function updateBadge(tabId: number): void {
  chrome.storage.sync.get(['autoMode'], (result: Partial<ExtensionSettings>) => {
    if (result.autoMode) {
      // Show 'ON' badge when auto-mode is enabled
      chrome.action.setBadgeText({
        text: 'ON',
        tabId: tabId
      });
      chrome.action.setBadgeBackgroundColor({
        color: '#007acc',
        tabId: tabId
      });
    } else {
      // Clear badge when auto-mode is disabled
      chrome.action.setBadgeText({
        text: '',
        tabId: tabId
      });
    }
  });
}

// ================================
// EVENT HANDLERS FOR CONTENT SCRIPT MESSAGES
// ================================

/**
 * Handle page analysis completion from content script
 * Stores analysis data and triggers notifications
 * 
 * @param data - Page analysis results from content script
 * @param sender - Message sender information (contains tab ID)
 */
function handlePageAnalyzed(data: PageAnalysis, sender: chrome.runtime.MessageSender): void {
  console.log('Page analyzed:', data);

  if (!sender.tab?.id) return;

  // Store analysis data with tab context for later retrieval
  const analysisData: AnalysisData = {
    ...data,
    tabId: sender.tab.id,
    timestamp: Date.now()
  };

  chrome.storage.local.set({
    [`analysis_${sender.tab.id}`]: analysisData
  });

  // Check user preferences for notifications
  chrome.storage.sync.get(['enableNotifications'], (result: Partial<ExtensionSettings>) => {
    if (result.enableNotifications) {
      showNotification('Page Analyzed', `Found ${data.elements} elements on ${data.title}`);
    }
  });
}

/**
 * Handle feature toggle state changes from content script
 * Updates badge and stores feature state per tab
 * 
 * @param enabled - Whether the feature is now enabled
 * @param url - The URL where the feature was toggled
 * @param sender - Message sender information (contains tab ID)
 */
function handleFeatureToggled(
  enabled: boolean,
  url: string,
  sender: chrome.runtime.MessageSender
): void {
  console.log('Feature toggled:', enabled, 'on', url);

  if (!sender.tab?.id) return;

  // Update toolbar badge to reflect current feature state
  chrome.action.setBadgeText({
    text: enabled ? 'ON' : '',
    tabId: sender.tab.id
  });

  if (enabled) {
    chrome.action.setBadgeBackgroundColor({
      color: '#007acc',
      tabId: sender.tab.id
    });
  }

  // Store per-tab feature state for persistence
  const featureState: FeatureState = {
    enabled: enabled,
    url: url,
    timestamp: Date.now()
  };

  chrome.storage.local.set({
    [`feature_${sender.tab.id}`]: featureState
  });
}

// ================================
// SYSTEM INTEGRATIONS
// ================================

/**
 * Display browser notification to user
 * Requires 'notifications' permission in manifest.json
 * 
 * @param title - Notification title
 * @param message - Notification body text
 */
function showNotification(title: string, message: string): void {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: title,
    message: message
  });
}

// ================================
// DATA CLEANUP & MAINTENANCE
// ================================

/**
 * Clean up stored data when tabs are closed
 * Prevents memory leaks from accumulating tab-specific data
 */
chrome.tabs.onRemoved.addListener((tabId: number) => {
  // Remove stored analysis and feature data for closed tab
  chrome.storage.local.remove([`analysis_${tabId}`, `feature_${tabId}`]);
});

/**
 * Handle periodic cleanup tasks
 * Triggered by Chrome alarms system
 */
chrome.alarms.onAlarm.addListener((alarm: chrome.alarms.Alarm) => {
  if (alarm.name === 'cleanup') {
    performCleanup();
  }
});

// Set up periodic cleanup every hour
chrome.alarms.create('cleanup', { periodInMinutes: 60 });

/**
 * Perform maintenance cleanup of old data
 * Removes analysis and feature data older than 24 hours
 */
function performCleanup(): void {
  console.log('Performing background cleanup');

  // Remove data older than 24 hours to prevent storage bloat
  chrome.storage.local.get(null, (items: { [key: string]: any }) => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    const keysToRemove: string[] = [];

    // Check each stored item for expiration
    for (const [key, value] of Object.entries(items)) {
      if (key.startsWith('analysis_') || key.startsWith('feature_')) {
        if (value.timestamp && value.timestamp < cutoff) {
          keysToRemove.push(key);
        }
      }
    }

    // Remove expired items
    if (keysToRemove.length > 0) {
      chrome.storage.local.remove(keysToRemove);
      console.log('Cleaned up', keysToRemove.length, 'old entries');
    }
  });
}
