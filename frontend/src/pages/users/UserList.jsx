/**
 * UserList — Manage system users with role badges
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import userService from '../../services/userService';
import { formatDate, capitalize } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const UserList = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteId, setDeleteId] = useState(null);
    const navigate = useNavigate();
    const prefix = useRoutePrefix();

    useEffect(() => {
        const fetch = async () => {
            try { setUsers(await userService.getAll()); }
            catch (e) { console.error(e); }
            finally { setLoading(false); }
        };
        fetch();
    }, []);

    const columns = [
        {
            header: 'Name', accessor: 'name', render: (r) => (
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-sm font-bold">{r.name?.charAt(0)}</div>
                    <span className="font-medium">{r.name}</span>
                </div>
            )
        },
        { header: 'Email', accessor: 'email' },
        {
            header: 'Role', accessor: 'role', render: (r) => (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${r.role === 'owner' ? 'bg-purple-100 text-purple-700' : r.role === 'manager' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>{capitalize(r.role)}</span>
            )
        },
        { header: 'Branch', accessor: 'branch', render: (r) => r.branch?.name || '-' },
        { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
        { header: 'Joined', accessor: 'createdAt', render: (r) => formatDate(r.createdAt) },
    ];

    const handleDelete = async () => {
        if (!deleteId) return;
        try {
            await userService.delete(deleteId);
            setUsers((prev) => prev.filter((u) => u._id !== deleteId));
        } catch (err) {
            console.error('Delete user error:', err);
        } finally {
            setDeleteId(null);
        }
    };

    return (
        <div className="space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Users</h1>
                    <p className="text-surface-500 text-sm">Manage system users and roles</p>
                </div>
                <Link to={`${prefix}/users/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">+ Add User</Link>
            </div>
            <DataTable columns={columns} data={users} loading={loading} searchPlaceholder="Search users..." emptyIcon="👥" emptyTitle="No users" emptyMessage="Add your first user."
                actions={(row) => (
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => navigate(`${prefix}/users/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
                        <button onClick={() => setDeleteId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Delete</button>
                    </div>
                )}
            />
            <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete User?" message="This user account will be permanently removed." />
        </div>
    );
};

export default UserList;
