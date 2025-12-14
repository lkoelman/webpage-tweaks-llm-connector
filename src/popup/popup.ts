/**
 * POPUP SCRIPT - Extension UI Layer
 * 
 * This script runs in the extension popup window (popup/popup.html) and serves as the 
 * primary user interface for the extension. It handles:
 * - User interactions (button clicks, settings changes)
 * - Communication with content scripts via chrome.tabs.sendMessage API
 * - Display of status messages and feedback to users
 * - Settings management using chrome.storage API
 * 
 * EXECUTION CONTEXT: Extension popup window (isolated from web pages)
 * LIFETIME: Only active while popup is open
 * PERMISSIONS: Can access chrome extension APIs but cannot access web page DOM directly
 */

import type { ChromeMessage, MessageResponse, ExtensionSettings, StatusType } from '../types';

/**
 * Initialize popup when DOM is ready
 * Sets up event listeners and loads saved settings
 */
document.addEventListener('DOMContentLoaded', () => {
  // Get UI elements
  const analyzePageBtn = document.getElementById('analyzePageBtn') as HTMLButtonElement;
  const toggleFeatureBtn = document.getElementById('toggleFeatureBtn') as HTMLButtonElement;
  const enableNotifications = document.getElementById('enableNotifications') as HTMLInputElement;
  const autoMode = document.getElementById('autoMode') as HTMLInputElement;
  const status = document.getElementById('status') as HTMLDivElement;
  const settingsBtn = document.getElementById('settingsBtn') as HTMLButtonElement;
  const helpBtn = document.getElementById('helpBtn') as HTMLButtonElement;

  // Ensure elements exist
  if (
    !analyzePageBtn ||
    !toggleFeatureBtn ||
    !enableNotifications ||
    !autoMode ||
    !status ||
    !settingsBtn ||
    !helpBtn
  ) {
    console.error('One or more popup elements not found');
    return;
  }

  // Initialize popup UI and load settings
  loadSettings();

  // Set up event listeners for user interactions
  analyzePageBtn.addEventListener('click', analyzePage);
  toggleFeatureBtn.addEventListener('click', toggleFeature);
  enableNotifications.addEventListener('change', saveSetting);
  autoMode.addEventListener('change', saveSetting);
  settingsBtn.addEventListener('click', openSettings);
  helpBtn.addEventListener('click', openHelp);

  /**
   * Analyze the current web page by communicating with the content script
   * 
   * COMMUNICATION FLOW:
   * 1. Get active browser tab
   * 2. Ensure content script is injected and responsive
   * 3. Send 'analyzePage' message to content script
   * 4. Content script analyzes DOM and returns data
   * 5. Display results to user
   * 
   * @async
   */
  async function analyzePage(): Promise<void> {
    updateStatus('Analyzing page...', 'loading');

    try {
      // Get active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.id) {
        updateStatus('Error: No active tab found', 'error');
        return;
      }

      if (!canInjectContentScript(tab.url || '')) {
        updateStatus('Error: Cannot analyze this page (restricted by browser)', 'error');
        return;
      }

      console.log('Sending message to tab:', tab.id, 'URL:', tab.url);

      // Check if content script is available by first injecting it if needed
      await ensureContentScriptInjected(tab.id);

      // Send message to content script
      const response = (await chrome.tabs.sendMessage(tab.id, {
        action: 'analyzePage'
      } as ChromeMessage)) as MessageResponse;

      if (response && response.success && response.data) {
        updateStatus(`Analysis complete: ${response.data.elements} elements found`, 'success');
      } else {
        updateStatus('Analysis failed', 'error');
      }
    } catch (error) {
      console.error('Error analyzing page:', error);
      if (error instanceof Error && error.message.includes('Could not establish connection')) {
        updateStatus('Error: Content script not available. Try refreshing the page.', 'error');
      } else {
        updateStatus(`Error analyzing page: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
      }
    }
  }

  /**
   * Ensure content script is available on the target tab
   * 
   * This function implements a fallback mechanism for content script availability:
   * 1. First attempts to ping the existing content script
   * 2. If no response, manually injects the content script using chrome.scripting API
   * 3. Waits for script initialization before proceeding
   * 
   * IMPORTANT: Requires 'scripting' permission in manifest.json
   * 
   * @param tabId - The ID of the tab to inject content script into
   * @throws {Error} If injection fails (e.g., on restricted pages)
   */
  async function ensureContentScriptInjected(tabId: number): Promise<void> {
    try {
      // STEP 1: Ping existing content script to check availability
      await chrome.tabs.sendMessage(tabId, { action: 'ping' } as ChromeMessage);
    } catch (error) {
      console.log('Content script not responding, attempting injection...');
      
      // STEP 2: If no response, manually inject content script
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['dist/content/content.js']  // Path relative to extension root
        });
        console.log('Content script injected successfully');
        
        // STEP 3: Wait for script initialization to complete
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (injectionError) {
        console.error('Failed to inject content script:', injectionError);
        throw new Error('Failed to inject content script. This page may not support extensions.');
      }
    }
  }

  /**
   * Check if content scripts can be injected into a given URL
   * 
   * Chrome extensions have restrictions on certain pages for security:
   * - chrome:// pages (browser internal pages)
   * - chrome-extension:// pages (other extension pages)
   * - Some Google domains (chrome.google.com)
   * - Other browser-specific protected schemes
   * 
   * @param url - The URL to check for content script compatibility
   * @returns true if content scripts can be injected, false otherwise
   */
  function canInjectContentScript(url: string): boolean {
    // Validate URL exists
    if (!url) return false;
    
    // List of restricted protocols that don't allow content script injection
    const restrictedProtocols = ['chrome://', 'chrome-extension://', 'edge://', 'moz-extension://'];
    const restrictedDomains = ['chrome.google.com'];
    
    // Check if URL uses a restricted protocol
    if (restrictedProtocols.some(protocol => url.startsWith(protocol))) {
      return false;
    }
    
    // Check if domain is in restricted list
    try {
      const urlObj = new URL(url);
      if (restrictedDomains.includes(urlObj.hostname)) {
        return false;
      }
    } catch {
      // Invalid URL format
      return false;
    }
    
    return true;
  }

  /**
   * Toggle the extension's visual feature on/off for the current page
   * 
   * @async
   */
  async function toggleFeature(): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.id) {
        updateStatus('Error: No active tab found', 'error');
        return;
      }

      if (!canInjectContentScript(tab.url || '')) {
        updateStatus('Error: Cannot use feature on this page (restricted by browser)', 'error');
        return;
      }

      // Ensure content script is available
      await ensureContentScriptInjected(tab.id);

      const response = (await chrome.tabs.sendMessage(tab.id, {
        action: 'toggleFeature'
      } as ChromeMessage)) as MessageResponse;

      if (response && response.success) {
        const enabled = response.enabled ?? false;
        toggleFeatureBtn.textContent = enabled ? 'Disable Feature' : 'Enable Feature';
        updateStatus(`Feature ${enabled ? 'enabled' : 'disabled'}`, 'success');
      }
    } catch (error) {
      console.error('Error toggling feature:', error);
      if (error instanceof Error && error.message.includes('Could not establish connection')) {
        updateStatus('Error: Content script not available. Try refreshing the page.', 'error');
      } else {
        updateStatus(`Error toggling feature: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
      }
    }
  }

  /**
   * Save extension settings to Chrome's sync storage
   * Settings are synchronized across devices where user is logged into Chrome
   */
  function saveSetting(): void {
    const settings: Partial<ExtensionSettings> = {
      enableNotifications: enableNotifications.checked,
      autoMode: autoMode.checked
    };

    chrome.storage.sync.set(settings, () => {
      updateStatus('Settings saved', 'success');
      setTimeout(() => updateStatus('Ready', 'default'), 2000);
    });
  }

  /**
   * Load saved extension settings from Chrome's sync storage
   * Called on popup initialization to restore user preferences
   */
  function loadSettings(): void {
    chrome.storage.sync.get(
      ['enableNotifications', 'autoMode'],
      (result: Partial<ExtensionSettings>) => {
        enableNotifications.checked = result.enableNotifications ?? false;
        autoMode.checked = result.autoMode ?? false;
      }
    );
  }

  /**
   * Update the status display in the popup UI
   * 
   * @param message - The status message to display to the user
   * @param type - Visual style type (default, loading, success, error)
   */
  function updateStatus(message: string, type: StatusType = 'default'): void {
    status.textContent = message;
    status.className = `status-display ${type}`;
  }

  /**
   * Open the extension's options/settings page
   * Uses Chrome's built-in options page functionality
   */
  function openSettings(): void {
    chrome.runtime.openOptionsPage();
  }

  /**
   * Open the extension's help documentation in a new tab
   */
  function openHelp(): void {
    chrome.tabs.create({
      url: 'https://github.com/your-username/tweeks-oss-extension#readme'
    });
  }

  // Initialize the popup with default status
  updateStatus('Ready');
});
