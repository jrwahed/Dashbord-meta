import { useState, useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Brain, Download, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ErrorState";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useCampaignsData, useLeadsData, useDashboardKPIs } from "@/hooks/useDashboardData";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import ReactMarkdown from "react-markdown";
import { fmtNum, fmtCurrency } from "@/lib/formatters";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

import { DEAL_VALUE } from "@/config/constants";

const STATUS_COLORS: Record<string, string> = {
  "جديد": "hsl(210 90% 55%)",
  "تم التواصل": "hsl(45 90% 55%)",
  "قيد المتابعة": "hsl(25 90% 55%)",
  "تم البيع": "hsl(140 70% 45%)",
  "خسارة": "hsl(0 84% 60%)",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-sm font-semibold text-foreground">
          {entry.name}: {typeof entry.value === "number" ? entry.value.toLocaleString() : entry.value}
        </p>
      ))}
    </div>
  );
};

const PieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }: any) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 1.4;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="hsl(0 0% 70%)" textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11}>
      {name} ({(percent * 100).toFixed(0)}%)
    </text>
  );
};

async function callAI(campaignsData: any, leadsData: any): Promise<string> {
  const { data, error } = await supabase.functions.invoke("generate-report", {
    body: { campaignsData, leadsData },
  });
  if (error) throw new Error(error.message || "AI analysis failed");
  if (data?.error) throw new Error(data.error);
  return data?.report || "No response";
}

function parseReport(text: string): { title: string; content: string }[] {
  const sections: { title: string; content: string }[] = [];
  const lines = text.split("\n");
  let currentTitle = "";
  let currentContent: string[] = [];
  for (const line of lines) {
    const headerMatch = line.match(/^#+\s*(.+)/);
    if (headerMatch) {
      if (currentTitle) sections.push({ title: currentTitle, content: currentContent.join("\n").trim() });
      currentTitle = headerMatch[1].trim();
      currentContent = [];
    } else {
      currentContent.push(line);
    }
  }
  if (currentTitle) sections.push({ title: currentTitle, content: currentContent.join("\n").trim() });
  return sections.length > 0 ? sections : [{ title: "التحليل", content: text }];
}

const Reports = () => {
  const { orgId } = useAuth();
  const { toast } = useToast();
  const { totalSpend, totalLeads, cpl, dealsClosed } = useDashboardKPIs();
  const { data: campaigns = [], isLoading: campLoading, error: campError, refetch: campRefetch } = useCampaignsData();
  const { data: leads = [], isLoading: leadsLoading, error: leadsError, refetch: leadsRefetch } = useLeadsData();
  useRealtimeSubscription("campaigns_data", ["campaigns_data"], "reports-campaigns-rt");
  useRealtimeSubscription("leads", ["leads"], "reports-leads-rt");
  const isLoading = campLoading || leadsLoading;

  const [aiOpen, setAiOpen] = useState(false);
  const [aiReport, setAiReport] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // Aggregated campaign data
  const aggCampaigns = useMemo(() => {
    const byName: Record<string, { spend: number; leads: number; impressions: number; clicks: number; status: string }> = {};
    campaigns.forEach(c => {
      const k = c.campaign_name;
      if (!byName[k]) byName[k] = { spend: 0, leads: 0, impressions: 0, clicks: 0, status: c.status || "active" };
      byName[k].spend += Number(c.spend) || 0;
      byName[k].leads += Number(c.leads_count) || 0;
      byName[k].impressions += Number(c.impressions) || 0;
      byName[k].clicks += Number(c.clicks) || 0;
    });
    return Object.entries(byName).map(([name, d]) => ({
      name,
      ...d,
      cpl: d.leads > 0 ? d.spend / d.leads : 0,
      ctr: d.impressions > 0 ? (d.clicks / d.impressions) * 100 : 0,
    })).sort((a, b) => b.spend - a.spend);
  }, [campaigns]);

  const totals = useMemo(() => ({
    spend: aggCampaigns.reduce((s, c) => s + c.spend, 0),
    leads: aggCampaigns.reduce((s, c) => s + c.leads, 0),
    impressions: aggCampaigns.reduce((s, c) => s + c.impressions, 0),
    clicks: aggCampaigns.reduce((s, c) => s + c.clicks, 0),
  }), [aggCampaigns]);

  // Lead status distribution
  const statusDist = useMemo(() => {
    const counts: Record<string, number> = {};
    leads.forEach(l => { const s = l.status || "جديد"; counts[s] = (counts[s] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [leads]);

  // Pipeline stages
  const stages = ["جديد", "تم التواصل", "قيد المتابعة", "تم البيع"];
  const pipeline = useMemo(() => {
    const counts: Record<string, number> = {};
    leads.forEach(l => { const s = l.status || "جديد"; counts[s] = (counts[s] || 0) + 1; });
    return stages.map((stage, i) => {
      const count = counts[stage] || 0;
      const prev = i > 0 ? (counts[stages[i - 1]] || 0) : count;
      return { stage, count, convFromPrev: prev > 0 ? ((count / prev) * 100).toFixed(0) : "0" };
    });
  }, [leads]);

  // Sales team
  const reps = useMemo(() => {
    const grouped: Record<string, { total: number; closed: number }> = {};
    leads.forEach(l => {
      const name = l.assigned_to?.trim() || "غير معين";
      if (!grouped[name]) grouped[name] = { total: 0, closed: 0 };
      grouped[name].total++;
      if (l.status === "تم البيع") grouped[name].closed++;
    });
    return Object.entries(grouped)
      .map(([name, d]) => ({
        name,
        leads: d.total,
        closed: d.closed,
        conv: d.total > 0 ? ((d.closed / d.total) * 100).toFixed(1) : "0",
        revenue: d.closed * DEAL_VALUE,
      }))
      .sort((a, b) => b.closed - a.closed);
  }, [leads]);

  // Spend chart data
  const spendChartData = aggCampaigns.slice(0, 8).map(c => ({ name: c.name.length > 20 ? c.name.slice(0, 20) + "…" : c.name, spend: c.spend }));

  const now = new Date();
  const dateRange = `1 مارس — ${now.getDate()} مارس ${now.getFullYear()}`;

  const generateAI = async () => {
    if (!orgId) return;
    setAiLoading(true);
    try {
      const statusCounts: Record<string, number> = {};
      const assignedCounts: Record<string, number> = {};
      leads.forEach(l => {
        statusCounts[l.status || "غير محدد"] = (statusCounts[l.status || "غير محدد"] || 0) + 1;
        if (l.assigned_to) assignedCounts[l.assigned_to] = (assignedCounts[l.assigned_to] || 0) + 1;
      });

      const result = await callAI(
        aggCampaigns,
        { total: leads.length, statusCounts, assignedCounts }
      );
      setAiReport(result);
      toast({ title: "تم التحليل", description: "تم توليد التقرير بنجاح." });
    } catch (e: any) {
      toast({ title: "خطأ في التحليل", description: e.message, variant: "destructive" });
    } finally {
      setAiLoading(false);
    }
  };

  const reportError = campError || leadsError;
  const reportRefetch = () => { campRefetch(); leadsRefetch(); };

  if (reportError) {
    return (
      <DashboardLayout title="Reports" subtitle="AI-powered analytics & insights">
        <ErrorState message="حدث خطأ أثناء تحميل بيانات التقارير" onRetry={reportRefetch} />
      </DashboardLayout>
    );
  }

  const kpis = [
    { label: "Total Spend", value: fmtCurrency(totalSpend) },
    { label: "Total Leads", value: fmtNum(totalLeads) },
    { label: "Avg CPL", value: fmtCurrency(cpl) },
    { label: "Closed Deals", value: fmtNum(dealsClosed) },
  ];

  const aiSections = aiReport ? parseReport(aiReport) : [];
  const maxPipelineCount = Math.max(...pipeline.map(p => p.count), 1);

  return (
    <DashboardLayout title="Reports" subtitle="AI-powered analytics & insights">
      <div className="space-y-8">
        {/* ─── Header ─── */}
        <div className="flex items-center justify-between no-print">
          <div>
            <h2 className="text-2xl font-bold text-foreground tracking-tight">Performance Report</h2>
            <p className="text-sm text-muted-foreground mt-0.5" dir="rtl">{dateRange}</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline" size="sm" className="gap-2 text-xs"
              onClick={() => window.print()}
            >
              <Download className="h-3.5 w-3.5" /> Export PDF
            </Button>
            <Button
              size="sm" className="gap-2 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => { setAiOpen(true); generateAI(); }}
              disabled={aiLoading}
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Brain className="h-3.5 w-3.5" />}
              توليد تقرير ذكاء اصطناعي
            </Button>
          </div>
        </div>

        {/* Print header — only shows in print */}
        <div className="hidden print:flex print:items-center print:justify-between print:mb-6 print:pb-4 print:border-b-2 print:border-primary/30">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Sky Leads — Performance Report</h1>
            <p className="text-sm text-muted-foreground" dir="rtl">{dateRange}</p>
          </div>
        </div>

        {/* ─── Section 1: Executive Summary KPIs ─── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:grid-cols-4">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="bg-card border border-border rounded-xl p-4 card-glow print:shadow-none print:border-gray-300">
              <p className="text-xs text-muted-foreground mb-1">{kpi.label}</p>
              {isLoading ? <Skeleton className="h-8 w-24" /> : (
                <p className="text-2xl font-bold text-foreground font-mono">{kpi.value}</p>
              )}
            </div>
          ))}
        </div>

        {/* ─── Section 2: Campaign Performance Table ─── */}
        <div className="bg-card border border-border rounded-xl overflow-hidden card-glow print:break-inside-avoid">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="text-sm font-bold text-primary text-right" dir="rtl">أداء الحملات الإعلانية</h3>
          </div>
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="p-6 space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    {["Campaign", "Spend", "Leads", "CPL", "Impressions", "Clicks", "CTR", "Status"].map(h => (
                      <th key={h} className={`text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-2.5 ${h === "Campaign" ? "text-left" : "text-right"}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {aggCampaigns.map((c, i) => (
                    <tr key={i} className="border-b border-border/50 hover:bg-card-hover transition-colors">
                      <td className="px-4 py-2.5 text-sm font-medium text-foreground max-w-[200px] truncate">{c.name}</td>
                      <td className="px-4 py-2.5 text-sm text-foreground text-right font-mono">{fmtNum(c.spend)}</td>
                      <td className="px-4 py-2.5 text-sm text-foreground text-right font-mono">{fmtNum(c.leads)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={`text-sm font-mono font-semibold ${c.cpl > 0 && c.cpl < 420 ? "text-success" : c.cpl > 420 ? "text-destructive" : "text-foreground"}`}>
                          {fmtNum(Math.round(c.cpl))}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-sm text-foreground text-right font-mono">{fmtNum(c.impressions)}</td>
                      <td className="px-4 py-2.5 text-sm text-foreground text-right font-mono">{fmtNum(c.clicks)}</td>
                      <td className="px-4 py-2.5 text-sm text-foreground text-right font-mono">{c.ctr.toFixed(2)}%</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${c.status === "active" ? "bg-primary/15 text-primary" : c.status === "paused" ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground"}`}>
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-secondary/20 border-t-2 border-primary/20">
                    <td className="px-4 py-2.5 text-sm font-bold text-primary">Totals</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-primary text-right font-mono">{fmtNum(totals.spend)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-primary text-right font-mono">{fmtNum(totals.leads)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-primary text-right font-mono">{totals.leads > 0 ? fmtNum(Math.round(totals.spend / totals.leads)) : "—"}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-primary text-right font-mono">{fmtNum(totals.impressions)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-primary text-right font-mono">{fmtNum(totals.clicks)}</td>
                    <td className="px-4 py-2.5 text-sm font-bold text-primary text-right font-mono">{totals.impressions > 0 ? ((totals.clicks / totals.impressions) * 100).toFixed(2) : "0"}%</td>
                    <td className="px-4 py-2.5" />
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ─── Section 3: Charts ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:grid-cols-2 print:break-inside-avoid">
          {/* Spend per Campaign */}
          <div className="bg-card border border-border rounded-xl overflow-hidden card-glow">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-bold text-primary text-right" dir="rtl">الإنفاق لكل حملة</h3>
            </div>
            <div className="p-4">
              {isLoading ? <Skeleton className="h-[250px] w-full" /> : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={spendChartData} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="spend" name="Spend" fill="hsl(82 85% 55%)" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Lead Status Distribution */}
          <div className="bg-card border border-border rounded-xl overflow-hidden card-glow">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-bold text-primary text-right" dir="rtl">توزيع حالات الليدز</h3>
            </div>
            <div className="p-4 flex items-center justify-center">
              {isLoading ? <Skeleton className="h-[250px] w-[250px] rounded-full" /> : statusDist.length === 0 ? (
                <p className="text-sm text-muted-foreground py-12">No leads data</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={statusDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} label={PieLabel} labelLine={false}>
                      {statusDist.map((entry) => (
                        <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || "hsl(0 0% 40%)"} />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* ─── Section 4: Sales Pipeline Funnel ─── */}
        <div className="bg-card border border-border rounded-xl overflow-hidden card-glow print:break-inside-avoid">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="text-sm font-bold text-primary text-right" dir="rtl">قمع المبيعات</h3>
          </div>
          <div className="p-5 space-y-3">
            {pipeline.map((p, i) => (
              <div key={p.stage} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-24 text-right shrink-0" dir="rtl">{p.stage}</span>
                <div className="flex-1 h-8 bg-secondary rounded-md overflow-hidden relative">
                  <div
                    className="h-full rounded-md transition-all duration-700"
                    style={{
                      width: `${Math.max((p.count / maxPipelineCount) * 100, 4)}%`,
                      backgroundColor: STATUS_COLORS[p.stage] || "hsl(0 0% 40%)",
                    }}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-semibold text-foreground">
                    {p.count}
                  </span>
                </div>
                {i > 0 && (
                  <span className="text-[10px] font-mono text-muted-foreground w-12 shrink-0">{p.convFromPrev}%</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ─── Section 5: Sales Team Performance ─── */}
        <div className="bg-card border border-border rounded-xl overflow-hidden card-glow print:break-inside-avoid">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="text-sm font-bold text-primary text-right" dir="rtl">أداء فريق المبيعات</h3>
          </div>
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="p-6 space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : reps.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-sm">No sales team data</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th className="text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-2.5">Rep</th>
                    <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-2.5">Leads</th>
                    <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-2.5">Closed</th>
                    <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-2.5">Conv Rate</th>
                    <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-2.5">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {reps.map((rep) => (
                    <tr key={rep.name} className="border-b border-border/50 hover:bg-card-hover transition-colors">
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold text-foreground shrink-0">
                            {rep.name === "غير معين" ? "?" : rep.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                          </div>
                          <span className="text-sm font-medium text-foreground">{rep.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-2.5 text-sm text-foreground text-right font-mono">{rep.leads}</td>
                      <td className="px-5 py-2.5 text-sm text-foreground text-right font-mono">{rep.closed}</td>
                      <td className="px-5 py-2.5 text-right"><span className="text-sm font-mono text-primary">{rep.conv}%</span></td>
                      <td className="px-5 py-2.5 text-sm text-foreground text-right font-mono">{rep.revenue.toLocaleString()} EGP</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ─── Section 6: AI Analysis (Collapsible) ─── */}
        <div className="bg-card border border-border rounded-xl overflow-hidden card-glow print:break-inside-avoid">
          <button
            onClick={() => setAiOpen(!aiOpen)}
            className="w-full px-5 py-4 border-b border-border flex items-center justify-between hover:bg-secondary/20 transition-colors no-print"
          >
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold text-primary" dir="rtl">تحليل الذكاء الاصطناعي</h3>
            </div>
            <div className="flex items-center gap-2">
              {!aiReport && !aiLoading && <span className="text-xs text-muted-foreground" dir="rtl">اضغط لتوليد التحليل بالذكاء الاصطناعي</span>}
              {aiOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            </div>
          </button>

          {aiOpen && (
            <div className="p-5">
              {aiLoading && (
                <div className="flex flex-col items-center justify-center py-12 gap-4">
                  <div className="relative">
                    <Brain className="h-12 w-12 text-primary animate-pulse" />
                    <div className="absolute inset-0 h-12 w-12 rounded-full border-2 border-primary/30 animate-ping" />
                  </div>
                  <p className="text-sm text-muted-foreground">Gemini is analyzing your data...</p>
                </div>
              )}

              {!aiLoading && !aiReport && (
                <div className="flex flex-col items-center py-8 gap-4">
                  <Brain className="h-10 w-10 text-primary/40" />
                  <Button size="sm" className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90" onClick={generateAI}>
                    <Brain className="h-4 w-4" /> Generate Analysis
                  </Button>
                </div>
              )}

              {!aiLoading && aiSections.length > 0 && (
                <div className="space-y-4">
                  {aiSections.map((section, i) => (
                    <div key={i} className="border border-border rounded-lg p-4 animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                      <h4 className="text-sm font-bold text-primary mb-2 text-right" dir="rtl">{section.title}</h4>
                      <div className="text-sm text-foreground/80 leading-relaxed text-right prose prose-sm prose-invert max-w-none" dir="rtl">
                        <ReactMarkdown>{section.content}</ReactMarkdown>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Brain className="h-3.5 w-3.5 text-primary" />
                      Generated by Gemini AI
                    </div>
                    <Button variant="outline" size="sm" className="text-xs gap-2 no-print" onClick={generateAI} disabled={aiLoading}>
                      Regenerate
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Print version of AI (always shows if report exists) */}
          {aiSections.length > 0 && (
            <div className="hidden print:block p-5 space-y-3">
              {aiSections.map((section, i) => (
                <div key={i} className="border border-border rounded-lg p-3">
                  <h4 className="text-sm font-bold text-primary mb-1 text-right" dir="rtl">{section.title}</h4>
                  <div className="text-xs text-foreground leading-relaxed text-right" dir="rtl">
                    <ReactMarkdown>{section.content}</ReactMarkdown>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ─── Footer ─── */}
        <div className="flex items-center justify-between pt-4 border-t border-border print:mt-8">
          <p className="text-xs text-muted-foreground">
            Report generated {now.toLocaleDateString("en", { dateStyle: "medium" })} • Sky Leads Platform
          </p>
          <Button variant="outline" size="sm" className="gap-2 text-xs no-print" onClick={() => window.print()}>
            <Download className="h-3.5 w-3.5" /> Export PDF
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Reports;
