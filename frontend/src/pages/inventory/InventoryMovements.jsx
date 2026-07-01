/**
 * InventoryMovements - Stock movement audit history
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable from '../../components/ui/DataTable';
import inventoryService from '../../services/inventoryService';
import { formatCurrency, formatDateTime } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const movementLabels = {
    opening_stock: 'Opening Stock',
    purchase: 'Purchase',
    usage: 'Used',
    waste: 'Waste / Damage',
    return_to_vendor: 'Returned',
    adjustment_in: 'Correction In',
    adjustment_out: 'Correction Out',
};

const positiveTypes = ['opening_stock', 'purchase', 'adjustment_in'];

const movementColor = (type) =>
    positiveTypes.includes(type)
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : type === 'waste'
            ? 'bg-orange-50 text-orange-700 border-orange-200'
            : 'bg-red-50 text-red-700 border-red-200';

const paymentColor = (status) => {
    if (status === 'paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'partial') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-red-50 text-red-700 border-red-200';
};

const InventoryMovements = () => {
    const [movements, setMovements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const prefix = useRoutePrefix();

    useEffect(() => {
        const fetch = async () => {
            try {
                setMovements(await inventoryService.getMovements());
            } catch (err) {
                setError(err.response?.data?.message || err.message);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    const columns = [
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
            header: 'Type',
            accessor: 'type',
            render: (row) => (
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${movementColor(row.type)}`}>
                    {movementLabels[row.type] || row.type}
                </span>
            ),
        },
        {
            header: 'Quantity',
            accessor: 'quantity',
            render: (row) => {
                const sign = positiveTypes.includes(row.type) ? '+' : '-';
                return <span className="font-semibold">{sign}{row.quantity} {row.unit}</span>;
            },
        },
        {
            header: 'Stock After',
            accessor: 'newQuantity',
            render: (row) => <span>{row.newQuantity} {row.unit}</span>,
        },
        {
            header: 'Vendor',
            accessor: 'vendorName',
            render: (row) => row.vendor?.name || row.vendorName || '-',
        },
        {
            header: 'Cost',
            accessor: 'totalCost',
            render: (row) => row.totalCost ? formatCurrency(row.totalCost) : '-',
        },
        {
            header: 'Payment',
            accessor: 'paymentStatus',
            render: (row) => row.paymentStatus ? (
                <div className="space-y-1">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${paymentColor(row.paymentStatus)}`}>
                        {row.paymentStatus}
                    </span>
                    {row.paymentMethod && <p className="text-xs text-surface-400 capitalize">{row.paymentMethod.replace('_', ' ')}</p>}
                    {row.balanceDue > 0 && <p className="text-xs text-red-600">{formatCurrency(row.balanceDue)} due</p>}
                </div>
            ) : '-',
        },
        {
            header: 'Reason',
            accessor: 'reason',
            render: (row) => row.reason || row.notes || '-',
        },
    ];

    return (
        <div className="space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Inventory History</h1>
                    <p className="text-surface-500 text-sm">Audit trail of stock purchases, usage, waste, returns, and corrections</p>
                </div>
                <div className="flex items-center gap-2">
                    <Link to={`${prefix}/inventory/stock-in`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">Stock In</Link>
                    <Link to={`${prefix}/inventory/stock-out`} className="px-4 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Stock Out</Link>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={movements}
                loading={loading}
                error={error}
                searchPlaceholder="Search movement history..."
                emptyIcon="📋"
                emptyTitle="No stock history"
                emptyMessage="Stock movements will appear after purchases or usage are recorded."
                pageSize={10}
            />
        </div>
    );
};

export default InventoryMovements;
