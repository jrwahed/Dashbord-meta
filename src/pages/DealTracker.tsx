import { useMemo } from "react";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageAIBanner } from "@/components/PageAIBanner";
import { useLeadsData } from "@/hooks/useDashboardData";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Briefcase, CheckCircle, DollarSign, TrendingUp, Trophy, XCircle } from "lucide-react";
import { fmtNum, fmtCurrency, fmtDate, fmtPct } from "@/lib/formatters";
import { DEAL_VALUE } from "@/config/constants";

const stages: Record<string, { pct: number; color: string }> = {
  "جديد": { pct: 20, color: "bg-blue-500" },
  "تم التواصل": { pct: 40, color: "bg-yellow-500" },
  "قيد المتابعة": { pct: 65, color: "bg-orange-500" },
  "تم البيع": { pct: 100, color: "bg-green-500" },
  "خسارة": { pct: 0, color: "bg-destructive" },
};

function KPICard({ icon: Icon, label, value, isLoading }: { icon: React.ElementType; label: string; value: string; isLoading?: boolean }) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 relative overflow-hidden">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <span className="text-sm text-muted-foreground font-medium">{label}</span>
      </div>
      {isLoading ? <Skeleton className="h-9 w-28" /> : (
        <span className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight font-mono">{value}</span>
      )}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary/60 via-primary/20 to-transparent" />
    </div>
  );
}

const DealTracker = () => {
  const { data: leads = [], isLoading, error, refetch } = useLeadsData();
  useRealtimeSubscription("leads", ["leads"], "dealtracker-leads-rt");

  const wonDeals = useMemo(() => leads.filter(l => l.status === "تم البيع"), [leads]);
  const lostDeals = useMemo(() => leads.filter(l => l.status === "خسارة"), [leads]);
  const totalDeals = wonDeals.length;
  const totalRevenue = totalDeals * DEAL_VALUE;
  const winRate = leads.length > 0 ? (totalDeals / leads.length) * 100 : 0;

  if (error) {
    return (
      <DashboardLayout title="Deal Tracker" subtitle="تتبع الصفقات من البداية للإغلاق">
        <ErrorState message="حدث خطأ أثناء تحميل بيانات الصفقات" onRetry={refetch} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Deal Tracker" subtitle="تتبع الصفقات من البداية للإغلاق">
      <PageAIBanner page="deal-tracker" />
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KPICard icon={Briefcase} label="إجمالي الصفقات" value={fmtNum(totalDeals)} isLoading={isLoading} />
          <KPICard icon={DollarSign} label="إجمالي الإيرادات" value={fmtCurrency(totalRevenue)} isLoading={isLoading} />
          <KPICard icon={TrendingUp} label="متوسط قيمة الصفقة" value={fmtCurrency(DEAL_VALUE)} isLoading={isLoading} />
          <KPICard icon={Trophy} label="معدل الفوز" value={fmtPct(winRate)} isLoading={isLoading} />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)}
          </div>
        ) : wonDeals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Briefcase className="h-16 w-16 text-muted-foreground/20 mb-4" />
            <p className="text-sm text-muted-foreground" dir="rtl">لا توجد صفقات مغلقة حتى الآن</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {wonDeals.map((deal) => {
              const stage = stages[deal.status || "جديد"] || stages["جديد"];
              return (
                <Card key={deal.id} className="border-border bg-card overflow-hidden">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center text-xs font-bold text-green-400 shrink-0">
                        {(deal.name || "?").charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{deal.name || "—"}</p>
                        <p className="text-xs text-muted-foreground">{deal.project || "—"}</p>
                      </div>
                      <CheckCircle className="h-4 w-4 text-green-400 shrink-0" />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">المسؤول</span>
                        <p className="text-foreground font-medium truncate">{deal.assigned_to || "—"}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">تاريخ الإنشاء</span>
                        <p className="text-foreground font-medium font-mono">{fmtDate(deal.created_at)}</p>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                        <span>مرحلة الصفقة</span>
                        <span>{stage.pct}%</span>
                      </div>
                      <Progress value={stage.pct} className="h-1.5" />
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-foreground font-mono">{fmtCurrency(DEAL_VALUE)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {!isLoading && leads.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card border border-green-500/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">صفقات ناجحة</p>
                  <p className="text-xs text-muted-foreground">تم البيع</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-green-400 font-mono">{fmtNum(wonDeals.length)}</span>
              <p className="text-xs text-muted-foreground mt-1">{fmtCurrency(wonDeals.length * DEAL_VALUE)}</p>
            </div>

            <div className="bg-card border border-red-500/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                  <XCircle className="h-5 w-5 text-red-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">صفقات خاسرة</p>
                  <p className="text-xs text-muted-foreground">خسارة</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-red-400 font-mono">{fmtNum(lostDeals.length)}</span>
            </div>

            <div className="bg-card border border-primary/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">معدل الفوز</p>
                  <p className="text-xs text-muted-foreground">نسبة الإغلاق</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-primary font-mono">{fmtPct(winRate)}</span>
              <p className="text-xs text-muted-foreground mt-1">{fmtNum(wonDeals.length)} من أصل {fmtNum(leads.length)} ليد</p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DealTracker;
