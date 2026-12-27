import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { CalendarEntry, PlatformId } from "../types";
import { PLATFORM_SPECS } from "../data/platforms";
import { StatusLabel } from "./StatusLabel";

interface CalendarViewProps {
  entries: CalendarEntry[];
  onAddEntry: (entry: Omit<CalendarEntry, "id">) => void;
  onUpdateStatus: (
    id: string,
    status: CalendarEntry["status"]
  ) => void;
  onDeleteEntry: (id: string) => void;
}

export function CalendarView({
  entries,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
}: CalendarViewProps) {
  const [platformFilter, setPlatformFilter] = useState<"All" | PlatformId>("All");
  const [showAddForm, setShowAddForm] = useState(false);

  const [dayLabel, setDayLabel] = useState("Day 1");
  const [scheduledDate, setScheduledDate] = useState("2027-01-05");
  const [platform, setPlatform] = useState<PlatformId>("Instagram");
  const [format, setFormat] = useState("Carousel (4:5)");
  const [hook, setHook] = useState("");
  const [captionPreview, setCaptionPreview] = useState("");

  const filtered =
    platformFilter === "All"
      ? entries
      : entries.filter((e) => e.platform === platformFilter);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hook.trim()) return;
    onAddEntry({
      dayLabel: dayLabel.trim() || "Scheduled",
      scheduledDate,
      platform,
      format: format.trim() || "Post",
      hook: hook.trim(),
      captionPreview: captionPreview.trim() || "Draft caption pending copywriting review.",
      status: "Waiting for Approval",
      source: "Manual",
    });
    setHook("");
    setCaptionPreview("");
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-[20px] font-semibold text-[#111827]">
              Campaign & Publishing Calendar
            </h1>
            <p className="mt-1 text-[13.5px] text-[#4B5563]">
              Draft schedule only — no social media accounts are connected, so nothing posts externally until official OAuth and human sign-off are complete.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add draft
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setPlatformFilter("All")}
            className={`rounded-md px-3 py-1.5 text-[12px] font-medium border whitespace-nowrap ${
              platformFilter === "All"
                ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
            }`}
          >
            All ({entries.length})
          </button>
          {PLATFORM_SPECS.map((spec) => {
            const count = entries.filter((e) => e.platform === spec.id).length;
            if (count === 0) return null;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => setPlatformFilter(spec.id)}
                className={`rounded-md px-3 py-1.5 text-[12px] font-medium border whitespace-nowrap ${
                  platformFilter === spec.id
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
                }`}
              >
                {spec.id} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4"
        >
          <div className="font-display text-[15px] font-semibold text-[#111827]">
            New Draft Slot
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Label
              </label>
              <input
                type="text"
                value={dayLabel}
                onChange={(e) => setDayLabel(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Target Date
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PlatformId)}
                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px]"
              >
                {PLATFORM_SPECS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1">
                Format
              </label>
              <input
                type="text"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                placeholder="Reel, Carousel, Thread…"
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1">
              Hook / Post Concept
            </label>
            <input
              type="text"
              required
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              placeholder="Write the opening angle or headline"
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1">
              Caption Draft
            </label>
            <textarea
              rows={2}
              value={captionPreview}
              onChange={(e) => setCaptionPreview(e.target.value)}
              placeholder="Optional caption or visual notes"
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px]"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F3F4F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
            >
              Save draft
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th className="px-4 py-3 font-semibold text-[#111827] whitespace-nowrap">Schedule</th>
                <th className="px-4 py-3 font-semibold text-[#111827] whitespace-nowrap">Platform / Format</th>
                <th className="px-4 py-3 font-semibold text-[#111827]">Content Hook & Draft</th>
                <th className="px-4 py-3 font-semibold text-[#111827] whitespace-nowrap">Status</th>
                <th className="px-4 py-3 font-semibold text-[#111827] text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <div className="font-mono text-[12px] font-medium text-[#111827] tabular-nums">
                      {entry.scheduledDate}
                    </div>
                    <div className="text-[11.5px] text-[#6B7280]">{entry.dayLabel}</div>
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <div className="font-medium text-[#111827]">{entry.platform}</div>
                    <div className="text-[12px] text-[#6B7280]">{entry.format}</div>
                  </td>
                  <td className="px-4 py-3 align-top min-w-[260px]">
                    <div className="font-medium text-[#111827]">{entry.hook}</div>
                    <div className="text-[12.5px] text-[#4B5563] mt-0.5 line-clamp-2">
                      {entry.captionPreview}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <StatusLabel status={entry.status} />
                  </td>
                  <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <select
                        aria-label={`Change status for ${entry.hook}`}
                        value={entry.status}
                        onChange={(e) =>
                          onUpdateStatus(
                            entry.id,
                            e.target.value as CalendarEntry["status"]
                          )
                        }
                        className="rounded-md border border-[#D1D5DB] bg-white px-2 py-1 text-[12px] text-[#374151]"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Waiting for Approval">Waiting for Approval</option>
                        <option value="Approved (Not Published)">Approved (Not Published)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        aria-label={`Remove ${entry.hook}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[13.5px] text-[#6B7280]">
                    No calendar entries for this platform yet. Run a campaign plan or add a draft above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
