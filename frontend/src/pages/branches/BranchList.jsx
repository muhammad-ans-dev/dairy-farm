import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import branchService from '../../services/branchService';
import reportService from '../../services/reportService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { formatCurrency } from '../../utils/helpers';

const emptySummary = {
  totalBranches: 0,
  activeBranches: 0,
  totalRevenue: 0,
  totalExpenses: 0,
  netProfit: 0,
  inventoryValue: 0,
  totalAnimals: 0,
  activeAnimals: 0,
  pendingOrders: 0,
  lowStockItems: 0,
};

const BranchList = () => {
  const [branches, setBranches] = useState([]);
  const [summary, setSummary] = useState(emptySummary);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deactivateId, setDeactivateId] = useState(null);
  const navigate = useNavigate();
  const prefix = useRoutePrefix();

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const [branchResult, reportResult] = await Promise.allSettled([
          branchService.getAll(),
          reportService.getBranchReport(),
        ]);

        if (reportResult.status === 'fulfilled') {
          setBranches(reportResult.value.branches || []);
          setSummary(reportResult.value.summary || emptySummary);
          setError(null);
          return;
        }

        if (branchResult.status === 'fulfilled') {
          setBranches(branchResult.value);
          setSummary(emptySummary);
          setError(null);
          toast.warn(reportResult.reason?.response?.data?.message || 'Branch report could not load.');
          return;
        }

        throw branchResult.reason || reportResult.reason;
      } catch (e) {
        setError(e.response?.data?.message || e.message);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const summaryCards = useMemo(() => [
    { label: 'Active Branches', value: `${summary.activeBranches}/${summary.totalBranches}`, tone: 'text-primary-600' },
    { label: 'Revenue', value: formatCurrency(summary.totalRevenue), tone: 'text-emerald-600' },
    { label: 'Expenses', value: formatCurrency(summary.totalExpenses), tone: 'text-red-600' },
    { label: summary.netProfit >= 0 ? 'Net Profit' : 'Net Loss', value: formatCurrency(Math.abs(summary.netProfit)), tone: summary.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600' },
    { label: 'Inventory Value', value: formatCurrency(summary.inventoryValue), tone: 'text-accent-600' },
    { label: 'Needs Attention', value: `${summary.pendingOrders} orders / ${summary.lowStockItems} stock`, tone: (summary.pendingOrders || summary.lowStockItems) ? 'text-amber-600' : 'text-emerald-600' },
  ], [summary]);

  const columns = [
    {
      header: 'Branch',
      accessor: 'name',
      render: (r) => (
        <div>
          <p className="font-semibold text-surface-800">{r.name}</p>
          <p className="text-xs text-surface-500">{r.location || 'No location'}{r.contactNumber ? ` - ${r.contactNumber}` : ''}</p>
        </div>
      ),
    },
    { header: 'Manager', accessor: 'manager', render: (r) => r.manager?.name || '-' },
    {
      header: 'Animals',
      accessor: 'totalAnimals',
      render: (r) => (
        <div>
          <p className="font-semibold text-surface-800">{r.activeAnimals || 0}/{r.totalAnimals || 0} active</p>
          <p className="text-xs text-surface-500">{r.femaleAnimals || 0} female, {r.sickAnimals || 0} sick</p>
        </div>
      ),
    },
    {
      header: 'Inventory',
      accessor: 'inventoryValue',
      render: (r) => (
        <div>
          <p className="font-semibold text-surface-800">{formatCurrency(r.inventoryValue || 0)}</p>
          <p className={`text-xs ${(r.lowStockItems || 0) > 0 ? 'text-amber-600' : 'text-surface-500'}`}>{r.lowStockItems || 0} low stock</p>
        </div>
      ),
    },
    {
      header: 'Sales',
      accessor: 'totalRevenue',
      render: (r) => (
        <div>
          <p className="font-semibold text-emerald-600">{formatCurrency(r.totalRevenue || 0)}</p>
          <p className="text-xs text-surface-500">{r.deliveredOrders || 0} delivered, {r.salesDue || 0 ? `${formatCurrency(r.salesDue)} due` : 'no due'}</p>
        </div>
      ),
    },
    {
      header: 'Expenses',
      accessor: 'totalExpenses',
      render: (r) => (
        <div>
          <p className="font-semibold text-red-600">{formatCurrency(r.totalExpenses || 0)}</p>
          <p className="text-xs text-surface-500">{formatCurrency(r.expenseDue || 0)} due</p>
        </div>
      ),
    },
    {
      header: 'Profit',
      accessor: 'netProfit',
      render: (r) => {
        const profit = r.netProfit || 0;
        return <span className={`font-semibold ${profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(Math.abs(profit))}</span>;
      },
    },
    {
      header: 'Operations',
      accessor: 'employees',
      render: (r) => (
        <div className="text-xs text-surface-600 leading-5">
          <p>{r.activeEmployees || 0} employees</p>
          <p>{r.availableProducts || 0} products</p>
          <p>{r.activeDeliveries || 0} active deliveries</p>
          <p>{r.last10DaysMilk || 0}L milk</p>
        </div>
      ),
    },
    { header: 'Status', accessor: 'isActive', render: (r) => <StatusBadge status={r.isActive === false ? 'inactive' : 'active'} /> },
  ];

  const handleDeactivate = async () => {
    if (!deactivateId) return;
    try {
      const response = await branchService.delete(deactivateId);
      setBranches((prev) => prev.map((branch) => (
        branch._id === deactivateId ? { ...branch, isActive: false, manager: null } : branch
      )));
      setSummary((prev) => ({ ...prev, activeBranches: Math.max((prev.activeBranches || 1) - 1, 0) }));
      toast.success(response.message || 'Branch deactivated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to deactivate branch');
    } finally {
      setDeactivateId(null);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-surface-800">Branches</h1>
          <p className="text-surface-500 text-sm">Manage branches and review branch performance</p>
        </div>
        <Link to={`${prefix}/branches/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors shadow-sm">+ Add Branch</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm border border-surface-200 p-4">
            <p className="text-xs font-medium text-surface-500">{card.label}</p>
            <p className={`text-xl font-bold mt-1 ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={branches}
        loading={loading}
        error={error}
        searchPlaceholder="Search branches..."
        emptyIcon="BR"
        emptyTitle="No branches"
        emptyMessage="Start by adding a branch."
        actions={(row) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => navigate(`${prefix}/branches/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
            {row.isActive !== false && (
              <button onClick={() => setDeactivateId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Deactivate</button>
            )}
          </div>
        )}
      />

      <ConfirmDialog
        isOpen={!!deactivateId}
        onClose={() => setDeactivateId(null)}
        onConfirm={handleDeactivate}
        title="Deactivate Branch?"
        message="This branch will stay in old records, but it will not be used for new work."
      />
    </div>
  );
};

export default BranchList;
