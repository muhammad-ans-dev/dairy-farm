/**
 * EmployeeList - View all employees with professional data table
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import employeeService from '../../services/employeeService';
import { formatCurrency } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const POSITION_LABELS = {
  farm_worker: 'Farm Worker',
  milker: 'Milker',
  veterinarian: 'Veterinarian',
  driver: 'Driver',
  manager: 'Manager',
  accountant: 'Accountant',
  security: 'Security',
  cleaner: 'Cleaner',
  other: 'Other',
};

const EmployeeList = () => {
  const [employees, setEmployees] = useState([]);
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
        setEmployees(await employeeService.getAll());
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
      accessor: 'name',
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-emerald-600 flex items-center justify-center text-sm font-bold text-white shadow-sm">
            {r.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-semibold text-surface-800 text-sm">{r.name}</p>
            <p className="text-[11px] text-surface-400">{r.phone || 'No phone'}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Position',
      accessor: 'position',
      render: (r) => (
        <span className="px-2 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-lg border border-primary-100">
          {POSITION_LABELS[r.position] || r.position}
        </span>
      ),
    },
    { header: 'Branch', accessor: 'branch', render: (r) => r.branch?.name || '-' },
    {
      header: 'Salary',
      accessor: 'salary',
      render: (r) => <span className="font-semibold text-primary-700">{formatCurrency(r.salary)}</span>,
    },
    {
      header: 'Joined',
      accessor: 'joiningDate',
      render: (r) => (r.joiningDate ? new Date(r.joiningDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'),
    },
    { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await employeeService.delete(deleteId);
      setEmployees((prev) => prev.map((employee) => (
        employee._id === deleteId ? { ...employee, status: 'inactive' } : employee
      )));
      toast.success('Employee deactivated');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to deactivate employee');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-800">Employees</h1>
          <p className="text-surface-500 text-sm">Manage your farm employees and staff</p>
        </div>
        <Link to={`${prefix}/employees/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors shadow-sm">
          + Add Employee
        </Link>
      </div>

      {!loading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-surface-200 p-4 text-center">
            <p className="text-2xl font-bold text-primary-700">{employees.length}</p>
            <p className="text-[11px] text-surface-400">Total Employees</p>
          </div>
          <div className="bg-white rounded-xl border border-surface-200 p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600">{employees.filter((e) => e.status === 'active').length}</p>
            <p className="text-[11px] text-surface-400">Active</p>
          </div>
          <div className="bg-white rounded-xl border border-surface-200 p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{employees.filter((e) => e.status === 'inactive').length}</p>
            <p className="text-[11px] text-surface-400">Inactive</p>
          </div>
          <div className="bg-white rounded-xl border border-surface-200 p-4 text-center">
            <p className="text-2xl font-bold text-violet-600">
              {formatCurrency(employees.reduce((sum, e) => sum + (e.salary || 0), 0))}
            </p>
            <p className="text-[11px] text-surface-400">Monthly Payroll</p>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={employees}
        loading={loading}
        error={error}
        searchPlaceholder="Search by name, position..."
        emptyIcon="Staff"
        emptyTitle="No employees yet"
        emptyMessage="Add your first employee to get started with attendance and salary management."
        actions={(row) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => navigate(`${prefix}/employees/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 font-medium">View</button>
            <button onClick={() => navigate(`${prefix}/employees/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
            {isOwner && (
              <button onClick={() => setDeleteId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Deactivate</button>
            )}
          </div>
        )}
      />
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Deactivate Employee?"
        message="The employee will become inactive and history will stay preserved."
      />
    </div>
  );
};

export default EmployeeList;
