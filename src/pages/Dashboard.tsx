import { DashboardLayout } from "@/components/DashboardLayout";
import { PremiumKPICards } from "@/components/PremiumKPICards";
import { SpendChart, LeadsChart } from "@/components/DashboardCharts";
import { AIInsightsCard } from "@/components/AIInsightsCard";
import { PageAIBanner } from "@/components/PageAIBanner";
import { ErrorState } from "@/components/ErrorState";
import { useDashboardKPIs } from "@/hooks/useDashboardData";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";

const Dashboard = () => {
  const {
    totalSpend, totalLeads, cpl, conversionRate,
    dealsClosed, revenue, avgCostPerSale, roas,
    spendChartData, leadsChartData, isLoading, error, refetch,
  } = useDashboardKPIs();


  useRealtimeSubscription("campaigns_data", ["campaigns_data"], "dashboard-campaigns-rt");
  useRealtimeSubscription("leads", ["leads"], "dashboard-leads-rt");

  return (
    <DashboardLayout title="Dashboard" subtitle="Campaign performance overview">
      <PageAIBanner page="dashboard" />

      {error ? (
        <ErrorState message="حدث خطأ أثناء تحميل بيانات الداشبورد" onRetry={refetch} />
      ) : (
        <div className="space-y-6">
          <PremiumKPICards
            totalSpend={totalSpend}
            totalLeads={totalLeads}
            cpl={cpl}
            conversionRate={conversionRate}
            dealsClosed={dealsClosed}
            revenue={revenue}
            avgCostPerSale={avgCostPerSale}
            roas={roas}
            isLoading={isLoading}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SpendChart data={spendChartData} isLoading={isLoading} />
            <LeadsChart data={leadsChartData} isLoading={isLoading} />
          </div>

          <AIInsightsCard />
        </div>
      )}
    </DashboardLayout>
  );
};

export default Dashboard;
