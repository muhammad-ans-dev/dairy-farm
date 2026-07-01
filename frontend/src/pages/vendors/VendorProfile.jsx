/**
 * VendorProfile - Vendor detail, purchase history, and payment summary
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatusBadge from '../../components/ui/StatusBadge';
import vendorService from '../../services/vendorService';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const paymentColor = (status) => {
    if (status === 'paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'partial') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-red-50 text-red-700 border-red-200';
};

const getBalanceDue = (row) => {
    if (typeof row.balanceDue === 'number') return row.balanceDue;
    return Math.max((row.totalCost || 0) - (row.amountPaid || 0), 0);
};

const getPaymentStatus = (row) => {
    if (row.paymentStatus) return row.paymentStatus;
    if (!row.totalCost) return '';
    return getBalanceDue(row) > 0 ? 'unpaid' : 'paid';
};

const getExpenseDue = (row) => {
    if (typeof row.balanceDue === 'number') return row.balanceDue;
    return Math.max((row.amount || 0) - (row.amountPaid || 0), 0);
};

const sourceLabel = (source) => ({
    inventory_purchase: 'Stock In',
    animal_purchase: 'Animal Purchase',
    animal_health: 'Health Record',
    animal_vaccination: 'Vaccination',
}[source] || 'Manual');

const getStockStatus = (item) => {
    if (item.quantity <= 0) return { label: 'Out', className: 'bg-red-50 text-red-700 border-red-200' };
    if (item.minStock > 0 && item.quantity <= item.minStock) return { label: 'Low', className: 'bg-amber-50 text-amber-700 border-amber-200' };
    return { label: 'In Stock', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
};

const VendorProfile = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setProfile(await vendorService.getProfile(id));
            } catch (err) {
                const message = err.response?.data?.message || 'Failed to load vendor profile';
                setError(message);
                toast.error(message);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [id]);

    const purchaseColumns = useMemo(() => [
        {
            header: 'Date',
            accessor: 'date',
            render: (row) => <span className="text-xs text-surface-500">{formatDateTime(row.date || row.createdAt)}</span>,
        },
        {
            header: 'Item',
            accessor: 'inventory',
            render: (row) => (
                <div>
                    <p className="font-medium text-surface-800">{row.inventory?.name || 'Inventory item'}</p>
                    <p className="text-xs text-surface-400">{row.inventory?.category || 'uncategorized'}</p>
                </div>
            ),
        },
        {
            header: 'Quantity',
            accessor: 'quantity',
            render: (row) => <span className="font-semibold">{row.quantity} {row.unit}</span>,
        },
        {
            header: 'Invoice',
            accessor: 'invoiceNumber',
            render: (row) => row.invoiceNumber || '-',
        },
        {
            header: 'Total',
            accessor: 'totalCost',
            render: (row) => row.totalCost ? formatCurrency(row.totalCost) : '-',
        },
        {
            header: 'Paid',
            accessor: 'amountPaid',
            render: (row) => row.amountPaid ? formatCurrency(row.amountPaid) : '-',
        },
        {
            header: 'Payment',
            accessor: 'paymentStatus',
            render: (row) => {
                const status = getPaymentStatus(row);
                const due = getBalanceDue(row);
                if (!status) return '-';

                return (
                    <div className="space-y-1">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${paymentColor(status)}`}>
                            {status}
                        </span>
                        {row.paymentMethod && <p className="text-xs text-surface-400 capitalize">{row.paymentMethod.replace('_', ' ')}</p>}
                        {due > 0 && <p className="text-xs text-red-600">{formatCurrency(due)} due</p>}
                    </div>
                );
            },
        },
    ], []);

    const inventoryColumns = useMemo(() => [
        {
            header: 'Item',
            accessor: 'name',
            render: (row) => (
                <div>
                    <p className="font-medium text-surface-800">{row.name}</p>
                    <p className="text-xs text-surface-400 capitalize">{row.category}</p>
                </div>
            ),
        },
        {
            header: 'Stock',
            accessor: 'quantity',
            render: (row) => <span className="font-semibold">{row.quantity} {row.unit}</span>,
        },
        {
            header: 'Status',
            accessor: 'quantity',
            render: (row) => {
                const status = getStockStatus(row);
                return <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${status.className}`}>{status.label}</span>;
            },
        },
        {
            header: 'Unit Cost',
            accessor: 'price',
            render: (row) => formatCurrency(row.price || 0),
        },
        {
            header: 'Expiry',
            accessor: 'expiryDate',
            render: (row) => row.expiryDate ? formatDate(row.expiryDate) : '-',
        },
        {
            header: 'Storage',
            accessor: 'storageLocation',
            render: (row) => row.storageLocation || '-',
        },
    ], []);

    const expenseColumns = useMemo(() => [
        {
            header: 'Date',
            accessor: 'date',
            render: (row) => <span className="text-xs text-surface-500">{formatDate(row.date)}</span>,
        },
        {
            header: 'Expense',
            accessor: 'title',
            render: (row) => (
                <div>
                    <p className="font-medium text-surface-800">{row.title}</p>
                    <p className="text-xs text-surface-400 capitalize">{row.category}</p>
                </div>
            ),
        },
        {
            header: 'Amount',
            accessor: 'amount',
            render: (row) => <span className="font-semibold text-red-600">{formatCurrency(row.amount || 0)}</span>,
        },
        {
            header: 'Paid',
            accessor: 'amountPaid',
            render: (row) => <span className="font-semibold text-emerald-600">{formatCurrency(row.amountPaid || 0)}</span>,
        },
        {
            header: 'Payment',
            accessor: 'paymentStatus',
            render: (row) => {
                const due = getExpenseDue(row);
                return (
                    <div className="space-y-1">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${paymentColor(row.paymentStatus || 'paid')}`}>
                            {row.paymentStatus || 'paid'}
                        </span>
                        {row.paymentMethod && <p className="text-xs text-surface-400 capitalize">{row.paymentMethod.replace('_', ' ')}</p>}
                        {due > 0 && <p className="text-xs text-red-600">{formatCurrency(due)} due</p>}
                    </div>
                );
            },
        },
        {
            header: 'Source',
            accessor: 'source',
            render: (row) => sourceLabel(row.source),
        },
    ], []);

    if (loading) return <LoadingSpinner fullPage />;

    if (error || !profile) {
        return (
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-8 text-center">
                <p className="font-semibold text-surface-800">Vendor profile could not be loaded</p>
                <p className="text-sm text-surface-500 mt-1">{error}</p>
                <button onClick={() => navigate(`${prefix}/vendors`)} className="mt-4 px-4 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">
                    Back to Vendors
                </button>
            </div>
        );
    }

    const { vendor, stats = {}, purchases = [], expenses = [], inventoryItems = [] } = profile;
    const products = Array.isArray(vendor.products) ? vendor.products : [];
    const statCards = [
        { label: 'Total Purchased', value: formatCurrency(stats.totalPurchaseAmount || 0), tone: 'text-surface-800' },
        { label: 'Paid', value: formatCurrency(stats.totalPaid || 0), tone: 'text-emerald-600' },
        { label: 'Due', value: formatCurrency(stats.totalDue || 0), tone: stats.totalDue > 0 ? 'text-red-600' : 'text-emerald-600' },
        { label: 'Items Supplied', value: stats.suppliedItemCount || 0, tone: 'text-surface-800' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <button onClick={() => navigate(`${prefix}/vendors`)} className="text-sm text-surface-500 hover:text-primary-600 mb-2">
                        Back to vendors
                    </button>
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-2xl font-bold text-surface-800">{vendor.name}</h1>
                        <StatusBadge status={vendor.status} />
                    </div>
                    <p className="text-surface-500 text-sm capitalize">{vendor.category} supplier</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Link to={`${prefix}/inventory/stock-in?vendor=${vendor._id}`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">
                        Stock In
                    </Link>
                    <Link to={`${prefix}/vendors/edit/${vendor._id}`} className="px-4 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">
                        Edit Vendor
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {statCards.map((card) => (
                    <div key={card.label} className="bg-white rounded-xl border border-surface-200 shadow-sm p-4">
                        <p className="text-xs text-surface-500 font-medium">{card.label}</p>
                        <p className={`text-2xl font-bold mt-1 ${card.tone}`}>{card.value}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-surface-200 shadow-sm p-5 lg:col-span-2">
                    <h2 className="font-semibold text-surface-800 mb-4">Vendor Details</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-surface-500">Contact Person</p>
                            <p className="font-medium text-surface-800">{vendor.contactPerson || '-'}</p>
                        </div>
                        <div>
                            <p className="text-surface-500">Contact Number</p>
                            <p className="font-medium text-surface-800">{vendor.contact || '-'}</p>
                        </div>
                        <div>
                            <p className="text-surface-500">Email</p>
                            <p className="font-medium text-surface-800 break-all">{vendor.email || '-'}</p>
                        </div>
                        <div>
                            <p className="text-surface-500">Payment Terms</p>
                            <p className="font-medium text-surface-800">{vendor.paymentTerms || '-'}</p>
                        </div>
                        <div className="sm:col-span-2">
                            <p className="text-surface-500">Address</p>
                            <p className="font-medium text-surface-800">{vendor.address || '-'}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-surface-200 shadow-sm p-5">
                    <h2 className="font-semibold text-surface-800 mb-4">Supply Notes</h2>
                    <div className="space-y-3">
                        <div>
                            <p className="text-xs text-surface-500 font-medium">Products Supplied</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {products.length > 0 ? products.map((product) => (
                                    <span key={product} className="px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-medium">
                                        {product}
                                    </span>
                                )) : <span className="text-sm text-surface-500">No products listed</span>}
                            </div>
                        </div>
                        <div>
                            <p className="text-xs text-surface-500 font-medium">Last Purchase</p>
                            <p className="font-semibold text-surface-800 mt-1">{stats.lastPurchaseDate ? formatDate(stats.lastPurchaseDate) : '-'}</p>
                        </div>
                        <div>
                            <p className="text-xs text-surface-500 font-medium">Notes</p>
                            <p className="text-sm text-surface-700 mt-1">{vendor.notes || '-'}</p>
                        </div>
                    </div>
                </div>
            </div>

            <DataTable
                columns={expenseColumns}
                data={expenses}
                loading={false}
                searchPlaceholder="Search expenses..."
                emptyIcon="--"
                emptyTitle="No vendor expenses"
                emptyMessage="Vendor expenses and payment records will appear here."
                pageSize={8}
                actions={(row) => (
                    <Link to={`${prefix}/expenses/edit/${row._id}`} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">
                        Edit
                    </Link>
                )}
            />

            <DataTable
                columns={purchaseColumns}
                data={purchases}
                loading={false}
                searchPlaceholder="Search purchases..."
                emptyIcon="--"
                emptyTitle="No purchase history"
                emptyMessage="Purchases from stock-in will appear here."
                pageSize={8}
            />

            <DataTable
                columns={inventoryColumns}
                data={inventoryItems}
                loading={false}
                searchPlaceholder="Search supplied inventory..."
                emptyIcon="--"
                emptyTitle="No linked inventory"
                emptyMessage="Inventory items linked to this vendor will appear here."
                pageSize={8}
                actions={(row) => (
                    <Link to={`${prefix}/inventory/edit/${row._id}`} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">
                        View
                    </Link>
                )}
            />
        </div>
    );
};

export default VendorProfile;
