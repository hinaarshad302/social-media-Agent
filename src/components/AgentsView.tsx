import { useState } from "react";
import { RotateCcw, Search, Save } from "lucide-react";
import type { AgentConfig, TeamId } from "../types";
import { TEAM_META } from "../data/agents";

interface AgentsViewProps {
  agents: AgentConfig[];
  onUpdateAgent: (id: string, patch: Partial<AgentConfig>) => void;
  onResetAgents: () => void;
}

export function AgentsView({
  agents,
  onUpdateAgent,
  onResetAgents,
}: AgentsViewProps) {
  const [teamFilter, setTeamFilter] = useState<"all" | TeamId>("all");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(agents[0]?.id ?? null);
  const [draftPrompt, setDraftPrompt] = useState<string>(
    agents[0]?.systemPrompt ?? ""
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const filtered = agents.filter((a) => {
    const matchesTeam = teamFilter === "all" || a.team === teamFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      a.teamLabel.toLowerCase().includes(q);
    return matchesTeam && matchesQuery;
  });

  const selected = agents.find((a) => a.id === editingId) ?? filtered[0] ?? null;

  const handleSelectAgent = (agent: AgentConfig) => {
    setEditingId(agent.id);
    setDraftPrompt(agent.systemPrompt);
    setSavedNotice(false);
  };

  const handleSavePrompt = () => {
    if (!selected) return;
    onUpdateAgent(selected.id, { systemPrompt: draftPrompt.trim() || selected.systemPrompt });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-[20px] font-semibold text-[#111827]">
              Specialized AI Agent Team
            </h1>
            <p className="mt-1 text-[13.5px] text-[#4B5563]">
              All 20 modular specialists across four teams. Adjust runtime model routing, active status, and instructions for each role.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetAgents}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#374151] hover:bg-[#F3F4F6] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset defaults
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTeamFilter("all")}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium border whitespace-nowrap ${
                teamFilter === "all"
                  ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
              }`}
            >
              All teams (20)
            </button>
            {(Object.keys(TEAM_META) as TeamId[]).map((tid) => (
              <button
                key={tid}
                type="button"
                onClick={() => setTeamFilter(tid)}
                className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium border whitespace-nowrap ${
                  teamFilter === tid
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
                }`}
              >
                {TEAM_META[tid].short} ({agents.filter((a) => a.team === tid).length})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search agents…"
              className="w-full rounded-lg border border-[#D1D5DB] bg-white pl-9 pr-3 py-1.5 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="divide-y divide-[#E5E7EB]">
            {filtered.map((agent) => {
              const isSelected = selected?.id === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => handleSelectAgent(agent)}
                  className={`w-full text-left px-5 py-3.5 transition-colors flex items-start justify-between gap-4 ${
                    isSelected ? "bg-[#EFF6FF]/70" : "hover:bg-[#F9FAFB]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-[#111827]">
                      <span className="font-mono text-[12px] text-[#6B7280] tabular-nums">
                        {String(agent.order).padStart(2, "0")}.
                      </span>
                      <span className="truncate">{agent.name}</span>
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-[#4B5563] line-clamp-1">
                      {agent.description}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-[#6B7280]">
                      <span>{agent.teamLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{agent.preferredModel}</span>
                      {agent.requiresApprovalByDefault && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B45309]">approval gate</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-[12px] font-medium whitespace-nowrap shrink-0 ${
                      agent.enabled ? "text-[#15803D]" : "text-[#6B7280]"
                    }`}
                  >
                    {agent.enabled ? "Enabled" : "Paused"}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="p-8 text-center text-[13.5px] text-[#6B7280]">
                No agents match your search.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-5 lg:sticky lg:top-20">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[12px] text-[#6B7280]">
                    Agent {String(selected.order).padStart(2, "0")} · {selected.teamLabel}
                  </div>
                  <h2 className="font-display text-[17px] font-semibold text-[#111827] mt-0.5">
                    {selected.name}
                  </h2>
                </div>
                <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#374151] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={selected.enabled}
                    onChange={(e) =>
                      onUpdateAgent(selected.id, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#D1D5DB] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  Active
                </label>
              </div>

              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                {selected.description}
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1">
                    Runtime Model
                  </label>
                  <select
                    value={selected.preferredModel}
                    onChange={(e) =>
                      onUpdateAgent(selected.id, {
                        preferredModel: e.target.value as AgentConfig["preferredModel"],
                      })
                    }
                    className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[12.5px] font-mono text-[#111827]"
                  >
                    <option value="gemini-helium">gemini-helium</option>
                    <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end">
                  <label className="inline-flex items-center gap-2 text-[12.5px] text-[#374151] cursor-pointer py-2">
                    <input
                      type="checkbox"
                      checked={selected.requiresApprovalByDefault}
                      onChange={(e) =>
                        onUpdateAgent(selected.id, {
                          requiresApprovalByDefault: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-[#D1D5DB] text-[#1D4ED8]"
                    />
                    Require human approval
                  </label>
                </div>
              </div>

              <div>
                <label
                  htmlFor="agent-prompt-editor"
                  className="block text-[12px] font-medium text-[#374151] mb-1.5"
                >
                  System Instructions
                </label>
                <textarea
                  id="agent-prompt-editor"
                  rows={5}
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                  className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] text-[#111827] leading-relaxed focus:border-[#1D4ED8] focus:outline-none"
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[12px] text-[#15803D]">
                    {savedNotice ? "Instructions saved locally." : ""}
                  </span>
                  <button
                    type="button"
                    onClick={handleSavePrompt}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#1E40AF]"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save instructions
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] grid grid-cols-1 gap-4 sm:grid-cols-2 text-[12.5px]">
                <div>
                  <div className="font-semibold text-[#111827] mb-1">Tools</div>
                  <ul className="space-y-1 text-[#4B5563] list-disc pl-4">
                    {selected.tools.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#111827] mb-1">Permissions</div>
                  <ul className="space-y-1 text-[#4B5563] list-disc pl-4">
                    {selected.permissions.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-[13.5px] text-[#6B7280]">
              Select any specialist agent to inspect or customize its role.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
