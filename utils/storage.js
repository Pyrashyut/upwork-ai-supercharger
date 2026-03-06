// utils/storage.js
// Chrome Storage helpers — wraps chrome.storage.sync with sensible defaults.
// Loaded as a plain content script (no ES module syntax).

const DEFAULT_SETTINGS = {
  apiKey: '',
  minHourlyRate: 90,
  minFixedPrice: 750,
  alertThreshold: 75,
  proposalTone: 'senior',
  rssFeeds: [],
  customKeywords: [
    'GTM', 'RevOps', 'outbound', 'cold email', 'Clay', 'Apollo',
    'HubSpot', 'Salesforce', 'n8n', 'lead scoring', 'CRM',
    'data enrichment', 'agentic AI', 'LLM', 'pipeline',
    'email deliverability', 'sales automation', 'webhook',
    'revenue operations', 'email infrastructure', 'lead routing',
    'CRM architecture', 'pipeline analytics', 'AI integration',
    'Attio', 'Unify', 'Make', 'Smartlead', 'Instantly',
    'Snowflake', 'BigQuery', 'Python', 'attribution',
    'ICP', 'founder-led sales', 'B2B SaaS'
  ],
  seenJobIds: [],
  proposalHistory: []
};

const StorageHelper = {
  // Returns all settings merged with defaults
  async getSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(DEFAULT_SETTINGS, (result) => {
        resolve(result);
      });
    });
  },

  // Saves partial or full settings object
  async saveSettings(settings) {
    return new Promise((resolve, reject) => {
      chrome.storage.sync.set(settings, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve();
        }
      });
    });
  },

  async getSeenJobIds() {
    return new Promise((resolve) => {
      chrome.storage.sync.get({ seenJobIds: [] }, (r) => resolve(r.seenJobIds));
    });
  },

  async addSeenJobId(jobId) {
    const ids = await this.getSeenJobIds();
    if (!ids.includes(jobId)) {
      const trimmed = [...ids, jobId].slice(-500); // cap at 500
      await this.saveSettings({ seenJobIds: trimmed });
    }
  },

  async getProposalHistory() {
    return new Promise((resolve) => {
      chrome.storage.sync.get({ proposalHistory: [] }, (r) => resolve(r.proposalHistory));
    });
  },

  async addToProposalHistory(entry) {
    const history = await this.getProposalHistory();
    const trimmed = [entry, ...history].slice(0, 10); // keep 10 most recent
    await this.saveSettings({ proposalHistory: trimmed });
  }
};
