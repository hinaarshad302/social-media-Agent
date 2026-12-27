import { useState } from "react";
import { Play, Plus, Loader2, ShieldAlert } from "lucide-react";
import type { AutomationWorkflow, BrandVoiceProfile } from "../types";
import { StatusLabel } from "./StatusLabel";

interface WorkflowsViewProps {
  workflows: AutomationWorkflow[];
  brandVoice: BrandVoiceProfile;
  onToggleWorkflow: (id: string, enabled: boolean) => void;
  onAddWorkflow: (wf: AutomationWorkflow) => void;
  onRecordRun: (
    workflowId: string,
    log: AutomationWorkflow["history"][number]
  ) => void;
}

export function WorkflowsView({
  workflows,
  brandVoice,
  onToggleWorkflow,
  onAddWorkflow,
  onRecordRun,
}: WorkflowsViewProps) {
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);

  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("When a new campaign is approved");
  const [condition, setCondition] = useState("Target platforms >= 1");
  const [schedule, setSchedule] = useState("On demand");

  const handleDryRun = async (wf: AutomationWorkflow) => {
    setTestingId(wf.id);
    setTestError(null);
    try {
      const res = await fetch("/api/orchestrator/test-workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow: wf,
          sampleInput: `Dry-run test for ${brandVoice.brandName || "Sample Brand"} across ${brandVoice.preferredPlatforms.join(", ") || "Instagram, LinkedIn"}`,
          brandVoice,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Dry-run failed.");
      onRecordRun(wf.id, {
        id: `log-${Date.now()}`,
        executedAt: new Date().toISOString(),
        status:
          data.dryRun?.status === "Completed"
            ? "Completed"
            : "Waiting for Approval",
        summary: data.dryRun?.summary || "Dry-run completed.",
        modelUsed: data.modelUsed,
        stepResults: Array.isArray(data.dryRun?.stepResults)
          ? data.dryRun.stepResults
          : [],
      });
    } catch (err) {
      setTestError((err as Error).message || "Workflow dry-run failed.");
    } finally {
      setTestingId(null);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddWorkflow({
      id: `wf-${Date.now()}`,
      name: name.trim(),
      description: "Custom automation workflow with built-in human approval checkpoint.",
      trigger: trigger.trim(),
      condition: condition.trim(),
      schedule: schedule.trim(),
      enabled: true,
      webhookStatus: "Not Configured",
      steps: [
        {
          id: `st-${Date.now()}-1`,
          title: "Strategy & Outline",
          kind: "agent",
          agentId: "strategist",
          detail: "Drafts campaign brief matching trigger inputs.",
        },
        {
          id: `st-${Date.now()}-2`,
          title: "Content Draft & QA",
          kind: "agent",
          agentId: "qa-agent",
          detail: "Creates and validates channel copy.",
        },
        {
          id: `st-${Date.now()}-3`,
          title: "Human Approval Gate",
          kind: "approval",
          detail: "Requires explicit sign-off before any external action.",
        },
        {
          id: `st-${Date.now()}-4`,
          title: "Stage in Publishing Calendar",
          kind: "action",
          detail: "Saves locally; external webhook/OAuth not configured.",
        },
      ],
      history: [],
    });
    setName("");
    setShowBuilder(false);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-[20px] font-semibold text-[#111827]">
            Automation & Workflows
          </h1>
          <p className="mt-1 text-[13.5px] text-[#4B5563]">
            Configure trigger-condition-action pipelines with agent delegation and mandatory approval pauses. Dry-runs simulate safely without publishing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowBuilder((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New workflow
        </button>
      </div>

      {testError && (
        <div className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]">
          {testError}
        </div>
      )}

      {showBuilder && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4"
        >
          <h2 className="font-display text-[15px] font-semibold text-[#111827]">
            Create Custom Workflow
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Workflow Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Weekly LinkedIn Carousel Approval Flow"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Schedule
              </label>
              <input
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Trigger
              </label>
              <input
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Condition
              </label>
              <input
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBuilder(false)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
            >
              Save workflow
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {workflows.map((wf) => (
          <article
            key={wf.id}
            className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280]">
                  <span>{wf.schedule}</span>
                  <span aria-hidden="true">·</span>
                  <span>Webhooks: {wf.webhookStatus}</span>
                </div>
                <h2 className="font-display text-[17px] font-semibold text-[#111827]">
                  {wf.name}
                </h2>
                <p className="text-[13.5px] text-[#4B5563]">{wf.description}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-2 text-[12.5px] text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wf.enabled}
                    onChange={(e) => onToggleWorkflow(wf.id, e.target.checked)}
                    className="h-4 w-4 rounded border-[#D1D5DB] text-[#1D4ED8]"
                  />
                  Enabled
                </label>
                <button
                  type="button"
                  onClick={() => handleDryRun(wf)}
                  disabled={testingId === wf.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 whitespace-nowrap"
                >
                  {testingId === wf.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                      Simulating…
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      Run dry-run
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-[12.5px]">
              <div>
                <span className="font-semibold text-[#111827]">Trigger: </span>
                <span className="text-[#4B5563]">{wf.trigger}</span>
              </div>
              <div>
                <span className="font-semibold text-[#111827]">Condition: </span>
                <span className="text-[#4B5563]">{wf.condition}</span>
              </div>
            </div>

            <ol className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB]">
              {wf.steps.map((step, idx) => (
                <li
                  key={step.id}
                  className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-[12px] text-[#6B7280] mt-0.5 tabular-nums">
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <div>
                      <div className="text-[13.5px] font-medium text-[#111827] flex items-center gap-2">
                        {step.title}
                        {step.kind === "approval" && (
                          <ShieldAlert className="w-3.5 h-3.5 text-[#B45309]" />
                        )}
                      </div>
                      <div className="text-[12.5px] text-[#4B5563]">{step.detail}</div>
                    </div>
                  </div>
                  <span className="text-[12px] text-[#6B7280] pl-7 sm:pl-0 capitalize whitespace-nowrap shrink-0">
                    {step.kind}
                  </span>
                </li>
              ))}
            </ol>

            {wf.history.length > 0 && (
              <div className="pt-3 border-t border-[#E5E7EB] space-y-2.5">
                <div className="text-[12.5px] font-semibold text-[#111827]">
                  Execution History (Dry-Run Logs)
                </div>
                {wf.history.slice(0, 3).map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusLabel status={log.status} />
                      <span className="font-mono text-[11.5px] text-[#6B7280] tabular-nums">
                        {new Date(log.executedAt).toLocaleString()}
                        {log.modelUsed ? ` · ${log.modelUsed}` : ""}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#374151]">{log.summary}</p>
                    {log.stepResults.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-[#E5E7EB]">
                        {log.stepResults.map((sr, i) => (
                          <div key={i} className="text-[12px] text-[#4B5563] flex flex-wrap gap-1.5">
                            <span className="font-medium text-[#111827]">{sr.stepTitle}:</span>
                            <span>{sr.detail}</span>
                            <span className="text-[#6B7280]">({sr.outcome})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
