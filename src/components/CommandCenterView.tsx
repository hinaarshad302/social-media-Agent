import { useState } from "react";
import {
  Play,
  RotateCcw,
  Copy,
  Check,
  Download,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Send,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Trash2,
} from "lucide-react";
import type {
  AgentConfig,
  AgentTask,
  BrandVoiceProfile,
  ExecutionRun,
  OutputLanguage,
  PlatformId,
  TestScenario,
} from "../types";
import { PLATFORM_SPECS, TEST_SCENARIOS } from "../data/platforms";
import { StatusLabel } from "./StatusLabel";
import { MarkdownView } from "./MarkdownView";

interface CommandCenterViewProps {
  agents: AgentConfig[];
  brandVoice: BrandVoiceProfile;
  runs: ExecutionRun[];
  activeRunId: string | null;
  isPlanning: boolean;
  isRunning: boolean;
  globalError: string | null;
  geminiConfigured: boolean | null;
  onSelectRun: (runId: string) => void;
  onDeleteRun: (runId: string) => void;
  onLaunchRun: (params: {
    request: string;
    platforms: PlatformId[];
    language: OutputLanguage;
    testScenarioId?: string;
  }) => void;
  onRetryTask: (runId: string, taskKey: string) => void;
  onSendFollowUp: (runId: string, message: string) => Promise<void>;
  onOpenApprovals: () => void;
  onOpenCalendar: () => void;
  onOpenBrandVoice: () => void;
  onClearError: () => void;
}

const LANGUAGES: OutputLanguage[] = [
  "English",
  "Urdu",
  "Roman Urdu",
  "Bilingual (EN + UR)",
];

export function CommandCenterView({
  agents,
  brandVoice,
  runs,
  activeRunId,
  isPlanning,
  isRunning,
  globalError,
  geminiConfigured,
  onSelectRun,
  onDeleteRun,
  onLaunchRun,
  onRetryTask,
  onSendFollowUp,
  onOpenApprovals,
  onOpenCalendar,
  onOpenBrandVoice,
  onClearError,
}: CommandCenterViewProps) {
  const [prompt, setPrompt] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>(
    brandVoice.preferredPlatforms.length > 0
      ? brandVoice.preferredPlatforms
      : ["Instagram", "LinkedIn"]
  );
  const [language, setLanguage] = useState<OutputLanguage>(
    brandVoice.defaultLanguage
  );
  const [activeTab, setActiveTab] = useState<"execution" | "deliverable" | "refine">(
    "execution"
  );
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [followUpText, setFollowUpText] = useState("");
  const [isSendingFollowUp, setIsSendingFollowUp] = useState(false);

  const activeRun = runs.find((r) => r.id === activeRunId) ?? null;

  const togglePlatform = (p: PlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isPlanning || isRunning) return;
    setActiveTab("execution");
    onLaunchRun({
      request: prompt.trim(),
      platforms: selectedPlatforms,
      language,
    });
  };

  const handleRunScenario = (scenario: TestScenario) => {
    setPrompt(scenario.prompt);
    setSelectedPlatforms(scenario.platforms);
    setActiveTab("execution");
    onLaunchRun({
      request: scenario.prompt,
      platforms: scenario.platforms,
      language,
      testScenarioId: scenario.id,
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadRun = (run: ExecutionRun) => {
    const lines: string[] = [
      `# ${run.planTitle}`,
      ``,
      `**Objective:** ${run.objectiveSummary}`,
      `**Status:** ${run.status}`,
      `**Platforms:** ${run.detectedPlatforms.join(", ") || "Not specified"}`,
      `**Language:** ${run.language}`,
      `**Created:** ${new Date(run.createdAt).toLocaleString()}`,
      ``,
    ];
    if (run.synthesis?.executiveSummary) {
      lines.push(`## Executive Summary`, run.synthesis.executiveSummary, ``);
    }
    if (run.synthesis?.unifiedDeliverableMarkdown) {
      lines.push(`## Unified Deliverable`, run.synthesis.unifiedDeliverableMarkdown, ``);
    }
    lines.push(`## Specialist Agent Outputs`, ``);
    for (const t of run.tasks) {
      const ag = agents.find((a) => a.id === t.agentId);
      lines.push(`### ${ag?.name || t.agentId} — ${t.title} (${t.status})`, ``);
      lines.push(t.output || "_No output generated._", ``);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${run.planTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "sociaflow-run"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRun || !followUpText.trim() || isSendingFollowUp) return;
    setIsSendingFollowUp(true);
    try {
      await onSendFollowUp(activeRun.id, followUpText.trim());
      setFollowUpText("");
    } finally {
      setIsSendingFollowUp(false);
    }
  };

  const toggleTaskExpand = (taskKey: string) => {
    setExpandedTasks((prev) => ({ ...prev, [taskKey]: !prev[taskKey] }));
  };

  const groupTasksByPhase = (tasks: AgentTask[]) => {
    const map = new Map<number, AgentTask[]>();
    for (const t of tasks) {
      const phase = t.phase || 1;
      if (!map.has(phase)) map.set(phase, []);
      map.get(phase)!.push(t);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  };

  const PHASE_LABELS: Record<number, string> = {
    1: "Phase 1 · Research & Strategy",
    2: "Phase 2 · Content Production",
    3: "Phase 3 · Campaign & Scheduling",
    4: "Phase 4 · Quality & Compliance Gate",
  };

  const completedCount = activeRun
    ? activeRun.tasks.filter(
        (t) => t.status === "Completed" || t.status === "Waiting for Approval"
      ).length
    : 0;
  const totalCount = activeRun?.tasks.length ?? 0;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {geminiConfigured === false && (
        <div className="flex items-start justify-between gap-4 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              Server API key is not detected yet. Check your Gemini API key in{" "}
              <strong className="font-semibold">Settings &gt; Secrets</strong> to run live multi-agent orchestration.
            </span>
          </div>
        </div>
      )}

      {globalError && (
        <div className="flex items-start justify-between gap-4 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{globalError}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-[12px] font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Composer Surface */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-4">
          <div>
            <h1 className="font-display text-[22px] font-semibold tracking-tight text-[#111827] text-balance">
              SociaFlow AI Manager
            </h1>
            <p className="mt-1 text-[13.5px] text-[#4B5563]">
              One Platform. Every Social. Powered by AI. Describe your goal and the manager will decompose tasks across 20 specialist agents with human approval gates.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBrandVoice}
            className="text-[12.5px] font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {brandVoice.brandName
              ? `Brand: ${brandVoice.brandName}`
              : "Set brand context"}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="mission-input" className="sr-only">
              Campaign or content request
            </label>
            <textarea
              id="mission-input"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Example: Create a 30-day LinkedIn and Instagram strategy for our skincare brand, include content ideas and captions, and hold everything for my approval before publishing."
              className="w-full rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 resize-y"
            />
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {PLATFORM_SPECS.map((spec) => {
                const active = selectedPlatforms.includes(spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => togglePlatform(spec.id)}
                    className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]"
                    }`}
                  >
                    {spec.id}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <label className="sr-only" htmlFor="language-select">
                Output language
              </label>
              <select
                id="language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as OutputLanguage)}
                className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] font-medium text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={!prompt.trim() || isPlanning || isRunning}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                {isPlanning || isRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isPlanning ? "Planning…" : "Running agents…"}
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Run Manager
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
            <span>
              Routing: {brandVoice.freeFirstRouting ? "Free-first (Gemini Helium / Flash Lite)" : "Gemini Helium priority"}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Approval gate: {brandVoice.strictApprovalMode ? "Strict human review" : "External actions held"}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Web research: {brandVoice.enableSearchGrounding ? "Search grounding enabled" : "Disabled"}
            </span>
            <span aria-hidden="true">·</span>
            <span>Persistence: Local browser storage</span>
          </div>
        </form>
      </section>

      {/* Active Run or Empty Editorial Onboarding */}
      {!activeRun && !isPlanning ? (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="font-display text-[15px] font-semibold text-[#111827]">
                Required Agent Verification Scenarios
              </h2>
              <span className="text-[12px] text-[#6B7280] tabular-nums">5 live tests</span>
            </div>
            <div className="divide-y divide-[#E5E7EB] flex-1">
              {TEST_SCENARIOS.map((scenario) => (
                <div
                  key={scenario.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[#F9FAFB] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280]">
                      <span className="font-mono font-medium text-[#1D4ED8]">{scenario.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{scenario.platforms.join(", ")}</span>
                    </div>
                    <div className="text-[13.5px] font-medium text-[#111827]">
                      {scenario.shortTitle}
                    </div>
                    <p className="text-[12.5px] text-[#4B5563] line-clamp-2">
                      {scenario.verifies}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRunScenario(scenario)}
                    disabled={isPlanning || isRunning}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <Play className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Run test
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden flex flex-col">
            <div className="relative h-48 sm:h-52 w-full bg-[#E5E7EB] overflow-hidden">
              <img
                src="/src/assets/images/skincare_campaign_preview.jpg"
                alt="Editorial skincare campaign visual direction preview"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/75 via-[#111827]/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <div className="text-[11.5px] font-medium text-white/85">
                  Preview Example · Campaign Asset Direction
                </div>
                <div className="font-display text-[17px] font-semibold leading-snug mt-0.5">
                  From single brief to reviewed, multi-platform launch kit
                </div>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-3 text-[13px] text-[#4B5563] leading-relaxed">
                <p>
                  Every run follows four structured stages so you stay in control:
                </p>
                <ol className="space-y-2 text-[#374151]">
                  <li className="flex gap-2.5">
                    <span className="font-mono text-[12px] text-[#1D4ED8] shrink-0">01.</span>
                    <span>Manager decomposes goals, flags missing info, and selects relevant agents.</span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-mono text-[12px] text-[#1D4ED8] shrink-0">02.</span>
                    <span>Specialists execute in parallel or sequentially with real dependencies.</span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-mono text-[12px] text-[#1D4ED8] shrink-0">03.</span>
                    <span>QA & Compliance audit accuracy, tone, platform fit, and risky claims.</span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-mono text-[12px] text-[#1D4ED8] shrink-0">04.</span>
                    <span>External publishing pauses in Approvals until you sign off.</span>
                  </li>
                </ol>
              </div>
              <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between text-[12px] text-[#6B7280]">
                <span>20 agents configured</span>
                <span aria-hidden="true">·</span>
                <span>9 social platforms</span>
                <span aria-hidden="true">·</span>
                <span>0 unauthorized posts</span>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Run History Strip + Active Run Inspector */}
      {(isPlanning || activeRun || runs.length > 0) && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
          {runs.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <label htmlFor="run-history-select" className="text-[12px] font-medium text-[#6B7280] whitespace-nowrap shrink-0">
                  Run history
                </label>
                <select
                  id="run-history-select"
                  value={activeRun?.id || ""}
                  onChange={(e) => {
                    onSelectRun(e.target.value);
                    setActiveTab("execution");
                  }}
                  className="max-w-[320px] truncate rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#111827]"
                >
                  {runs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.planTitle} ({r.status})
                    </option>
                  ))}
                </select>
                <span className="text-[12px] text-[#6B7280] tabular-nums hidden sm:inline">
                  {runs.length} saved
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeRun && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDownloadRun(activeRun)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] hover:bg-[#F3F4F6] whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export .md
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRun(activeRun.id)}
                      disabled={isRunning}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#B91C1C] hover:border-[#DC2626]/30 disabled:opacity-50 whitespace-nowrap shrink-0"
                      aria-label="Delete run"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {isPlanning && (
            <div className="p-8 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8] mx-auto" />
              <div className="font-display text-[15px] font-semibold text-[#111827]">
                SociaFlow AI Manager is planning your mission
              </div>
              <p className="text-[13px] text-[#6B7280] max-w-md mx-auto">
                Identifying objectives, checking brand rules, selecting specialist agents, and placing required human approval gates.
              </p>
            </div>
          )}

          {activeRun && !isPlanning && (
            <div className="p-5 sm:p-6 space-y-5">
              {/* Run Header */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-[19px] font-semibold text-[#111827]">
                      {activeRun.planTitle}
                    </h2>
                    <StatusLabel status={activeRun.status} />
                  </div>
                  <p className="text-[13.5px] text-[#4B5563]">
                    {activeRun.objectiveSummary}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280] pt-1">
                    <span>{activeRun.detectedPlatforms.join(", ") || "Multi-platform"}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeRun.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {completedCount}/{totalCount} tasks processed
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(activeRun.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                {activeRun.requiresExternalApproval && (
                  <button
                    type="button"
                    onClick={onOpenApprovals}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97706]/40 bg-[#FFFBEB] px-3.5 py-2 text-[12.5px] font-medium text-[#92400E] hover:bg-[#FEF3C7] whitespace-nowrap shrink-0 self-start"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Review approvals
                  </button>
                )}
              </div>

              {/* Progress line */}
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Clarifying Questions / Assumptions */}
              {(activeRun.missingInfoQuestions.length > 0 || activeRun.assumptions.length > 0) && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                  {activeRun.missingInfoQuestions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-semibold text-[#111827]">
                        Helpful questions to sharpen next runs
                      </div>
                      <ul className="space-y-1 text-[12.5px] text-[#4B5563] list-disc pl-4">
                        {activeRun.missingInfoQuestions.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {activeRun.assumptions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-semibold text-[#111827]">
                        Working assumptions applied
                      </div>
                      <ul className="space-y-1 text-[12.5px] text-[#4B5563] list-disc pl-4">
                        {activeRun.assumptions.map((a, idx) => (
                          <li key={idx}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Segmented View Tabs */}
              <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] pb-3">
                <div className="inline-flex items-center gap-1 rounded-lg bg-[#F3F4F6] p-1">
                  {(
                    [
                      { id: "execution", label: `Execution Plan (${activeRun.tasks.length})` },
                      { id: "deliverable", label: "Final Deliverable" },
                      { id: "refine", label: `Refine (${activeRun.followUps.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        activeTab === tab.id
                          ? "bg-white text-[#111827] shadow-sm"
                          : "text-[#4B5563] hover:text-[#111827]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {!activeRun.synthesis && isRunning && (
                  <span className="text-[12px] text-[#4B5563] hidden sm:inline">
                    Synthesizing after all agents finish…
                  </span>
                )}
              </div>

              {/* TAB 1: Execution Plan by Phase */}
              {activeTab === "execution" && (
                <div className="space-y-5">
                  {groupTasksByPhase(activeRun.tasks).map(([phase, phaseTasks]) => (
                    <div key={phase} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-[13.5px] font-semibold text-[#111827]">
                          {PHASE_LABELS[phase] || `Phase ${phase}`}
                        </h3>
                        <span className="text-[12px] text-[#6B7280]">
                          {phaseTasks.length > 1 && phaseTasks.every((t) => t.executionMode === "parallel")
                            ? "Parallel execution"
                            : "Coordinated step"}
                        </span>
                      </div>
                      <div className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-white">
                        {phaseTasks.map((task) => {
                          const agent = agents.find((a) => a.id === task.agentId);
                          const isExpanded =
                            expandedTasks[task.taskKey] ?? Boolean(task.output || task.error);
                          return (
                            <div key={task.taskKey} className="p-4">
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <button
                                  type="button"
                                  onClick={() => toggleTaskExpand(task.taskKey)}
                                  className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="w-4 h-4 mt-0.5 text-[#6B7280] shrink-0" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 mt-0.5 text-[#6B7280] shrink-0" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-[14px] font-semibold text-[#111827]">
                                      {task.title}
                                    </div>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280]">
                                      <span>{agent?.name || task.agentId}</span>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono">
                                        {task.modelUsed || task.modelTier}
                                      </span>
                                      {task.fallbackUsed && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="text-[#B45309]">fallback used</span>
                                        </>
                                      )}
                                      {task.groundedWithSearch && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="text-[#1D4ED8]">web grounded</span>
                                        </>
                                      )}
                                      {task.durationMs != null && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-mono tabular-nums">
                                            {(task.durationMs / 1000).toFixed(1)}s
                                          </span>
                                        </>
                                      )}
                                      {task.requiresApproval && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="text-[#B45309]">approval required</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </button>

                                <div className="flex items-center gap-3 pl-6 sm:pl-0 shrink-0">
                                  <StatusLabel status={task.status} />
                                  {(task.status === "Failed" || task.status === "Completed" || task.status === "Waiting for Approval") && (
                                    <button
                                      type="button"
                                      onClick={() => onRetryTask(activeRun.id, task.taskKey)}
                                      disabled={isRunning}
                                      className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 py-1 text-[11.5px] font-medium text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      Retry
                                    </button>
                                  )}
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="mt-3 pl-6 space-y-3">
                                  <div className="text-[12.5px] text-[#4B5563]">
                                    <span className="font-medium text-[#111827]">Brief: </span>
                                    {task.instruction}
                                  </div>
                                  {task.dependsOn.length > 0 && (
                                    <div className="text-[12px] text-[#6B7280]">
                                      Depends on: <span className="font-mono">{task.dependsOn.join(", ")}</span>
                                    </div>
                                  )}
                                  {task.error && (
                                    <div className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-[12.5px] text-[#991B1B]">
                                      {task.error}
                                    </div>
                                  )}
                                  {task.output && (
                                    <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                                      <div className="flex items-center justify-between mb-2">
                                        <span className="text-[11.5px] font-medium text-[#6B7280]">
                                          Specialist Deliverable
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleCopy(task.taskKey, task.output || "")}
                                          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#1D4ED8] hover:underline"
                                        >
                                          {copiedKey === task.taskKey ? (
                                            <>
                                              <Check className="w-3 h-3" /> Copied
                                            </>
                                          ) : (
                                            <>
                                              <Copy className="w-3 h-3" /> Copy
                                            </>
                                          )}
                                        </button>
                                      </div>
                                      <MarkdownView content={task.output} />
                                      {task.sources && task.sources.length > 0 && (
                                        <div className="mt-4 pt-3 border-t border-[#E5E7EB]">
                                          <div className="text-[11.5px] font-semibold text-[#111827] mb-1.5">
                                            Grounded Web Sources
                                          </div>
                                          <ul className="space-y-1">
                                            {task.sources.map((src, sIdx) => (
                                              <li key={sIdx} className="text-[12px]">
                                                <a
                                                  href={src.url}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline break-all"
                                                >
                                                  {src.title || src.url}
                                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                                </a>
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 2: Unified Final Deliverable */}
              {activeTab === "deliverable" && (
                <div className="space-y-5">
                  {activeRun.synthesis ? (
                    <>
                      <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-2">
                        <div className="text-[12px] font-semibold text-[#111827]">
                          Executive Summary
                        </div>
                        <p className="text-[13.5px] text-[#374151] leading-relaxed">
                          {activeRun.synthesis.executiveSummary}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-display text-[15px] font-semibold text-[#111827]">
                            Unified Campaign & Content Package
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                "final",
                                activeRun.synthesis?.unifiedDeliverableMarkdown || ""
                              )
                            }
                            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1D4ED8] hover:underline"
                          >
                            {copiedKey === "final" ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy Markdown
                              </>
                            )}
                          </button>
                        </div>
                        <MarkdownView
                          content={activeRun.synthesis.unifiedDeliverableMarkdown}
                        />
                      </div>

                      {activeRun.synthesis.calendarDraft.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h3 className="font-display text-[14px] font-semibold text-[#111827]">
                              Staged Publishing Calendar Draft
                            </h3>
                            <button
                              type="button"
                              onClick={onOpenCalendar}
                              className="text-[12px] font-medium text-[#1D4ED8] hover:underline"
                            >
                              Open full calendar
                            </button>
                          </div>
                          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
                            <table className="w-full text-left text-[13px] border-collapse">
                              <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                                <tr>
                                  <th className="px-3.5 py-2.5 font-semibold text-[#111827]">Day</th>
                                  <th className="px-3.5 py-2.5 font-semibold text-[#111827]">Platform</th>
                                  <th className="px-3.5 py-2.5 font-semibold text-[#111827]">Format</th>
                                  <th className="px-3.5 py-2.5 font-semibold text-[#111827]">Hook / Concept</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E5E7EB] bg-white">
                                {activeRun.synthesis.calendarDraft.map((item, idx) => (
                                  <tr key={idx}>
                                    <td className="px-3.5 py-2.5 font-mono text-[12px] text-[#4B5563] whitespace-nowrap">
                                      {item.dayLabel}
                                    </td>
                                    <td className="px-3.5 py-2.5 text-[#111827] whitespace-nowrap">
                                      {item.platform}
                                    </td>
                                    <td className="px-3.5 py-2.5 text-[#4B5563] whitespace-nowrap">
                                      {item.format}
                                    </td>
                                    <td className="px-3.5 py-2.5 text-[#374151]">
                                      {item.hook}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-2">
                          <div className="text-[12.5px] font-semibold text-[#111827]">
                            Integrations required before publishing
                          </div>
                          <ul className="space-y-1 text-[12.5px] text-[#4B5563] list-disc pl-4">
                            {activeRun.synthesis.missingIntegrations.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-2">
                          <div className="text-[12.5px] font-semibold text-[#111827]">
                            Recommended next steps
                          </div>
                          <ul className="space-y-1 text-[12.5px] text-[#4B5563] list-disc pl-4">
                            {activeRun.synthesis.nextSteps.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="py-10 text-center text-[13.5px] text-[#6B7280]">
                      {isRunning
                        ? "Final deliverable will appear here once the specialist team finishes."
                        : "Synthesis has not completed for this run yet. Check failed tasks or retry above."}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Follow-up Refinement Chat */}
              {activeTab === "refine" && (
                <div className="space-y-4">
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {activeRun.followUps.length === 0 ? (
                      <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-5 text-[13px] text-[#4B5563]">
                        Ask SociaFlow AI Manager to translate captions into Urdu or Roman Urdu, tighten hooks, adjust tone, or generate additional angles from this run.
                      </div>
                    ) : (
                      activeRun.followUps.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-lg border p-4 ${
                            msg.role === "user"
                              ? "border-[#1D4ED8]/25 bg-[#EFF6FF]/60 ml-8"
                              : "border-[#E5E7EB] bg-white mr-8"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11.5px] text-[#6B7280] mb-1.5">
                            <span className="font-medium text-[#111827]">
                              {msg.role === "user" ? "You" : "SociaFlow AI Manager"}
                            </span>
                            <span className="font-mono">{msg.modelUsed || ""}</span>
                          </div>
                          {msg.role === "user" ? (
                            <p className="text-[13.5px] text-[#111827] whitespace-pre-wrap">
                              {msg.text}
                            </p>
                          ) : (
                            <MarkdownView content={msg.text} />
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleFollowUpSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={followUpText}
                      onChange={(e) => setFollowUpText(e.target.value)}
                      placeholder="Translate the captions into Roman Urdu, or make the LinkedIn hook sharper…"
                      className="flex-1 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!followUpText.trim() || isSendingFollowUp}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {isSendingFollowUp ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Send
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
