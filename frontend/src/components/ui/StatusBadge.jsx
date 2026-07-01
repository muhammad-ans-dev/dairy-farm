/**
 * StatusBadge — Colored badge for displaying status values
 */
import { getStatusColor, capitalize } from '../../utils/helpers';
import { translateStatusLabel } from '../../i18n/statusTranslations';

const StatusBadge = ({ status }) => {
    const colorClass = getStatusColor(status);
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${colorClass}`}>
            {translateStatusLabel(
                capitalize(status),
                document.documentElement.lang === 'ur' ? 'ur' : 'en'
            )}
        </span>
    );
};

export default StatusBadge;
