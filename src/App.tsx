import { useEffect, useState, useCallback, useRef } from "react";
import { Menu, Plus } from "lucide-react";
import type {
  AgentConfig,
  AgentTask,
  ApprovalItem,
  AutomationWorkflow,
  BrandVoiceProfile,
  CalendarEntry,
  ExecutionRun,
  OutputLanguage,
  PlatformId,
  TaskStatus,
  WorkspaceView,
} from "./types";
import { INITIAL_AGENTS } from "./data/agents";
import {
  DEFAULT_BRAND_VOICE,
  INITIAL_WORKFLOWS,
  SAMPLE_CALENDAR_SEED,
} from "./data/seedData";
import { PLATFORM_SPECS } from "./data/platforms";
import { loadState, saveState } from "./lib/storage";
import { Sidebar } from "./components/Sidebar";
import { CommandCenterView } from "./components/CommandCenterView";
import { ApprovalsView } from "./components/ApprovalsView";
import { CalendarView } from "./components/CalendarView";
import { AgentsView } from "./components/AgentsView";
import { WorkflowsView } from "./components/WorkflowsView";
import { AnalyticsView } from "./components/AnalyticsView";
import { BrandVoiceView } from "./components/BrandVoiceView";
import { IntegrationsView } from "./components/IntegrationsView";

const VIEW_LABELS: Record<WorkspaceView, string> = {
  "command-center": "Command Center",
  approvals: "Approvals",
  calendar: "Calendar",
  agents: "Agent Team",
  workflows: "Workflows",
  analytics: "Analytics",
  "brand-voice": "Brand Voice",
  integrations: "Integrations",
};

const VALID_PLATFORM_IDS = new Set<string>(PLATFORM_SPECS.map((p) => p.id));

function normalizePlatform(raw: string): PlatformId {
  const cleaned = raw.trim();
  if (VALID_PLATFORM_IDS.has(cleaned)) return cleaned as PlatformId;
  const lower = cleaned.toLowerCase();
  const match = PLATFORM_SPECS.find((p) => lower.includes(p.id.toLowerCase()));
  return match ? match.id : "Instagram";
}

function addDaysIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>("command-center");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [agents, setAgents] = useState<AgentConfig[]>(() =>
    loadState("agents", INITIAL_AGENTS)
  );
  const [brandVoice, setBrandVoice] = useState<BrandVoiceProfile>(() =>
    loadState("brandVoice", DEFAULT_BRAND_VOICE)
  );
  const [runs, setRuns] = useState<ExecutionRun[]>(() =>
    loadState("runs", [])
  );
  const [activeRunId, setActiveRunId] = useState<string | null>(() => {
    const saved = loadState<ExecutionRun[]>("runs", []);
    return saved[0]?.id ?? null;
  });
  const [approvals, setApprovals] = useState<ApprovalItem[]>(() =>
    loadState("approvals", [])
  );
  const [calendar, setCalendar] = useState<CalendarEntry[]>(() =>
    loadState("calendar", SAMPLE_CALENDAR_SEED)
  );
  const [workflows, setWorkflows] = useState<AutomationWorkflow[]>(() =>
    loadState("workflows", INITIAL_WORKFLOWS)
  );

  const [isPlanning, setIsPlanning] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  const runsRef = useRef(runs);
  runsRef.current = runs;

  useEffect(() => {
    saveState("agents", agents);
  }, [agents]);
  useEffect(() => {
    saveState("brandVoice", brandVoice);
  }, [brandVoice]);
  useEffect(() => {
    saveState("runs", runs);
  }, [runs]);
  useEffect(() => {
    saveState("approvals", approvals);
  }, [approvals]);
  useEffect(() => {
    saveState("calendar", calendar);
  }, [calendar]);
  useEffect(() => {
    saveState("workflows", workflows);
  }, [workflows]);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        setGeminiConfigured(Boolean(data?.geminiConfigured));
      })
      .catch(() => {
        setGeminiConfigured(null);
      });
  }, []);

  const updateRun = useCallback(
    (runId: string, updater: (prev: ExecutionRun) => ExecutionRun) => {
      setRuns((prev) =>
        prev.map((r) => (r.id === runId ? updater(r) : r))
      );
    },
    []
  );

  const updateTask = useCallback(
    (runId: string, taskKey: string, patch: Partial<AgentTask>) => {
      updateRun(runId, (r) => ({
        ...r,
        updatedAt: new Date().toISOString(),
        tasks: r.tasks.map((t) =>
          t.taskKey === taskKey ? { ...t, ...patch } : t
        ),
      }));
    },
    [updateRun]
  );

  const executeSingleTask = useCallback(
    async (
      runId: string,
      task: AgentTask,
      allTasksSnapshot: AgentTask[],
      userRequest: string,
      selectedPlatforms: PlatformId[],
      language: OutputLanguage
    ): Promise<AgentTask> => {
      const agent =
        agents.find((a) => a.id === task.agentId) ?? agents[0];
      updateTask(runId, task.taskKey, {
        status: "In Progress",
        error: undefined,
      });

      const priorOutputs = allTasksSnapshot
        .filter(
          (t) =>
            t.taskKey !== task.taskKey &&
            t.output &&
            (task.dependsOn.includes(t.taskKey) || t.phase < task.phase)
        )
        .map((t) => {
          const priorAgent = agents.find((a) => a.id === t.agentId);
          return {
            agentName: priorAgent?.name || t.agentId,
            taskTitle: t.title,
            output: t.output || "",
          };
        });

      try {
        const res = await fetch("/api/orchestrator/execute-task", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task,
            agent,
            userRequest,
            brandVoice,
            selectedPlatforms,
            language,
            priorOutputs,
            freeFirst: brandVoice.freeFirstRouting,
            allowSearchGrounding: brandVoice.enableSearchGrounding,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Agent task execution failed.");
        }
        const nextStatus: TaskStatus = task.requiresApproval
          ? "Waiting for Approval"
          : "Completed";
        const updatedTask: AgentTask = {
          ...task,
          status: nextStatus,
          output: data.output,
          sources: data.sources || [],
          modelUsed: data.modelUsed,
          fallbackUsed: data.fallbackUsed,
          groundedWithSearch: data.groundedWithSearch,
          durationMs: data.durationMs,
          error: undefined,
        };
        updateTask(runId, task.taskKey, updatedTask);
        return updatedTask;
      } catch (err) {
        const failedTask: AgentTask = {
          ...task,
          status: "Failed",
          error: (err as Error).message || "Unexpected task error.",
          retries: task.retries + 1,
        };
        updateTask(runId, task.taskKey, failedTask);
        return failedTask;
      }
    },
    [agents, brandVoice, updateTask]
  );

  const handleLaunchRun = useCallback(
    async (params: {
      request: string;
      platforms: PlatformId[];
      language: OutputLanguage;
      testScenarioId?: string;
    }) => {
      setGlobalError(null);
      setIsPlanning(true);
      setActiveView("command-center");

      try {
        const enabledAgents = agents.filter((a) => a.enabled);
        const planRes = await fetch("/api/orchestrator/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            request: params.request,
            brandVoice,
            selectedPlatforms: params.platforms,
            language: params.language,
            agents: enabledAgents,
            freeFirst: brandVoice.freeFirstRouting,
            requireStrictApproval: brandVoice.strictApprovalMode,
          }),
        });
        const planData = await planRes.json();
        if (!planRes.ok) {
          throw new Error(planData.error || "Manager failed to create an execution plan.");
        }

        const plan = planData.plan;
        const runId = `run-${Date.now()}`;
        const now = new Date().toISOString();

        const initialTasks: AgentTask[] = (plan.tasks || []).map(
          (t: Omit<AgentTask, "status" | "retries">) => ({
            ...t,
            status: "Planned" as TaskStatus,
            retries: 0,
          })
        );

        const newRun: ExecutionRun = {
          id: runId,
          createdAt: now,
          updatedAt: now,
          userRequest: params.request,
          planTitle: plan.planTitle || "SociaFlow Campaign Mission",
          objectiveSummary: plan.objectiveSummary || params.request,
          detectedPlatforms:
            Array.isArray(plan.detectedPlatforms) && plan.detectedPlatforms.length > 0
              ? plan.detectedPlatforms
              : params.platforms,
          assumptions: Array.isArray(plan.assumptions) ? plan.assumptions : [],
          missingInfoQuestions: Array.isArray(plan.missingInfoQuestions)
            ? plan.missingInfoQuestions
            : [],
          requiresExternalApproval: Boolean(
            plan.requiresExternalApproval ||
              initialTasks.some((t) => t.requiresApproval)
          ),
          approvalSummary:
            plan.approvalSummary ||
            "External publishing and sending remain paused pending explicit human approval.",
          language: params.language,
          status: "In Progress",
          tasks: initialTasks,
          followUps: [],
          testScenarioId: params.testScenarioId,
        };

        setRuns((prev) => [newRun, ...prev]);
        setActiveRunId(runId);
        setIsPlanning(false);
        setIsRunning(true);

        // Execute phase by phase: parallel inside a phase when executionMode === "parallel".
        let workingTasks = [...initialTasks];
        const phases = Array.from(new Set(workingTasks.map((t) => t.phase))).sort(
          (a, b) => a - b
        );

        for (const phase of phases) {
          const phaseTasks = workingTasks.filter((t) => t.phase === phase);
          const parallelBatch = phaseTasks.filter(
            (t) => t.executionMode === "parallel"
          );
          const sequentialBatch = phaseTasks.filter(
            (t) => t.executionMode !== "parallel"
          );

          if (parallelBatch.length > 0) {
            const results = await Promise.all(
              parallelBatch.map((t) =>
                executeSingleTask(
                  runId,
                  t,
                  workingTasks,
                  params.request,
                  params.platforms,
                  params.language
                )
              )
            );
            workingTasks = workingTasks.map((orig) => {
              const found = results.find((r) => r.taskKey === orig.taskKey);
              return found ?? orig;
            });
          }

          for (const seqTask of sequentialBatch) {
            const res = await executeSingleTask(
              runId,
              seqTask,
              workingTasks,
              params.request,
              params.platforms,
              params.language
            );
            workingTasks = workingTasks.map((orig) =>
              orig.taskKey === res.taskKey ? res : orig
            );
          }
        }

        // Synthesize completed deliverables & stage approval items + calendar drafts.
        const succeeded = workingTasks.filter((t) => Boolean(t.output));
        let finalStatus: TaskStatus = "Completed";

        if (succeeded.length === 0) {
          finalStatus = "Failed";
        } else {
          try {
            const synthRes = await fetch("/api/orchestrator/synthesize", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                userRequest: params.request,
                planTitle: newRun.planTitle,
                brandVoice,
                selectedPlatforms: newRun.detectedPlatforms,
                language: params.language,
                freeFirst: brandVoice.freeFirstRouting,
                completedTasks: succeeded.map((t) => ({
                  agentName: agents.find((a) => a.id === t.agentId)?.name || t.agentId,
                  title: t.title,
                  output: t.output,
                  requiresApproval: t.requiresApproval,
                })),
              }),
            });
            const synthData = await synthRes.json();
            if (synthRes.ok && synthData.synthesis) {
              const synth = synthData.synthesis;
              updateRun(runId, (prev) => ({
                ...prev,
                synthesis: synth,
                updatedAt: new Date().toISOString(),
              }));

              if (Array.isArray(synth.approvalItems) && synth.approvalItems.length > 0) {
                const newApprovals: ApprovalItem[] = synth.approvalItems.map(
                  (
                    item: {
                      title: string;
                      actionType: string;
                      platform: string;
                      riskLevel: "Low" | "Medium" | "High";
                      summary: string;
                      draftPreview: string;
                    },
                    idx: number
                  ) => ({
                    id: `apr-${runId}-${idx}`,
                    runId,
                    runTitle: newRun.planTitle,
                    title: item.title,
                    actionType: item.actionType || "Publish Post",
                    platform: item.platform || "Multi-platform",
                    riskLevel:
                      item.riskLevel === "High" || item.riskLevel === "Low"
                        ? item.riskLevel
                        : "Medium",
                    summary: item.summary,
                    draftPreview: item.draftPreview,
                    status: "Pending",
                    createdAt: new Date().toISOString(),
                  })
                );
                setApprovals((prev) => [...newApprovals, ...prev]);
                finalStatus = "Waiting for Approval";
              }

              if (Array.isArray(synth.calendarDraft) && synth.calendarDraft.length > 0) {
                const newCalEntries: CalendarEntry[] = synth.calendarDraft.map(
                  (
                    c: {
                      dayLabel: string;
                      platform: string;
                      format: string;
                      hook: string;
                      captionPreview: string;
                    },
                    idx: number
                  ) => ({
                    id: `cal-${runId}-${idx}`,
                    runId,
                    dayLabel: c.dayLabel || `Day ${idx + 1}`,
                    scheduledDate: addDaysIso(idx * 2 + 1),
                    platform: normalizePlatform(c.platform || "Instagram"),
                    format: c.format || "Post",
                    hook: c.hook,
                    captionPreview: c.captionPreview,
                    status: "Waiting for Approval",
                    source: "AI Run",
                  })
                );
                setCalendar((prev) => [...newCalEntries, ...prev]);
              }
            }
          } catch {
            // Keep completed specialist outputs even if final synthesis fails
          }

          if (workingTasks.some((t) => t.requiresApproval) || newRun.requiresExternalApproval) {
            finalStatus = "Waiting for Approval";
          }
        }

        updateRun(runId, (prev) => ({
          ...prev,
          status: finalStatus,
          updatedAt: new Date().toISOString(),
        }));
      } catch (err) {
        setGlobalError((err as Error).message || "Failed to execute manager request.");
      } finally {
        setIsPlanning(false);
        setIsRunning(false);
      }
    },
    [agents, brandVoice, executeSingleTask, updateRun]
  );

  const handleRetryTask = useCallback(
    async (runId: string, taskKey: string) => {
      const targetRun = runsRef.current.find((r) => r.id === runId);
      if (!targetRun) return;
      const targetTask = targetRun.tasks.find((t) => t.taskKey === taskKey);
      if (!targetTask) return;
      setIsRunning(true);
      try {
        await executeSingleTask(
          runId,
          targetTask,
          targetRun.tasks,
          targetRun.userRequest,
          targetRun.detectedPlatforms.map(normalizePlatform),
          targetRun.language
        );
      } finally {
        setIsRunning(false);
      }
    },
    [executeSingleTask]
  );

  const handleSendFollowUp = useCallback(
    async (runId: string, message: string) => {
      const targetRun = runsRef.current.find((r) => r.id === runId);
      if (!targetRun) return;

      const userMsg = {
        id: `msg-u-${Date.now()}`,
        role: "user" as const,
        text: message,
        createdAt: new Date().toISOString(),
      };
      updateRun(runId, (prev) => ({
        ...prev,
        followUps: [...prev.followUps, userMsg],
      }));

      try {
        const contextText = [
          `Mission: ${targetRun.planTitle}`,
          `Objective: ${targetRun.objectiveSummary}`,
          targetRun.synthesis?.unifiedDeliverableMarkdown || "",
        ].join("\n\n");

        const res = await fetch("/api/orchestrator/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            history: targetRun.followUps,
            runContext: contextText,
            brandVoice,
            language: targetRun.language,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Follow-up request failed.");
        updateRun(runId, (prev) => ({
          ...prev,
          followUps: [
            ...prev.followUps,
            {
              id: `msg-m-${Date.now()}`,
              role: "manager",
              text: data.reply,
              modelUsed: data.modelUsed,
              createdAt: new Date().toISOString(),
            },
          ],
        }));
      } catch (err) {
        setGlobalError((err as Error).message || "Follow-up failed.");
      }
    },
    [brandVoice, updateRun]
  );

  const handleDeleteRun = (runId: string) => {
    setRuns((prev) => {
      const next = prev.filter((r) => r.id !== runId);
      if (activeRunId === runId) {
        setActiveRunId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleApprovalDecision = (
    id: string,
    status: "Approved" | "Rejected" | "Revision Requested",
    note: string
  ) => {
    setApprovals((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              decisionNote: note,
              decidedAt: new Date().toISOString(),
            }
          : item
      )
    );
  };

  const pendingApprovalCount = approvals.filter((a) => a.status === "Pending").length;
  const activeAgentCount = agents.filter((a) => a.enabled).length;

  return (
    <div className="flex h-screen overflow-hidden bg-[#F6F7F9]">
      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        pendingApprovalCount={pendingApprovalCount}
        activeAgentCount={activeAgentCount}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Clean single-row Top Bar (Breadcrumb + 1 primary action) */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-2 text-[#4B5563] hover:bg-[#F3F4F6] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[14px] min-w-0">
              <span className="text-[#6B7280] hidden sm:inline whitespace-nowrap">
                SociaFlow AI
              </span>
              <span className="text-[#D1D5DB] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[#111827] truncate">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeView !== "command-center" ? (
              <button
                type="button"
                onClick={() => setActiveView("command-center")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                New mission
              </button>
            ) : pendingApprovalCount > 0 ? (
              <button
                type="button"
                onClick={() => setActiveView("approvals")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97706]/40 bg-[#FFFBEB] px-3.5 py-2 text-[13px] font-medium text-[#92400E] hover:bg-[#FEF3C7] whitespace-nowrap shrink-0 tabular-nums"
              >
                Approvals ({pendingApprovalCount})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView("agents")}
                className="inline-flex items-center rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#F3F4F6] whitespace-nowrap shrink-0 tabular-nums"
              >
                20 Agents
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1220px]">
            {activeView === "command-center" && (
              <CommandCenterView
                agents={agents}
                brandVoice={brandVoice}
                runs={runs}
                activeRunId={activeRunId}
                isPlanning={isPlanning}
                isRunning={isRunning}
                globalError={globalError}
                geminiConfigured={geminiConfigured}
                onSelectRun={setActiveRunId}
                onDeleteRun={handleDeleteRun}
                onLaunchRun={handleLaunchRun}
                onRetryTask={handleRetryTask}
                onSendFollowUp={handleSendFollowUp}
                onOpenApprovals={() => setActiveView("approvals")}
                onOpenCalendar={() => setActiveView("calendar")}
                onOpenBrandVoice={() => setActiveView("brand-voice")}
                onClearError={() => setGlobalError(null)}
              />
            )}

            {activeView === "approvals" && (
              <ApprovalsView
                items={approvals}
                onDecide={handleApprovalDecision}
                onGoToCommandCenter={() => setActiveView("command-center")}
              />
            )}

            {activeView === "calendar" && (
              <CalendarView
                entries={calendar}
                onAddEntry={(entry) =>
                  setCalendar((prev) => [
                    { ...entry, id: `cal-man-${Date.now()}` },
                    ...prev,
                  ])
                }
                onUpdateStatus={(id, status) =>
                  setCalendar((prev) =>
                    prev.map((e) => (e.id === id ? { ...e, status } : e))
                  )
                }
                onDeleteEntry={(id) =>
                  setCalendar((prev) => prev.filter((e) => e.id !== id))
                }
              />
            )}

            {activeView === "agents" && (
              <AgentsView
                agents={agents}
                onUpdateAgent={(id, patch) =>
                  setAgents((prev) =>
                    prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
                  )
                }
                onResetAgents={() => setAgents(INITIAL_AGENTS)}
              />
            )}

            {activeView === "workflows" && (
              <WorkflowsView
                workflows={workflows}
                brandVoice={brandVoice}
                onToggleWorkflow={(id, enabled) =>
                  setWorkflows((prev) =>
                    prev.map((w) => (w.id === id ? { ...w, enabled } : w))
                  )
                }
                onAddWorkflow={(wf) => setWorkflows((prev) => [wf, ...prev])}
                onRecordRun={(workflowId, log) =>
                  setWorkflows((prev) =>
                    prev.map((w) =>
                      w.id === workflowId
                        ? { ...w, history: [log, ...w.history] }
                        : w
                    )
                  )
                }
              />
            )}

            {activeView === "analytics" && (
              <AnalyticsView
                runs={runs}
                onAnalyzeWithAgent={(prompt) => {
                  handleLaunchRun({
                    request: prompt,
                    platforms: brandVoice.preferredPlatforms,
                    language: brandVoice.defaultLanguage,
                  });
                }}
              />
            )}

            {activeView === "brand-voice" && (
              <BrandVoiceView
                profile={brandVoice}
                onSave={(next) => setBrandVoice(next)}
              />
            )}

            {activeView === "integrations" && (
              <IntegrationsView geminiConfigured={geminiConfigured} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
