import { lazy, Suspense, useEffect, useState } from 'react';
import DashboardSummaryCards from '../../components/dashboard/DashboardSummaryCards';
import WelcomeBanner from '../../components/ui/WelcomeBanner';
import { useAuth } from '../../hooks/useAuth';
import reportService from '../../services/reportService';

const DashboardAnalytics = lazy(() => import('../../components/dashboard/DashboardAnalytics'));

const mergeBranchDashboardStats = (dashboardStats, branchReport) => {
  if (!branchReport?.summary) return dashboardStats;

  const branchRows = [...(branchReport.branches || [])]
    .sort((a, b) => (Number(b.netProfit || 0) - Number(a.netProfit || 0)))
    .slice(0, 6);

  return {
    ...dashboardStats,
    modules: {
      ...(dashboardStats?.modules || {}),
      branches: {
        priority: 1,
        title: 'Branch Performance',
        summary: branchReport.summary,
        rows: branchRows,
      },
    },
    charts: {
      ...(dashboardStats?.charts || {}),
      branchPerformance: branchRows.map((branch) => ({
        name: branch.name,
        totalRevenue: branch.totalRevenue || 0,
        totalExpenses: branch.totalExpenses || 0,
        netProfit: branch.netProfit || 0,
      })),
    },
  };
};

const OwnerDashboard = () => {
  const { adminUser } = useAuth();
  const [summary, setSummary] = useState(null);
  const [stats, setStats] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        try {
          const summaryStats = await reportService.getDashboardSummary();
          setSummary(summaryStats);
        } catch (error) {
          console.error('Owner dashboard summary fetch error:', error);
        } finally {
          setSummaryLoading(false);
        }

        const [dashboardResult, branchResult] = await Promise.allSettled([
          reportService.getDashboardStats(),
          reportService.getBranchReport(),
        ]);

        if (dashboardResult.status === 'rejected') throw dashboardResult.reason;
        if (branchResult.status === 'rejected') {
          console.error('Branch dashboard fetch error:', branchResult.reason);
        }

        setStats(mergeBranchDashboardStats(
          dashboardResult.value,
          branchResult.status === 'fulfilled' ? branchResult.value : null
        ));
      } catch (error) {
        console.error('Owner dashboard fetch error:', error);
      } finally {
        setDetailsLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  return (
    <div className="space-y-6">
      <WelcomeBanner
        userName={adminUser?.name}
        role={adminUser?.role}
        subtitle="Production overview across finance, farm operations, orders, stock, staff, and access"
      />
      <DashboardSummaryCards
        stats={summary || stats}
        role="owner"
        loading={summaryLoading && !stats}
      />
      {detailsLoading ? (
        <div className="space-y-4" aria-label="Loading detailed dashboard">
          <div className="h-[340px] animate-pulse rounded-lg border border-surface-200 bg-white" />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="h-64 animate-pulse rounded-lg border border-surface-200 bg-white xl:col-span-2" />
            <div className="h-64 animate-pulse rounded-lg border border-surface-200 bg-white" />
          </div>
        </div>
      ) : (
        <Suspense fallback={<div className="h-[340px] animate-pulse rounded-lg border border-surface-200 bg-white" />}>
          <DashboardAnalytics stats={stats} role="owner" showExecutiveCards={false} />
        </Suspense>
      )}
    </div>
  );
};

export default OwnerDashboard;
