// utils/scorer.js
// 5-dimension weighted job scoring algorithm — pure logic, no AI required.
// Spec: Section 3.1.1
// Loaded as a plain content script (no ES module syntax).

const Scorer = {

  /**
   * Score a job.
   * @param {object} jobData  — extracted from DOM (see content-script.js)
   * @param {object} settings — from StorageHelper.getSettings()
   * @returns {{ total: number, dimensions: object, redFlags: number }}
   */
  score(jobData, settings) {
    const s = settings || {};
    const minHourly  = s.minHourlyRate  || 90;
    const minFixed   = s.minFixedPrice  || 750;
    const keywords   = (s.customKeywords && s.customKeywords.length)
                       ? s.customKeywords
                       : JARED_PROFILE.nicheKeywords;

    // Each dimension returns 0–100
    const clientQuality   = this._clientQuality(jobData);
    const budgetAlignment = this._budgetAlignment(jobData, minHourly, minFixed);
    const jobSpecificity  = this._jobSpecificity(jobData);
    const strategicFit    = this._strategicFit(jobData, keywords);
    const timeAdvantage   = this._timeAdvantage(jobData);

    // Weighted sum → 0–100
    const weighted =
      clientQuality   * 0.25 +
      budgetAlignment * 0.20 +
      jobSpecificity  * 0.20 +
      strategicFit    * 0.20 +
      timeAdvantage   * 0.15;

    // Red flag deductions
    const redFlags = this._redFlags(jobData, minHourly, minFixed);
    const total = Math.max(0, Math.min(100, Math.round(weighted - redFlags)));

    return {
      total,
      dimensions: {
        clientQuality:   Math.round(clientQuality),
        budgetAlignment: Math.round(budgetAlignment),
        jobSpecificity:  Math.round(jobSpecificity),
        strategicFit:    Math.round(strategicFit),
        timeAdvantage:   Math.round(timeAdvantage)
      },
      redFlags
    };
  },

  // ── Dimension: Client Quality (0–100) ────────────────────────────────────
  // Signals: total $ spent, hire rate %, avg rating
  _clientQuality(d) {
    let pts = 0;

    // Total $ spent (40 pts)
    if      (d.clientTotalSpent === null) pts += 20;  // unknown → neutral
    else if (d.clientTotalSpent >= 50000) pts += 40;
    else if (d.clientTotalSpent >= 10000) pts += 30;
    else if (d.clientTotalSpent >= 1000)  pts += 18;
    else                                  pts += 4;

    // Hire rate % (30 pts)
    if      (d.clientHireRate === null) pts += 15;  // unknown → neutral
    else if (d.clientHireRate >= 80)    pts += 30;
    else if (d.clientHireRate >= 60)    pts += 22;
    else if (d.clientHireRate >= 40)    pts += 12;
    else                                pts += 0;

    // Avg rating / 5 (30 pts)
    if      (d.clientRating === null) pts += 15;  // unknown → neutral
    else if (d.clientRating >= 4.8)   pts += 30;
    else if (d.clientRating >= 4.5)   pts += 24;
    else if (d.clientRating >= 4.0)   pts += 14;
    else if (d.clientRating >= 3.5)   pts += 5;
    else                              pts += 0;

    return Math.min(100, pts);
  },

  // ── Dimension: Budget Alignment (0–100) ──────────────────────────────────
  _budgetAlignment(d, minHourly, minFixed) {
    if (d.isHourly) {
      const rate = d.hourlyRateMax || d.hourlyRateMin;
      if (rate === null) return 60;
      if (rate >= minHourly * 1.5) return 100;
      if (rate >= minHourly)       return 88;
      if (rate >= minHourly * 0.8) return 50;
      if (rate >= minHourly * 0.6) return 22;
      return 5;
    }
    if (d.isFixed) {
      const price = d.fixedPrice;
      if (price === null) return 60;
      if (price >= minFixed * 4) return 100;
      if (price >= minFixed * 2) return 92;
      if (price >= minFixed)     return 82;
      if (price >= minFixed * 0.7) return 40;
      if (price >= minFixed * 0.5) return 18;
      return 5;
    }
    return 55; // unknown type
  },

  // ── Dimension: Job Specificity (0–100) ───────────────────────────────────
  _jobSpecificity(d) {
    const desc = (d.description || '').trim();
    const words = desc ? desc.split(/\s+/).length : 0;
    let pts = 0;

    // Word count (0–50 pts)
    if      (words >= 500) pts += 50;
    else if (words >= 300) pts += 40;
    else if (words >= 200) pts += 28;
    else if (words >= 100) pts += 14;

    // Specificity signals (0–50 pts)
    if (/\d+%|\$[\d,]+|\d+\s*(users|leads|clients|accounts|seats)/i.test(desc)) pts += 14;
    if (/HubSpot|Salesforce|Clay|n8n|Make|Zapier|Apollo|Instantly|Smartlead|Python|JavaScript|API|webhook|CRM/i.test(desc)) pts += 14;
    if (/deliverable|outcome|goal|objective|scope|requirement|milestone/i.test(desc)) pts += 12;
    if (/by [A-Z][a-z]+\s+\d+|\d+\s*(days?|weeks?|months?)|ASAP|deadline/i.test(desc)) pts += 10;

    return Math.min(100, pts);
  },

  // ── Dimension: Strategic Fit (0–100) ─────────────────────────────────────
  _strategicFit(d, keywords) {
    const haystack = [
      d.title || '',
      d.description || '',
      (d.skills || []).join(' ')
    ].join(' ').toLowerCase();

    const matched = new Set();
    for (const kw of keywords) {
      if (haystack.includes(kw.toLowerCase())) {
        matched.add(kw.toLowerCase());
      }
    }

    const n = matched.size;
    if (n >= 7) return 100;
    if (n >= 5) return 88;
    if (n >= 4) return 76;
    if (n >= 3) return 62;
    if (n >= 2) return 48;
    if (n >= 1) return 30;
    return 8;
  },

  // ── Dimension: Time Advantage (0–100) ────────────────────────────────────
  _timeAdvantage(d) {
    const mins = d.postedMinutesAgo;
    if (mins === null) return 50;
    if (mins < 60)    return 100;  // < 1 hr
    if (mins < 120)   return 90;   // 1–2 hr
    if (mins < 360)   return 72;   // 2–6 hr
    if (mins < 720)   return 50;   // 6–12 hr
    if (mins < 1440)  return 30;   // 12–24 hr
    if (mins < 4320)  return 14;   // 1–3 days
    return 4;                      // 3+ days
  },

  // ── Red Flag Deductions ───────────────────────────────────────────────────
  _redFlags(d, minHourly, minFixed) {
    let deduct = 0;

    // No payment history / new client with no spend
    if (d.clientTotalSpent !== null && d.clientTotalSpent < 100) deduct += 20;

    // Budget definitively below threshold
    if (d.isHourly && d.hourlyRateMax !== null && d.hourlyRateMax < minHourly)  deduct += 30;
    if (d.isFixed  && d.fixedPrice   !== null && d.fixedPrice   < minFixed)     deduct += 30;

    // Too short a description (< 100 words)
    const words = (d.description || '').trim().split(/\s+/).length;
    if (d.description && d.description.trim().length > 0 && words < 100) deduct += 15;

    // Red-flag phrases
    const lc = (d.description || '').toLowerCase();
    const badPhrases = [
      'quick task', 'simple job', 'small budget', 'per task',
      'entry level', 'cheap', 'one-time small fix', 'budget is flexible'
    ];
    if (badPhrases.some(p => lc.includes(p))) deduct += 10;

    // 0 reviews + <$1k total (unproven client)
    if (d.clientRating === 0 && d.clientTotalSpent !== null && d.clientTotalSpent < 1000) deduct += 15;

    return deduct;
  },

  // ── Badge metadata for UI ─────────────────────────────────────────────────
  getBadgeInfo(score) {
    if (score >= 80) return { category: 'strong',   label: `${score} STRONG FIT` };
    if (score >= 60) return { category: 'possible', label: `${score} POSSIBLE`   };
    return               { category: 'skip',     label: `${score} SKIP`       };
  }
};
