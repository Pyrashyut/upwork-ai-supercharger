// content/content-script.js
// Injected on every upwork.com page.
// Detects search pages and job detail pages, extracts job data,
// scores each job, and injects score badges into the DOM.
// Depends on: utils/profile.js, utils/storage.js, utils/scorer.js

(function () {
  'use strict';

  // ── Selector config — update here if UpWork changes their DOM ─────────────
  const SEL = {
    jobTile:        '[data-test="job-tile"]',
    jobTitle:       '[data-test="job-title"]',
    clientInfo:     '[data-test="client-info"]',
    totalSpent:     '[data-test="total-spent"]',
    hireRate:       '[data-test="hire-rate"]',
    rating:         '[data-test="total-feedback"], [data-test="client-rating"]',
    budget:         '[data-test="budget"], [data-test="job-type-label"]',
    postedOn:       '[data-test="posted-on"]',
    description:    '[data-test="job-description-text"]',
    skillsList:     '[data-test="skills-list"]',
    skillToken:     '[data-test="token"]',
  };

  const SCORED_ATTR = 'data-uwai-scored';

  let _settings = null;

  // ── Init ──────────────────────────────────────────────────────────────────

  async function init() {
    try {
      _settings = await StorageHelper.getSettings();
    } catch (e) {
      _settings = {};
    }
    processCurrentPage();
    setupNavigationWatcher();
  }

  // ── Navigation watcher (UpWork is a React SPA) ────────────────────────────

  function setupNavigationWatcher() {
    // Intercept history.pushState for client-side navigation
    const origPush = history.pushState.bind(history);
    history.pushState = function (...args) {
      origPush(...args);
      debounce(onNavigate, 600)();
    };
    window.addEventListener('popstate', debounce(onNavigate, 600));

    // Watch for new job tiles injected via infinite scroll / React renders
    const tileObserver = new MutationObserver(debounce(() => {
      if (isSearchPage()) processNewTiles();
    }, 350));
    tileObserver.observe(document.body, { childList: true, subtree: true });
  }

  function onNavigate() {
    // Give React time to render before processing
    setTimeout(processCurrentPage, 600);
  }

  // ── Page routing ──────────────────────────────────────────────────────────

  function processCurrentPage() {
    const url = window.location.href;
    if (isSearchPage(url)) {
      processSearchPage();
    } else if (isDetailPage(url)) {
      processDetailPage();
    }
  }

  function isSearchPage(url = window.location.href) {
    return (
      url.includes('/jobs/search') ||
      url.includes('/nx/search/jobs') ||
      url.includes('/nx/jobs/search')
    );
  }

  function isDetailPage(url = window.location.href) {
    // Matches /jobs/Title~id/, /nx/jobs/Title~id/, /freelance-jobs/apply/Title~id/
    return /upwork\.com\/(nx\/)?(jobs|freelance-jobs\/apply)\/[^/]+[~_][a-zA-Z0-9]+/.test(url);
  }

  // ── Search page ───────────────────────────────────────────────────────────

  function processSearchPage() {
    document.querySelectorAll(SEL.jobTile).forEach(processJobTile);
  }

  function processNewTiles() {
    document.querySelectorAll(`${SEL.jobTile}:not([${SCORED_ATTR}])`).forEach(processJobTile);
  }

  function processJobTile(tile) {
    if (tile.hasAttribute(SCORED_ATTR)) return;
    tile.setAttribute(SCORED_ATTR, 'true');

    const jobData = extractFromTile(tile);
    const result  = Scorer.score(jobData, _settings);
    injectTileBadge(tile, result.total);
  }

  // ── Detail page ───────────────────────────────────────────────────────────

  function processDetailPage() {
    // Remove stale badge from previous navigation
    document.querySelector('.uwai-detail-banner')?.remove();

    const jobData = extractFromDetail();
    if (!jobData.title && !jobData.description) {
      // Content not ready yet — wait for DOM settle
      setTimeout(processDetailPage, 800);
      return;
    }
    const result = Scorer.score(jobData, _settings);
    injectDetailBanner(result);
  }

  // ── DOM extraction — search tile ─────────────────────────────────────────

  function extractFromTile(tile) {
    const data = emptyJobData();

    data.title       = textFrom(tile, [SEL.jobTitle, 'h2 a', 'h2', 'h3 a']);
    data.description = textFrom(tile, [SEL.description, '[class*="description"]']);
    data.skills      = extractSkills(tile);

    const budgetText  = textFrom(tile, [SEL.budget, '[class*="budget"]', '[class*="rate"]']);
    const postedText  = textFrom(tile, [SEL.postedOn, '[class*="posted"]', 'small']);
    const spentText   = textFrom(tile, [SEL.totalSpent, '[class*="spent"]']);
    const hireText    = textFrom(tile, [SEL.hireRate,   '[class*="hire-rate"]']);
    const ratingText  = textFrom(tile, [SEL.rating,     '[class*="rating"]', '[class*="feedback"]']);

    parseBudget(budgetText, data);
    data.postedMinutesAgo   = parsePostedTime(postedText);
    data.clientTotalSpent   = parseMoneyValue(spentText);
    data.clientHireRate     = parsePct(hireText);
    data.clientRating       = parseRating(ratingText);

    return data;
  }

  // ── DOM extraction — detail page ──────────────────────────────────────────

  function extractFromDetail() {
    const data = emptyJobData();

    data.title       = textFrom(document, ['h1', SEL.jobTitle, '[data-test="job-title"]']);
    data.description = textFrom(document, [SEL.description, '[data-test="description"]', '[class*="description"]']);
    data.skills      = extractSkills(document);

    const budgetText  = textFrom(document, [SEL.budget, '[data-test="job-type"]', '[class*="budget"]']);
    const postedText  = textFrom(document, [SEL.postedOn, '[class*="posted"]']);
    const spentText   = textFrom(document, [SEL.totalSpent, '[class*="spent"]']);
    const hireText    = textFrom(document, [SEL.hireRate,   '[class*="hire-rate"]']);
    const ratingText  = textFrom(document, [SEL.rating,     '[class*="rating"]', '[class*="feedback"]']);

    parseBudget(budgetText, data);
    data.postedMinutesAgo   = parsePostedTime(postedText);
    data.clientTotalSpent   = parseMoneyValue(spentText);
    data.clientHireRate     = parsePct(hireText);
    data.clientRating       = parseRating(ratingText);

    return data;
  }

  // ── Helpers: extraction ───────────────────────────────────────────────────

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
    for (const sel of selectors) {
      try {
        const el = root.querySelector(sel);
        if (el) {
          const t = el.textContent.trim();
          if (t) return t;
        }
      } catch (_) {}
    }
    return '';
  }

  function extractSkills(root) {
    const list = root.querySelector(SEL.skillsList);
    if (!list) return [];
    return Array.from(list.querySelectorAll(SEL.skillToken)).map(t => t.textContent.trim());
  }

  function parseBudget(text, data) {
    if (!text) return;
    const lower = text.toLowerCase();

    // Hourly range: "$90.00 - $120.00 / hr"
    const hrRange = text.match(/\$(\d[\d,]*(?:\.\d+)?)\s*[-–]\s*\$(\d[\d,]*(?:\.\d+)?)\s*\/?\s*hr/i);
    if (hrRange) {
      data.isHourly     = true;
      data.hourlyRateMin = parseFloat(hrRange[1].replace(/,/g, ''));
      data.hourlyRateMax = parseFloat(hrRange[2].replace(/,/g, ''));
      return;
    }

    // Single hourly rate: "$90 / hr"
    const hrSingle = text.match(/\$(\d[\d,]*(?:\.\d+)?)\s*\/?\s*hr/i);
    if (hrSingle || lower.includes('hourly')) {
      data.isHourly = true;
      if (hrSingle) {
        data.hourlyRateMin = data.hourlyRateMax = parseFloat(hrSingle[1].replace(/,/g, ''));
      }
      return;
    }

    // Fixed price: "$2,500" or "Fixed: $2,500"
    const fixed = text.match(/\$(\d[\d,]*(?:\.\d+)?)/);
    if (fixed || lower.includes('fixed')) {
      data.isFixed = true;
      if (fixed) data.fixedPrice = parseFloat(fixed[1].replace(/,/g, ''));
    }
  }

  function parseMoneyValue(text) {
    if (!text) return null;
    const k = text.match(/\$?(\d+(?:\.\d+)?)\s*[Kk]/);
    if (k) return parseFloat(k[1]) * 1000;
    const m = text.match(/\$?([\d,]+(?:\.\d+)?)/);
    if (m) return parseFloat(m[1].replace(/,/g, ''));
    return null;
  }

  function parsePct(text) {
    if (!text) return null;
    const m = text.match(/(\d+(?:\.\d+)?)\s*%/);
    return m ? parseFloat(m[1]) : null;
  }

  function parseRating(text) {
    if (!text) return null;
    const m = text.match(/(\d(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }

  function parsePostedTime(text) {
    if (!text) return null;
    const t = text.toLowerCase();
    const num = (pattern) => { const m = t.match(pattern); return m ? parseInt(m[1]) : null; };

    if (t.includes('minute') || t.includes(' min')) return (num(/(\d+)\s*min/) || 30);
    if (t.includes('hour'))  return (num(/(\d+)\s*hour/) || 1) * 60;
    if (t.includes('yesterday')) return 1440;
    if (t.includes('day'))   return (num(/(\d+)\s*day/)  || 1) * 1440;
    if (t.includes('week'))  return (num(/(\d+)\s*week/) || 1) * 10080;
    if (t.includes('month')) return (num(/(\d+)\s*month/)|| 1) * 43200;
    return null;
  }

  // ── Badge injection — search tile ────────────────────────────────────────

  function injectTileBadge(tile, score) {
    const { category, label } = Scorer.getBadgeInfo(score);
    const badge = document.createElement('span');
    badge.className   = `uwai-badge uwai-badge--${category}`;
    badge.textContent = label;
    badge.title       = `UpWork AI Score: ${score}/100`;

    // Try to append next to the job title; fall back to prepending into tile
    const titleEl = tile.querySelector(SEL.jobTitle) || tile.querySelector('h2, h3');
    if (titleEl) {
      titleEl.style.display = 'flex';
      titleEl.style.alignItems = 'center';
      titleEl.style.flexWrap = 'wrap';
      titleEl.style.gap = '6px';
      titleEl.appendChild(badge);
    } else {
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

    // Insert after the page's H1
    const h1 = document.querySelector('h1');
    if (h1 && h1.parentNode) {
      h1.parentNode.insertBefore(banner, h1.nextSibling);
    } else {
      document.body.insertBefore(banner, document.body.firstChild);
    }
  }

  // ── Utility ───────────────────────────────────────────────────────────────

  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // ── Boot ──────────────────────────────────────────────────────────────────
  init().catch(console.error);

})();
