/**
 * LoadingSpinner — Full-page and inline loading indicators
 */
const LoadingSpinner = ({ fullPage = false, size = 'md' }) => {
    const sizeClasses = {
        sm: 'h-5 w-5 border-2',
        md: 'h-8 w-8 border-3',
        lg: 'h-12 w-12 border-4',
    };

    const spinner = (
        <div
            className={`${sizeClasses[size]} rounded-full border-primary-200 border-t-primary-600 animate-spin`}
        />
    );

    if (fullPage) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="flex flex-col items-center gap-3">
                    {spinner}
                    <p className="text-surface-500 text-sm font-medium">Loading...</p>
                </div>
            </div>
        );
    }

    return spinner;
};

export default LoadingSpinner;
