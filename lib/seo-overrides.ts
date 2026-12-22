// Search-facing title and snippet overrides for guides. The on-page headline and the
// article structured data keep the post's own title; only the <title> and snippet
// change. Titles are candidates, most specific first (see resolveTitle in lib/seo.ts).
// Volumes are US average monthly searches from Keyword Planner, 2026-12-11.
export interface PostSeo {
  titles?: string[];
  description?: string;
}

export const POST_SEO: Record<string, PostSeo> = {
  // "ai risk management software" 90 a month: lead with the phrase people type.
  "ai-risk-management-software-compared": {
    titles: ["AI Risk Management Software: 5 Tools Compared", "AI Risk Management Tools Compared"],
    description:
      "AI risk management software compared: Credo AI, OneTrust, Holistic AI, Vanta and a lightweight in-house option, for teams without a GRC budget.",
  },
  // "is copilot safe" 260 a month, "copilot data privacy" 50.
  "copilot-data-privacy-guide": {
    titles: ["Is Microsoft Copilot Safe? Data Privacy by Tier", "Microsoft Copilot Data Privacy by Tier"],
    description:
      "Is Microsoft Copilot safe for company data? What M365 Copilot does with prompts and files on each tier, and what to put in your AI policy.",
  },
  // Was 64 characters and a 166-character snippet, both cut in results.
  "github-copilot-trust-center-guide": {
    titles: ["GitHub Copilot Trust Center: What It Proves and Doesn't", "GitHub Copilot Trust Center Explained"],
    description:
      "What the GitHub Copilot Trust Center tells a business: training on your code, prompt retention, SOC 2 and ISO 27001, and the gaps to check before approval.",
  },
  // The on-page title is 73 characters; the search title must fit the 60-character budget.
  "iso-27001-ai-tools": {
    titles: ["ISO 27001 and AI Tools: What the Certificate Covers", "ISO 27001 for AI Tools Explained"],
  },
  // "chatgpt for work" 1,600 a month (480 now, after a summer spike).
  "chatgpt-for-work": {
    titles: ["ChatGPT for Work: Safe Use and Team Rules", "ChatGPT for Work: Safe Use Rules"],
  },
  // "ai usage policy" 320 a month, "ai acceptable use policy" 260.
  "ai-usage-policy-that-works": {
    titles: ["AI Usage Policy: How to Write One Staff Follow", "How to Write an AI Usage Policy Staff Follow"],
  },
};
