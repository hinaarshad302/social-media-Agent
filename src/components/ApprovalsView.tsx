import { useState } from "react";
import { ShieldCheck, Check, X, RotateCcw } from "lucide-react";
import type { ApprovalItem } from "../types";
import { StatusLabel } from "./StatusLabel";

interface ApprovalsViewProps {
  items: ApprovalItem[];
  onDecide: (
    id: string,
    status: "Approved" | "Rejected" | "Revision Requested",
    note: string
  ) => void;
  onGoToCommandCenter: () => void;
}

export function ApprovalsView({
  items,
  onDecide,
  onGoToCommandCenter,
}: ApprovalsViewProps) {
  const [filter, setFilter] = useState<
    "All" | "Pending" | "Approved" | "Revision Requested" | "Rejected"
  >("All");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const filtered =
    filter === "All" ? items : items.filter((i) => i.status === filter);

  const counts = {
    All: items.length,
    Pending: items.filter((i) => i.status === "Pending").length,
    Approved: items.filter((i) => i.status === "Approved").length,
    "Revision Requested": items.filter((i) => i.status === "Revision Requested").length,
    Rejected: items.filter((i) => i.status === "Rejected").length,
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-[20px] font-semibold text-[#111827]">
              Human Approval Gate
            </h1>
            <p className="mt-1 text-[13.5px] text-[#4B5563]">
              Nothing is published, sent, purchased, or connected automatically. Every external action waits here for explicit review.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#15803D] shrink-0">
            <ShieldCheck className="w-4 h-4" />
            Human-in-the-loop enforced
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex flex-wrap gap-1.5">
          {(["All", "Pending", "Approved", "Revision Requested", "Rejected"] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  filter === tab
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            )
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-10 text-center space-y-3">
          <div className="font-display text-[16px] font-semibold text-[#111827]">
            {items.length === 0 ? "No approval requests yet" : "No items match this filter"}
          </div>
          <p className="text-[13.5px] text-[#6B7280] max-w-md mx-auto">
            Run a campaign or publishing task from the Command Center. Any proposed external action will pause here automatically for your sign-off.
          </p>
          <button
            type="button"
            onClick={onGoToCommandCenter}
            className="inline-flex items-center rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
          >
            Go to Command Center
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const noteValue = notes[item.id] ?? item.decisionNote ?? "";
            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280]">
                      <span className="font-medium text-[#111827]">{item.actionType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.platform}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.riskLevel === "High"
                            ? "text-[#B91C1C] font-medium"
                            : item.riskLevel === "Medium"
                            ? "text-[#B45309] font-medium"
                            : "text-[#4B5563]"
                        }
                      >
                        {item.riskLevel} risk
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.runTitle}</span>
                    </div>
                    <h2 className="font-display text-[16px] font-semibold text-[#111827]">
                      {item.title}
                    </h2>
                    <p className="text-[13.5px] text-[#4B5563]">{item.summary}</p>
                  </div>
                  <StatusLabel status={item.status} />
                </div>

                <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-[13px] text-[#374151] whitespace-pre-wrap leading-relaxed">
                  {item.draftPreview}
                </div>

                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between pt-2 border-t border-[#F3F4F6]">
                  <input
                    type="text"
                    value={noteValue}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Optional reviewer note (e.g., tweak headline before scheduling)"
                    className="flex-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDecide(item.id, "Approved", noteValue)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#166534] whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve draft
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecide(item.id, "Revision Requested", noteValue)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Request edits
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecide(item.id, "Rejected", noteValue)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626]/30 bg-white px-3 py-2 text-[12.5px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>

                {item.decidedAt && (
                  <div className="text-[11.5px] text-[#6B7280] font-mono">
                    Reviewed {new Date(item.decidedAt).toLocaleString()} · External publish remains disabled without official OAuth.
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
