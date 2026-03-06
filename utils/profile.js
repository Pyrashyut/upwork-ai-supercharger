// utils/profile.js
// Jared Burke's full profile — used for proposal generation and keyword matching.
// Loaded as a plain content script (no ES module syntax).

const JARED_PROFILE = {
  name: 'Jared Burke',
  title: 'GTM Engineer & RevOps Architect',
  tagline: 'I build the systems that turn pipeline chaos into predictable revenue.',
  location: 'United States',
  hourlyRate: 95,

  // ── Elevator pitch (used as proposal opener context) ──────────────────────
  bio: `I'm a GTM Engineer and RevOps Architect who designs and builds the
systems that turn pipeline chaos into predictable revenue. I specialize in
outbound orchestration (Clay + Apollo), CRM architecture (HubSpot / Salesforce
/ Attio), and AI-native workflows (n8n, Make, Claude, GPT-4). I've helped
B2B SaaS founders compress months of manual work into automated pipelines
that run 24/7.`,

  // ── Niche keywords (drives Strategic Fit scoring) ─────────────────────────
  nicheKeywords: [
    'GTM', 'GTM engineering', 'GTM engineer',
    'RevOps', 'revenue operations',
    'outbound', 'outbound orchestration',
    'cold email', 'email infrastructure', 'email deliverability',
    'lead scoring', 'lead routing',
    'CRM', 'CRM architecture',
    'data enrichment',
    'pipeline analytics', 'pipeline',
    'sales automation',
    'webhook', 'webhooks',
    'AI integration', 'AI agent', 'agentic AI', 'agentic workflow',
    'LLM', 'Claude', 'GPT', 'OpenAI',
    'Clay',
    'Apollo',
    'HubSpot',
    'Salesforce',
    'Attio',
    'Unify',
    'n8n',
    'Make', 'Integromat',
    'Smartlead',
    'Instantly',
    'Snowflake',
    'BigQuery',
    'Python',
    'attribution',
    'ICP', 'ideal customer profile',
    'founder-led sales',
    'B2B SaaS', 'B2B',
    'ZoomInfo', 'Clearbit',
    'Zapier',
    'Notion',
    'Slack'
  ],

  // ── Proof points (used to build proposal body) ────────────────────────────
  proofPoints: [
    {
      headline: 'Outbound Machine — 3× reply rate in 30 days',
      description: `Rebuilt a mid-market SaaS company's outbound stack on Clay + Apollo +
Smartlead. Enriched 12k ICP accounts, built 7-step conditional sequences,
and deployed AI-generated first-line personalization. Reply rate jumped from
2.1% to 6.8% in 30 days without increasing send volume.`,
      tags: ['Clay', 'Apollo', 'Smartlead', 'cold email', 'outbound', 'ICP', 'B2B SaaS']
    },
    {
      headline: 'HubSpot CRM Migration + RevOps Architecture',
      description: `Migrated a 50-person sales org from Salesforce to HubSpot in 6 weeks.
Designed lead scoring model (behavioral + firmographic), built bi-directional
Snowflake sync, and automated SDR task queues. Pipeline visibility went from
spreadsheets to real-time dashboards.`,
      tags: ['HubSpot', 'Salesforce', 'RevOps', 'lead scoring', 'Snowflake', 'CRM']
    },
    {
      headline: 'AI-Powered Lead Research Agent (n8n + Claude)',
      description: `Built an autonomous research agent that takes a CSV of target accounts,
enriches each with LinkedIn, news, and job-posting signals via n8n workflows,
then drafts a personalized outreach snippet via Claude API. Cuts 4 hours of
SDR research to 8 minutes per 100 accounts.`,
      tags: ['n8n', 'Claude', 'agentic AI', 'LLM', 'data enrichment', 'outbound', 'B2B SaaS']
    },
    {
      headline: 'Attribution & Pipeline Analytics Dashboard',
      description: `Designed multi-touch attribution model for a PLG SaaS company. Pulled
event data from Segment into BigQuery, built dbt models for first-touch /
last-touch / linear attribution, and surfaced results in a Looker Studio
dashboard. Marketing team could finally tie CAC to channel.`,
      tags: ['BigQuery', 'attribution', 'pipeline analytics', 'RevOps', 'Python']
    },
    {
      headline: 'Founder-Led Outbound System (Clay + AI)',
      description: `Built a done-with-you outbound system for a pre-seed founder. Defined ICP,
built Clay table with 8 enrichment waterfalls, wrote AI prompt templates for
personalized intros, and set up Instantly sequences. Founder booked 11 demos
in the first 3 weeks — zero SDRs.`,
      tags: ['Clay', 'Instantly', 'ICP', 'founder-led sales', 'outbound', 'cold email', 'B2B SaaS']
    }
  ],

  // ── Voice / writing style guide (used in proposal prompt) ─────────────────
  writingStyle: {
    tone: 'senior',
    voice: 'Direct, specific, outcomes-first. Never fluffy. Uses exact numbers.',
    openerStyle: 'Opens with the specific problem the client mentioned, then immediately shows relevant proof.',
    closerStyle: 'Ends with a single clear CTA — usually a 20-min scoping call.',
    avoids: [
      'I am a passionate professional',
      'I would love to help',
      'I have extensive experience',
      'I am detail-oriented',
      'looking forward to hearing from you',
      'best regards',
      'hope this finds you well',
      'I am confident'
    ]
  },

  // ── Pricing & availability ─────────────────────────────────────────────────
  pricing: {
    hourlyMin: 90,
    fixedProjectMin: 750,
    retainerMin: 2500,
    currency: 'USD'
  }
};
