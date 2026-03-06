# UpWork AI Supercharger — Build Tracker

## Phase 1: Core Scorer ✅ Complete
- [x] Manifest V3 scaffolding
- [x] Content script injected on UpWork search + detail pages
- [x] SPA navigation watcher (pushState + popstate)
- [x] DOM extraction (title, description, budget, skills, client stats, posted time)
- [x] 5-dimension scoring algorithm (pure logic, no API needed)
- [x] Score badge injected into every job tile on search page
- [x] Detail page banner with per-dimension breakdown
- [x] Settings popup (API key, thresholds, keywords, RSS URLs, tone)
- [x] Chrome Storage helpers
- [x] Jared's full profile in utils/profile.js
- [x] Placeholder PNG icons

## Phase 2: Proposal Drafter
- [ ] Sidebar panel UI (sidebar.html / css / js)
- [ ] claude-opus-4-6 streaming API call via Anthropic SDK
- [ ] Prompt template using JARED_PROFILE voice + proof points
- [ ] "Draft Proposal" button wired up on detail page banner
- [ ] Copy-to-clipboard
- [ ] Proposal history (stored in Chrome Storage, shown in sidebar)
- [ ] Connect Cost Estimator

## Phase 3: Job Monitor
- [ ] UpWork RSS feed parser (utils/rss-parser.js)
- [ ] Chrome Alarms 15-min background poll
- [ ] Desktop notification when job score ≥ alertThreshold
- [ ] Notification click → open job URL
- [ ] Deduplication via seenJobIds

## Phase 4: Polish
- [ ] Refine scoring weights from real-world data
- [ ] Export proposal history to CSV
- [ ] Dark mode popup
- [ ] Install guide / README
- [ ] Publish to Chrome Web Store (optional)
