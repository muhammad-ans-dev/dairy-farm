import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import attendanceService from '../../services/attendanceService';
import { formatDate } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const formatTime = (value) => (
  value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'
);

const AttendanceList = () => {
  const [records, setRecords] = useState([]);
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
        setRecords(await attendanceService.getAll());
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
    { header: 'Date', accessor: 'date', render: (r) => formatDate(r.date) },
    { header: 'Check In', accessor: 'checkIn', render: (r) => formatTime(r.checkIn) },
    { header: 'Check Out', accessor: 'checkOut', render: (r) => formatTime(r.checkOut) },
    { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await attendanceService.delete(deleteId);
      setRecords((prev) => prev.filter((record) => record._id !== deleteId));
      toast.success('Attendance record deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete attendance record');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-800">Attendance</h1>
          <p className="text-surface-500 text-sm">Track employee attendance records</p>
        </div>
        <Link to={`${prefix}/attendance/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors shadow-sm">+ Mark Attendance</Link>
      </div>
      <DataTable
        columns={columns}
        data={records}
        loading={loading}
        error={error}
        searchPlaceholder="Search by employee..."
        emptyIcon=" "
        emptyTitle="No attendance records"
        emptyMessage="Start by marking attendance."
        actions={(row) => (
          <div className="flex items-center gap-2 justify-end">
            <button onClick={() => navigate(`${prefix}/attendance/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
            {isOwner && (
              <button onClick={() => setDeleteId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Delete</button>
            )}
          </div>
        )}
      />
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Attendance Record?"
        message="This attendance record will be permanently removed."
      />
    </div>
  );
};

export default AttendanceList;
