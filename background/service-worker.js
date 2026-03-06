// background/service-worker.js
// Phase 3: Background RSS polling + desktop notifications.
//
// Phase 3 will implement:
//   1. chrome.alarms — 15-min poll interval
//   2. Fetch UpWork RSS feeds from saved URLs
//   3. Parse XML, extract job data, score with Scorer
//   4. Fire desktop notification when score ≥ alertThreshold
//   5. Notification click → open job URL

console.log('[UpWork AI] Service worker loaded. Phase 3 features pending.');

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'rss-poll') {
    // TODO Phase 3: poll RSS feeds
    console.log('[UpWork AI] rss-poll alarm fired — Phase 3 not yet implemented.');
  }
});
