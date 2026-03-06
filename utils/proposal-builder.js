// utils/proposal-builder.js
// Phase 2: Build Claude prompt and stream a proposal from the Anthropic API.
//
// Will implement:
//   1. buildPrompt(jobData, settings) → assembled system + user message
//   2. generate(jobData, settings, onToken) → streaming API call
//   3. Proposal history entry construction

const ProposalBuilder = {

  // Phase 2 — assembles the system prompt from JARED_PROFILE + job data
  buildPrompt(jobData, settings) {
    console.log('[UpWork AI] ProposalBuilder.buildPrompt — Phase 2 pending.');
    return null;
  },

  // Phase 2 — calls claude-opus-4-6 with streaming; calls onToken(chunk) per delta
  async generate(jobData, settings, onToken) {
    console.log('[UpWork AI] ProposalBuilder.generate — Phase 2 pending.');
    throw new Error('Phase 2 not yet implemented.');
  }
};
