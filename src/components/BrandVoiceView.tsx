import { useState } from "react";
import { Save } from "lucide-react";
import type { BrandVoiceProfile, OutputLanguage, PlatformId } from "../types";
import { PLATFORM_SPECS } from "../data/platforms";

interface BrandVoiceViewProps {
  profile: BrandVoiceProfile;
  onSave: (next: BrandVoiceProfile) => void;
}

const LANGUAGES: OutputLanguage[] = [
  "English",
  "Urdu",
  "Roman Urdu",
  "Bilingual (EN + UR)",
];

export function BrandVoiceView({ profile, onSave }: BrandVoiceViewProps) {
  const [draft, setDraft] = useState<BrandVoiceProfile>(profile);
  const [saved, setSaved] = useState(false);

  const togglePlatform = (id: PlatformId) => {
    setDraft((prev) => ({
      ...prev,
      preferredPlatforms: prev.preferredPlatforms.includes(id)
        ? prev.preferredPlatforms.filter((p) => p !== id)
        : [...prev.preferredPlatforms, id],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <h1 className="font-display text-[20px] font-semibold text-[#111827]">
          Brand Voice & Agent Governance
        </h1>
        <p className="mt-1 text-[13.5px] text-[#4B5563]">
          Shared context passed to every specialist agent so outputs stay consistent across platforms and languages.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
              Business / Brand Name
            </label>
            <input
              type="text"
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              placeholder="e.g., Lumina Skin Lab"
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
              Industry / Niche
            </label>
            <input
              type="text"
              value={draft.industry}
              onChange={(e) => setDraft({ ...draft, industry: e.target.value })}
              placeholder="e.g., Clean skincare, B2B SaaS, Fashion"
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
              Target Audience
            </label>
            <input
              type="text"
              value={draft.audience}
              onChange={(e) => setDraft({ ...draft, audience: e.target.value })}
              placeholder="Who are you speaking to? Include roles, regions, or pain points."
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
              Primary Business Goals
            </label>
            <textarea
              rows={2}
              value={draft.goals}
              onChange={(e) => setDraft({ ...draft, goals: e.target.value })}
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
              Brand Tone & Messaging Style
            </label>
            <textarea
              rows={3}
              value={draft.tone}
              onChange={(e) => setDraft({ ...draft, tone: e.target.value })}
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
              Guardrails / Things to Avoid
            </label>
            <textarea
              rows={3}
              value={draft.avoid}
              onChange={(e) => setDraft({ ...draft, avoid: e.target.value })}
              className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13.5px]"
            />
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#E5E7EB] space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-[#374151] mb-1.5">
                Default Output Language
              </label>
              <select
                value={draft.defaultLanguage}
                onChange={(e) =>
                  setDraft({ ...draft, defaultLanguage: e.target.value as OutputLanguage })
                }
                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13.5px]"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="text-[12.5px] font-medium text-[#374151] mb-2">
              Default Priority Platforms
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORM_SPECS.map((spec) => {
                const active = draft.preferredPlatforms.includes(spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => togglePlatform(spec.id)}
                    className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium border whitespace-nowrap ${
                      active
                        ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
                    }`}
                  >
                    {spec.id}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#E5E7EB] space-y-3">
          <div className="font-display text-[14.5px] font-semibold text-[#111827]">
            Orchestration Policies
          </div>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.freeFirstRouting}
              onChange={(e) => setDraft({ ...draft, freeFirstRouting: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#1D4ED8]"
            />
            <div>
              <div className="text-[13.5px] font-medium text-[#111827]">
                Free-first model preference
              </div>
              <div className="text-[12.5px] text-[#4B5563]">
                Prioritizes Gemini Helium and Gemini 3.5 Flash Lite with automatic fallback on rate limits.
              </div>
            </div>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.strictApprovalMode}
              onChange={(e) => setDraft({ ...draft, strictApprovalMode: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#1D4ED8]"
            />
            <div>
              <div className="text-[13.5px] font-medium text-[#111827]">
                Strict human approval mode
              </div>
              <div className="text-[12.5px] text-[#4B5563]">
                Forces campaign schedules, publishing drafts, community replies, and automations to pause for human review.
              </div>
            </div>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enableSearchGrounding}
              onChange={(e) => setDraft({ ...draft, enableSearchGrounding: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#1D4ED8]"
            />
            <div>
              <div className="text-[13.5px] font-medium text-[#111827]">
                Allow Google Search grounding for Research & Competitor agents
              </div>
              <div className="text-[12.5px] text-[#4B5563]">
                Attaches clickable public web citations when researching trends or topics.
              </div>
            </div>
          </label>
        </div>

        <div className="mt-6 pt-5 border-t border-[#E5E7EB] flex items-center justify-between">
          <span className="text-[12.5px] text-[#15803D]">
            {saved ? "Brand voice & policies saved locally." : ""}
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#1E40AF]"
          >
            <Save className="w-4 h-4" />
            Save profile
          </button>
        </div>
      </div>
    </form>
  );
}
