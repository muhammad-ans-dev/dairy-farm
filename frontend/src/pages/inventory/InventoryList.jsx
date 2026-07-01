/**
 * InventoryList - Operational inventory view with stock actions
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import inventoryService from '../../services/inventoryService';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const statusConfig = {
    in_stock: { label: 'In Stock', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    low: { label: 'Low Stock', color: 'bg-amber-100 text-amber-700 border-amber-200' },
    critical: { label: 'Critical', color: 'bg-orange-100 text-orange-700 border-orange-200' },
    out_of_stock: { label: 'Out of Stock', color: 'bg-red-100 text-red-700 border-red-200' },
    expiring_soon: { label: 'Expiring Soon', color: 'bg-purple-100 text-purple-700 border-purple-200' },
};

const getStatus = (item) => {
    if (item.quantity <= 0) return 'out_of_stock';
    if (item.minStock > 0 && item.quantity <= item.minStock / 2) return 'critical';
    if (item.minStock > 0 && item.quantity <= item.minStock) return 'low';

    if (item.expiryDate) {
        const expiryTime = new Date(item.expiryDate).getTime();
        const now = Date.now();
        const thirtyDays = 30 * 24 * 60 * 60 * 1000;
        if (expiryTime >= now && expiryTime <= now + thirtyDays) return 'expiring_soon';
    }

    return 'in_stock';
};

const InventoryList = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteId, setDeleteId] = useState(null);
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const { adminUser } = useAuth();
    const isOwner = adminUser?.role === 'owner';

    useEffect(() => {
        const fetch = async () => {
            try {
                setItems(await inventoryService.getAll());
            } catch (e) {
                toast.error(e.response?.data?.message || 'Failed to load inventory');
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    const stats = {
        total: items.length,
        low: items.filter((item) => ['low', 'critical'].includes(getStatus(item))).length,
        out: items.filter((item) => getStatus(item) === 'out_of_stock').length,
        expiring: items.filter((item) => getStatus(item) === 'expiring_soon').length,
        value: items.reduce((sum, item) => sum + ((item.quantity || 0) * (item.price || 0)), 0),
    };

    const columns = [
        {
            header: 'Item',
            accessor: 'name',
            render: (row) => (
                <div>
                    <p className="font-semibold text-surface-800">{row.name}</p>
                    <p className="text-xs text-surface-400">{row.itemCode || row.category}</p>
                </div>
            ),
        },
        {
            header: 'Stock',
            accessor: 'quantity',
            render: (row) => (
                <div>
                    <p className={`font-bold ${['low', 'critical', 'out_of_stock'].includes(getStatus(row)) ? 'text-red-600' : 'text-surface-800'}`}>
                        {row.quantity} {row.unit}
                    </p>
                    <p className="text-xs text-surface-400">Min: {row.minStock} {row.unit}</p>
                </div>
            ),
        },
        {
            header: 'Status',
            render: (row) => {
                const status = getStatus(row);
                const config = statusConfig[status];
                return <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>{config.label}</span>;
            },
        },
        {
            header: 'Vendor',
            accessor: 'supplier',
            render: (row) => (
                <div>
                    <p className="text-sm text-surface-700">{row.vendor?.name || row.supplier || '-'}</p>
                    {row.vendor?.contact && <p className="text-xs text-surface-400">{row.vendor.contact}</p>}
                </div>
            ),
        },
        {
            header: 'Expiry',
            accessor: 'expiryDate',
            render: (row) => row.expiryDate ? formatDate(row.expiryDate) : '-',
        },
        {
            header: 'Value',
            accessor: 'price',
            render: (row) => formatCurrency((row.quantity || 0) * (row.price || 0)),
        },
    ];

    const handleDelete = async () => {
        if (!deleteId) return;
        try {
            await inventoryService.delete(deleteId);
            setItems((prev) => prev.filter((i) => i._id !== deleteId));
            toast.success('Inventory item deleted');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete inventory item');
        } finally {
            setDeleteId(null);
        }
    };

    return (
        <div className="space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Inventory</h1>
                    <p className="text-surface-500 text-sm">Manage internal farm supplies, vendors, and stock movements</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap justify-end">
                    <Link to={`${prefix}/inventory/history`} className="px-4 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">History</Link>
                    <Link to={`${prefix}/inventory/stock-out`} className="px-4 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Stock Out</Link>
                    <Link to={`${prefix}/inventory/stock-in`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">Stock In</Link>
                    <Link to={`${prefix}/inventory/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">+ Add Item</Link>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                    { label: 'Items', value: stats.total, icon: '📦', color: 'from-surface-500 to-surface-600' },
                    { label: 'Low Stock', value: stats.low, icon: '⚠️', color: 'from-amber-500 to-orange-600' },
                    { label: 'Out', value: stats.out, icon: '⛔', color: 'from-red-500 to-red-600' },
                    { label: 'Expiring', value: stats.expiring, icon: '📅', color: 'from-purple-500 to-purple-600' },
                    { label: 'Value', value: formatCurrency(stats.value), icon: '💰', color: 'from-emerald-500 to-emerald-600' },
                ].map((stat) => (
                    <div key={stat.label} className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-xs text-surface-500 font-medium">{stat.label}</p>
                                <p className="text-xl font-bold text-surface-800 mt-1 truncate">{stat.value}</p>
                            </div>
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-white text-lg shadow-sm shrink-0`}>
                                {stat.icon}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <DataTable
                columns={columns}
                data={items}
                loading={loading}
                searchPlaceholder="Search inventory..."
                emptyIcon="📦"
                emptyTitle="No inventory items"
                emptyMessage="Add your first inventory item."
                actions={(row) => (
                    <div className="flex items-center gap-2 justify-end flex-wrap">
                        <button onClick={() => navigate(`${prefix}/inventory/stock-in?item=${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 font-medium">Stock In</button>
                        <button onClick={() => navigate(`${prefix}/inventory/stock-out?item=${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 font-medium">Stock Out</button>
                        <button onClick={() => navigate(`${prefix}/inventory/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
                        {isOwner && (
                            <button onClick={() => setDeleteId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Delete</button>
                        )}
                    </div>
                )}
            />
            <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Inventory Item?" message="This item and its stock history will be permanently removed." />
        </div>
    );
};

export default InventoryList;
