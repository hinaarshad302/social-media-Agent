import type {
  AutomationWorkflow,
  BrandVoiceProfile,
  CalendarEntry,
} from "../types";

export const DEFAULT_BRAND_VOICE: BrandVoiceProfile = {
  brandName: "",
  industry: "",
  audience: "",
  goals: "Build brand trust, publish consistently across priority channels, and turn organic content into qualified inquiries.",
  tone: "Warm, clear, credible, practical, and free of exaggerated hype.",
  avoid: "Do not invent statistics, medical claims, fake testimonials, or claim unverified discounts.",
  defaultLanguage: "English",
  preferredPlatforms: ["Instagram", "LinkedIn"],
  freeFirstRouting: true,
  strictApprovalMode: true,
  enableSearchGrounding: true,
};

export const INITIAL_WORKFLOWS: AutomationWorkflow[] = [
  {
    id: "wf-campaign-approval",
    name: "Approved Campaign Production Pipeline",
    description:
      "End-to-end orchestration from strategy brief to content production, QA check, human approval pause, and draft calendar preparation.",
    trigger: "When a new campaign brief is submitted",
    condition: "If target platforms include 1 or more supported channels",
    schedule: "On demand (Manual trigger)",
    enabled: true,
    webhookStatus: "Dry-Run Only",
    steps: [
      {
        id: "st-1",
        title: "Strategy & Research Plan",
        kind: "agent",
        agentId: "strategist",
        detail: "Social Media Strategist prepares audience positioning, content pillars, and KPI framework.",
      },
      {
        id: "st-2",
        title: "Platform-Specific Content Drafts",
        kind: "agent",
        agentId: "content-writer",
        detail: "Content Team produces native posts, captions, hashtags, and visual briefs per channel.",
      },
      {
        id: "st-3",
        title: "Quality & Compliance Review",
        kind: "agent",
        agentId: "qa-agent",
        detail: "QA Agent and Compliance & Safety Agent inspect claims, tone, formatting, and policy risk.",
      },
      {
        id: "st-4",
        title: "Human Approval Gate",
        kind: "approval",
        detail: "Execution pauses strictly in Waiting for Approval until an authorized reviewer approves or requests edits.",
      },
      {
        id: "st-5",
        title: "Prepare Approved Publishing Schedule",
        kind: "agent",
        agentId: "publishing-planner",
        detail: "Organizes approved drafts into the internal Publishing Calendar (no external posting without OAuth).",
      },
      {
        id: "st-6",
        title: "External Publish Action (Blocked)",
        kind: "action",
        detail: "Requires verified platform OAuth integration and explicit human approval per post.",
      },
    ],
    history: [],
  },
  {
    id: "wf-repurpose-weekly",
    name: "Long-Form Video Repurposing Flow",
    description:
      "Turns one YouTube script into short-form vertical scripts, a LinkedIn post, and an X thread for human review.",
    trigger: "When a YouTube script or article is pasted",
    condition: "Source text length >= 100 words",
    schedule: "Weekly (Suggested: Tuesdays)",
    enabled: true,
    webhookStatus: "Dry-Run Only",
    steps: [
      {
        id: "rp-1",
        title: "Extract Core Teaching Beats",
        kind: "agent",
        agentId: "content-repurposing",
        detail: "Deconstructs hook, core insights, proof points, and CTA without inventing facts.",
      },
      {
        id: "rp-2",
        title: "Draft Reel, LinkedIn & X Assets",
        kind: "agent",
        agentId: "video-script",
        detail: "Produces platform-native pacing and character-appropriate copy.",
      },
      {
        id: "rp-3",
        title: "Brand Tone & SEO Pass",
        kind: "agent",
        agentId: "seo-agent",
        detail: "Checks keywords, titles, alt text, and readable hashtags.",
      },
      {
        id: "rp-4",
        title: "Human Review Before Scheduling",
        kind: "approval",
        detail: "Routes final drafts to the Approvals queue before adding to calendar.",
      },
    ],
    history: [],
  },
  {
    id: "wf-community-triage",
    name: "Community Reply Draft Assistant",
    description:
      "Drafts empathetic replies to inbound comments or questions and escalates sensitive issues to a human manager.",
    trigger: "When inbound comments are pasted for triage",
    condition: "Message sentiment is question, praise, or complaint",
    schedule: "Daily check-in (Manual batch)",
    enabled: false,
    webhookStatus: "Not Configured",
    steps: [
      {
        id: "cm-1",
        title: "Draft On-Brand Reply Options",
        kind: "agent",
        agentId: "community-manager",
        detail: "Creates concise, helpful reply drafts matching Brand Voice rules.",
      },
      {
        id: "cm-2",
        title: "Compliance & Sensitivity Check",
        kind: "agent",
        agentId: "compliance-safety",
        detail: "Flags privacy requests, legal/medical inquiries, or refund escalations.",
      },
      {
        id: "cm-3",
        title: "Approval Required Before Sending",
        kind: "approval",
        detail: "Outbound messages are never sent automatically without human sign-off.",
      },
    ],
    history: [],
  },
];

// Clearly marked sample draft schedule entries so the calendar demonstrates populated state cleanly
// while making it unmistakable that nothing is connected or published externally.
export const SAMPLE_CALENDAR_SEED: CalendarEntry[] = [
  {
    id: "cal-seed-1",
    dayLabel: "Sample · Day 1",
    scheduledDate: "2026-12-29",
    platform: "Instagram",
    format: "Carousel (4:5)",
    hook: "3 skincare steps that protect your barrier without cluttering your shelf",
    captionPreview: "Draft template ready to replace with your brand's live campaign run.",
    status: "Draft",
    source: "Manual",
  },
  {
    id: "cal-seed-2",
    dayLabel: "Sample · Day 3",
    scheduledDate: "2026-12-31",
    platform: "LinkedIn",
    format: "Text Post",
    hook: "Why consistency beats 10-step marketing campaigns for growing teams",
    captionPreview: "Draft template awaiting team review. No social account is connected.",
    status: "Waiting for Approval",
    source: "Manual",
  },
];

export const SAMPLE_ANALYTICS_ROWS = [
  {
    platform: "Instagram",
    format: "Reels (9:16)",
    impressions: 14200,
    engagementRate: 4.8,
    saves: 410,
    provenance: "Sample Demo Data",
  },
  {
    platform: "LinkedIn",
    format: "PDF Carousel",
    impressions: 8950,
    engagementRate: 3.9,
    saves: 265,
    provenance: "Sample Demo Data",
  },
  {
    platform: "YouTube",
    format: "Shorts (9:16)",
    impressions: 19400,
    engagementRate: 3.2,
    saves: 190,
    provenance: "Sample Demo Data",
  },
  {
    platform: "X",
    format: "Thread",
    impressions: 5120,
    engagementRate: 2.1,
    saves: 88,
    provenance: "Sample Demo Data",
  },
  {
    platform: "Pinterest",
    format: "Standard Pin",
    impressions: 6780,
    engagementRate: 2.6,
    saves: 342,
    provenance: "Sample Demo Data",
  },
];
