export type TeamId =
  | "strategy-research"
  | "content-creation"
  | "marketing-operations"
  | "quality-safety";

export type TaskStatus =
  | "Planned"
  | "In Progress"
  | "Waiting for Approval"
  | "Completed"
  | "Failed";

export type PlatformId =
  | "Instagram"
  | "Facebook"
  | "YouTube"
  | "LinkedIn"
  | "TikTok"
  | "X"
  | "Pinterest"
  | "Threads"
  | "Snapchat";

export type OutputLanguage = "English" | "Urdu" | "Roman Urdu" | "Bilingual (EN + UR)";

export type WorkspaceView =
  | "command-center"
  | "approvals"
  | "calendar"
  | "agents"
  | "workflows"
  | "analytics"
  | "brand-voice"
  | "integrations";

export interface AgentConfig {
  id: string;
  order: number;
  name: string;
  team: TeamId;
  teamLabel: string;
  description: string;
  systemPrompt: string;
  preferredModel: "gemini-helium" | "gemini-3.5-flash-lite";
  enabled: boolean;
  supportsSearchGrounding: boolean;
  requiresApprovalByDefault: boolean;
  tools: string[];
  permissions: string[];
}

export interface BrandVoiceProfile {
  brandName: string;
  industry: string;
  audience: string;
  goals: string;
  tone: string;
  avoid: string;
  defaultLanguage: OutputLanguage;
  preferredPlatforms: PlatformId[];
  freeFirstRouting: boolean;
  strictApprovalMode: boolean;
  enableSearchGrounding: boolean;
}

export interface CitationSource {
  url: string;
  title?: string;
}

export interface AgentTask {
  taskKey: string;
  agentId: string;
  title: string;
  phase: number;
  executionMode: "parallel" | "sequential";
  dependsOn: string[];
  instruction: string;
  expectedOutput: string;
  modelTier: "gemini-helium" | "gemini-3.5-flash-lite";
  useSearchGrounding: boolean;
  requiresApproval: boolean;
  approvalReason: string;
  status: TaskStatus;
  output?: string;
  sources?: CitationSource[];
  error?: string;
  retries: number;
  modelUsed?: string;
  fallbackUsed?: boolean;
  groundedWithSearch?: boolean;
  durationMs?: number;
}

export interface ApprovalItem {
  id: string;
  runId: string;
  runTitle: string;
  title: string;
  actionType: string;
  platform: string;
  riskLevel: "Low" | "Medium" | "High";
  summary: string;
  draftPreview: string;
  status: "Pending" | "Approved" | "Rejected" | "Revision Requested";
  decisionNote?: string;
  createdAt: string;
  decidedAt?: string;
}

export interface CalendarEntry {
  id: string;
  runId?: string;
  dayLabel: string;
  scheduledDate: string;
  platform: PlatformId;
  format: string;
  hook: string;
  captionPreview: string;
  status: "Draft" | "Waiting for Approval" | "Approved (Not Published)";
  source: "AI Run" | "Manual";
}

export interface RunSynthesis {
  executiveSummary: string;
  unifiedDeliverableMarkdown: string;
  approvalItems: Array<{
    title: string;
    actionType: string;
    platform: string;
    riskLevel: "Low" | "Medium" | "High";
    summary: string;
    draftPreview: string;
  }>;
  calendarDraft: Array<{
    dayLabel: string;
    platform: string;
    format: string;
    hook: string;
    captionPreview: string;
  }>;
  missingIntegrations: string[];
  nextSteps: string[];
}

export interface FollowUpMessage {
  id: string;
  role: "user" | "manager";
  text: string;
  modelUsed?: string;
  createdAt: string;
}

export interface ExecutionRun {
  id: string;
  createdAt: string;
  updatedAt: string;
  userRequest: string;
  planTitle: string;
  objectiveSummary: string;
  detectedPlatforms: string[];
  assumptions: string[];
  missingInfoQuestions: string[];
  requiresExternalApproval: boolean;
  approvalSummary: string;
  language: OutputLanguage;
  status: TaskStatus;
  tasks: AgentTask[];
  synthesis?: RunSynthesis;
  followUps: FollowUpMessage[];
  testScenarioId?: string;
  error?: string;
}

export interface WorkflowStep {
  id: string;
  title: string;
  kind: "agent" | "approval" | "action" | "condition";
  agentId?: string;
  detail: string;
}

export interface WorkflowRunLog {
  id: string;
  executedAt: string;
  status: "Waiting for Approval" | "Completed" | "Failed";
  summary: string;
  modelUsed?: string;
  stepResults: Array<{
    stepTitle: string;
    outcome: string;
    detail: string;
  }>;
}

export interface AutomationWorkflow {
  id: string;
  name: string;
  description: string;
  trigger: string;
  condition: string;
  schedule: string;
  enabled: boolean;
  webhookStatus: "Not Configured" | "Dry-Run Only";
  steps: WorkflowStep[];
  history: WorkflowRunLog[];
}

export interface TestScenario {
  id: string;
  number: number;
  label: string;
  shortTitle: string;
  prompt: string;
  platforms: PlatformId[];
  focusTeams: string;
  verifies: string;
}

export interface PlatformSpec {
  id: PlatformId;
  primaryFormats: string[];
  captionGuidance: string;
  hashtagGuidance: string;
  videoSpec: string;
  oauthScopesNeeded: string[];
  connectionStatus: "Not Connected";
  apiNotes: string;
}

export interface ProviderModelSpec {
  id: string;
  provider: string;
  displayName: string;
  tier: "Free-Tier Ready" | "Paid API Key Required" | "External Provider";
  status: "Active Runtime" | "Standby / Requires Setup";
  bestFor: string;
  costNote: string;
}
