import { lazy, Suspense, useEffect, useState } from 'react';
import DashboardSummaryCards from '../../components/dashboard/DashboardSummaryCards';
import WelcomeBanner from '../../components/ui/WelcomeBanner';
import { useAuth } from '../../hooks/useAuth';
import reportService from '../../services/reportService';

const DashboardAnalytics = lazy(() => import('../../components/dashboard/DashboardAnalytics'));

const ManagerDashboard = () => {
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
          console.error('Manager dashboard summary fetch error:', error);
        } finally {
          setSummaryLoading(false);
        }

        const dashboardStats = await reportService.getDashboardStats();
        setStats(dashboardStats);
      } catch (error) {
        console.error('Manager dashboard fetch error:', error);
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
        subtitle="Branch operations across herd health, milk, orders, stock, attendance, and payroll"
      />
      <DashboardSummaryCards
        stats={summary || stats}
        role="manager"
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
          <DashboardAnalytics stats={stats} role="manager" showExecutiveCards={false} />
        </Suspense>
      )}
    </div>
  );
};

export default ManagerDashboard;
