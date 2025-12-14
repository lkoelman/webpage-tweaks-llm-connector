// Popup TypeScript
import type { ChromeMessage, MessageResponse, ExtensionSettings, StatusType } from '../types';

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

  // Load saved settings
  loadSettings();

  // Event listeners
  analyzePageBtn.addEventListener('click', analyzePage);
  toggleFeatureBtn.addEventListener('click', toggleFeature);
  enableNotifications.addEventListener('change', saveSetting);
  autoMode.addEventListener('change', saveSetting);
  settingsBtn.addEventListener('click', openSettings);
  helpBtn.addEventListener('click', openHelp);

  // Functions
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

  async function ensureContentScriptInjected(tabId: number): Promise<void> {
    try {
      // Try to ping the content script first
      await chrome.tabs.sendMessage(tabId, { action: 'ping' } as ChromeMessage);
    } catch (error) {
      console.log('Content script not responding, attempting injection...');
      // If content script doesn't respond, inject it manually
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['dist/content/content.js']
        });
        console.log('Content script injected successfully');
        // Wait a bit for the script to initialize
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (injectionError) {
        console.error('Failed to inject content script:', injectionError);
        throw new Error('Failed to inject content script. This page may not support extensions.');
      }
    }
  }

  function canInjectContentScript(url: string): boolean {
    // Check if the URL allows content script injection
    if (!url) return false;
    
    const restrictedProtocols = ['chrome://', 'chrome-extension://', 'edge://', 'moz-extension://'];
    const restrictedDomains = ['chrome.google.com'];
    
    // Check protocols
    if (restrictedProtocols.some(protocol => url.startsWith(protocol))) {
      return false;
    }
    
    // Check domains
    try {
      const urlObj = new URL(url);
      if (restrictedDomains.includes(urlObj.hostname)) {
        return false;
      }
    } catch {
      return false;
    }
    
    return true;
  }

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

  function loadSettings(): void {
    chrome.storage.sync.get(
      ['enableNotifications', 'autoMode'],
      (result: Partial<ExtensionSettings>) => {
        enableNotifications.checked = result.enableNotifications ?? false;
        autoMode.checked = result.autoMode ?? false;
      }
    );
  }

  function updateStatus(message: string, type: StatusType = 'default'): void {
    status.textContent = message;
    status.className = `status-display ${type}`;
  }

  function openSettings(): void {
    chrome.runtime.openOptionsPage();
  }

  function openHelp(): void {
    chrome.tabs.create({
      url: 'https://github.com/your-username/tweeks-oss-extension#readme'
    });
  }

  // Initialize status
  updateStatus('Ready');
});
