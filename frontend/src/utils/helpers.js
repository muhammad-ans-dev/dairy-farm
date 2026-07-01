/**
 * Utility Helpers
 * Common formatting and utility functions
 */

// Format currency (PKR)
export const formatCurrency = (amount) => {
    const locale = document.documentElement.lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-PK';
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'PKR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};

// Format date
export const formatDate = (date) => {
    const locale = document.documentElement.lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-US';
    return new Date(date).toLocaleDateString(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

// Format date-time
export const formatDateTime = (date) => {
    const locale = document.documentElement.lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-US';
    return new Date(date).toLocaleString(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

// Truncate text
export const truncateText = (text, maxLength = 30) => {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
};

// Capitalize first letter
export const capitalize = (str) => {
    if (!str) return '';
    return String(str)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

// Get status color class
export const getStatusColor = (status) => {
    const colors = {
        active: 'bg-green-100 text-green-700',
        inactive: 'bg-gray-100 text-gray-600',
        terminated: 'bg-red-100 text-red-700',
        present: 'bg-green-100 text-green-700',
        absent: 'bg-red-100 text-red-700',
        leave: 'bg-yellow-100 text-yellow-700',
        paid: 'bg-green-100 text-green-700',
        partial: 'bg-blue-100 text-blue-700',
        unpaid: 'bg-yellow-100 text-yellow-700',
        open: 'bg-yellow-100 text-yellow-700',
        applied: 'bg-green-100 text-green-700',
        cancelled: 'bg-red-100 text-red-700',
        pending: 'bg-yellow-100 text-yellow-700',
        confirmed: 'bg-blue-100 text-blue-700',
        processing: 'bg-blue-100 text-blue-700',
        shipped: 'bg-indigo-100 text-indigo-700',
        delivered: 'bg-green-100 text-green-700',
        completed: 'bg-green-100 text-green-700',
        failed: 'bg-red-100 text-red-700',
        refunded: 'bg-sky-100 text-sky-700',
        assigned: 'bg-blue-100 text-blue-700',
        picked_up: 'bg-indigo-100 text-indigo-700',
        dispatched: 'bg-indigo-100 text-indigo-700',
        in_transit: 'bg-blue-100 text-blue-700',
        canceled: 'bg-red-100 text-red-700',
        healthy: 'bg-green-100 text-green-700',
        sick: 'bg-red-100 text-red-700',
        recovering: 'bg-yellow-100 text-yellow-700',
        critical: 'bg-red-100 text-red-700',
        in_stock: 'bg-green-100 text-green-700',
        out_of_stock: 'bg-red-100 text-red-700',
        low: 'bg-red-100 text-red-700',
        medium: 'bg-yellow-100 text-yellow-700',
        high: 'bg-green-100 text-green-700',
        sold: 'bg-blue-100 text-blue-700',
        deceased: 'bg-red-100 text-red-700',
    };
    return colors[status?.toLowerCase()] || 'bg-gray-100 text-gray-600';
};

// Calculate percentage change
export const percentChange = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous * 100).toFixed(1);
};

const escapeCsvCell = (value) => {
    const raw = String(value ?? '');
    const safe = /^[=+\-@]/.test(raw.trimStart()) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
};

// Export data to CSV
export const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) return;
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.map(escapeCsvCell).join(','),
        ...data.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
};
