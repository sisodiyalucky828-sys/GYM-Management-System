import { useEffect, useState } from 'react';
import { FileSpreadsheet, FileText, BarChart3 } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

const REPORT_TYPES = [
  { id: 'daily-attendance', label: 'Daily Attendance Report', desc: 'All check-ins & check-outs for today or chosen date' },
  { id: 'monthly-attendance', label: 'Monthly Attendance Report', desc: 'Member visit counts & total gym minutes for selected month' },
  { id: 'membership', label: 'Membership Report', desc: 'Complete breakdown of active & upcoming memberships' },
  { id: 'expired-membership', label: 'Expired Membership Report', desc: 'Members needing immediate renewal follow-up' },
  { id: 'revenue', label: 'Revenue Report', desc: 'Monthly & method-wise collected revenue breakdown' },
  { id: 'payment', label: 'Payment Report', desc: 'Full payment transaction history & verification statuses' },
  { id: 'new-member', label: 'New Member Report', desc: 'Recently joined members for the selected month' },
];

export default function ReportsPage() {
  const { showToast } = useToast();
  const [activeType, setActiveType] = useState('daily-attendance');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reportData, setReportData] = useState({ columns: [], rows: [] });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await api.reports.preview(activeType, { month, date });
      setReportData(res || { columns: [], rows: [] });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [activeType, month, date]);

  const handleExport = async (format) => {
    setExporting(format);
    try {
      if (format === 'pdf') {
        await api.reports.exportPdf(activeType, { month, date });
      } else {
        await api.reports.exportExcel(activeType, { month, date });
      }
      showToast(`Exported ${activeType} as ${format.toUpperCase()}!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setExporting('');
    }
  };

  const currentMeta = REPORT_TYPES.find((r) => r.id === activeType);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Reports &amp; Exports</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Generate operational reports from MySQL and download directly as PDF or Excel (.xlsx).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-900"
          />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-900"
          />
          <button
            type="button"
            disabled={!!exporting}
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
          >
            <FileText className="h-4 w-4" /> {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
          </button>
          <button
            type="button"
            disabled={!!exporting}
            onClick={() => handleExport('excel')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 px-3.5 py-2 text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" /> {exporting === 'excel' ? 'Exporting...' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* Report Selector Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {REPORT_TYPES.map((rep) => (
          <button
            key={rep.id}
            type="button"
            onClick={() => setActiveType(rep.id)}
            className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
              activeType === rep.id
                ? 'border-orange-500 bg-orange-500/10'
                : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 hover:border-zinc-400'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <BarChart3 className={`h-4 w-4 ${activeType === rep.id ? 'text-orange-500' : 'text-zinc-400'}`} />
            </div>
            <p className="font-bold text-sm">{rep.label}</p>
            <p className="text-xs text-zinc-500 mt-1">{rep.desc}</p>
          </button>
        ))}
      </div>

      {/* Preview Table */}
      <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">{currentMeta?.label}</h2>
            <p className="text-xs text-zinc-500">{reportData.rows?.length || 0} row(s) returned</p>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Generating report preview..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
                <tr>
                  {(reportData.columns || []).map((col) => (
                    <th key={col} className="px-5 py-3.5">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {(reportData.rows || []).length === 0 ? (
                  <tr>
                    <td colSpan={Math.max(1, reportData.columns?.length || 1)} className="px-5 py-10 text-center text-zinc-500">
                      No data found for the selected report parameters.
                    </td>
                  </tr>
                ) : (
                  reportData.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-5 py-3">{cell}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
