import { useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageAIBanner } from "@/components/PageAIBanner";
import { TrendingUp, AlertTriangle, Lightbulb, ShieldCheck } from "lucide-react";
import { useLeadsData, useCampaignsData } from "@/hooks/useDashboardData";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ErrorState";
import { fmtCurrency } from "@/lib/formatters";

function getScoreColor(score: number) {
  if (score >= 80) return "hsl(82 85% 55%)";
  if (score >= 60) return "hsl(38 92% 50%)";
  return "hsl(0 84% 60%)";
}

function getGrade(score: number) {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B+";
  if (score >= 60) return "B";
  if (score >= 50) return "C+";
  if (score >= 40) return "C";
  return "D";
}

const Quality = () => {
  const { data: leads = [], isLoading: leadsLoading, error: lError, refetch: lRefetch } = useLeadsData();
  const { data: campaigns = [], isLoading: campaignsLoading, error: cError, refetch: cRefetch } = useCampaignsData();
  const isLoading = leadsLoading || campaignsLoading;
  const error = lError || cError;
  const refetch = () => { lRefetch(); cRefetch(); };

  const scores = useMemo(() => {
    if (leads.length === 0 && campaigns.length === 0) {
      return { items: [], overall: 0 };
    }

    const contactedLeads = leads.filter(l => l.status !== "جديد").length;
    const responseScore = leads.length > 0 ? Math.round((contactedLeads / leads.length) * 100) : 0;
    const responsePct = leads.length > 0 ? Math.round((contactedLeads / leads.length) * 100) : 0;

    const fields = ["name", "phone", "project", "source", "assigned_to", "notes"] as const;
    const avgFilledFields = leads.length > 0
      ? leads.reduce((sum, l) => {
          const filled = fields.filter(f => l[f]?.trim()).length;
          return sum + filled;
        }, 0) / leads.length
      : 0;
    const completeness = leads.length > 0 ? Math.round((avgFilledFields / fields.length) * 100) : 0;

    const progressedLeads = leads.filter(l => l.status !== "جديد").length;
    const followupScore = leads.length > 0 ? Math.round((progressedLeads / leads.length) * 100) : 0;

    const closedLeads = leads.filter(l => l.status === "تم البيع").length;
    const conversionScore = leads.length > 0 ? Math.min(100, Math.round((closedLeads / leads.length) * 100 * 5)) : 0;

    const cplValues = campaigns.map(c => Number(c.cpl) || 0).filter(v => v > 0);
    const avgCpl = cplValues.length > 0 ? cplValues.reduce((a, b) => a + b, 0) / cplValues.length : 0;
    const budgetScore = avgCpl === 0 ? 0 : avgCpl <= 420 ? 100 : Math.round((420 / avgCpl) * 100);

    const totalClicks = campaigns.reduce((s, c) => s + (Number(c.clicks) || 0), 0);
    const totalImpressions = campaigns.reduce((s, c) => s + (Number(c.impressions) || 0), 0);
    const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    const relevanceScore = Math.min(100, Math.round(ctr * 10));

    const items = [
      { label: "Lead Response Time", score: responseScore, detail: `${responsePct}% من الليدز تم التواصل معهم` },
      { label: "Data Completeness", score: completeness, detail: `متوسط ${avgFilledFields.toFixed(1)}/6 حقول مكتملة لكل ليد` },
      { label: "Follow-up Cadence", score: followupScore, detail: `${progressedLeads} ليد تجاوز مرحلة جديد من أصل ${leads.length}` },
      { label: "Conversion Accuracy", score: conversionScore, detail: `${closedLeads} صفقة مغلقة من أصل ${leads.length} ليد` },
      { label: "Budget Efficiency", score: budgetScore, detail: `CPL الحالي: ${avgCpl > 0 ? fmtCurrency(avgCpl) : "—"} | المعيار: ${fmtCurrency(420)}` },
      { label: "Campaign Relevance", score: relevanceScore, detail: `CTR: ${ctr.toFixed(2)}% | المعيار: 2%` },
    ].map(i => ({ ...i, grade: getGrade(i.score) }));

    const overall = Math.round(items.reduce((s, i) => s + i.score, 0) / items.length);

    return { items, overall };
  }, [leads, campaigns]);

  const insights = useMemo(() => {
    if (scores.items.length === 0) return [];
    const sorted = [...scores.items].sort((a, b) => b.score - a.score);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];

    const cplValues2 = campaigns.map(c => Number(c.cpl) || 0).filter(v => v > 0);
    const avgCplVal = cplValues2.length > 0 ? cplValues2.reduce((a, b) => a + b, 0) / cplValues2.length : 0;

    const result = [];
    if (best) result.push({
      icon: TrendingUp,
      label: "Improvement",
      text: `أفضل مقياس: ${best.label} بنسبة ${best.score}% (${best.grade})`,
      border: "border-l-primary",
      bg: "bg-primary/5",
      badge: "bg-primary/15 text-primary",
    });
    if (worst) result.push({
      icon: AlertTriangle,
      label: "Warning",
      text: `أضعف مقياس: ${worst.label} بنسبة ${worst.score}% (${worst.grade}) — يحتاج تحسين`,
      border: "border-l-warning",
      bg: "bg-warning/5",
      badge: "bg-warning/15 text-warning",
    });
    result.push({
      icon: Lightbulb,
      label: "Insight",
      text: avgCplVal > 0
        ? `CPL الحالي ${fmtCurrency(avgCplVal)} ${avgCplVal <= 420 ? "أفضل من" : "أعلى من"} معيار السوق المصري (${fmtCurrency(420)})`
        : "لا توجد بيانات حملات كافية لمقارنة CPL بمعيار السوق",
      border: "border-l-primary",
      bg: "bg-primary/5",
      badge: "bg-primary/15 text-primary",
    });
    return result;
  }, [scores, campaigns]);

  if (error) {
    return (
      <DashboardLayout title="Quality" subtitle="Lead & campaign quality scores">
        <ErrorState message="حدث خطأ أثناء تحميل بيانات الجودة" onRetry={refetch} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Quality" subtitle="Lead & campaign quality scores">
      <PageAIBanner page="quality" />
      <div className="space-y-6">
        {/* Gauge */}
        <div className="bg-card border border-border rounded-xl p-8 card-glow flex flex-col items-center">
          {isLoading ? (
            <Skeleton className="w-48 h-48 rounded-full" />
          ) : scores.items.length === 0 ? (
            <div className="py-8 text-center">
              <ShieldCheck className="h-16 w-16 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-sm text-muted-foreground" dir="rtl">لا توجد بيانات كافية لحساب درجة الجودة</p>
            </div>
          ) : (
            <>
              <div className="relative w-48 h-48 mb-4">
                <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                  <circle cx="100" cy="100" r="85" fill="none" stroke="hsl(0 0% 16%)" strokeWidth="12" />
                  <circle
                    cx="100" cy="100" r="85" fill="none"
                    stroke={getScoreColor(scores.overall)}
                    strokeWidth="12" strokeLinecap="round"
                    strokeDasharray={`${(scores.overall / 100) * 534} 534`}
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold text-foreground font-mono">{scores.overall}</span>
                  <span className="text-xs text-muted-foreground">/ 100</span>
                  <span className="text-sm font-bold mt-1" style={{ color: getScoreColor(scores.overall) }}>
                    {getGrade(scores.overall)}
                  </span>
                </div>
              </div>
              <div className="flex justify-between w-48 px-2">
                <span className="text-[10px] text-destructive font-medium">Poor</span>
                <span className="text-[10px] text-primary font-medium">Excellent</span>
              </div>
            </>
          )}
        </div>

        {/* Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading
            ? [...Array(6)].map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-xl p-4">
                  <Skeleton className="h-4 w-32 mb-3" />
                  <Skeleton className="h-2 w-full mb-2" />
                  <Skeleton className="h-6 w-10" />
                </div>
              ))
            : scores.items.map((item) => (
                <div key={item.label} className="bg-card border border-border rounded-xl p-4 card-glow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-foreground">{item.label}</span>
                    <span className="text-xs font-mono text-muted-foreground">{item.score}/100</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${item.score}%`, backgroundColor: getScoreColor(item.score) }}
                    />
                  </div>
                  <p className="text-lg font-bold text-foreground">{item.grade}</p>
                  <p className="text-[11px] text-muted-foreground mt-1" dir="rtl">{item.detail}</p>
                </div>
              ))}
        </div>

        {/* Quality Intelligence */}
        {insights.length > 0 && (
          <div className="bg-card border border-border rounded-xl overflow-hidden card-glow">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">Quality Intelligence</h3>
            </div>
            <div className="p-4 space-y-3">
              {insights.map((ins, i) => {
                const Icon = ins.icon;
                return (
                  <div key={i} className={`border-l-[3px] ${ins.border} ${ins.bg} rounded-r-lg p-4`}>
                    <div className="flex items-start gap-3">
                      <Icon className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${ins.badge}`}>{ins.label}</span>
                        <p className="text-xs text-muted-foreground leading-relaxed mt-1.5" dir="rtl">{ins.text}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Quality;
