/**
 * ChartCard — Wrapper for Recharts with title, loading state, and consistent styling
 */
import LoadingSpinner from './LoadingSpinner';

const ChartCard = ({ title, subtitle, children, loading = false, className = '' }) => {
    return (
        <div className={`bg-white rounded-xl shadow-sm border border-surface-200 p-5 ${className}`}>
            <div className="mb-4">
                <h3 className="text-base font-semibold text-surface-800">{title}</h3>
                {subtitle && <p className="text-xs text-surface-500 mt-0.5">{subtitle}</p>}
            </div>
            {loading ? (
                <div className="flex items-center justify-center h-48">
                    <LoadingSpinner size="md" />
                </div>
            ) : (
                <div className="w-full">{children}</div>
            )}
        </div>
    );
};

export default ChartCard;
