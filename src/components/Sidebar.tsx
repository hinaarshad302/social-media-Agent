import {
  LayoutDashboard,
  ShieldCheck,
  CalendarDays,
  Users,
  GitBranch,
  BarChart3,
  BookOpen,
  PlugZap,
  X,
} from "lucide-react";
import type { WorkspaceView } from "../types";

interface SidebarProps {
  activeView: WorkspaceView;
  onSelect: (view: WorkspaceView) => void;
  pendingApprovalCount: number;
  activeAgentCount: number;
  open: boolean;
  onClose: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "command-center", label: "Command Center", icon: LayoutDashboard },
  { id: "approvals", label: "Approvals", icon: ShieldCheck },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "agents", label: "Agent Team", icon: Users },
  { id: "workflows", label: "Workflows", icon: GitBranch },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "brand-voice", label: "Brand Voice", icon: BookOpen },
  { id: "integrations", label: "Integrations", icon: PlugZap },
];

export function Sidebar({
  activeView,
  onSelect,
  pendingApprovalCount,
  activeAgentCount,
  open,
  onClose,
}: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[#111827]/30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#E5E7EB] bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="24" height="24" rx="6" fill="#1D4ED8" />
              <path
                d="M7 15.5L10.5 9L13.5 13L17 8.5"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="8.5" r="1.5" fill="#FFFFFF" />
            </svg>
            <span className="font-display text-[15px] font-bold tracking-tight text-[#111827] whitespace-nowrap truncate">
              SociaFlow AI
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Workspace navigation">
          <div className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-[#EFF6FF] text-[#1D4ED8]"
                      : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[#1D4ED8]" : "text-[#6B7280]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === "approvals" && pendingApprovalCount > 0 && (
                    <span className="font-mono text-[11px] font-medium text-[#B45309] tabular-nums shrink-0">
                      {pendingApprovalCount}
                    </span>
                  )}
                  {item.id === "agents" && (
                    <span className="font-mono text-[11px] text-[#6B7280] tabular-nums shrink-0">
                      {activeAgentCount}/20
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-[#E5E7EB] p-4">
          <div className="flex items-center gap-3">
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#E5E7EB]">
              <img
                src="/src/assets/images/manager_avatar.jpg"
                alt="Workspace owner portrait"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-[#111827] truncate">
                SociaFlow Manager
              </div>
              <div className="text-[11.5px] text-[#6B7280] truncate">
                Human approval active
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
