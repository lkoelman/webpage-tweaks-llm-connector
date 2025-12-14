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
      updateStatus('Error: Could not analyze page', 'error');
    }
  }

  async function toggleFeature(): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.id) {
        updateStatus('Error: No active tab found', 'error');
        return;
      }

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
      updateStatus('Error: Could not toggle feature', 'error');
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
