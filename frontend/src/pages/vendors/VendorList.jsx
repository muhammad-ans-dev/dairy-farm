/**
 * VendorList - Manage farm suppliers
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import vendorService from '../../services/vendorService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency, formatDate } from '../../utils/helpers';

const VendorList = () => {
    const [vendors, setVendors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteId, setDeleteId] = useState(null);
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const { adminUser } = useAuth();
    const isOwner = adminUser?.role === 'owner';

    useEffect(() => {
        const fetch = async () => {
            try {
                setVendors(await vendorService.getAll());
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    const columns = [
        {
            header: 'Vendor',
            accessor: 'name',
            render: (row) => (
                <div>
                    <p className="font-medium text-surface-800">{row.name}</p>
                    {row.paymentTerms && <p className="text-xs text-surface-400">{row.paymentTerms}</p>}
                </div>
            ),
        },
        { header: 'Category', accessor: 'category', render: (row) => <span className="capitalize">{row.category}</span> },
        {
            header: 'Contact',
            accessor: 'contact',
            render: (row) => (
                <div>
                    <p>{row.contact || '-'}</p>
                    {row.contactPerson && <p className="text-xs text-surface-400">{row.contactPerson}</p>}
                </div>
            ),
        },
        {
            header: 'Supplies',
            accessor: 'products',
            render: (row) => Array.isArray(row.products) && row.products.length ? row.products.slice(0, 2).join(', ') : '-',
        },
        {
            header: 'Purchased',
            accessor: 'stats',
            render: (row) => (
                <div>
                    <p className="font-semibold text-surface-800">{formatCurrency(row.stats?.totalPurchaseAmount || 0)}</p>
                    <p className="text-xs text-surface-400">{row.stats?.purchaseCount || 0} purchases</p>
                </div>
            ),
        },
        {
            header: 'Due',
            accessor: 'stats',
            render: (row) => (
                <div>
                    <p className={`font-semibold ${(row.stats?.totalDue || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(row.stats?.totalDue || 0)}</p>
                    <p className="text-xs text-surface-400">{row.stats?.lastPurchaseDate ? formatDate(row.stats.lastPurchaseDate) : 'No purchase'}</p>
                </div>
            ),
        },
        { header: 'Status', accessor: 'status', render: (row) => <StatusBadge status={row.status} /> },
    ];

    const handleDelete = async () => {
        if (!deleteId) return;
        try {
            const result = await vendorService.delete(deleteId);
            if (result.vendor) {
                setVendors((prev) => prev.map((vendor) => (vendor._id === deleteId ? { ...vendor, ...result.vendor } : vendor)));
            } else {
                setVendors((prev) => prev.filter((vendor) => vendor._id !== deleteId));
            }
            toast.success(result.message || 'Vendor updated');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete vendor');
        } finally {
            setDeleteId(null);
        }
    };

    return (
        <div className="space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Vendors</h1>
                    <p className="text-surface-500 text-sm">Manage farm suppliers, purchases, and payment dues</p>
                </div>
                <Link to={`${prefix}/vendors/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">+ Add Vendor</Link>
            </div>

            <DataTable
                columns={columns}
                data={vendors}
                loading={loading}
                searchPlaceholder="Search vendors..."
                emptyIcon="--"
                emptyTitle="No vendors"
                emptyMessage="Add your first supplier."
                onRowClick={(row) => navigate(`${prefix}/vendors/${row._id}`)}
                actions={(row) => (
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => navigate(`${prefix}/vendors/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 font-medium">View</button>
                        <button onClick={() => navigate(`${prefix}/vendors/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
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
                title="Delete Vendor?"
                message="If this vendor has purchase history, it will be marked inactive instead of removed."
            />
        </div>
    );
};

export default VendorList;
