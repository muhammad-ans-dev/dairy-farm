import { toast } from 'react-toastify';
import { exportRowsToCSV, printReport } from '../../utils/reportExports';

const ReportExportActions = ({
  reportTitle,
  reportSubtitle,
  summary = [],
  sections = [],
  csvFilename,
  csvColumns,
  csvRows,
}) => {
  const hasRows = (csvRows?.length || 0) > 0;

  const handleCSV = () => {
    if (!hasRows) {
      toast.info('No report rows available to export');
      return;
    }
    exportRowsToCSV({
      filename: csvFilename || reportTitle,
      columns: csvColumns,
      rows: csvRows,
    });
  };

  const handlePDF = () => {
    const ok = printReport({
      title: reportTitle,
      subtitle: reportSubtitle,
      summary,
      sections,
    });
    if (!ok) toast.error('Please allow popups to create the PDF view');
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handlePDF}
        className="px-3 py-2 border border-surface-300 text-surface-600 rounded-xl text-xs font-semibold hover:bg-surface-50 transition-colors"
      >
        PDF
      </button>
      <button
        type="button"
        onClick={handleCSV}
        disabled={!hasRows}
        className="px-3 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 disabled:opacity-50 transition-colors"
      >
        CSV
      </button>
    </div>
  );
};

export default ReportExportActions;
