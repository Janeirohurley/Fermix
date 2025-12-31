import { useMemo, useState, type MouseEvent } from "react";
import useSelection from './hooks/useSelection';
import { Search, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, FileText, Copy, Pin, Download, Eye } from "lucide-react";
import { motion } from 'framer-motion';
import type { FormSubmission } from "../../db/db";
import type { DataViewProps } from './types';

// Sub-component: DataTable
function DataTableView({ filteredSubmissions, visibleFieldsArray, currentPage, setCurrentPage, itemsPerPage, searchTerm, setSearchTerm }: DataViewProps) {
    // Sorting supports multi-column sort: [{ column, direction }]
    const [sortColumns, setSortColumns] = useState<Array<{ column: string; direction: 'asc' | 'desc' }>>([]);
    // Column filters
    const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});

    // Local page size control (start from prop)
    const [localPageSize, setLocalPageSize] = useState<number>(itemsPerPage || 10);

    // Row selection for bulk actions (extracted to hook)
    const { selected: selectedRowIds, toggle, setSelected } = useSelection<string>();

    // Row details
    const [detailsRow, setDetailsRow] = useState<FormSubmission | null>(null);

    // Column order and pinned columns
    const [columnOrder, setColumnOrder] = useState<string[]>(() => [...visibleFieldsArray]);
    const [pinnedColumns, setPinnedColumns] = useState<Set<string>>(new Set());

    // (virtualization removed)

    const sortedSubmissions = useMemo(() => {
        if (!sortColumns || sortColumns.length === 0) return filteredSubmissions;
        return [...filteredSubmissions].sort((a, b) => {
            for (const s of sortColumns) {
                const c = s.column;
                let aVal: string | number | null = null;
                let bVal: string | number | null = null;
                if (c === 'date') {
                    aVal = new Date(a.submittedAt).getTime();
                    bVal = new Date(b.submittedAt).getTime();
                } else {
                    aVal = String(a.data?.[c] ?? '').toLowerCase();
                    bVal = String(b.data?.[c] ?? '').toLowerCase();
                }
                if (aVal < bVal) return s.direction === 'asc' ? -1 : 1;
                if (aVal > bVal) return s.direction === 'asc' ? 1 : -1;
            }
            return 0;
        });
    }, [filteredSubmissions, sortColumns]);

    // Apply column filters
    const filteredByColumns = useMemo(() => {
        const keys = Object.keys(columnFilters).filter(k => columnFilters[k]?.length > 0);
        if (keys.length === 0) return sortedSubmissions;
        return sortedSubmissions.filter(row => {
            return keys.every(k => String(row.data?.[k] ?? '').toLowerCase().includes(columnFilters[k].toLowerCase()));
        });
    }, [sortedSubmissions, columnFilters]);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * localPageSize;
        return filteredByColumns.slice(start, start + localPageSize);
    }, [filteredByColumns, currentPage, localPageSize]);

    const handleSort = (column: string, add = false) => {
        setCurrentPage(1);
        setSortColumns(prev => {
            const existing = prev.find(p => p.column === column);
            if (!add) {
                // replace
                if (!existing) return [{ column, direction: 'asc' }];
                return prev.map(p => p.column === column ? { ...p, direction: p.direction === 'asc' ? 'desc' : 'asc' } : p);
            }
            // add to multi-sort
            if (existing) return prev.map(p => p.column === column ? { ...p, direction: p.direction === 'asc' ? 'desc' : 'asc' } : p);
            return [...prev, { column, direction: 'asc' }];
        });
    };

    // Export helpers
    const exportCSV = (rows: FormSubmission[], fileName = 'export.csv') => {
        const cols = columnOrder;
        const header = cols.join(',');
        const lines = rows.map(r => cols.map(c => `"${String(r.data?.[c] ?? '')}"`).join(','));
        const csv = [header, ...lines].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportSelected = () => {
        const rows = filteredByColumns.filter(r => selectedRowIds.has(String(r.id ?? '')));
        exportCSV(rows, 'selected_export.csv');
    };

    // selection helpers (toggle/select-all use the hook API)
    const toggleSelectAllPage = () => {
        const ids = paginated.map(r => String(r.id ?? ''));
        const allSelected = ids.length > 0 && ids.every(id => selectedRowIds.has(id));
        setSelected(prev => {
            const next = new Set(prev);
            if (allSelected) ids.forEach(id => next.delete(id)); else ids.forEach(id => next.add(id));
            return next;
        });
    };

    // Column pin / reorder
    const pinColumn = (col: string) => setPinnedColumns(prev => new Set(prev.has(col) ? [...Array.from(prev).filter(c => c !== col)] : [...Array.from(prev), col]));
    const moveColumn = (col: string, dir: 'left' | 'right') => setColumnOrder(prev => {
        const idx = prev.indexOf(col);
        if (idx === -1) return prev;
        const swap = dir === 'left' ? idx - 1 : idx + 1;
        if (swap < 0 || swap >= prev.length) return prev;
        const copy = [...prev];
        [copy[idx], copy[swap]] = [copy[swap], copy[idx]];
        return copy;
    });

    // virtualization removed — simple paginated rendering is used

    // build displayed columns according to pinned + order
    const displayedColumns = useMemo(() => {
        const pinned = columnOrder.filter(c => pinnedColumns.has(c));
        const rest = columnOrder.filter(c => !pinnedColumns.has(c));
        return [...pinned, ...rest];
    }, [columnOrder, pinnedColumns]);

    // rows to render (paginated)
    const rowsToRender = paginated;

    return (
        <section className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        placeholder="Global search across visible columns..."
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1); // Reset to first page on search
                        }}
                        className="w-full pl-10 pr-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100"
                    />
                </div>

                <div className="flex items-center gap-2">
                    <label className="text-sm text-gray-400 flex items-center gap-2">
                        Page size
                        <select className="bg-gray-700 text-gray-100 rounded px-2 py-1" value={localPageSize}
                            onChange={(e) => { setLocalPageSize(Number(e.target.value)); setCurrentPage(1); }}>
                            <option defaultChecked value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                    </label>

                    <button onClick={() => exportCSV(filteredByColumns, 'export_all.csv')} className="p-2 bg-blue-600 rounded hover:bg-blue-500" title="Export all">
                        <FileText className="w-4 h-4 text-white" />
                    </button>

                    <button onClick={() => exportCSV(rowsToRender, 'export_visible.csv')} className="p-2 bg-gray-700 rounded hover:bg-gray-600" title="Export visible">
                        <Download className="w-4 h-4 text-white" />
                    </button>

                    <button onClick={() => exportSelected()} className="p-2 bg-green-600 rounded hover:bg-green-500" title="Export selected">
                        <Download className="w-4 h-4 text-white" />
                    </button>

                    {/* virtualization removed */}
                </div>
            </div>

            <div className="overflow-x-auto scrollbar-custom">
                <table className="w-full table-auto border-collapse">
                    <thead>
                        <tr className="text-left text-xs font-medium text-gray-300 border-b border-gray-700 sticky top-0 bg-gray-800 z-10">
                            <th className="px-3 py-2">
                                <label className="inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        onChange={() => toggleSelectAllPage()}
                                        checked={paginated.length > 0 && paginated.every(r => selectedRowIds.has(String(r.id ?? '')))}
                                        className="sr-only"
                                    />
                                    <span className="w-4 h-4 inline-flex rounded-md border border-gray-600 bg-gray-800 items-center justify-center">
                                        {/* visual check mark */}
                                        {paginated.length > 0 && paginated.every(r => selectedRowIds.has(String(r.id ?? ''))) && (
                                            <svg className="w-3 h-3 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                                <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        )}
                                    </span>
                                </label>
                            </th>
                            <th className="px-3 py-2">#</th>
                            {displayedColumns.map((f) => (
                                <th key={f} className={`px-3 py-2 ${pinnedColumns.has(f) ? 'bg-indigo-900/20' : ''}`}>
                                    <div className="flex items-center justify-between">
                                        <button
                                            onClick={(e) => handleSort(f, e.shiftKey)}
                                            className="flex items-center gap-1 hover:text-white cursor-pointer"
                                        >
                                            {f}
                                            {sortColumns.find(s => s.column === f) && (
                                                sortColumns.find(s => s.column === f)!.direction === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                                            )}
                                        </button>
                                        <div className="flex items-center gap-1">
                                            <button title="Pin" onClick={() => pinColumn(f)} className="p-1 cursor-pointer">
                                                <Pin className={`w-4 h-4 ${pinnedColumns.has(f) ? 'text-yellow-400' : 'text-gray-400'}`} />
                                            </button>
                                            <button title="Move left" onClick={() => moveColumn(f, 'left')} className="p-1 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
                                            <button title="Move right" onClick={() => moveColumn(f, 'right')} className="p-1 cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                </th>
                            ))}
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Actions</th>
                        </tr>

                        {/* column filters row */}
                        <tr className="text-left text-xs text-gray-400">
                            <th />
                            <th />
                            {displayedColumns.map((f) => (
                                <th key={f} className="px-3 py-2">
                                    <input
                                        placeholder={`Filter ${f}`}
                                        value={columnFilters[f] || ''}
                                        onChange={(e) => setColumnFilters(prev => ({ ...prev, [f]: e.target.value }))}
                                        className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-sm text-gray-100"
                                    />
                                </th>
                            ))}
                            <th />
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {rowsToRender.map((row, i) => (
                            <motion.tr
                                key={String(row.id ?? i)}
                                className="odd:bg-gray-900/30 hover:bg-gray-700 cursor-pointer"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.12 }}
                                layout
                                onClick={(e: MouseEvent<HTMLTableRowElement>) => {
                                    // ignore clicks originating from interactive controls inside the row
                                    const t = e.target as HTMLElement | null;
                                    if (t && typeof t.closest === 'function' && t.closest('button,a,input,svg,label')) return;
                                    // toggle selection with Ctrl (Windows/Linux) or Meta (Mac)
                                    if (e.ctrlKey || e.metaKey) {
                                        try {
                                            toggle(String(row.id ?? ''));
                                            // remove focus so browser doesn't scroll the element into view
                                            try { (e.currentTarget as HTMLElement).blur(); } catch { /* ignore */ }
                                        } catch (err) {
                                            console.error('row ctrl-select failed', err);
                                        }
                                    }
                                }}
                            >
                                <td className="px-3 py-2 text-sm">
                                    {/* Stop propagation so parent row click/links don't trigger when toggling checkbox */}
                                    <label
                                        className="inline-flex items-center cursor-not-allowed"
                                        onClick={(e) => e.stopPropagation()}
                                        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                        onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                    >
                                        <input
                                            id={`name-${row.id}`}
                                            name={`name-${row.id}`}
                                            type="checkbox"
                                            checked={selectedRowIds.has(String(row.id ?? ''))}
                                            disabled={true}
                                            onChange={(e) => {
                                                try {
                                                    toggle(String(row.id ?? ''));
                                                    // remove focus immediately to prevent browser from scrolling the element into view
                                                    try { (e.currentTarget as HTMLInputElement).blur(); } catch { /* ignore */ }
                                                } catch (err) { console.error('toggle select failed', err); }
                                            }}
                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                            onKeyDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                            onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                            aria-label={`Select row ${row.id ?? i}`}
                                            className="sr-only"
                                        />
                                        <span className="w-4 h-4 inline-flex rounded-md border border-gray-600 bg-gray-800 items-center justify-center">
                                            {selectedRowIds.has(String(row.id ?? '')) && (
                                                <svg className="w-3 h-3 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                                    <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            )}
                                        </span>
                                    </label>
                                </td>
                                <td className="px-3 py-2 text-sm">{(currentPage - 1) * localPageSize + i + 1}</td>
                                {displayedColumns.map((f) => (
                                    <td key={f} className={`px-3 py-2 text-sm truncate max-w-xs ${pinnedColumns.has(f) ? 'bg-indigo-900/10' : ''}`} title={String(row.data?.[f] ?? '')}>
                                        <span className="inline-block w-full truncate">{String(row.data?.[f] ?? "-")}</span>
                                    </td>
                                ))}
                                <td className="px-3 py-2 text-sm">{new Date(row.submittedAt).toLocaleString()}</td>
                                <td className="px-3 py-2 text-sm flex gap-2">
                                    <button onClick={() => { try { navigator.clipboard.writeText(JSON.stringify(row.data, null, 2)); } catch (err) { console.error('clipboard write failed', err); alert('Copy failed'); } }} className="p-1 bg-gray-700 rounded" title="Copy">
                                        <Copy className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => { try { exportCSV([row], `row-${row.id ?? i}.csv`); } catch (err) { console.error('export row failed', err); alert('Export failed'); } }} className="p-1 bg-gray-700 rounded" title="Export row">
                                        <Download className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => { try { setDetailsRow(row); } catch (err) { console.error('setDetailsRow failed', err); } }} className="p-1 bg-blue-600 rounded" title="Details">
                                        <Eye className="w-4 h-4 text-white" />
                                    </button>
                                </td>
                            </motion.tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-3 flex items-center justify-between">
                <div className="text-sm text-gray-400">
                    Showing {(currentPage - 1) * localPageSize + 1} -{" "}
                    {Math.min(currentPage * localPageSize, filteredByColumns.length)} of{" "}
                    {filteredByColumns.length}
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 flex items-center gap-1"
                    >
                        <ChevronLeft className="w-4 h-4" />
                        Prev
                    </button>
                    <div className="text-sm text-gray-300">
                        Page {currentPage} / {Math.max(1, Math.ceil(filteredByColumns.length / localPageSize))}
                    </div>
                    <button
                        onClick={() =>
                            setCurrentPage((p) =>
                                Math.min(Math.max(1, Math.ceil(filteredByColumns.length / localPageSize)), p + 1)
                            )
                        }
                        className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 flex items-center gap-1"
                    >
                        Next
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Details modal */}
            {detailsRow && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-gray-800 p-4 rounded max-w-2xl w-full">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-lg font-medium">Submission Details</h3>
                            <button onClick={() => setDetailsRow(null)} className="text-sm px-2 py-1 bg-red-600 rounded">Close</button>
                        </div>
                        <pre className="text-sm bg-gray-900 p-3 rounded max-h-96 overflow-auto">{JSON.stringify(detailsRow, null, 2)}</pre>
                    </div>
                </div>
            )}
        </section>
    );
}

export default DataTableView;