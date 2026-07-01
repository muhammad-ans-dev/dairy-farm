/**
 * DataTable — Reusable sortable table with search, pagination, loading/empty/error states
 */
import { useState, useMemo } from 'react';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';

const DataTable = ({
    columns,
    data = [],
    loading = false,
    error = null,
    searchable = true,
    searchPlaceholder = 'Search...',
    pageSize = 8,
    onRowClick,
    actions, // optional render function for row actions
    emptyIcon = '📭',
    emptyTitle = 'No records found',
    emptyMessage = 'Start by adding a new record.',
}) => {
    const [search, setSearch] = useState('');
    const [sortKey, setSortKey] = useState(null);
    const [sortDir, setSortDir] = useState('asc');
    const [page, setPage] = useState(0);

    // Filter data by search
    const filtered = useMemo(() => {
        if (!search.trim()) return data;
        const q = search.toLowerCase();
        return data.filter((row) =>
            columns.some((col) => {
                const val = col.accessor ? row[col.accessor] : '';
                return String(val).toLowerCase().includes(q);
            })
        );
    }, [data, search, columns]);

    // Sort data
    const sorted = useMemo(() => {
        if (!sortKey) return filtered;
        return [...filtered].sort((a, b) => {
            const aVal = a[sortKey] ?? '';
            const bVal = b[sortKey] ?? '';
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
            }
            return sortDir === 'asc'
                ? String(aVal).localeCompare(String(bVal))
                : String(bVal).localeCompare(String(aVal));
        });
    }, [filtered, sortKey, sortDir]);

    // Paginate
    const totalPages = Math.ceil(sorted.length / pageSize);
    const pageData = sorted.slice(page * pageSize, (page + 1) * pageSize);

    const handleSort = (accessor) => {
        if (sortKey === accessor) {
            setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortKey(accessor);
            setSortDir('asc');
        }
    };

    if (loading) {
        return (
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-8">
                <LoadingSpinner fullPage />
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-8">
                <div className="text-center text-red-500">
                    <span className="text-4xl mb-2 block">⚠️</span>
                    <p className="font-medium">Error loading data</p>
                    <p className="text-sm text-surface-500">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            {/* Search Bar */}
            {searchable && (
                <div className="p-4 border-b border-surface-100">
                    <div className="relative max-w-xs">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400">🔍</span>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                            placeholder={searchPlaceholder}
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-surface-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                        />
                    </div>
                </div>
            )}

            {/* Table */}
            {pageData.length === 0 ? (
                <EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} />
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-surface-50 border-b border-surface-200">
                                {columns.map((col) => (
                                    <th
                                        key={col.accessor || col.header}
                                        className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase tracking-wider cursor-pointer hover:text-surface-700 select-none"
                                        onClick={() => col.accessor && handleSort(col.accessor)}
                                    >
                                        <span className="flex items-center gap-1">
                                            {col.header}
                                            {sortKey === col.accessor && (
                                                <span className="text-primary-600">{sortDir === 'asc' ? '↑' : '↓'}</span>
                                            )}
                                        </span>
                                    </th>
                                ))}
                                {actions && <th className="px-4 py-3 text-right text-xs font-semibold text-surface-500 uppercase">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {pageData.map((row, idx) => (
                                <tr
                                    key={row._id || idx}
                                    className={`hover:bg-surface-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                                    onClick={() => onRowClick?.(row)}
                                >
                                    {columns.map((col) => (
                                        <td key={col.accessor || col.header} className="px-4 py-3 text-surface-700">
                                            {col.render ? col.render(row) : row[col.accessor]}
                                        </td>
                                    ))}
                                    {actions && (
                                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                            {actions(row)}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-surface-100">
                    <p className="text-xs text-surface-500">
                        Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, sorted.length)} of {sorted.length}
                    </p>
                    <div className="flex gap-1">
                        <button
                            disabled={page === 0}
                            onClick={() => setPage((p) => p - 1)}
                            className="px-3 py-1 text-xs rounded-md border border-surface-300 hover:bg-surface-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Prev
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => (
                            <button
                                key={i}
                                onClick={() => setPage(i)}
                                className={`px-3 py-1 text-xs rounded-md border ${page === i
                                        ? 'bg-primary-600 text-white border-primary-600'
                                        : 'border-surface-300 hover:bg-surface-50'
                                    }`}
                            >
                                {i + 1}
                            </button>
                        ))}
                        <button
                            disabled={page === totalPages - 1}
                            onClick={() => setPage((p) => p + 1)}
                            className="px-3 py-1 text-xs rounded-md border border-surface-300 hover:bg-surface-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DataTable;
