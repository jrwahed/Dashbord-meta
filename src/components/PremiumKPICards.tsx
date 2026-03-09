import {
  DollarSign,
  Users,
  Target,
  TrendingUp,
  MoreHorizontal,
  Shield,
  BarChart2,
  Zap,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface BadgeInfo {
  label: string;
  colorClass: string;
}

interface KPICardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  isLoading?: boolean;
  iconColorClass?: string;
  badge?: BadgeInfo | null;
}

function KPICard({ title, value, icon: Icon, isLoading, iconColorClass, badge }: KPICardProps) {
  const iconColor = iconColorClass || "bg-primary/10 border-primary/20 text-primary";

  return (
    <div className="bg-card border border-border rounded-xl p-5 card-glow animate-fade-in-up relative overflow-hidden group">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${iconColor}`}>
            <Icon className="h-5 w-5" />
          </div>
          <span className="text-sm text-muted-foreground font-medium">{title}</span>
        </div>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      <div className="mb-3">
        {isLoading ? (
          <Skeleton className="h-9 w-32" />
        ) : (
          <span className="text-3xl font-bold text-foreground tracking-tight font-mono">
            {value}
          </span>
        )}
      </div>

      {badge && (
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${badge.colorClass}`}>
            {badge.label}
          </span>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary/60 via-primary/20 to-transparent" />
    </div>
  );
}

const fmt = (n: number) => n.toLocaleString("en", { maximumFractionDigits: 0 });

interface PremiumKPICardsProps {
  totalSpend?: number;
  totalLeads?: number;
  cpl?: number;
  conversionRate?: number;
  dealsClosed?: number;
  revenue?: number;
  avgCostPerSale?: number;
  roas?: number;
  isLoading?: boolean;
}

export function PremiumKPICards({
  totalSpend = 0, totalLeads = 0, cpl = 0, conversionRate = 0,
  dealsClosed = 0, revenue = 0, avgCostPerSale = 0, roas = 0,
  isLoading,
}: PremiumKPICardsProps) {
  const cplBadge: BadgeInfo = cpl === 0
    ? { label: "لا توجد بيانات", colorClass: "bg-muted text-muted-foreground" }
    : cpl < 420
      ? { label: "أفضل من السوق", colorClass: "bg-success/15 text-success" }
      : { label: "أعلى من السوق", colorClass: "bg-destructive/15 text-destructive" };

  const convBadge: BadgeInfo = conversionRate === 0
    ? { label: "لا توجد بيانات", colorClass: "bg-muted text-muted-foreground" }
    : conversionRate > 15
      ? { label: "أعلى من المعدل", colorClass: "bg-success/15 text-success" }
      : { label: "أقل من المعدل", colorClass: "bg-destructive/15 text-destructive" };

  const roasBadge: BadgeInfo = roas === 0
    ? { label: "لا توجد بيانات", colorClass: "bg-muted text-muted-foreground" }
    : roas > 10
      ? { label: "Excellent", colorClass: "bg-primary/15 text-primary" }
      : roas > 5
        ? { label: "Good", colorClass: "bg-warning/15 text-warning" }
        : { label: "Poor", colorClass: "bg-destructive/15 text-destructive" };

  const kpiData: KPICardProps[] = [
    { title: "Total Spend", value: `${fmt(totalSpend)} EGP`, icon: DollarSign, badge: { label: "إجمالي الإنفاق", colorClass: "bg-muted text-muted-foreground" } },
    { title: "Total Leads", value: fmt(totalLeads), icon: Users, badge: { label: `متوسط CPL: ${totalLeads > 0 ? fmt(cpl) : '—'} EGP`, colorClass: "bg-primary/15 text-primary" } },
    { title: "Cost per Lead", value: totalLeads === 0 ? "لا توجد ليدز" : `${fmt(cpl)} EGP`, icon: Target, badge: cplBadge },
    { title: "Conversion Rate", value: totalLeads === 0 ? "لا توجد بيانات" : `${conversionRate.toFixed(1)}%`, icon: TrendingUp, badge: convBadge },
    { title: "Deals Closed", value: fmt(dealsClosed), icon: Shield, badge: { label: `من ${fmt(totalLeads)} ليد`, colorClass: "bg-primary/15 text-primary" } },
    { title: "Revenue Generated", value: `${fmt(revenue)} EGP`, icon: TrendingUp, badge: { label: "متوسط صفقة: 500K EGP", colorClass: "bg-muted text-muted-foreground" } },
    { title: "Avg Cost Per Sale", value: `${fmt(avgCostPerSale)} EGP`, icon: BarChart2, iconColorClass: "bg-orange-500/10 border-orange-500/20 text-orange-400", badge: avgCostPerSale === 0 ? { label: "لا توجد بيانات", colorClass: "bg-muted text-muted-foreground" } : null },
    { title: "ROAS", value: `${roas.toFixed(1)}x`, icon: Zap, iconColorClass: "bg-teal-500/10 border-teal-500/20 text-teal-400", badge: roasBadge },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 stagger-children">
      {kpiData.map((kpi) => (
        <KPICard key={kpi.title} {...kpi} isLoading={isLoading} />
      ))}
    </div>
  );
}
