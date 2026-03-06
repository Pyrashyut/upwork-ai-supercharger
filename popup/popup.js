// popup/popup.js
// Settings UI — load from Chrome Storage, save on button click.

document.addEventListener('DOMContentLoaded', async () => {
  await load();
  document.getElementById('addRssFeed').addEventListener('click', () => addFeedRow(''));
  document.getElementById('saveBtn').addEventListener('click', save);
});

async function load() {
  const s = await StorageHelper.getSettings();

  document.getElementById('apiKey').value        = s.apiKey || '';
  document.getElementById('minHourlyRate').value  = s.minHourlyRate;
  document.getElementById('minFixedPrice').value  = s.minFixedPrice;
  document.getElementById('alertThreshold').value = s.alertThreshold;
  document.getElementById('proposalTone').value   = s.proposalTone || 'senior';
  document.getElementById('customKeywords').value = (s.customKeywords || []).join(', ');

  const list = document.getElementById('rssFeedList');
  list.innerHTML = '';
  const feeds = s.rssFeeds || [];
  if (feeds.length === 0) addFeedRow('');
  else feeds.forEach(url => addFeedRow(url));
}

function addFeedRow(url) {
  const list  = document.getElementById('rssFeedList');
  if (list.children.length >= 5) {
    status('Maximum 5 RSS URLs', 'err');
    return;
  }
  const row = document.createElement('div');
  row.className = 'rss-row';
  row.innerHTML = `
    <input type="url" placeholder="https://www.upwork.com/ab/feed/jobs/rss?q=…"
           value="${esc(url)}">
    <button class="btn-rm" title="Remove">×</button>
  `;
  row.querySelector('.btn-rm').addEventListener('click', () => row.remove());
  list.appendChild(row);
}

async function save() {
  const settings = {
    apiKey:         document.getElementById('apiKey').value.trim(),
    minHourlyRate:  parseInt(document.getElementById('minHourlyRate').value)  || 90,
    minFixedPrice:  parseInt(document.getElementById('minFixedPrice').value)  || 750,
    alertThreshold: parseInt(document.getElementById('alertThreshold').value) || 75,
    proposalTone:   document.getElementById('proposalTone').value,
    customKeywords: document.getElementById('customKeywords').value
                      .split(',').map(k => k.trim()).filter(Boolean),
    rssFeeds: Array.from(
      document.querySelectorAll('#rssFeedList input[type="url"]')
    ).map(i => i.value.trim()).filter(Boolean)
  };

  try {
    await StorageHelper.saveSettings(settings);
    status('✓ Saved', 'ok');
    setTimeout(() => status('', ''), 2500);
  } catch (e) {
    status('Error saving', 'err');
    console.error(e);
  }
}

function status(msg, cls) {
  const el = document.getElementById('saveStatus');
  el.textContent  = msg;
  el.className    = `save-status ${cls}`;
}

function esc(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
