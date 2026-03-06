// content/content-script.js
// v1.1 — multi-strategy tile detection; resilient to UpWork DOM changes.
// Depends on: utils/profile.js, utils/storage.js, utils/scorer.js

(function () {
  'use strict';

  // ── Selector config (update if UpWork changes attributes) ─────────────────
  const SEL = {
    // Tile containers — tried in order; first one that finds elements wins
    jobTileCandidates: [
      '[data-test="job-tile"]',
      '[data-test="JobTile"]',
      '[data-test="job-tile-list"] > li',
      '[data-test="job-tile-list"] > div',
      'article[data-job-uid]',
      'article',
    ],
    // Within a tile
    jobTitleLink:  'h2 a, h3 a, [data-test="job-title"] a, [class*="job-title"] a',
    jobTitleText:  'h2, h3, [data-test="job-title"], [class*="JobTitle"], [class*="job-title"]',
    description:   '[data-test="job-description-text"], [data-test="description"], [class*="Description"], [class*="description"]',
    skillsList:    '[data-test="skills-list"], [class*="skills"]',
    skillToken:    '[data-test="token"], [class*="skill"]',
    budget:        '[data-test="budget"], [data-test="job-type-label"], [class*="Budget"], [class*="budget"], [class*="JobType"]',
    postedOn:      '[data-test="posted-on"], [class*="posted"], [class*="PostedOn"]',
    totalSpent:    '[data-test="total-spent"], [class*="TotalSpent"], [class*="total-spent"]',
    hireRate:      '[data-test="hire-rate"],  [class*="HireRate"],  [class*="hire-rate"]',
    rating:        '[data-test="total-feedback"], [data-test="client-rating"], [class*="Rating"], [class*="rating"]',
  };

  // Job URL patterns on UpWork
  const JOB_HREF_RE   = /\/jobs\/[^?#/]+[~_][a-zA-Z0-9]+/;
  const APPLY_HREF_RE = /\/freelance-jobs\/apply\//;

  const SCORED_ATTR  = 'data-uwai-scored';
  let   _settings    = null;

  // ── Debounced helpers (create once so they actually debounce) ─────────────
  const _debouncedNav   = debounce(() => setTimeout(processCurrentPage, 700), 500);
  const _debouncedTiles = debounce(processNewTiles, 400);

  // ── Init ──────────────────────────────────────────────────────────────────

  async function init() {
    try { _settings = await StorageHelper.getSettings(); }
    catch (e) { _settings = {}; }

    log('UpWork AI Supercharger v1.1 active on', window.location.pathname);
    processCurrentPage();
    setupNavigationWatcher();
  }

  // ── SPA navigation watcher ────────────────────────────────────────────────

  function setupNavigationWatcher() {
    const origPush = history.pushState.bind(history);
    history.pushState = function (...args) { origPush(...args); _debouncedNav(); };
    window.addEventListener('popstate', _debouncedNav);

    const obs = new MutationObserver(() => {
      if (isSearchPage()) _debouncedTiles();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // ── Page routing ──────────────────────────────────────────────────────────

  function processCurrentPage() {
    if (isSearchPage()) processSearchPage();
    else if (isDetailPage()) processDetailPage();
  }

  function isSearchPage(url = location.href) {
    return url.includes('/jobs/search') ||
           url.includes('/nx/search/jobs') ||
           url.includes('/nx/jobs/search') ||
           url.includes('/nx/find-work');   // Best Matches, Most Recent, etc.
  }

  function isDetailPage(url = location.href) {
    return JOB_HREF_RE.test(url) || APPLY_HREF_RE.test(url);
  }

  // ── Search page ───────────────────────────────────────────────────────────

  function processSearchPage() {
    const tiles = findJobTiles();
    log(`Found ${tiles.length} job tile(s)`);
    tiles.forEach(processJobTile);
  }

  function processNewTiles() {
    findJobTiles()
      .filter(t => !t.hasAttribute(SCORED_ATTR))
      .forEach(processJobTile);
  }

  function processJobTile(tile) {
    if (tile.hasAttribute(SCORED_ATTR)) return;
    tile.setAttribute(SCORED_ATTR, 'true');
    const data   = extractFromTile(tile);
    const result = Scorer.score(data, _settings);
    injectTileBadge(tile, result.total, data);
  }

  // ── Multi-strategy tile finder ────────────────────────────────────────────

  function findJobTiles() {
    const seen = new WeakSet();
    const tiles = [];

    const add = (el) => {
      if (!el || seen.has(el)) return;
      // Must be visible and have some height
      const rect = el.getBoundingClientRect();
      if (rect.height < 40) return;
      seen.add(el);
      tiles.push(el);
    };

    // Strategy 1: known data-test / element selectors
    for (const sel of SEL.jobTileCandidates) {
      try {
        const found = document.querySelectorAll(sel);
        if (found.length > 0) {
          found.forEach(add);
          if (tiles.length > 0) {
            log(`Tiles found via selector: "${sel}"`);
            return tiles;
          }
        }
      } catch (_) {}
    }

    // Strategy 2: crawl up from every job-page link
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (!JOB_HREF_RE.test(href) && !APPLY_HREF_RE.test(href)) return;
      const card = cardContainerOf(link);
      if (card) add(card);
    });

    if (tiles.length > 0) log(`Tiles found via link crawl: ${tiles.length}`);
    return tiles;
  }

  // Walk up from a job link to find the card container
  function cardContainerOf(linkEl) {
    let el = linkEl.parentElement;
    for (let depth = 0; depth < 10 && el; depth++) {
      if (
        el.tagName === 'ARTICLE' ||
        el.tagName === 'SECTION' ||
        el.hasAttribute('data-job-uid') ||
        el.hasAttribute('data-test') ||
        // Big enough to be a card and has multiple children
        (el.getBoundingClientRect().height > 80 && el.children.length >= 2)
      ) {
        return el;
      }
      el = el.parentElement;
    }
    // Fallback: 5 levels up
    el = linkEl;
    for (let i = 0; i < 5 && el.parentElement; i++) el = el.parentElement;
    return el;
  }

  // ── Data extraction — tile ────────────────────────────────────────────────

  function extractFromTile(tile) {
    const d = emptyJobData();

    // Title — from link text or heading
    const titleLink = tile.querySelector(SEL.jobTitleLink);
    d.title = titleLink
      ? titleLink.textContent.trim()
      : textFrom(tile, [SEL.jobTitleText]);

    d.description = textFrom(tile, [SEL.description]);
    d.skills      = extractSkills(tile);

    parseBudget(    textFrom(tile, [SEL.budget]),    d);
    parseBudget(    fullText(tile),                  d); // fallback: scan all text
    d.postedMinutesAgo = parsePostedTime(textFrom(tile, [SEL.postedOn]) || fullText(tile));
    d.clientTotalSpent = parseMoneyValue(textFrom(tile, [SEL.totalSpent]));
    d.clientHireRate   = parsePct(textFrom(tile,        [SEL.hireRate]));
    d.clientRating     = parseRating(textFrom(tile,     [SEL.rating]));

    // If we still don't have budget from dedicated element, scan the full tile text
    if (!d.isHourly && !d.isFixed) {
      const allText = fullText(tile);
      parseBudget(allText, d);
    }

    return d;
  }

  // ── Data extraction — detail page ─────────────────────────────────────────

  function extractFromDetail() {
    const d = emptyJobData();
    d.title       = textFrom(document, ['h1', SEL.jobTitleText]);
    d.description = textFrom(document, [SEL.description, '[class*="Description"]']);
    d.skills      = extractSkills(document);

    parseBudget(textFrom(document, [SEL.budget]), d);
    d.postedMinutesAgo = parsePostedTime(textFrom(document, [SEL.postedOn]));
    d.clientTotalSpent = parseMoneyValue(textFrom(document, [SEL.totalSpent]));
    d.clientHireRate   = parsePct(textFrom(document,        [SEL.hireRate]));
    d.clientRating     = parseRating(textFrom(document,     [SEL.rating]));
    return d;
  }

  // ── Detail page ───────────────────────────────────────────────────────────

  function processDetailPage() {
    document.querySelector('.uwai-detail-banner')?.remove();
    const d = extractFromDetail();
    if (!d.title && !d.description) {
      setTimeout(processDetailPage, 900);
      return;
    }
    injectDetailBanner(Scorer.score(d, _settings));
  }

  // ── Extraction helpers ────────────────────────────────────────────────────

  function emptyJobData() {
    return {
      title: '', description: '', skills: [],
      clientTotalSpent: null, clientHireRate: null, clientRating: null,
      isHourly: false, isFixed: false,
      hourlyRateMin: null, hourlyRateMax: null, fixedPrice: null,
      postedMinutesAgo: null
    };
  }

  function textFrom(root, selectors) {
    for (const grp of selectors) {
      for (const sel of grp.split(',').map(s => s.trim())) {
        try {
          const el = root.querySelector ? root.querySelector(sel) : null;
          if (el) {
            const t = el.textContent.trim();
            if (t) return t;
          }
        } catch (_) {}
      }
    }
    return '';
  }

  function fullText(el) {
    return el.textContent || '';
  }

  function extractSkills(root) {
    const list = root.querySelector ? root.querySelector(SEL.skillsList) : null;
    if (!list) return [];
    return Array.from(list.querySelectorAll(SEL.skillToken)).map(t => t.textContent.trim()).filter(Boolean);
  }

  function parseBudget(text, d) {
    if (!text || (d.isHourly || d.isFixed)) return; // already parsed
    const lower = text.toLowerCase();

    // Hourly range: "$5.00 – $7.00 / hr" or "$90 - $120/hr"
    const hrRange = text.match(/\$(\d[\d,]*(?:\.\d+)?)\s*[-–]\s*\$(\d[\d,]*(?:\.\d+)?)\s*\/?\s*hr/i);
    if (hrRange) {
      d.isHourly = true;
      d.hourlyRateMin = parseFloat(hrRange[1].replace(/,/g, ''));
      d.hourlyRateMax = parseFloat(hrRange[2].replace(/,/g, ''));
      return;
    }

    // Single hourly: "$90/hr" or "Hourly: $90"
    const hrSingle = text.match(/\$(\d[\d,]*(?:\.\d+)?)\s*\/\s*hr/i)
                  || (lower.includes('hourly') && text.match(/\$(\d[\d,]*(?:\.\d+)?)/));
    if (hrSingle) {
      d.isHourly = true;
      d.hourlyRateMin = d.hourlyRateMax = parseFloat(hrSingle[1].replace(/,/g, ''));
      return;
    }
    if (lower.includes('hourly')) { d.isHourly = true; return; }

    // Fixed price
    const fixed = text.match(/\$(\d[\d,]*(?:\.\d+)?)/);
    if (fixed || lower.includes('fixed')) {
      d.isFixed = true;
      if (fixed) d.fixedPrice = parseFloat(fixed[1].replace(/,/g, ''));
    }
  }

  function parseMoneyValue(text) {
    if (!text) return null;
    const k = text.match(/\$?(\d+(?:\.\d+)?)\s*[Kk]\+?/);
    if (k) return parseFloat(k[1]) * 1000;
    const m = text.match(/\$?([\d,]+(?:\.\d+)?)/);
    return m ? parseFloat(m[1].replace(/,/g, '')) : null;
  }

  function parsePct(text) {
    if (!text) return null;
    const m = text.match(/(\d+(?:\.\d+)?)\s*%/);
    return m ? parseFloat(m[1]) : null;
  }

  function parseRating(text) {
    if (!text) return null;
    const m = text.match(/\b([1-5](?:\.\d)?)\b/);
    return m ? parseFloat(m[1]) : null;
  }

  function parsePostedTime(text) {
    if (!text) return null;
    const t = text.toLowerCase();
    const n = (re) => { const m = t.match(re); return m ? parseInt(m[1]) : null; };
    // "Posted X minutes/hours/days ago"
    if (t.includes('minute') || t.includes(' min')) return n(/(\d+)\s*min/) || 30;
    if (t.includes('hour'))     return (n(/(\d+)\s*hour/) || 1) * 60;
    if (t.includes('yesterday'))return 1440;
    if (t.includes('day'))      return (n(/(\d+)\s*day/)  || 1) * 1440;
    if (t.includes('week'))     return (n(/(\d+)\s*week/) || 1) * 10080;
    if (t.includes('month'))    return (n(/(\d+)\s*month/)|| 1) * 43200;
    return null;
  }

  // ── Badge injection — tile ────────────────────────────────────────────────

  function injectTileBadge(tile, score) {
    const { category, label } = Scorer.getBadgeInfo(score);
    const badge = document.createElement('span');
    badge.className   = `uwai-badge uwai-badge--${category}`;
    badge.textContent = label;
    badge.title       = `UpWork AI Score: ${score}/100`;

    // Find the job title heading inside the tile
    const heading = tile.querySelector('h2, h3, [data-test="job-title"]');
    if (heading) {
      // Inject inline, right after the heading text / link
      heading.style.cssText += 'display:flex;align-items:center;flex-wrap:wrap;gap:6px;';
      heading.appendChild(badge);
    } else {
      // Fallback: top of the card
      tile.insertBefore(badge, tile.firstChild);
    }
  }

  // ── Banner injection — detail page ────────────────────────────────────────

  function injectDetailBanner(result) {
    const { total: score, dimensions } = result;
    const { category, label } = Scorer.getBadgeInfo(score);

    const banner = document.createElement('div');
    banner.className = `uwai-detail-banner uwai-detail-banner--${category}`;
    banner.innerHTML = `
      <div class="uwai-banner-main">
        <span class="uwai-banner-score">${score}</span>
        <span class="uwai-banner-label">${label.replace(score + ' ', '')}</span>
        <div class="uwai-banner-dims">
          <span title="Client Quality (25%)">👤 ${dimensions.clientQuality}</span>
          <span title="Budget Alignment (20%)">💰 ${dimensions.budgetAlignment}</span>
          <span title="Job Specificity (20%)">📋 ${dimensions.jobSpecificity}</span>
          <span title="Strategic Fit (20%)">🎯 ${dimensions.strategicFit}</span>
          <span title="Time Advantage (15%)">⏱ ${dimensions.timeAdvantage}</span>
        </div>
        <button class="uwai-draft-btn" id="uwai-draft-btn">Draft Proposal ✦ <em>Phase 2</em></button>
      </div>
    `;
    banner.querySelector('#uwai-draft-btn').addEventListener('click', () => {
      alert('Proposal drafting arrives in Phase 2. Stay tuned! 🚀');
    });

    const h1 = document.querySelector('h1');
    if (h1?.parentNode) h1.parentNode.insertBefore(banner, h1.nextSibling);
    else document.body.insertBefore(banner, document.body.firstChild);
  }

  // ── Utils ─────────────────────────────────────────────────────────────────

  function debounce(fn, delay) {
    let t;
    return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), delay); };
  }

  function log(...args) {
    console.log('[UpWork AI]', ...args);
  }

  // ── Boot ──────────────────────────────────────────────────────────────────
  init().catch(e => console.error('[UpWork AI] init error:', e));

})();
