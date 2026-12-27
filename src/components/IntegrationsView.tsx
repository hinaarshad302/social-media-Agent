import { CheckCircle2, AlertCircle } from "lucide-react";
import { PLATFORM_SPECS, PROVIDER_MODEL_SPECS } from "../data/platforms";

interface IntegrationsViewProps {
  geminiConfigured: boolean | null;
}

export function IntegrationsView({ geminiConfigured }: IntegrationsViewProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <h1 className="font-display text-[20px] font-semibold text-[#111827]">
          Platforms, Models & Deployment Status
        </h1>
        <p className="mt-1 text-[13.5px] text-[#4B5563]">
          Transparent view of what is live right now versus which official OAuth integrations, paid keys, or external providers still require setup.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-[#E5E7EB] pt-5">
          <div>
            <div className="text-[12px] text-[#6B7280]">Gemini Runtime (Server-Side)</div>
            <div className="mt-1 flex items-center gap-1.5 text-[13.5px] font-semibold text-[#111827]">
              {geminiConfigured ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                  Configured
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-[#B45309]" />
                  {geminiConfigured === null ? "Checking…" : "Needs Secret"}
                </>
              )}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#6B7280]">Data Storage Mode</div>
            <div className="mt-1 text-[13.5px] font-semibold text-[#111827]">
              Local browser storage (Cloud sync declined)
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#6B7280]">Connected Social OAuth Accounts</div>
            <div className="mt-1 text-[13.5px] font-semibold text-[#111827] tabular-nums">
              0 of 9 connected
            </div>
          </div>
        </div>
      </div>

      {/* Multi-provider AI Model Architecture */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB]">
          <h2 className="font-display text-[15px] font-semibold text-[#111827]">
            Multi-Provider AI Model Matrix
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Free-first routing executes Gemini Helium and Gemini 3.5 Flash Lite server-side today. External providers remain unconfigured until backend API keys are added.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th className="px-4 py-2.5 font-semibold text-[#111827] whitespace-nowrap">Model</th>
                <th className="px-4 py-2.5 font-semibold text-[#111827] whitespace-nowrap">Provider</th>
                <th className="px-4 py-2.5 font-semibold text-[#111827] whitespace-nowrap">Tier / Status</th>
                <th className="px-4 py-2.5 font-semibold text-[#111827]">Best Used For & Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {PROVIDER_MODEL_SPECS.map((m) => (
                <tr key={m.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <div className="font-medium text-[#111827]">{m.displayName}</div>
                    <div className="font-mono text-[11.5px] text-[#6B7280]">{m.id}</div>
                  </td>
                  <td className="px-4 py-3 align-top text-[#4B5563] whitespace-nowrap">
                    {m.provider}
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <div
                      className={`text-[12px] font-medium ${
                        m.status === "Active Runtime"
                          ? "text-[#15803D]"
                          : "text-[#6B7280]"
                      }`}
                    >
                      {m.status}
                    </div>
                    <div className="text-[11.5px] text-[#6B7280]">{m.tier}</div>
                  </td>
                  <td className="px-4 py-3 align-top text-[#374151] min-w-[260px]">
                    <div>{m.bestFor}</div>
                    <div className="text-[12px] text-[#6B7280] mt-0.5">{m.costNote}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 9 Social Media Platforms Matrix */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB]">
          <h2 className="font-display text-[15px] font-semibold text-[#111827]">
            Supported Social Media Platforms (9)
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Official API & OAuth requirements only. No account is accessed or published to until explicitly authorized.
          </p>
        </div>
        <div className="divide-y divide-[#E5E7EB]">
          {PLATFORM_SPECS.map((spec) => (
            <div
              key={spec.id}
              className="px-5 py-4 grid grid-cols-1 gap-3 lg:grid-cols-12"
            >
              <div className="lg:col-span-3">
                <div className="text-[14.5px] font-semibold text-[#111827]">
                  {spec.id}
                </div>
                <div className="text-[12px] text-[#6B7280] mt-0.5">
                  {spec.connectionStatus}
                </div>
              </div>
              <div className="lg:col-span-5 space-y-1 text-[12.5px] text-[#4B5563]">
                <div>
                  <span className="font-medium text-[#111827]">Formats: </span>
                  {spec.primaryFormats.join(", ")}
                </div>
                <div>
                  <span className="font-medium text-[#111827]">Captions: </span>
                  {spec.captionGuidance}
                </div>
                <div>
                  <span className="font-medium text-[#111827]">Video: </span>
                  {spec.videoSpec}
                </div>
              </div>
              <div className="lg:col-span-4 space-y-1 text-[12.5px] text-[#4B5563]">
                <div>
                  <span className="font-medium text-[#111827]">OAuth scopes: </span>
                  <span className="font-mono text-[11.5px]">
                    {spec.oauthScopesNeeded.join(", ")}
                  </span>
                </div>
                <div className="text-[12px] text-[#6B7280]">{spec.apiNotes}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
