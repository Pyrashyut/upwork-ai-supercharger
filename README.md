# UpWork AI Supercharger 🧙‍♂️

Chrome extension that **scores every UpWork job listing** with a 5-dimension algorithm, drafts senior-level proposals via Claude AI, and monitors saved searches for high-fit opportunities.

## Phase Status

| Phase | Feature | Status |
|-------|---------|--------|
| 1 | Job Scorer + Score Badges | ✅ Complete |
| 2 | Claude Proposal Drafter | 🔜 Next |
| 3 | RSS Background Monitor | 🔜 Planned |
| 4 | Polish & Store Publish | 🔜 Planned |

## Score Legend

| Score | Badge | Recommended Action |
|-------|-------|--------------------|
| 80–100 | 🟢 STRONG FIT | Apply immediately |
| 60–79  | 🟡 POSSIBLE   | Review carefully  |
| 0–59   | ⬜ SKIP       | Pass              |

## Scoring Dimensions (Phase 1)

| Dimension | Weight | Signals |
|-----------|--------|---------|
| Client Quality | 25% | Total $ spent, hire rate, avg rating |
| Budget Alignment | 20% | Rate vs. your minimum threshold |
| Job Specificity | 20% | Description length, tools mentioned, deliverables |
| Strategic Fit | 20% | Keyword match against your niche terms |
| Time Advantage | 15% | How recently the job was posted |

## Installation

1. **Generate icons** (one-time):
   ```bash
   python3 create-icons.py
   ```

2. Open Chrome → `chrome://extensions/`

3. Enable **Developer mode** (top-right toggle)

4. Click **Load unpacked** → select this folder

5. Open the extension popup → enter your Anthropic API key (used in Phase 2)

## File Structure

```
├── manifest.json
├── background/
│   └── service-worker.js     # Phase 3: RSS polling
├── content/
│   ├── content-script.js     # DOM extraction + badge injection
│   └── content-style.css
├── popup/
│   ├── popup.html / .js / .css
├── sidebar/
│   ├── sidebar.html / .js / .css  # Phase 2: Proposal Drafter
├── utils/
│   ├── profile.js            # Jared's full profile constant
│   ├── storage.js            # Chrome Storage helpers
│   ├── scorer.js             # 5-dimension scoring algorithm
│   ├── proposal-builder.js   # Phase 2: Claude API calls
│   └── rss-parser.js         # Phase 3: RSS feed parsing
└── assets/icons/
```
