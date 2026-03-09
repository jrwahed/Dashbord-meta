import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Zap, Target, Users, TrendingUp, BarChart3, DollarSign,
  Copy, Check, ChevronDown, ArrowRight, Loader2, MessageSquare,
  Shield, Gauge, Award, AlertTriangle,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

/* ────────────────────────────────── constants ────────────────────────────────── */
const ACCENT = "#C8FF00";
const MARKET_CPL = 420;
const MARKET_CONV = 15;
const MARKET_ROAS = 8;

const AREA_CPL: Record<string, number> = {
  "القاهرة الجديدة": 380,
  "الشيخ زايد": 350,
  "6 أكتوبر": 290,
  "الساحل": 450,
  "العاصمة الإدارية": 400,
  "أخرى": 420,
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }).format(n);

/* ─────────────────────── animated counter hook ─────────────────────── */
function useAnimatedNumber(target: number, duration = 1200) {
  const [current, setCurrent] = useState(0);
  const rafRef = useRef<number>();

  useEffect(() => {
    const start = performance.now();
    const from = 0;
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(from + (target - from) * eased));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [target, duration]);

  return current;
}

/* ─────────────────────── dropdown component ─────────────────────── */
function Dropdown({
  label, value, onChange, options,
}: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div>
      <label className="block text-xs font-medium text-neutral-400 mb-1.5">{label}</label>
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="w-full h-11 bg-[#161616] border border-neutral-800 rounded-lg px-4 text-sm text-white text-right flex items-center justify-between hover:border-[#C8FF00]/40 focus:border-[#C8FF00]/60 focus:ring-1 focus:ring-[#C8FF00]/30 transition-all"
        >
          <span className={value ? "text-white" : "text-neutral-500"}>{value || "اختر..."}</span>
          <ChevronDown className={`h-4 w-4 text-neutral-500 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div className="absolute z-50 mt-1 w-full bg-[#1a1a1a] border border-neutral-800 rounded-lg shadow-xl overflow-hidden animate-scale-in">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => { onChange(opt); setOpen(false); }}
                className={`w-full text-right px-4 py-2.5 text-sm hover:bg-[#C8FF00]/10 transition-colors ${value === opt ? "text-[#C8FF00] bg-[#C8FF00]/5" : "text-neutral-300"}`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────── slider input ─────────────────────── */
function SliderInput({
  label, value, onChange, min, max, step = 1, suffix = "", formatValue,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step?: number; suffix?: string; formatValue?: (v: number) => string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const display = formatValue ? formatValue(value) : `${fmt(value)}${suffix}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-neutral-400">{label}</label>
        <span className="text-xs font-bold text-[#C8FF00]">{display}</span>
      </div>
      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-1.5 bg-neutral-800 rounded-full appearance-none cursor-pointer accent-slider"
          style={{
            background: `linear-gradient(to right, #C8FF00 0%, #C8FF00 ${pct}%, #262626 ${pct}%, #262626 100%)`,
          }}
        />
      </div>
    </div>
  );
}

/* ─────────────────────── number input ─────────────────────── */
function NumberInput({
  label, value, onChange, placeholder, suffix,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; suffix?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-400 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-11 bg-[#161616] border border-neutral-800 rounded-lg px-4 text-sm text-white placeholder:text-neutral-600 focus:border-[#C8FF00]/60 focus:ring-1 focus:ring-[#C8FF00]/30 focus:outline-none transition-all"
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-500">{suffix}</span>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────── toggle group ─────────────────────── */
function ToggleGroup({
  label, options, value, onChange,
}: {
  label: string; options: string[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-400 mb-1.5">{label}</label>
      <div className="flex gap-1 p-1 bg-[#161616] border border-neutral-800 rounded-lg">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`flex-1 py-2 rounded-md text-xs font-medium transition-all ${
              value === opt
                ? "bg-[#C8FF00] text-black"
                : "text-neutral-400 hover:text-white hover:bg-neutral-800"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────── metric card ─────────────────────── */
function MetricCard({
  icon: Icon, label, value, suffix, badge,
}: {
  icon: React.ElementType; label: string; value: number; suffix?: string;
  badge?: { text: string; color: string };
}) {
  const animated = useAnimatedNumber(value);

  return (
    <div className="relative overflow-hidden rounded-xl border border-neutral-800/60 bg-[#161616]/80 backdrop-blur-sm p-5 group hover:border-[#C8FF00]/30 transition-all duration-300">
      <div className="absolute inset-0 bg-gradient-to-br from-[#C8FF00]/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <Icon className="h-4 w-4 text-neutral-500" />
          <span className="text-xs text-neutral-500 font-medium">{label}</span>
        </div>
        <p className="text-2xl font-bold text-white font-mono tracking-tight">
          {fmt(animated)}{suffix && <span className="text-sm text-neutral-400 ml-1">{suffix}</span>}
        </p>
        {badge && (
          <span className={`inline-block mt-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${badge.color}`}>
            {badge.text}
          </span>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────── benchmark bar ─────────────────────── */
function BenchmarkBar({
  label, yours, market, unit, lowerIsBetter,
}: {
  label: string; yours: number; market: number; unit: string; lowerIsBetter?: boolean;
}) {
  const isBetter = lowerIsBetter ? yours <= market : yours >= market;
  const maxVal = Math.max(yours, market) * 1.3;
  const yoursPct = Math.min((yours / maxVal) * 100, 100);
  const marketPct = Math.min((market / maxVal) * 100, 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-neutral-400">{label}</span>
        <span className={`text-xs font-bold ${isBetter ? "text-[#C8FF00]" : "text-red-400"}`}>
          {isBetter ? "افضل من السوق" : "اقل من السوق"}
        </span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-neutral-500 w-12">أنت</span>
          <div className="flex-1 h-2 bg-neutral-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-1000 ease-out"
              style={{
                width: `${yoursPct}%`,
                backgroundColor: isBetter ? ACCENT : "#ef4444",
              }}
            />
          </div>
          <span className="text-xs text-white font-mono w-20 text-left">
            {fmt(yours)} {unit}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-neutral-500 w-12">السوق</span>
          <div className="flex-1 h-2 bg-neutral-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-neutral-600 transition-all duration-1000 ease-out"
              style={{ width: `${marketPct}%` }}
            />
          </div>
          <span className="text-xs text-neutral-400 font-mono w-20 text-left">
            {fmt(market)} {unit}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════ */
/*                          MAIN CALCULATOR                              */
/* ═══════════════════════════════════════════════════════════════════════ */

const Calculator = () => {
  // Section 1 — Campaign Data
  const [budget, setBudget] = useState(50000);
  const [cplInput, setCplInput] = useState("420");
  const [numCampaigns, setNumCampaigns] = useState("3");
  const [platform, setPlatform] = useState("Meta Ads");

  // Section 2 — Sales Data
  const [dealValue, setDealValue] = useState(2000000);
  const [convRate, setConvRate] = useState(5);
  const [salesCycle, setSalesCycle] = useState(90);
  const [salesReps, setSalesReps] = useState("3");

  // Section 3 — Market Context
  const [propertyType, setPropertyType] = useState("شقق سكنية");
  const [area, setArea] = useState("القاهرة الجديدة");
  const [competition, setCompetition] = useState("متوسطة");

  // Results
  const [showResults, setShowResults] = useState(false);
  const [aiReport, setAiReport] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [copied, setCopied] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const cpl = parseFloat(cplInput) || 420;

  const metrics = useMemo(() => {
    const projectedLeads = budget / cpl;
    const projectedDeals = projectedLeads * (convRate / 100);
    const projectedRevenue = projectedDeals * dealValue;
    const roas = budget > 0 ? projectedRevenue / budget : 0;
    const breakEvenCpl = projectedDeals > 0 ? budget / Math.ceil(projectedDeals) : 0;
    const revenuePerLead = projectedLeads > 0 ? projectedRevenue / projectedLeads : 0;

    return { projectedLeads, projectedDeals, projectedRevenue, roas, breakEvenCpl, revenuePerLead };
  }, [budget, cpl, convRate, dealValue]);

  const roasBadge = useMemo(() => {
    if (metrics.roas >= 10) return { text: "ممتاز", color: "bg-[#C8FF00]/20 text-[#C8FF00]" };
    if (metrics.roas >= 5) return { text: "جيد", color: "bg-yellow-500/20 text-yellow-400" };
    return { text: "ضعيف", color: "bg-red-500/20 text-red-400" };
  }, [metrics.roas]);

  const handleAnalyze = useCallback(async () => {
    setShowResults(true);
    setAiReport("");
    setAiError("");
    setAiLoading(true);

    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);

    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/calculator-ai`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          budget, cpl, conversionRate: convRate, dealValue,
          platform, propertyType, area, competition,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || "فشل الاتصال بخدمة التحليل");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullText += content;
              setAiReport(fullText);
            }
          } catch { /* partial chunk */ }
        }
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setAiLoading(false);
    }
  }, [budget, cpl, convRate, dealValue, platform, propertyType, area, competition]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(aiReport);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [aiReport]);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A0A", color: "#fff" }}>
      {/* ── Header ── */}
      <header className="border-b border-neutral-800/60 px-4 sm:px-8 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <Link to="/login" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-lg border border-[#C8FF00]/30 bg-[#C8FF00]/10 flex items-center justify-center group-hover:bg-[#C8FF00]/20 transition-colors">
            <Zap className="h-5 w-5" style={{ color: ACCENT }} />
          </div>
          <span className="text-lg font-bold" style={{ color: ACCENT }}>sky leads</span>
        </Link>
        <Link to="/login">
          <button className="h-9 px-5 rounded-lg text-sm font-medium border border-neutral-700 text-neutral-300 hover:border-[#C8FF00]/40 hover:text-[#C8FF00] transition-all">
            Sign In
          </button>
        </Link>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
        {/* ── Hero ── */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 border border-[#C8FF00]/20 bg-[#C8FF00]/5 rounded-full px-4 py-1.5 mb-6">
            <Target className="h-3.5 w-3.5" style={{ color: ACCENT }} />
            <span className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: ACCENT }}>
              AI-Powered Calculator
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-4">
            حاسبة التسويق العقاري <span style={{ color: ACCENT }}>الذكية</span>
          </h1>
          <p className="text-neutral-400 text-sm sm:text-base max-w-xl mx-auto leading-relaxed" dir="rtl">
            حلل أداء حملاتك واحصل على توصيات استراتيجية مبنية على الذكاء الاصطناعي ومعايير السوق المصري
          </p>
        </div>

        {/* ── Input Sections ── */}
        <div className="space-y-6 mb-10">
          {/* Section 1 — Campaign Data */}
          <section className="rounded-xl border border-neutral-800/60 bg-[#111]/80 p-6">
            <div className="flex items-center gap-2 mb-5">
              <BarChart3 className="h-4 w-4" style={{ color: ACCENT }} />
              <h2 className="text-sm font-semibold text-white">بيانات الحملة</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <SliderInput
                label="الميزانية الشهرية"
                value={budget}
                onChange={setBudget}
                min={5000}
                max={500000}
                step={5000}
                formatValue={(v) => `${fmt(v)} EGP`}
              />
              <NumberInput
                label="تكلفة الليد الحالية (CPL)"
                value={cplInput}
                onChange={setCplInput}
                placeholder="420"
                suffix="EGP"
              />
              <NumberInput
                label="عدد الحملات"
                value={numCampaigns}
                onChange={setNumCampaigns}
                placeholder="3"
              />
              <Dropdown
                label="المنصة الرئيسية"
                value={platform}
                onChange={setPlatform}
                options={["Meta Ads", "Google Ads", "TikTok Ads", "Mixed"]}
              />
            </div>
          </section>

          {/* Section 2 — Sales Data */}
          <section className="rounded-xl border border-neutral-800/60 bg-[#111]/80 p-6">
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp className="h-4 w-4" style={{ color: ACCENT }} />
              <h2 className="text-sm font-semibold text-white">بيانات المبيعات</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <SliderInput
                label="متوسط قيمة الصفقة"
                value={dealValue}
                onChange={setDealValue}
                min={500000}
                max={10000000}
                step={100000}
                formatValue={(v) => `${fmt(v)} EGP`}
              />
              <SliderInput
                label="معدل التحويل الحالي"
                value={convRate}
                onChange={setConvRate}
                min={1}
                max={30}
                step={0.5}
                suffix="%"
                formatValue={(v) => `${v}%`}
              />
              <SliderInput
                label="متوسط دورة البيع"
                value={salesCycle}
                onChange={setSalesCycle}
                min={30}
                max={365}
                step={5}
                formatValue={(v) => `${v} يوم`}
              />
              <NumberInput
                label="عدد مندوبي المبيعات"
                value={salesReps}
                onChange={setSalesReps}
                placeholder="3"
              />
            </div>
          </section>

          {/* Section 3 — Market Context */}
          <section className="rounded-xl border border-neutral-800/60 bg-[#111]/80 p-6">
            <div className="flex items-center gap-2 mb-5">
              <Shield className="h-4 w-4" style={{ color: ACCENT }} />
              <h2 className="text-sm font-semibold text-white">السياق السوقي</h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-5">
              <Dropdown
                label="نوع العقار"
                value={propertyType}
                onChange={setPropertyType}
                options={["شقق سكنية", "فيلات", "وحدات تجارية", "أراضي"]}
              />
              <Dropdown
                label="المنطقة المستهدفة"
                value={area}
                onChange={setArea}
                options={Object.keys(AREA_CPL)}
              />
              <ToggleGroup
                label="مستوى المنافسة"
                options={["منخفضة", "متوسطة", "عالية"]}
                value={competition}
                onChange={setCompetition}
              />
            </div>
          </section>
        </div>

        {/* ── Analyze Button ── */}
        <div className="text-center mb-14">
          <button
            onClick={handleAnalyze}
            disabled={aiLoading}
            className="h-14 px-10 rounded-xl text-base font-bold transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-3 mx-auto"
            style={{ backgroundColor: ACCENT, color: "#0A0A0A" }}
          >
            {aiLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                جاري التحليل...
              </>
            ) : (
              <>
                <Gauge className="h-5 w-5" />
                تحليل ذكي
              </>
            )}
          </button>
        </div>

        {/* ═══════════════ RESULTS ═══════════════ */}
        {showResults && (
          <div ref={resultsRef} className="space-y-10 animate-fade-in">
            {/* Section A — Instant Metrics */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <Award className="h-4 w-4" style={{ color: ACCENT }} />
                <h2 className="text-sm font-semibold text-white">النتائج المتوقعة</h2>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                <MetricCard icon={Users} label="الليدز المتوقعة" value={Math.round(metrics.projectedLeads)} />
                <MetricCard icon={Target} label="الصفقات المتوقعة" value={Math.round(metrics.projectedDeals)} />
                <MetricCard icon={DollarSign} label="الإيرادات المتوقعة" value={Math.round(metrics.projectedRevenue)} suffix="EGP" />
                <MetricCard icon={TrendingUp} label="ROAS" value={Math.round(metrics.roas * 10) / 10} suffix="x" badge={roasBadge} />
                <MetricCard icon={Shield} label="CPL نقطة التعادل" value={Math.round(metrics.breakEvenCpl)} suffix="EGP" />
                <MetricCard icon={BarChart3} label="العائد لكل ليد" value={Math.round(metrics.revenuePerLead)} suffix="EGP" />
              </div>
            </div>

            {/* Benchmark Comparison */}
            <div className="rounded-xl border border-neutral-800/60 bg-[#111]/80 p-6 space-y-5">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4" style={{ color: ACCENT }} />
                <h2 className="text-sm font-semibold text-white">مقارنة بالسوق</h2>
              </div>
              <BenchmarkBar label="تكلفة الليد (CPL)" yours={cpl} market={AREA_CPL[area] || MARKET_CPL} unit="EGP" lowerIsBetter />
              <BenchmarkBar label="معدل التحويل" yours={convRate} market={MARKET_CONV} unit="%" />
              <BenchmarkBar label="ROAS" yours={Math.round(metrics.roas * 10) / 10} market={MARKET_ROAS} unit="x" />
            </div>

            {/* Section B — AI Strategic Report */}
            <div className="rounded-xl border border-neutral-800/60 bg-[#111]/80 overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-800/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4" style={{ color: ACCENT }} />
                  <h2 className="text-sm font-semibold text-white">التقرير الاستراتيجي</h2>
                </div>
                {aiReport && (
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#C8FF00] transition-colors"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "تم النسخ" : "نسخ التقرير"}
                  </button>
                )}
              </div>
              <div className="p-6">
                {aiLoading && !aiReport && (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="h-4 rounded bg-neutral-800 animate-pulse" style={{ width: `${85 - i * 10}%` }} />
                    ))}
                  </div>
                )}
                {aiError && (
                  <div className="flex items-center gap-2 text-red-400 text-sm" dir="rtl">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {aiError}
                  </div>
                )}
                {aiReport && (
                  <div className="prose prose-invert prose-sm max-w-none [&_h1]:text-[#C8FF00] [&_h2]:text-[#C8FF00] [&_h3]:text-[#C8FF00] [&_strong]:text-[#C8FF00] [&_li]:text-neutral-300 [&_p]:text-neutral-300 [&_li::marker]:text-[#C8FF00]" dir="rtl">
                    <ReactMarkdown>{aiReport}</ReactMarkdown>
                  </div>
                )}
              </div>
            </div>

            {/* CTA Section */}
            <div className="rounded-xl border border-[#C8FF00]/20 bg-[#C8FF00]/5 p-8 text-center space-y-4">
              <p className="text-white font-semibold text-lg" dir="rtl">
                هل تريد تطبيق هذه الاستراتيجية على حملاتك الفعلية؟
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a href="https://wa.me/201000000000" target="_blank" rel="noopener noreferrer">
                  <button
                    className="h-12 px-8 rounded-xl text-sm font-bold flex items-center gap-2 transition-all hover:scale-[1.03] active:scale-[0.98]"
                    style={{ backgroundColor: ACCENT, color: "#0A0A0A" }}
                  >
                    <MessageSquare className="h-4 w-4" />
                    احجز استشارة مجانية
                  </button>
                </a>
                <a href="https://wa.me/201000000000" target="_blank" rel="noopener noreferrer">
                  <button className="h-12 px-8 rounded-xl text-sm font-medium border border-neutral-700 text-neutral-300 hover:border-[#C8FF00]/40 hover:text-[#C8FF00] flex items-center gap-2 transition-all">
                    تواصل مع خبير
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </a>
              </div>
              <p className="text-xs text-neutral-500" dir="rtl">
                منصة Sky Leads — الذكاء الاصطناعي في خدمة التسويق العقاري
              </p>
            </div>
          </div>
        )}
      </main>

      {/* ── Custom slider styles ── */}
      <style>{`
        input[type="range"].accent-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: ${ACCENT};
          cursor: pointer;
          border: 2px solid #0A0A0A;
          box-shadow: 0 0 8px ${ACCENT}40;
        }
        input[type="range"].accent-slider::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: ${ACCENT};
          cursor: pointer;
          border: 2px solid #0A0A0A;
          box-shadow: 0 0 8px ${ACCENT}40;
        }
      `}</style>
    </div>
  );
};

export default Calculator;
