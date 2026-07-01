import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatusBadge from '../ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/helpers';

const toneClasses = {
  green: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  blue: 'border-blue-100 bg-blue-50 text-blue-700',
  amber: 'border-amber-100 bg-amber-50 text-amber-700',
  red: 'border-red-100 bg-red-50 text-red-700',
  violet: 'border-violet-100 bg-violet-50 text-violet-700',
  slate: 'border-surface-200 bg-white text-surface-700',
};

const chartTooltipStyle = {
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  boxShadow: '0 10px 20px rgba(15, 23, 42, 0.08)',
};

const numberFormat = new Intl.NumberFormat('en-US');

const valueOrZero = (value) => Number(value || 0);

const formatNumber = (value) => numberFormat.format(valueOrZero(value));

const formatMoney = (value) => formatCurrency(valueOrZero(value));

const hasFinancialTrend = (rows = []) => rows.some((row) => (
  valueOrZero(row.sales) ||
  valueOrZero(row.expenses) ||
  valueOrZero(row.profit) ||
  valueOrZero(row.received)
));

const normalizeRows = (rows = []) => rows.filter((row) => valueOrZero(row.count) > 0 || valueOrZero(row.value) > 0 || valueOrZero(row.amount) > 0);

const getActionWeight = (tone) => ({ red: 4, amber: 3, blue: 2, green: 1 }[tone] || 0);

const MetricCard = ({ label, value, helper, tone = 'slate', to }) => {
  const content = (
    <>
      <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-surface-900">{value}</p>
      {helper && <p className="mt-1 text-xs text-surface-500">{helper}</p>}
    </>
  );

  const className = `block rounded-lg border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${toneClasses[tone] || toneClasses.slate}`;

  return to ? <Link to={to} className={className}>{content}</Link> : <div className={className}>{content}</div>;
};

const SectionHeader = ({ eyebrow, title, subtitle }) => (
  <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow && <p className="text-xs font-bold uppercase tracking-wide text-primary-600">{eyebrow}</p>}
      <h2 className="text-lg font-bold text-surface-900">{title}</h2>
    </div>
    {subtitle && <p className="max-w-2xl text-sm text-surface-500">{subtitle}</p>}
  </div>
);

const ChartPanel = ({ title, subtitle, children, className = '' }) => (
  <div className={`rounded-lg border border-surface-200 bg-white p-4 shadow-sm ${className}`}>
    <div className="mb-3">
      <h3 className="text-sm font-bold text-surface-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-surface-500">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const EmptyChart = ({ label = 'No data yet' }) => (
  <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-surface-200 bg-surface-50 text-sm text-surface-400">
    {label}
  </div>
);

const StatusBreakdown = ({ title, rows }) => {
  const visibleRows = normalizeRows(rows);
  const maxValue = Math.max(
    ...visibleRows.map((row) => valueOrZero(row.count) || valueOrZero(row.value) || valueOrZero(row.amount)),
    1
  );

  return (
    <div className="rounded-lg border border-surface-200 bg-white p-4 shadow-sm">
      <h3 className="text-sm font-bold text-surface-900">{title}</h3>
      <div className="mt-4 space-y-3">
        {visibleRows.length === 0 ? (
          <p className="text-sm text-surface-400">No records yet.</p>
        ) : visibleRows.map((row) => {
          const rowValue = valueOrZero(row.count) || valueOrZero(row.value) || valueOrZero(row.amount);
          const width = Math.max(6, Math.min(100, (rowValue / maxValue) * 100));

          return (
            <div key={row.key || row.status || row.label}>
              <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-surface-700">{row.label}</span>
                <span className="font-bold text-surface-900">{formatNumber(row.count)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-100">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${width}%`, backgroundColor: row.color || '#10b981' }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ActionQueue = ({ actions }) => {
  const activeActions = [...(actions || [])]
    .filter((action) => valueOrZero(action.value) > 0)
    .sort((a, b) => getActionWeight(b.tone) - getActionWeight(a.tone))
    .slice(0, 8);

  return (
    <div className="rounded-lg border border-surface-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-surface-900">Priority Queue</h3>
          <p className="text-xs text-surface-500">Items that need follow-up</p>
        </div>
        <span className="rounded-md bg-surface-100 px-2 py-1 text-xs font-bold text-surface-600">{activeActions.length}</span>
      </div>
      <div className="space-y-2">
        {activeActions.length === 0 ? (
          <p className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-3 text-sm font-medium text-emerald-700">
            No urgent follow-ups right now.
          </p>
        ) : activeActions.map((action) => (
          <Link
            key={action.key}
            to={action.path}
            className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${toneClasses[action.tone] || toneClasses.slate}`}
          >
            <span className="text-sm font-semibold">{action.label}</span>
            <span className="text-lg font-black">{formatNumber(action.value)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

const RecentList = ({ title, rows, emptyLabel, renderRow, to }) => (
  <div className="rounded-lg border border-surface-200 bg-white shadow-sm">
    <div className="flex items-center justify-between border-b border-surface-100 px-4 py-3">
      <h3 className="text-sm font-bold text-surface-900">{title}</h3>
      {to && <Link to={to} className="text-xs font-bold text-primary-600 hover:text-primary-700">Open</Link>}
    </div>
    <div className="divide-y divide-surface-100">
      {rows?.length ? rows.slice(0, 5).map(renderRow) : (
        <p className="px-4 py-4 text-sm text-surface-400">{emptyLabel}</p>
      )}
    </div>
  </div>
);

const ListRow = ({ title, meta, value, status }) => (
  <div className="flex items-start justify-between gap-3 px-4 py-3">
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-surface-800">{title}</p>
      {meta && <p className="mt-1 truncate text-xs text-surface-500">{meta}</p>}
    </div>
    <div className="shrink-0 text-right">
      {value && <p className="text-sm font-bold text-surface-900">{value}</p>}
      {status && <div className="mt-1"><StatusBadge status={status} /></div>}
    </div>
  </div>
);

const DashboardAnalytics = ({ stats, role = 'owner', showExecutiveCards = true }) => {
  const modules = stats?.modules || {};
  const charts = stats?.charts || {};
  const isOwner = role === 'owner';
  const finance = modules.finance?.summary || {};
  const animals = modules.animals?.summary || {};
  const milk = modules.milk?.summary || {};
  const orders = modules.orders?.summary || {};
  const payments = modules.payments?.summary || {};
  const deliveries = modules.deliveries?.summary || {};
  const inventory = modules.inventory?.summary || {};
  const team = modules.team?.summary || {};
  const users = modules.users?.summary;
  const branches = modules.branches?.summary;
  const branchRows = modules.branches?.rows || [];

  const executiveCards = isOwner ? [
    { label: 'Net Profit', value: formatMoney(finance.netProfit), helper: 'All-time revenue less expenses', tone: finance.netProfit >= 0 ? 'green' : 'red', to: '/admin/reports/profit-loss' },
    { label: 'Revenue', value: formatMoney(finance.totalRevenue), helper: 'Delivered orders and animal sales', tone: 'blue', to: '/admin/reports/sales' },
    { label: 'Expenses', value: formatMoney(finance.totalExpenses), helper: `${formatMoney(finance.unpaidExpenseTotal)} unpaid`, tone: 'amber', to: '/admin/reports/expenses' },
    { label: 'Users', value: formatNumber(users?.totalUsers), helper: `${formatNumber(users?.activeUsers)} active / ${formatNumber(users?.inactiveUsers)} inactive`, tone: 'violet', to: '/admin/users' },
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
    <div className="space-y-6">
      {showExecutiveCards && (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {executiveCards.map((card) => <MetricCard key={card.label} {...card} />)}
        </section>
      )}

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.7fr_1fr]">
        <ChartPanel title="Financial Pipeline" subtitle={stats?.dashboardRange?.label || 'Recent months'}>
          {hasFinancialTrend(charts.financialTrend || []) ? (
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={charts.financialTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip formatter={(value) => formatMoney(value)} contentStyle={chartTooltipStyle} />
                <Legend />
                <Bar dataKey="sales" name="Revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                <Line type="monotone" dataKey="profit" name="Profit" stroke="#3b82f6" strokeWidth={3} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </ChartPanel>
        <ActionQueue actions={stats?.actionQueues || []} />
      </section>

      {isOwner && branches && (
        <section>
          <SectionHeader eyebrow="Owner View" title="Branch Performance" subtitle="Location-level revenue, cost, profit, herd, and milk performance." />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Total Branches" value={formatNumber(branches.totalBranches)} helper={`${formatNumber(branches.activeBranches)} active`} tone="blue" to="/admin/reports/branches" />
            <MetricCard label="Branch Revenue" value={formatMoney(branches.totalRevenue)} helper={`${formatMoney(branches.salesReceived)} received`} tone="green" to="/admin/reports/branches" />
            <MetricCard label="Branch Profit" value={formatMoney(Math.abs(branches.netProfit))} helper={`${formatMoney(branches.totalExpenses)} expenses`} tone={branches.netProfit >= 0 ? 'green' : 'red'} to="/admin/reports/branches" />
            <MetricCard label="Branch Follow-ups" value={formatNumber((branches.pendingOrders || 0) + (branches.lowStockItems || 0))} helper={`${formatNumber(branches.pendingOrders)} pending orders / ${formatNumber(branches.lowStockItems)} low stock`} tone={(branches.pendingOrders || branches.lowStockItems) ? 'amber' : 'green'} to="/admin/reports/branches" />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
            <ChartPanel title="Top Branches" subtitle="Revenue, expenses, and profit">
              {charts.branchPerformance?.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={charts.branchPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip formatter={(value) => formatMoney(value)} contentStyle={chartTooltipStyle} />
                    <Legend />
                    <Bar dataKey="totalRevenue" name="Revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="totalExpenses" name="Expenses" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="netProfit" name="Profit" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <EmptyChart />}
            </ChartPanel>
            <RecentList
              title="Branch Ranking"
              to="/admin/reports/branches"
              rows={branchRows}
              emptyLabel="No branch data yet."
              renderRow={(branch) => (
                <ListRow
                  key={branch._id}
                  title={branch.name}
                  meta={`${branch.location || 'No location'} / ${formatNumber(branch.activeAnimals)} active animals / ${formatNumber(branch.last10DaysMilk)} L milk`}
                  value={formatMoney(branch.netProfit)}
                  status={branch.isActive ? 'active' : 'inactive'}
                />
              )}
            />
          </div>
        </section>
      )}

      <section>
        <SectionHeader eyebrow="Priority 2" title="Animals & Milk" subtitle="Herd health, eligibility, production, and vaccination pressure." />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total Animals" value={formatNumber(animals.totalAnimals)} helper={`${formatNumber(animals.activeAnimals)} active`} tone="green" to="/admin/animals" />
          <MetricCard label="Healthy" value={formatNumber(animals.healthyAnimals)} helper={`${formatNumber(animals.recoveringAnimals)} recovering`} tone="green" to="/admin/animals" />
          <MetricCard label="Sick / Critical" value={formatNumber(animals.sickAnimals + animals.criticalAnimals)} helper={`${formatNumber(animals.overdueVaccinations)} overdue vaccinations`} tone={animals.sickAnimals + animals.criticalAnimals ? 'red' : 'green'} to="/admin/animals/health-records" />
          <MetricCard label="Milking Eligible" value={formatNumber(animals.milkingEligibleAnimals)} helper={`${formatNumber(animals.femaleAnimals)} female animals`} tone="blue" to="/admin/reports/milk-production" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <ChartPanel title="Milk Trend" subtitle="Last 14 days" className="xl:col-span-2">
            {charts.milkDaily?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={charts.milkDaily}>
                  <defs>
                    <linearGradient id="dashboardMilk" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip formatter={(value) => `${value} L`} contentStyle={chartTooltipStyle} />
                  <Area type="monotone" dataKey="liters" stroke="#10b981" strokeWidth={3} fill="url(#dashboardMilk)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </ChartPanel>
          <ChartPanel title="Animal Health" subtitle="Healthy, sick, recovering, critical">
            {normalizeRows(charts.animalHealth || []).length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={normalizeRows(charts.animalHealth)} dataKey="count" nameKey="label" innerRadius={58} outerRadius={88} paddingAngle={3}>
                    {normalizeRows(charts.animalHealth).map((row) => <Cell key={row.key} fill={row.color} />)}
                  </Pie>
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </ChartPanel>
        </div>
      </section>

      <section>
        <SectionHeader eyebrow="Priority 3" title="Orders, Payments & Deliveries" subtitle="Customer flow from order creation to collection and delivery." />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total Orders" value={formatNumber(orders.totalOrders)} helper={`${orders.completionRate || 0}% completion`} tone="blue" to="/admin/reports/orders" />
          <MetricCard label="Collections" value={`${payments.collectionRate || 0}%`} helper={formatMoney(payments.completedAmount)} tone="green" to="/admin/reports/payments" />
          <MetricCard label="Pending Payments" value={formatMoney(payments.pendingAmount)} helper={`${formatNumber(payments.pendingBankTransfers)} bank reviews`} tone={payments.pendingAmount ? 'amber' : 'green'} to="/admin/payments" />
          <MetricCard label="Delivery Rate" value={`${deliveries.deliveryRate || 0}%`} helper={`${formatNumber(deliveries.activeDeliveries)} active`} tone="blue" to="/admin/reports/deliveries" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <StatusBreakdown title="Order Status" rows={charts.orderStatus || []} />
          <StatusBreakdown title="Payment Status" rows={charts.paymentStatus || []} />
          <StatusBreakdown title="Delivery Status" rows={charts.deliveryStatus || []} />
        </div>
      </section>

      <section>
        <SectionHeader eyebrow="Priority 4" title="Stock, Cost & Team" subtitle="Inventory pressure, unpaid costs, attendance, payroll, and access." />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Inventory Value" value={formatMoney(inventory.stockValue)} helper={`${formatNumber(inventory.totalItems)} items`} tone="green" to="/admin/reports/inventory" />
          <MetricCard label="Low Stock" value={formatNumber(inventory.lowStockItems)} helper={`${formatNumber(inventory.criticalStockItems)} critical`} tone={inventory.lowStockItems ? 'amber' : 'green'} to="/admin/inventory" />
          <MetricCard label="Monthly Payroll" value={formatMoney(team.monthlyPayroll)} helper={`${formatNumber(team.activeEmployees)} active staff`} tone="blue" to="/admin/reports/employees" />
          <MetricCard label="Salary Due" value={formatMoney(team.salaryDue)} helper={`${formatNumber(team.openSalaryAdvances)} open advances`} tone={team.salaryDue ? 'amber' : 'green'} to="/admin/reports/salary" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <StatusBreakdown title="Inventory Status" rows={charts.inventoryStatus || []} />
          <StatusBreakdown title="Attendance Today" rows={charts.attendance || []} />
          <StatusBreakdown title="Employee Status" rows={charts.employeeStatus || []} />
        </div>
      </section>

      {isOwner && users && (
        <section>
          <SectionHeader eyebrow="Owner View" title="Users & Access" subtitle="Login accounts separated from farm employee records." />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Total Users" value={formatNumber(users.totalUsers)} helper={`${formatNumber(users.activeUsers)} active`} tone="violet" to="/admin/users" />
            <MetricCard label="Customers" value={formatNumber(users.customers)} helper="Storefront accounts" tone="green" to="/admin/users" />
            <MetricCard label="Managers" value={formatNumber(users.managers)} helper={`${formatNumber(users.managersWithoutBranch)} without branch`} tone={users.managersWithoutBranch ? 'amber' : 'blue'} to="/admin/users" />
            <MetricCard label="Inactive Users" value={formatNumber(users.inactiveUsers)} helper={`${formatNumber(users.owners)} owners`} tone={users.inactiveUsers ? 'amber' : 'green'} to="/admin/users" />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
            <StatusBreakdown title="User Status" rows={charts.userStatus || []} />
            <StatusBreakdown title="User Roles" rows={charts.userRoles || []} />
            <RecentList
              title="Recent Users"
              to="/admin/users"
              rows={modules.users?.recentUsers || []}
              emptyLabel="No recent users."
              renderRow={(user) => (
                <ListRow
                  key={user._id}
                  title={user.name}
                  meta={`${user.role} / ${user.email}`}
                  status={user.status}
                />
              )}
            />
          </div>
        </section>
      )}

      <section>
        <SectionHeader title="Recent Operational Activity" subtitle="Latest records from the modules that usually need fast follow-up." />
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <RecentList
            title="Low Stock"
            to="/admin/inventory"
            rows={stats?.lowStockRows || []}
            emptyLabel="All tracked inventory is above minimum stock."
            renderRow={(item) => (
              <ListRow
                key={item._id}
                title={item.name}
                meta={`${item.category} / ${formatNumber(item.quantity)} ${item.unit}`}
                value={`Min ${formatNumber(item.minStock)}`}
                status={item.quantity <= 0 ? 'out_of_stock' : 'low'}
              />
            )}
          />
          <RecentList
            title="Upcoming Vaccinations"
            to="/admin/animals/vaccinations"
            rows={stats?.upcomingVaccinations || []}
            emptyLabel="No vaccinations due in the next 30 days."
            renderRow={(vaccination) => (
              <ListRow
                key={vaccination._id}
                title={`${vaccination.animalName}${vaccination.animalTag ? ` (${vaccination.animalTag})` : ''}`}
                meta={`${vaccination.vaccineName} / ${formatDate(vaccination.nextDueDate)}`}
              />
            )}
          />
          <RecentList
            title="Recent Payments"
            to="/admin/payments"
            rows={stats?.recentPayments || []}
            emptyLabel="No recent payments."
            renderRow={(payment) => (
              <ListRow
                key={payment._id}
                title={payment.customer || 'Customer'}
                meta={`${payment.method} / ${formatDate(payment.paymentDate)}`}
                value={formatMoney(payment.amount)}
                status={payment.status}
              />
            )}
          />
        </div>
      </section>
    </div>
  );
};

export default DashboardAnalytics;
