import type { Tables } from "@/integrations/supabase/types";

export const stages = [
  { id: "جديد", label: "جديد", color: "bg-info", dotColor: "bg-blue-500" },
  { id: "تم التواصل", label: "تم التواصل", color: "bg-warning", dotColor: "bg-yellow-500" },
  { id: "قيد المتابعة", label: "قيد المتابعة", color: "bg-orange-500", dotColor: "bg-orange-500" },
  { id: "تم البيع", label: "تم البيع", color: "bg-success", dotColor: "bg-green-500" },
  { id: "خسارة", label: "خسارة", color: "bg-destructive", dotColor: "bg-red-500" },
];

export const defaultSalesReps = ["علي حسن", "محمد خالد", "سلمى عمر"];

export function calcLeadScore(lead: Tables<"leads">): number {
  let score = 0;
  if (lead.status === "قيد المتابعة") score += 40;
  else if (lead.status === "تم التواصل") score += 20;
  else if (lead.status === "تم البيع") score += 50;
  if (lead.notes && lead.notes.trim().length > 0) score += 20;
  if (lead.created_at) {
    const daysAgo = (Date.now() - new Date(lead.created_at).getTime()) / 86400000;
    if (daysAgo <= 7) score += 20;
  }
  if (lead.source === "Referral") score += 10;
  return Math.min(score, 100);
}

export function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

export function getScoreColor(score: number) {
  if (score >= 70) return { bg: "bg-green-500/15", text: "text-green-400", label: "Hot" };
  if (score >= 40) return { bg: "bg-yellow-500/15", text: "text-yellow-400", label: "Warm" };
  return { bg: "bg-red-500/15", text: "text-red-400", label: "Cold" };
}

export type SortOption = "score" | "date" | "status";
export type ViewMode = "kanban" | "table";

export const emptyLead = {
  name: "", phone: "", project: "", source: "", assigned_to: "", notes: "", status: "جديد",
};
