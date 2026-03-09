import { useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageAIBanner } from "@/components/PageAIBanner";
import { TrendingUp, DollarSign, Target, BarChart3, Flame, Zap, Snowflake } from "lucide-react";
import { useCampaignsData, useLeadsData } from "@/hooks/useDashboardData";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ErrorState";
import { cn } from "@/lib/utils";
import { fmtNum, fmtCurrency, fmtPct } from "@/lib/formatters";
import { DEAL_VALUE, MARKET_CPL } from "@/config/constants";

const Intelligence = () => {
  const { data: campaigns = [], isLoading: cLoading, error: cError, refetch: cRefetch } = useCampaignsData();
  const { data: leads = [], isLoading: lLoading, error: lError, refetch: lRefetch } = useLeadsData();
  useRealtimeSubscription("campaigns_data", ["campaigns_data"], "intel-campaigns-rt");
  useRealtimeSubscription("leads", ["leads"], "intel-leads-rt");
  const isLoading = cLoading || lLoading;
  const error = cError || lError;
  const refetch = () => { cRefetch(); lRefetch(); };

  const totalSpend = campaigns.reduce((s, c) => s + (Number(c.spend) || 0), 0);
  const closedLeads = leads.filter(l => l.status === "تم البيع").length;
  const revenue = closedLeads * DEAL_VALUE;
  const profit = revenue - totalSpend;
  const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const roas = totalSpend > 0 ? revenue / totalSpend : 0;

  const recentLeads = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 86400000;
    return leads
      .filter(l => l.created_at && new Date(l.created_at).getTime() >= sevenDaysAgo)
      .sort((a, b) => new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime());
  }, [leads]);

  const totalCampaignLeads = campaigns.reduce((s, c) => s + (Number(c.leads_count) || 0), 0);
  const yourCPL = totalCampaignLeads > 0 ? totalSpend / totalCampaignLeads : 0;
  const marketCPL = MARKET_CPL;
  const cplBetter = yourCPL > 0 && yourCPL <= marketCPL;
  const maxCPL = Math.max(yourCPL, marketCPL, 1);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `منذ ${mins} دقيقة`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `منذ ${hours} ساعة`;
    const days = Math.floor(hours / 24);
    return `منذ ${days} يوم`;
  };

  const statusColors: Record<string, string> = {
    "جديد": "bg-blue-500/15 text-blue-400",
    "تم التواصل": "bg-yellow-500/15 text-yellow-400",
    "قيد المتابعة": "bg-orange-500/15 text-orange-400",
    "تم البيع": "bg-green-500/15 text-green-400",
    "خسارة": "bg-red-500/15 text-red-400",
  };

  if (error) {
    return (
      <DashboardLayout title="Intelligence" subtitle="ذكاء الأعمال">
        <ErrorState message="حدث خطأ أثناء تحميل بيانات الذكاء" onRetry={refetch} />
      </DashboardLayout>
    );
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Intelligence" subtitle="ذكاء الأعمال">
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Intelligence" subtitle="ذكاء الأعمال">
      <PageAIBanner page="intelligence" />
      <div className="space-y-8">
        {/* SECTION 1: Live Profit Dashboard */}
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-primary" />
            Live Profit Dashboard
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: "إجمالي الإيرادات", value: fmtCurrency(revenue), icon: DollarSign, sub: `${fmtNum(closedLeads)} صفقة` },
              { label: "إجمالي الإنفاق", value: fmtCurrency(totalSpend), icon: Target, sub: `${fmtNum(campaigns.length)} حملة` },
              { label: "صافي الربح", value: fmtCurrency(profit), icon: TrendingUp, sub: profit >= 0 ? "مربح" : "خسارة", highlight: profit < 0 },
              { label: "هامش الربح", value: fmtPct(profitMargin), icon: BarChart3, sub: profitMargin >= 50 ? "ممتاز" : profitMargin >= 20 ? "جيد" : "ضعيف" },
              { label: "ROAS", value: `${roas.toFixed(1)}x`, icon: TrendingUp, sub: roas >= 10 ? "Excellent" : roas >= 5 ? "Good" : "Poor", highlight: roas < 5 },
            ].map(kpi => (
              <div key={kpi.label} className="bg-card border border-border rounded-xl p-5 relative overflow-hidden">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <kpi.icon className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground">{kpi.label}</span>
                </div>
                <p className={cn("text-xl font-bold font-mono mb-1", kpi.highlight ? "text-destructive" : "text-foreground")}>{kpi.value}</p>
                <p className="text-[10px] text-muted-foreground" dir="rtl">{kpi.sub}</p>
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary/60 via-primary/20 to-transparent" />
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 2: Hot Lead Radar */}
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4">
            <Flame className="h-5 w-5 text-orange-400" />
            Hot Lead Radar
            <span className="text-xs text-muted-foreground font-normal">— آخر 7 أيام</span>
          </h2>

          {recentLeads.length === 0 ? (
            <div className="bg-card border border-border rounded-xl p-12 text-center">
              <Snowflake className="h-12 w-12 text-muted-foreground/20 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground" dir="rtl">لا توجد ليدز جديدة في آخر 7 أيام</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px]">
                  <thead>
                    <tr className="border-b border-border bg-secondary/30">
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">الاسم</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">المشروع</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">المصدر</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">الحالة</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">الوقت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentLeads.map(lead => (
                      <tr key={lead.id} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                              {(lead.name || "?").charAt(0)}
                            </div>
                            <span className="text-sm font-medium text-foreground">{lead.name || "—"}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{lead.project || "—"}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{lead.source || "—"}</td>
                        <td className="px-4 py-3">
                          <span className={cn("text-xs px-2 py-1 rounded-full font-medium", statusColors[lead.status || "جديد"] || "bg-secondary text-muted-foreground")}>
                            {lead.status || "جديد"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                          {lead.created_at ? timeAgo(lead.created_at) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 3: Market Benchmark */}
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4">
            <BarChart3 className="h-5 w-5 text-primary" />
            Market Benchmark
          </h2>

          <div className="bg-card border border-border rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-sm font-medium text-foreground">مقارنة CPL بمتوسط السوق المصري</span>
              {yourCPL > 0 && (
                <span className={cn(
                  "text-xs font-semibold px-3 py-1 rounded-full",
                  cplBetter
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "bg-destructive/10 text-destructive border border-destructive/20"
                )}>
                  {cplBetter ? "أفضل من السوق" : "أعلى من السوق"}
                </span>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>CPL الخاص بك</span>
                  <span className="font-mono">{yourCPL > 0 ? fmtCurrency(yourCPL) : "—"}</span>
                </div>
                <div className="h-8 bg-secondary/30 rounded-lg overflow-hidden">
                  <div
                    className={cn("h-full rounded-lg flex items-center px-3 transition-all duration-700", cplBetter ? "bg-primary/80" : "bg-destructive/80")}
                    style={{ width: `${yourCPL > 0 ? Math.min((yourCPL / maxCPL) * 100, 100) : 0}%` }}
                  >
                    <span className="text-xs font-bold text-background">{yourCPL > 0 ? Math.round(yourCPL) : ""}</span>
                  </div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>متوسط السوق المصري</span>
                  <span className="font-mono">{fmtCurrency(marketCPL)}</span>
                </div>
                <div className="h-8 bg-secondary/30 rounded-lg overflow-hidden">
                  <div
                    className="h-full bg-muted-foreground/40 rounded-lg flex items-center px-3 transition-all duration-700"
                    style={{ width: `${(marketCPL / maxCPL) * 100}%` }}
                  >
                    <span className="text-xs font-bold text-background">{marketCPL}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-border/30">
              {[
                { city: "New Cairo", cpl: 380 },
                { city: "6th October", cpl: 290 },
                { city: "Sheikh Zayed", cpl: 350 },
              ].map(cb => (
                <div key={cb.city} className="bg-secondary/30 rounded-lg p-4 text-center">
                  <p className="text-sm font-medium text-foreground mb-1">{cb.city}</p>
                  <p className="text-lg font-bold text-muted-foreground font-mono">{fmtCurrency(cb.cpl)}</p>
                  {yourCPL > 0 && (
                    <span className={cn(
                      "text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1 inline-block",
                      yourCPL <= cb.cpl ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
                    )}>
                      {yourCPL <= cb.cpl ? "أفضل" : "أعلى"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Intelligence;
