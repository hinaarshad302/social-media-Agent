import { useState } from "react";
import { ArrowUpRight, Info } from "lucide-react";
import { SAMPLE_ANALYTICS_ROWS } from "../data/seedData";
import type { ExecutionRun } from "../types";

interface AnalyticsViewProps {
  runs: ExecutionRun[];
  onAnalyzeWithAgent: (prompt: string) => void;
}

export function AnalyticsView({
  runs,
  onAnalyzeWithAgent,
}: AnalyticsViewProps) {
  const [dataMode, setDataMode] = useState<"real" | "sample">("sample");

  const maxImpressions = Math.max(...SAMPLE_ANALYTICS_ROWS.map((r) => r.impressions));

  const totalCompletedTasks = runs.reduce(
    (sum, r) =>
      sum + r.tasks.filter((t) => t.status === "Completed" || t.status === "Waiting for Approval").length,
    0
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-[20px] font-semibold text-[#111827]">
              Analytics & Growth Insights
            </h1>
            <p className="mt-1 text-[13.5px] text-[#4B5563]">
              Strict provenance separation: real account metrics, public benchmarks, estimates, and sample demo data are never mixed or fabricated.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#F3F4F6] p-1 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setDataMode("real")}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap ${
                dataMode === "real"
                  ? "bg-white text-[#111827] shadow-sm"
                  : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              Real Account Data (0)
            </button>
            <button
              type="button"
              onClick={() => setDataMode("sample")}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap ${
                dataMode === "sample"
                  ? "bg-white text-[#111827] shadow-sm"
                  : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              Sample Demo Preview
            </button>
          </div>
        </div>
      </div>

      {/* Real Workspace Activity Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="text-[12px] text-[#6B7280]">Orchestrator Runs (Real Local Data)</div>
          <div className="mt-1 font-display text-[28px] font-semibold text-[#111827] tabular-nums">
            {runs.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="text-[12px] text-[#6B7280]">Specialist Tasks Drafted (Real Local Data)</div>
          <div className="mt-1 font-display text-[28px] font-semibold text-[#111827] tabular-nums">
            {totalCompletedTasks}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="text-[12px] text-[#6B7280]">Connected Social Accounts</div>
          <div className="mt-1 font-display text-[28px] font-semibold text-[#111827] tabular-nums">
            0
          </div>
        </div>
      </div>

      {dataMode === "real" ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-10 text-center space-y-3">
          <div className="font-display text-[16px] font-semibold text-[#111827]">
            No live social analytics connected yet
          </div>
          <p className="text-[13.5px] text-[#4B5563] max-w-lg mx-auto">
            SociaFlow AI refuses to fabricate performance numbers. Connect official OAuth APIs (Meta Insights, YouTube Analytics, LinkedIn Marketing API) in Integrations, or paste real CSV metrics into the Command Center for the Analytics Agent to interpret.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#D97706]/35 bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
            <Info className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              <strong>Sample Demo Data Only:</strong> The rows below illustrate how SociaFlow AI compares platforms once real data is supplied. Do not use these placeholder numbers for reporting.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h2 className="font-display text-[15px] font-semibold text-[#111827]">
                  Platform Comparison (Demo Format)
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onAnalyzeWithAgent(
                      `Analyze this clearly labeled SAMPLE DEMO dataset using the Analytics Agent and Reporting Agent. Note explicitly that it is sample data and recommend experiments to validate on real accounts:\n${SAMPLE_ANALYTICS_ROWS.map((r) => `- ${r.platform} (${r.format}): ${r.impressions} impressions, ${r.engagementRate}% engagement, ${r.saves} saves`).join("\n")}`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                >
                  Send to Analytics Agent
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] border-collapse">
                  <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold text-[#111827]">Platform</th>
                      <th className="px-4 py-2.5 font-semibold text-[#111827]">Format</th>
                      <th className="px-4 py-2.5 font-semibold text-[#111827] text-right">Impressions</th>
                      <th className="px-4 py-2.5 font-semibold text-[#111827] text-right">Eng. Rate</th>
                      <th className="px-4 py-2.5 font-semibold text-[#111827] text-right">Saves</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {SAMPLE_ANALYTICS_ROWS.map((row) => (
                      <tr key={row.platform} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-2.5 font-medium text-[#111827]">{row.platform}</td>
                        <td className="px-4 py-2.5 text-[#4B5563]">{row.format}</td>
                        <td className="px-4 py-2.5 font-mono text-right text-[#111827] tabular-nums">
                          {row.impressions.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-right text-[#111827] tabular-nums">
                          {row.engagementRate.toFixed(1)}%
                        </td>
                        <td className="px-4 py-2.5 font-mono text-right text-[#111827] tabular-nums">
                          {row.saves.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
              <h2 className="font-display text-[15px] font-semibold text-[#111827]">
                Relative Reach Distribution (Demo)
              </h2>
              <div className="space-y-3.5">
                {SAMPLE_ANALYTICS_ROWS.map((row) => {
                  const pct = Math.round((row.impressions / maxImpressions) * 100);
                  return (
                    <div key={row.platform} className="space-y-1">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-medium text-[#111827]">{row.platform}</span>
                        <span className="font-mono text-[#4B5563] tabular-nums">
                          {row.impressions.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1D4ED8]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="pt-2 border-t border-[#E5E7EB] text-[12px] text-[#6B7280]">
                Data label: Sample Demo Data · Zero real social account reads executed.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
