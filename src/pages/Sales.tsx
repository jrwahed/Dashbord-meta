import { useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageAIBanner } from "@/components/PageAIBanner";
import { Trophy, Users, TrendingUp, DollarSign, Target } from "lucide-react";
import { useLeadsData } from "@/hooks/useDashboardData";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { fmtNum, fmtCurrency } from "@/lib/formatters";
import { DEAL_VALUE } from "@/config/constants";

interface RepData {
  name: string;
  initials: string;
  leadsAssigned: number;
  dealsClosed: number;
  lost: number;
  inProgress: number;
  convRate: number;
  revenue: number;
}

const Sales = () => {
  const { data: leads = [], isLoading, error, refetch } = useLeadsData();
  useRealtimeSubscription("leads", ["leads"], "sales-leads-rt");

  const reps: RepData[] = useMemo(() => {
    const grouped: Record<string, { total: number; closed: number; lost: number; inProgress: number }> = {};
    leads.forEach((l) => {
      const name = l.assigned_to?.trim();
      if (!name) return;
      if (!grouped[name]) grouped[name] = { total: 0, closed: 0, lost: 0, inProgress: 0 };
      grouped[name].total++;
      if (l.status === "تم البيع") grouped[name].closed++;
      if (l.status === "خسارة") grouped[name].lost++;
      if (l.status === "قيد المتابعة") grouped[name].inProgress++;
    });

    return Object.entries(grouped)
      .map(([name, d]) => ({
        name,
        initials: name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2),
        leadsAssigned: d.total,
        dealsClosed: d.closed,
        lost: d.lost,
        inProgress: d.inProgress,
        convRate: d.total > 0 ? (d.closed / d.total) * 100 : 0,
        revenue: d.closed * DEAL_VALUE,
      }))
      .sort((a, b) => b.dealsClosed - a.dealsClosed);
  }, [leads]);

  if (error) {
    return (
      <DashboardLayout title="المبيعات" subtitle="أداء فريق المبيعات">
        <ErrorState message="حدث خطأ أثناء تحميل بيانات المبيعات" onRetry={refetch} />
      </DashboardLayout>
    );
  }

  const top3 = reps.slice(0, 3);
  const podiumOrder = [1, 0, 2];
  const podiumHeights = ["h-28", "h-36", "h-24"];
  const medals = ["text-gray-400", "text-yellow-400", "text-orange-400"];

  return (
    <DashboardLayout title="المبيعات" subtitle="أداء فريق المبيعات">
      <PageAIBanner page="sales" />
      <div className="space-y-6">
        {/* Live indicator */}
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="text-xs text-primary font-medium">مباشر</span>
          <span className="text-xs text-muted-foreground">— يتحدث فوراً عند تغيير البيانات</span>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <div className="flex items-end justify-center gap-6 py-8">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <Skeleton className="w-16 h-16 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
            </div>
          </div>
        ) : reps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Users className="h-16 w-16 text-muted-foreground/20 mb-4" />
            <p className="text-sm text-muted-foreground">لا يوجد مبيعات حتى الآن</p>
          </div>
        ) : (
          <>
            {/* Podium - hide on small screens */}
            {top3.length > 0 && (
              <div className="hidden sm:flex items-end justify-center gap-4 py-6">
                {podiumOrder.map((idx, posIdx) => {
                  const rep = top3[idx];
                  if (!rep) return <div key={posIdx} className="w-28" />;
                  const rank = idx + 1;
                  const isFirst = rank === 1;
                  return (
                    <div key={rep.name} className="flex flex-col items-center">
                      <Trophy className={`h-6 w-6 mb-1 ${medals[posIdx]}`} />
                      <div
                        className={`w-14 h-14 rounded-full flex items-center justify-center text-sm font-bold mb-1 ${
                          isFirst
                            ? "bg-primary/20 border-2 border-primary text-primary"
                            : "bg-secondary border border-border text-foreground"
                        }`}
                      >
                        {rep.initials}
                      </div>
                      <p className="text-sm font-semibold text-foreground">{rep.name}</p>
                      <p className="text-xs text-muted-foreground">{fmtNum(rep.dealsClosed)} صفقة</p>
                      <div className={`mt-2 w-20 ${podiumHeights[posIdx]} rounded-t-lg ${
                        isFirst ? "bg-primary/20 border-t-2 border-x-2 border-primary" : "bg-secondary border-t border-x border-border"
                      } flex items-center justify-center`}>
                        <span className={`text-2xl font-bold ${isFirst ? "text-primary" : "text-muted-foreground"}`}>
                          #{rank}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Rep Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {reps.map((rep, i) => (
                <Card key={rep.name} className="border-border bg-card overflow-hidden">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${
                        i === 0 ? "bg-primary/20 text-primary border border-primary" : "bg-secondary text-foreground"
                      }`}>
                        {rep.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{rep.name}</p>
                        <p className="text-xs text-muted-foreground">#{i + 1} في الترتيب</p>
                      </div>
                      {i < 3 && <Trophy className={`h-4 w-4 ${i === 0 ? "text-yellow-400" : i === 1 ? "text-gray-400" : "text-orange-400"}`} />}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2">
                        <Target className="h-3.5 w-3.5 text-muted-foreground" />
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase">ليدز</p>
                          <p className="text-sm font-bold text-foreground font-mono">{fmtNum(rep.leadsAssigned)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-3.5 w-3.5 text-primary" />
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase">صفقات</p>
                          <p className="text-sm font-bold text-primary font-mono">{fmtNum(rep.dealsClosed)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase">الإيرادات</p>
                          <p className="text-sm font-bold text-foreground font-mono">{fmtCurrency(rep.revenue)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase">التحويل</p>
                          <p className={`text-sm font-bold font-mono ${rep.convRate >= 15 ? "text-primary" : "text-destructive"}`}>
                            {rep.convRate.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                        <span>معدل التحويل</span>
                        <span>{rep.convRate.toFixed(1)}%</span>
                      </div>
                      <Progress value={Math.min(rep.convRate, 100)} className="h-1.5" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Summary Table */}
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr className="border-b border-border bg-secondary/30">
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">#</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">الاسم</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">الليدز</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">الصفقات</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">خسارة</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">قيد المتابعة</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">الإيرادات</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3">التحويل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reps.map((rep, i) => (
                      <tr key={rep.name} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                        <td className="px-5 py-3.5">
                          <span className={`text-sm font-bold ${i < 3 ? "text-primary" : "text-muted-foreground"}`}>#{i + 1}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-foreground">
                              {rep.initials}
                            </div>
                            <span className="text-sm font-medium text-foreground">{rep.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-sm text-foreground text-right font-mono">{fmtNum(rep.leadsAssigned)}</td>
                        <td className="px-5 py-3.5 text-sm text-primary text-right font-mono">{fmtNum(rep.dealsClosed)}</td>
                        <td className="px-5 py-3.5 text-sm text-destructive text-right font-mono">{fmtNum(rep.lost)}</td>
                        <td className="px-5 py-3.5 text-sm text-warning text-right font-mono">{fmtNum(rep.inProgress)}</td>
                        <td className="px-5 py-3.5 text-sm text-foreground text-right font-mono">{fmtCurrency(rep.revenue)}</td>
                        <td className="px-5 py-3.5 text-right">
                          <span className={`text-sm font-mono ${rep.convRate >= 15 ? "text-primary" : "text-destructive"}`}>
                            {rep.convRate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Sales;
