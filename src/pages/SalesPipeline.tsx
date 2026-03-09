import { useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useLeadsData, useCampaignsData } from "@/hooks/useDashboardData";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ErrorState";
import { DollarSign, TrendingUp, CheckCircle, ArrowRight, GitBranch } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtNum, fmtCurrency, fmtPct } from "@/lib/formatters";

const stageList = [
  { id: "جديد", label: "جديد", color: "bg-info" },
  { id: "تم التواصل", label: "تم التواصل", color: "bg-warning" },
  { id: "قيد المتابعة", label: "قيد المتابعة", color: "bg-orange-500" },
  { id: "تم البيع", label: "تم البيع", color: "bg-success" },
];

const DEAL_VALUE = 500000;

function ValueCard({ icon: Icon, label, value, iconColor, isLoading }: {
  icon: React.ElementType; label: string; value: string; iconColor?: string; isLoading?: boolean;
}) {
  const ic = iconColor || "bg-primary/10 border-primary/20 text-primary";
  return (
    <div className="bg-card border border-border rounded-xl p-5 card-glow animate-fade-in-up relative overflow-hidden">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${ic}`}>
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-sm text-muted-foreground font-medium">{label}</span>
      </div>
      {isLoading ? <Skeleton className="h-9 w-28" /> : (
        <span className="text-3xl font-bold text-foreground tracking-tight font-mono">{value}</span>
      )}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary/60 via-primary/20 to-transparent" />
    </div>
  );
}

const SalesPipeline = () => {
  const { data: leads = [], isLoading, error, refetch } = useLeadsData();
  const { data: campaigns = [] } = useCampaignsData();
  const { orgId } = useAuth();
  useRealtimeSubscription("leads", ["leads"], "pipeline-leads-rt");

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    leads.forEach(l => { const s = l.status || "جديد"; counts[s] = (counts[s] || 0) + 1; });
    return counts;
  }, [leads]);

  const lostCount = stageCounts["خسارة"] || 0;
  const activeLeads = leads.filter(l => l.status !== "خسارة" && l.status !== "تم البيع").length;
  const qualifiedLeads = leads.filter(l => l.status === "قيد المتابعة" || l.status === "تم التواصل").length;
  const closedCount = stageCounts["تم البيع"] || 0;

  const conversions = useMemo(() => {
    const order = ["جديد", "تم التواصل", "قيد المتابعة", "تم البيع"];
    const result: { from: string; to: string; rate: number }[] = [];
    for (let i = 0; i < order.length - 1; i++) {
      const fromCount = order.slice(i).reduce((sum, s) => sum + (stageCounts[s] || 0), 0);
      const toCount = order.slice(i + 1).reduce((sum, s) => sum + (stageCounts[s] || 0), 0);
      result.push({ from: order[i], to: order[i + 1], rate: fromCount > 0 ? (toCount / fromCount) * 100 : 0 });
    }
    const overallRate = leads.length > 0 ? (closedCount / leads.length) * 100 : 0;
    return { stages: result, overall: overallRate };
  }, [stageCounts, leads.length, closedCount]);

  const performers = useMemo(() => {
    const reps: Record<string, { assigned: number; closed: number }> = {};
    leads.forEach(l => {
      const rep = l.assigned_to;
      if (!rep) return;
      if (!reps[rep]) reps[rep] = { assigned: 0, closed: 0 };
      reps[rep].assigned++;
      if (l.status === "تم البيع") reps[rep].closed++;
    });
    return Object.entries(reps)
      .map(([name, d]) => ({ name, ...d, rate: d.assigned > 0 ? (d.closed / d.assigned) * 100 : 0, revenue: d.closed * DEAL_VALUE }))
      .sort((a, b) => b.closed - a.closed);
  }, [leads]);

  if (!orgId) {
    return (
      <DashboardLayout title="Sales Pipeline" subtitle="Visual pipeline funnel">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Sales Pipeline" subtitle="Visual pipeline funnel">
        <ErrorState message="حدث خطأ أثناء تحميل بيانات Pipeline" onRetry={refetch} />
      </DashboardLayout>
    );
  }

  const maxCount = Math.max(...stageList.map(s => stageCounts[s.id] || 0), 1);

  return (
    <DashboardLayout title="Sales Pipeline" subtitle="Visual pipeline funnel">
      <div className="space-y-6">
        {/* Pipeline Funnel */}
        <div className="bg-card border border-border rounded-xl p-6 card-glow">
          <h3 className="text-sm font-semibold text-foreground mb-5 uppercase tracking-wider">Pipeline Funnel</h3>
          {isLoading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : leads.length === 0 ? (
            <div className="py-12 text-center">
              <GitBranch className="h-12 w-12 text-muted-foreground/20 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground" dir="rtl">لا توجد بيانات pipeline حتى الآن</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stageList.map((stage, i) => {
                const count = stageCounts[stage.id] || 0;
                const pct = leads.length > 0 ? (count / leads.length) * 100 : 0;
                const barWidth = maxCount > 0 ? Math.max((count / maxCount) * 100, 8) : 8;

                return (
                  <div key={stage.id} className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground w-28 text-right shrink-0">{stage.label}</span>
                    <div className="flex-1">
                      <div className="h-10 bg-secondary/30 rounded-lg overflow-hidden relative">
                        <div
                          className={cn("h-full rounded-lg flex items-center px-3 transition-all duration-700", stage.color)}
                          style={{ width: `${barWidth}%` }}
                        >
                          <span className="text-xs font-bold text-background">{fmtNum(count)}</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono w-14 shrink-0">{fmtPct(pct)}</span>
                  </div>
                );
              })}

              <div className="flex items-center gap-4 mt-2 pt-2 border-t border-border/30">
                <span className="text-sm text-muted-foreground w-28 text-right shrink-0">خسارة</span>
                <div className="flex-1">
                  <div className="h-10 bg-secondary/30 rounded-lg overflow-hidden">
                    <div
                      className="h-full bg-destructive/70 rounded-lg flex items-center px-3 transition-all duration-700"
                      style={{ width: `${maxCount > 0 ? Math.max((lostCount / maxCount) * 100, lostCount > 0 ? 8 : 0) : 0}%` }}
                    >
                      <span className="text-xs font-bold text-destructive-foreground">{fmtNum(lostCount)}</span>
                    </div>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground font-mono w-14 shrink-0">{leads.length > 0 ? fmtPct((lostCount / leads.length) * 100) : "0%"}</span>
              </div>
            </div>
          )}
        </div>

        {/* Pipeline Value Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-children">
          <ValueCard icon={DollarSign} label="Total Pipeline Value" value={fmtCurrency(activeLeads * DEAL_VALUE)} isLoading={isLoading} />
          <ValueCard icon={TrendingUp} label="Expected Close Value" value={fmtCurrency(qualifiedLeads * DEAL_VALUE * 0.3)} isLoading={isLoading} iconColor="bg-orange-500/10 border-orange-500/20 text-orange-400" />
          <ValueCard icon={CheckCircle} label="Closed Value" value={fmtCurrency(closedCount * DEAL_VALUE)} isLoading={isLoading} iconColor="bg-green-500/10 border-green-500/20 text-green-400" />
        </div>

        {/* Conversion Rates */}
        <div className="bg-card border border-border rounded-xl p-6 card-glow">
          <h3 className="text-sm font-semibold text-foreground mb-4 uppercase tracking-wider">Conversion Rates</h3>
          <div className="space-y-3">
            {conversions.stages.map(c => (
              <div key={`${c.from}-${c.to}`} className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                <span className="text-sm text-muted-foreground w-32 text-right shrink-0">{c.from}</span>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm text-muted-foreground w-32 shrink-0">{c.to}</span>
                <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden min-w-[80px]">
                  <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${c.rate}%` }} />
                </div>
                <span className="text-sm font-bold text-foreground font-mono w-16 text-right">{fmtPct(c.rate)}</span>
              </div>
            ))}
            <div className="flex items-center gap-3 pt-3 border-t border-border/30 flex-wrap sm:flex-nowrap">
              <span className="text-sm font-semibold text-foreground w-32 text-right">Overall</span>
              <ArrowRight className="h-4 w-4 text-primary shrink-0" />
              <span className="text-sm font-semibold text-foreground w-32">Close Rate</span>
              <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden min-w-[80px]">
                <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${conversions.overall}%` }} />
              </div>
              <span className="text-sm font-bold text-primary font-mono w-16 text-right">{fmtPct(conversions.overall)}</span>
            </div>
          </div>
        </div>

        {/* Top Performers */}
        <div className="border border-border rounded-xl overflow-hidden bg-card">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">Top Performers</h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/40 hover:bg-secondary/40">
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Leads Assigned</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Deals Closed</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Conversion Rate</TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [...Array(3)].map((_, i) => (
                    <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
                  ))
                ) : performers.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground" dir="rtl">لا توجد بيانات pipeline حتى الآن</TableCell></TableRow>
                ) : (
                  performers.map((p, i) => (
                    <TableRow key={p.name} className="hover:bg-secondary/20 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center text-xs font-bold text-primary">
                            {p.name.charAt(0)}
                          </div>
                          <span className="font-medium text-foreground text-sm">{p.name}</span>
                          {i === 0 && performers.length > 1 && (
                            <span className="text-[10px] bg-primary/15 text-primary px-2 py-0.5 rounded-full font-semibold">Top</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-mono text-muted-foreground">{fmtNum(p.assigned)}</TableCell>
                      <TableCell className="text-sm font-mono text-muted-foreground">{fmtNum(p.closed)}</TableCell>
                      <TableCell>
                        <span className={cn(
                          "text-xs font-bold px-2.5 py-1 rounded-full",
                          p.rate >= 20 ? "bg-green-500/15 text-green-400" : p.rate >= 10 ? "bg-yellow-500/15 text-yellow-400" : "bg-red-500/15 text-red-400"
                        )}>
                          {fmtPct(p.rate)}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm font-mono font-medium text-foreground">{fmtCurrency(p.revenue)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SalesPipeline;
