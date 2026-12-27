import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import type { TaskStatus } from "../types";

interface StatusLabelProps {
  status: TaskStatus | "Pending" | "Approved" | "Rejected" | "Revision Requested" | "Draft" | "Approved (Not Published)" | "Skipped";
  className?: string;
}

export function StatusLabel({ status, className = "" }: StatusLabelProps) {
  switch (status) {
    case "Completed":
    case "Approved":
      return (
        <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#15803D] whitespace-nowrap shrink-0 ${className}`}>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    case "Approved (Not Published)":
      return (
        <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#15803D] whitespace-nowrap shrink-0 ${className}`}>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    case "In Progress":
      return (
        <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1D4ED8] whitespace-nowrap shrink-0 ${className}`}>
          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" aria-hidden="true" />
          {status}
        </span>
      );
    case "Waiting for Approval":
    case "Pending":
    case "Revision Requested":
      return (
        <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#B45309] whitespace-nowrap shrink-0 ${className}`}>
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    case "Failed":
    case "Rejected":
      return (
        <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#B91C1C] whitespace-nowrap shrink-0 ${className}`}>
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    case "Planned":
    case "Draft":
    case "Skipped":
    default:
      return (
        <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-[#4B5563] whitespace-nowrap shrink-0 ${className}`}>
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
  }
}
