import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/helpers';

const toneClasses = {
  green: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  blue: 'border-blue-100 bg-blue-50 text-blue-700',
  amber: 'border-amber-100 bg-amber-50 text-amber-700',
  red: 'border-red-100 bg-red-50 text-red-700',
  violet: 'border-violet-100 bg-white text-surface-700',
};

const numberFormat = new Intl.NumberFormat('en-US');
const valueOrZero = (value) => Number(value || 0);
const formatNumber = (value) => numberFormat.format(valueOrZero(value));
const formatMoney = (value) => formatCurrency(valueOrZero(value));

const MetricCard = ({ label, value, helper, tone = 'violet', to }) => (
  <Link
    to={to}
    className={`block rounded-lg border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${toneClasses[tone] || toneClasses.violet}`}
  >
    <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">{label}</p>
    <p className="mt-2 text-2xl font-bold text-surface-900">{value}</p>
    <p className="mt-1 text-xs text-surface-500">{helper}</p>
  </Link>
);

const SummarySkeleton = ({ role }) => (
  <section
    aria-label="Loading dashboard summary"
    className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
  >
    {Array.from({ length: role === 'owner' ? 8 : 6 }, (_, index) => (
      <div key={index} className="h-[104px] animate-pulse rounded-lg border border-surface-200 bg-white p-4 shadow-sm">
        <div className="h-3 w-24 rounded bg-surface-200" />
        <div className="mt-4 h-7 w-28 rounded bg-surface-200" />
        <div className="mt-2 h-3 w-36 rounded bg-surface-100" />
      </div>
    ))}
  </section>
);

const DashboardSummaryCards = ({ stats, role = 'owner', loading = false }) => {
  if (loading || !stats) return <SummarySkeleton role={role} />;

  const modules = stats.modules || {};
  const finance = modules.finance?.summary || {};
  const animals = modules.animals?.summary || {};
  const milk = modules.milk?.summary || {};
  const orders = modules.orders?.summary || {};
  const payments = modules.payments?.summary || {};
  const deliveries = modules.deliveries?.summary || {};
  const inventory = modules.inventory?.summary || {};
  const team = modules.team?.summary || {};
  const users = modules.users?.summary || {};

  const cards = role === 'owner' ? [
    { label: 'Net Profit', value: formatMoney(finance.netProfit), helper: 'All-time revenue less expenses', tone: finance.netProfit >= 0 ? 'green' : 'red', to: '/admin/reports/profit-loss' },
    { label: 'Revenue', value: formatMoney(finance.totalRevenue), helper: 'Delivered orders and animal sales', tone: 'blue', to: '/admin/reports/sales' },
    { label: 'Expenses', value: formatMoney(finance.totalExpenses), helper: `${formatMoney(finance.unpaidExpenseTotal)} unpaid`, tone: 'amber', to: '/admin/reports/expenses' },
    { label: 'Users', value: formatNumber(users.totalUsers), helper: `${formatNumber(users.activeUsers)} active / ${formatNumber(users.inactiveUsers)} inactive`, tone: 'violet', to: '/admin/users' },
    { label: 'Animals', value: formatNumber(animals.totalAnimals), helper: `${formatNumber(animals.healthyAnimals)} healthy`, tone: 'green', to: '/admin/animals' },
    { label: "Today's Milk", value: `${formatNumber(milk.todayMilk)} L`, helper: `${formatNumber(milk.averageDailyMilk)} L daily avg`, tone: 'blue', to: '/admin/animals/milk-production' },
    { label: 'Orders In Progress', value: formatNumber(orders.pendingOrders), helper: `${formatNumber(orders.deliveredOrders)} delivered`, tone: 'amber', to: '/admin/orders/history' },
    { label: 'Payment Review', value: formatNumber(payments.pendingBankTransfers), helper: `${formatMoney(payments.pendingAmount)} pending`, tone: payments.pendingBankTransfers ? 'amber' : 'green', to: '/admin/payments' },
  ] : [
    { label: "Today's Milk", value: `${formatNumber(milk.todayMilk)} L`, helper: `${formatNumber(milk.recordCount)} entries in 14 days`, tone: 'blue', to: '/admin/animals/milk-production' },
    { label: 'Animals', value: formatNumber(animals.totalAnimals), helper: `${formatNumber(animals.sickAnimals + animals.criticalAnimals)} sick or critical`, tone: animals.sickAnimals + animals.criticalAnimals ? 'red' : 'green', to: '/admin/animals' },
    { label: 'Low Stock', value: formatNumber(inventory.lowStockItems), helper: `${formatNumber(inventory.outOfStockItems)} out of stock`, tone: inventory.lowStockItems ? 'amber' : 'green', to: '/admin/inventory' },
    { label: 'Orders In Progress', value: formatNumber(orders.pendingOrders), helper: `${formatNumber(deliveries.activeDeliveries)} active deliveries`, tone: 'amber', to: '/admin/orders/history' },
    { label: 'Present Today', value: formatNumber(team.todayPresent), helper: `${formatNumber(team.todayAbsent)} absent / ${formatNumber(team.todayLeave)} leave`, tone: 'green', to: '/admin/attendance' },
    { label: 'Salary Follow-ups', value: formatNumber(team.pendingSalaries), helper: formatMoney(team.salaryDue), tone: team.pendingSalaries ? 'amber' : 'green', to: '/admin/salary' },
  ];

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => <MetricCard key={card.label} {...card} />)}
    </section>
  );
};

export default DashboardSummaryCards;
