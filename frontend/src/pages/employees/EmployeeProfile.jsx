import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatusBadge from '../../components/ui/StatusBadge';
import employeeService from '../../services/employeeService';
import salaryService from '../../services/salaryService';
import { formatCurrency, formatDate } from '../../utils/helpers';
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

const DEPARTMENT_LABELS = {
  dairy: 'Dairy',
  livestock: 'Livestock',
  delivery: 'Delivery',
  admin: 'Admin',
  maintenance: 'Maintenance',
  other: 'Other',
};

const todayInput = () => new Date().toISOString().split('T')[0];

const EmployeeProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { adminUser } = useAuth();
  const isOwner = adminUser?.role === 'owner';
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [advanceSaving, setAdvanceSaving] = useState(false);
  const [advanceForm, setAdvanceForm] = useState({
    amount: '',
    date: todayInput(),
    reason: '',
  });

  const loadProfile = useCallback(async () => {
    try {
      const data = await employeeService.getProfile(id);
      setProfile(data);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to load employee profile');
      navigate(`${prefix}/employees`);
    } finally {
      setLoading(false);
    }
  }, [id, navigate, prefix]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleAdvanceSubmit = async (event) => {
    event.preventDefault();
    const amount = Number(advanceForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Please enter a valid advance amount');
      return;
    }

    setAdvanceSaving(true);
    try {
      await salaryService.createAdvance({
        employee: id,
        amount,
        date: advanceForm.date,
        reason: advanceForm.reason,
      });
      toast.success('Salary advance recorded');
      setAdvanceForm({ amount: '', date: todayInput(), reason: '' });
      await loadProfile();
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to record salary advance');
    } finally {
      setAdvanceSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage />;
  if (!profile?.employee) return null;

  const { employee, attendance = [], salaries = [], advances = [], derivedStats = {} } = profile;
  const salaryStats = derivedStats.salary || {};
  const advanceStats = derivedStats.advances || {};
  const attendanceStats = derivedStats.attendance || {};

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link to={`${prefix}/employees`} className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-primary-600 transition-colors mb-3">
            <span aria-hidden="true">&lt;</span>
            Back to Employees
          </Link>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-emerald-600 text-white flex items-center justify-center text-xl font-bold shadow-sm">
              {employee.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-surface-800">{employee.name}</h1>
                <StatusBadge status={employee.status} />
              </div>
              <p className="text-sm text-surface-500">
                {POSITION_LABELS[employee.position] || employee.position} - {employee.branch?.name || 'No branch'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`${prefix}/employees/edit/${employee._id}`)}
            className="px-4 py-2 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-colors"
          >
            Edit
          </button>
          {isOwner && (
            <Link
              to={`${prefix}/salary/add`}
              className="px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors shadow-sm"
            >
              Add Salary
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-surface-200 p-4">
          <p className="text-[11px] uppercase tracking-wider text-surface-400 font-semibold">Monthly Salary</p>
          <p className="text-xl font-bold text-primary-700 mt-1">{formatCurrency(employee.salary || 0)}</p>
        </div>
        <div className="bg-white rounded-xl border border-surface-200 p-4">
          <p className="text-[11px] uppercase tracking-wider text-surface-400 font-semibold">Open Advance</p>
          <p className="text-xl font-bold text-amber-600 mt-1">{formatCurrency(advanceStats.openAdvanceBalance || 0)}</p>
        </div>
        <div className="bg-white rounded-xl border border-surface-200 p-4">
          <p className="text-[11px] uppercase tracking-wider text-surface-400 font-semibold">Salary Paid</p>
          <p className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(salaryStats.paidAmount || 0)}</p>
        </div>
        <div className="bg-white rounded-xl border border-surface-200 p-4">
          <p className="text-[11px] uppercase tracking-wider text-surface-400 font-semibold">Salary Due</p>
          <p className="text-xl font-bold text-red-600 mt-1">{formatCurrency(salaryStats.balanceDue || 0)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          <div className="bg-white rounded-xl border border-surface-200 shadow-sm p-5">
            <h2 className="text-lg font-bold text-surface-800 mb-4">Employee Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider">Phone</p>
                <p className="text-surface-700 mt-1">{employee.phone || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider">CNIC</p>
                <p className="text-surface-700 mt-1">{employee.cnic || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider">Department</p>
                <p className="text-surface-700 mt-1">{DEPARTMENT_LABELS[employee.department] || employee.department || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider">Joining Date</p>
                <p className="text-surface-700 mt-1">{employee.joiningDate ? formatDate(employee.joiningDate) : '-'}</p>
              </div>
              <div>
                <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider">Emergency Contact</p>
                <p className="text-surface-700 mt-1">{employee.emergencyContact || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider">Address</p>
                <p className="text-surface-700 mt-1">{employee.address || '-'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-surface-100 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-surface-800">Salary History</h2>
              <p className="text-xs text-surface-400">{salaries.length} recent record{salaries.length === 1 ? '' : 's'}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-50 border-b border-surface-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Month</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Gross</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Advance</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Paid</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {salaries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-surface-400">No salary records yet</td>
                    </tr>
                  ) : salaries.map((salary) => (
                    <tr key={salary._id}>
                      <td className="px-4 py-3 text-surface-700">{salary.month} {salary.year}</td>
                      <td className="px-4 py-3 text-surface-700">{formatCurrency(salary.amount || 0)}</td>
                      <td className="px-4 py-3 text-amber-600">{formatCurrency(salary.advanceDeduction || 0)}</td>
                      <td className="px-4 py-3 text-emerald-600">
                        {formatCurrency(salary.amountPaid ?? (salary.status === 'paid' ? salary.netPayable ?? salary.amount ?? 0 : 0))}
                      </td>
                      <td className="px-4 py-3 text-red-600">
                        {formatCurrency(salary.balanceDue ?? (salary.status === 'paid' ? 0 : salary.netPayable ?? salary.amount ?? 0))}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={salary.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {isOwner && (
            <form onSubmit={handleAdvanceSubmit} className="bg-white rounded-xl border border-surface-200 shadow-sm p-5 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-surface-800">Record Advance</h2>
                <p className="text-xs text-surface-500 mt-1">This amount will be available for deduction in salary payment.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5" htmlFor="advance-amount">Amount (PKR)</label>
                <input
                  id="advance-amount"
                  type="number"
                  min="1"
                  value={advanceForm.amount}
                  onChange={(event) => setAdvanceForm((prev) => ({ ...prev, amount: event.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  placeholder="e.g. 10000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5" htmlFor="advance-date">Date</label>
                <input
                  id="advance-date"
                  type="date"
                  value={advanceForm.date}
                  onChange={(event) => setAdvanceForm((prev) => ({ ...prev, date: event.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5" htmlFor="advance-reason">Reason</label>
                <textarea
                  id="advance-reason"
                  rows={3}
                  value={advanceForm.reason}
                  onChange={(event) => setAdvanceForm((prev) => ({ ...prev, reason: event.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-none"
                  placeholder="Optional note"
                />
              </div>
              <button
                type="submit"
                disabled={advanceSaving}
                className="w-full px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors"
              >
                {advanceSaving ? 'Saving...' : 'Save Advance'}
              </button>
            </form>
          )}

          <div className="bg-white rounded-xl border border-surface-200 shadow-sm p-5">
            <h2 className="text-lg font-bold text-surface-800 mb-4">Attendance Summary</h2>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-center">
                <p className="text-lg font-bold text-emerald-700">{attendanceStats.present || 0}</p>
                <p className="text-[11px] text-emerald-700">Present</p>
              </div>
              <div className="rounded-xl bg-red-50 border border-red-100 p-3 text-center">
                <p className="text-lg font-bold text-red-700">{attendanceStats.absent || 0}</p>
                <p className="text-[11px] text-red-700">Absent</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-center">
                <p className="text-lg font-bold text-amber-700">{attendanceStats.leave || 0}</p>
                <p className="text-[11px] text-amber-700">Leave</p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {attendance.slice(0, 5).map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-3 text-sm border-t border-surface-100 pt-2">
                  <span className="text-surface-600">{item.date ? formatDate(item.date) : '-'}</span>
                  <StatusBadge status={item.status} />
                </div>
              ))}
              {attendance.length === 0 && <p className="text-sm text-surface-400">No attendance records yet</p>}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-surface-200 shadow-sm p-5">
            <h2 className="text-lg font-bold text-surface-800 mb-4">Advance History</h2>
            <div className="space-y-3">
              {advances.length === 0 ? (
                <p className="text-sm text-surface-400">No salary advances yet</p>
              ) : advances.map((advance) => (
                <div key={advance._id} className="rounded-xl border border-surface-100 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-surface-800">{formatCurrency(advance.amount || 0)}</p>
                      <p className="text-xs text-surface-400">{advance.date ? formatDate(advance.date) : '-'}</p>
                    </div>
                    <StatusBadge status={advance.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                    <div>
                      <p className="text-surface-400">Applied</p>
                      <p className="font-semibold text-surface-700">{formatCurrency(advance.appliedAmount || 0)}</p>
                    </div>
                    <div>
                      <p className="text-surface-400">Remaining</p>
                      <p className="font-semibold text-amber-700">{formatCurrency(advance.remainingAmount || 0)}</p>
                    </div>
                  </div>
                  {advance.reason && <p className="text-xs text-surface-500 mt-2">{advance.reason}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeProfile;
