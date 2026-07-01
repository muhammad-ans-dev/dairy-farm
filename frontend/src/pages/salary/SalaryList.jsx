import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import salaryService from '../../services/salaryService';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const SalaryList = () => {
  const [salaries, setSalaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { adminUser } = useAuth();
  const isOwner = adminUser?.role === 'owner';

  useEffect(() => {
    const fetch = async () => {
      try {
        setSalaries(await salaryService.getAll());
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const columns = [
    {
      header: 'Employee',
      accessor: 'employeeName',
      render: (r) => (
        <span className="font-medium">
          {r.employee?.name || r.employeeName || 'N/A'}
        </span>
      ),
    },
    { header: 'Branch', accessor: 'branch', render: (r) => r.branch?.name || '-' },
    { header: 'Gross', accessor: 'amount', render: (r) => <span className="font-semibold text-surface-700">{formatCurrency(r.amount || 0)}</span> },
    { header: 'Advance', accessor: 'advanceDeduction', render: (r) => <span className="font-semibold text-amber-600">{formatCurrency(r.advanceDeduction || 0)}</span> },
    { header: 'Net Payable', accessor: 'netPayable', render: (r) => <span className="font-semibold text-primary-700">{formatCurrency(r.netPayable ?? r.amount ?? 0)}</span> },
    { header: 'Paid', accessor: 'amountPaid', render: (r) => <span className="font-semibold text-emerald-600">{formatCurrency(r.amountPaid ?? (r.status === 'paid' ? r.netPayable ?? r.amount ?? 0 : 0))}</span> },
    { header: 'Due', accessor: 'balanceDue', render: (r) => <span className="font-semibold text-red-600">{formatCurrency(r.balanceDue ?? (r.status === 'paid' ? 0 : r.netPayable ?? r.amount ?? 0))}</span> },
    { header: 'Month', accessor: 'month' },
    { header: 'Year', accessor: 'year' },
    { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
    { header: 'Payment Date', accessor: 'paymentDate', render: (r) => (r.paymentDate ? formatDate(r.paymentDate) : '-') },
  ];

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await salaryService.delete(deleteId);
      setSalaries((prev) => prev.filter((salary) => salary._id !== deleteId));
      toast.success('Salary record deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete salary record');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-800">Salary Records</h1>
          <p className="text-surface-500 text-sm">Manage employee salary payments</p>
        </div>
        {isOwner && (
          <Link to={`${prefix}/salary/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors shadow-sm">+ Add Salary</Link>
        )}
      </div>
      <DataTable
        columns={columns}
        data={salaries}
        loading={loading}
        error={error}
        searchPlaceholder="Search by employee, month..."
        emptyIcon=" "
        emptyTitle="No salary records"
        emptyMessage="Start by adding salary records."
        actions={isOwner ? (row) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => navigate(`${prefix}/salary/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
            <button onClick={() => setDeleteId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Delete</button>
          </div>
        ) : undefined}
      />
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Salary Record?"
        message="This salary record will be permanently removed."
      />
    </div>
  );
};

export default SalaryList;
