/**
 * EmptyState — Displayed when no data is available
 */
const EmptyState = ({ icon = '📭', title = 'No data found', message = 'There are no records to display.', action }) => {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <span className="text-6xl mb-4">{icon}</span>
            <h3 className="text-lg font-semibold text-surface-700 mb-2">{title}</h3>
            <p className="text-surface-500 text-sm max-w-sm mb-6">{message}</p>
            {action && (
                <button
                    onClick={action.onClick}
                    className="px-5 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium text-sm"
                >
                    {action.label}
                </button>
            )}
        </div>
    );
};

export default EmptyState;
