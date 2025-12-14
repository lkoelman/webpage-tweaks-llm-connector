// Background Service Worker
import type {
  ChromeMessage,
  ExtensionSettings,
  PageAnalysis,
  AnalysisData,
  FeatureState,
  ContextMenuId
} from '../types';

console.log('Tweeks OSS Extension background script loaded');

// Installation and startup
chrome.runtime.onInstalled.addListener((details: chrome.runtime.InstalledDetails) => {
  console.log('Extension installed:', details);

  if (details.reason === 'install') {
    // Set default settings
    const defaultSettings: ExtensionSettings = {
      enableNotifications: true,
      autoMode: false,
      version: '1.0.0'
    };

    chrome.storage.sync.set(defaultSettings);

    // Create context menu
    createContextMenu();

    console.log('Extension installed successfully');
  } else if (details.reason === 'update') {
    console.log('Extension updated to version:', chrome.runtime.getManifest().version);
  }
});

chrome.runtime.onStartup.addListener(() => {
  console.log('Extension startup');
  createContextMenu();
});

// Message handling
chrome.runtime.onMessage.addListener(
  (
    message: ChromeMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ) => {
    console.log('Background received message:', message, 'from:', sender);

    switch (message.action) {
      case 'pageAnalyzed':
        handlePageAnalyzed(message.data, sender);
        break;

      case 'featureToggled':
        handleFeatureToggled(message.enabled, message.url, sender);
        break;

      case 'getExtensionInfo':
        sendResponse({
          version: chrome.runtime.getManifest().version,
          name: chrome.runtime.getManifest().name
        });
        break;

      default:
        console.log('Unknown message action:', message.action);
    }

    return true; // Keep message channel open
  }
);

// Tab management
chrome.tabs.onUpdated.addListener((tabId: number, changeInfo: any, tab: chrome.tabs.Tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    console.log('Tab updated:', tab.url);

    // Update badge for active tabs
    updateBadge(tabId);
  }
});

chrome.tabs.onActivated.addListener((activeInfo: any) => {
  updateBadge(activeInfo.tabId);
});

// Context menu
function createContextMenu(): void {
  // Remove existing menu items
  chrome.contextMenus.removeAll(() => {
    // Create new menu items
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

    chrome.contextMenus.create({
      id: 'separator1' as ContextMenuId,
      type: 'separator',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'openOptions' as ContextMenuId,
      title: 'Extension settings',
      contexts: ['page']
    });
  });
}

chrome.contextMenus.onClicked.addListener(
  (info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab) => {
    console.log('Context menu clicked:', info.menuItemId);

    if (!tab?.id) return;

    switch (info.menuItemId as ContextMenuId) {
      case 'analyzePage':
        chrome.tabs.sendMessage(tab.id, { action: 'analyzePage' });
        break;

      case 'toggleFeature':
        chrome.tabs.sendMessage(tab.id, { action: 'toggleFeature' });
        break;

      case 'openOptions':
        chrome.runtime.openOptionsPage();
        break;
    }
  }
);

// Badge management
function updateBadge(tabId: number): void {
  chrome.storage.sync.get(['autoMode'], (result: Partial<ExtensionSettings>) => {
    if (result.autoMode) {
      chrome.action.setBadgeText({
        text: 'ON',
        tabId: tabId
      });
      chrome.action.setBadgeBackgroundColor({
        color: '#007acc',
        tabId: tabId
      });
    } else {
      chrome.action.setBadgeText({
        text: '',
        tabId: tabId
      });
    }
  });
}

// Event handlers
function handlePageAnalyzed(data: PageAnalysis, sender: chrome.runtime.MessageSender): void {
  console.log('Page analyzed:', data);

  if (!sender.tab?.id) return;

  // Store analysis data
  const analysisData: AnalysisData = {
    ...data,
    tabId: sender.tab.id,
    timestamp: Date.now()
  };

  chrome.storage.local.set({
    [`analysis_${sender.tab.id}`]: analysisData
  });

  // Check if notifications are enabled
  chrome.storage.sync.get(['enableNotifications'], (result: Partial<ExtensionSettings>) => {
    if (result.enableNotifications) {
      showNotification('Page Analyzed', `Found ${data.elements} elements on ${data.title}`);
    }
  });
}

function handleFeatureToggled(
  enabled: boolean,
  url: string,
  sender: chrome.runtime.MessageSender
): void {
  console.log('Feature toggled:', enabled, 'on', url);

  if (!sender.tab?.id) return;

  // Update badge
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

  // Store feature state per tab
  const featureState: FeatureState = {
    enabled: enabled,
    url: url,
    timestamp: Date.now()
  };

  chrome.storage.local.set({
    [`feature_${sender.tab.id}`]: featureState
  });
}

// Notifications
function showNotification(title: string, message: string): void {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: title,
    message: message
  });
}

// Cleanup
chrome.tabs.onRemoved.addListener((tabId: number) => {
  // Clean up stored data for closed tabs
  chrome.storage.local.remove([`analysis_${tabId}`, `feature_${tabId}`]);
});

// Alarm handling for periodic tasks
chrome.alarms.onAlarm.addListener((alarm: chrome.alarms.Alarm) => {
  if (alarm.name === 'cleanup') {
    performCleanup();
  }
});

// Set up periodic cleanup
chrome.alarms.create('cleanup', { periodInMinutes: 60 });

function performCleanup(): void {
  console.log('Performing background cleanup');

  // Clean up old analysis data (older than 24 hours)
  chrome.storage.local.get(null, (items: { [key: string]: any }) => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000; // 24 hours
    const keysToRemove: string[] = [];

    for (const [key, value] of Object.entries(items)) {
      if (key.startsWith('analysis_') || key.startsWith('feature_')) {
        if (value.timestamp && value.timestamp < cutoff) {
          keysToRemove.push(key);
        }
      }
    }

    if (keysToRemove.length > 0) {
      chrome.storage.local.remove(keysToRemove);
      console.log('Cleaned up', keysToRemove.length, 'old entries');
    }
  });
}
