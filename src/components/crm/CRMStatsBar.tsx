import { Users, TrendingUp, Activity, Minus, CheckCircle } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { calcLeadScore } from "./crmUtils";

interface Props {
  leads: Tables<"leads">[];
}

export function CRMStatsBar({ leads }: Props) {
  const scores = leads.map(calcLeadScore);
  const hot = scores.filter(s => s >= 70).length;
  const warm = scores.filter(s => s >= 40 && s < 70).length;
  const cold = scores.filter(s => s < 40).length;
  const closed = leads.filter(l => l.status === "تم البيع").length;

  const stats = [
    { val: leads.length, label: "Total Leads", icon: Users, iconColor: "text-foreground" },
    { val: hot, label: "Hot Leads", icon: TrendingUp, iconColor: "text-red-400" },
    { val: warm, label: "Warm Leads", icon: Activity, iconColor: "text-yellow-400" },
    { val: cold, label: "Cold Leads", icon: Minus, iconColor: "text-muted-foreground" },
    { val: closed, label: "Closed", icon: CheckCircle, iconColor: "text-green-400" },
  ];

  return (
    <div className="grid grid-cols-5 gap-3 mb-5">
      {stats.map(s => (
        <div key={s.label} className="bg-card border border-border rounded-xl p-4 card-glow hover:border-primary/20 transition-all">
          <div className="flex items-center justify-between mb-2">
            <s.icon className={`h-4.5 w-4.5 ${s.iconColor}`} />
            <span className="text-2xl font-bold text-foreground">{s.val}</span>
          </div>
          <p className="text-xs text-muted-foreground">{s.label}</p>
        </div>
      ))}
    </div>
  );
}
