import { useState } from 'react';
import type { Column, Row } from '../../store/datasetStore';
import EditableCell from './EditableCell';

interface Props {
    columns: Column[];
    rows: Row[];
    onCellSave: (rowId: string, colName: string, value: any) => void;
    onDeleteRow: (rowId: string) => void;
    onAddEmptyRow: () => void;
}

const typeColors: Record<string, string> = {
    TEXT: 'bg-blue-50 text-blue-500',
    NUMBER: 'bg-green-50 text-green-600',
    EMAIL: 'bg-purple-50 text-purple-600',
    DATE: 'bg-amber-50 text-amber-600',
    BOOLEAN: 'bg-pink-50 text-pink-600',
};

const SpreadsheetTable = ({
    columns,
    rows,
    onCellSave,
    onDeleteRow,
    onAddEmptyRow,
}: Props) => {
    const [hoveredRow, setHoveredRow] = useState<string | null>(null);

    return (
        <div className="w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-sm border-collapse" style={{ minWidth: columns.length * 160 + 120 }}>

                {/* Header */}
                <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                        {/* Row number col */}
                        <th className="w-10 text-center text-xs text-slate-400 font-medium py-3 px-2 border-r border-slate-100">
                            #
                        </th>

                        {columns.map((col) => (
                            <th
                                key={col.id}
                                className="text-left py-3 px-3 border-r border-slate-100 font-medium text-slate-700 whitespace-nowrap"
                                style={{ minWidth: 160 }}
                            >
                                <div className="flex items-center gap-2">
                                    <span>{col.name}</span>
                                    {col.required && (
                                        <span className="text-red-400 text-xs">*</span>
                                    )}
                                    <span className={`text-xs px-1.5 py-0.5 rounded font-normal ${typeColors[col.type]}`}>
                                        {col.type}
                                    </span>
                                </div>
                            </th>
                        ))}

                        {/* Actions col */}
                        <th className="w-12 py-3 px-2" />
                    </tr>
                </thead>

                {/* Body */}
                <tbody>
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={columns.length + 2}
                                className="text-center py-16 text-slate-400"
                            >
                                <div className="text-4xl mb-2">📭</div>
                                <p className="text-sm">Koi data nahi hai — neeche "+" se row add karo ya AI agent se kaho</p>
                            </td>
                        </tr>
                    ) : (
                        rows.map((row, idx) => (
                            <tr
                                key={row.id}
                                onMouseEnter={() => setHoveredRow(row.id)}
                                onMouseLeave={() => setHoveredRow(null)}
                                className={`border-b border-slate-100 transition-colors ${hoveredRow === row.id ? 'bg-slate-50' : 'bg-white'
                                    }`}
                            >
                                {/* Row number */}
                                <td className="text-center text-xs text-slate-300 py-1 px-2 border-r border-slate-100 font-mono">
                                    {idx + 1}
                                </td>

                                {columns.map((col) => (
                                    <td
                                        key={col.id}
                                        className="border-r border-slate-100 py-0.5 px-1"
                                        style={{ minWidth: 160 }}
                                    >
                                        <EditableCell
                                            value={row.data[col.name]}
                                            type={col.type}
                                            required={col.required}
                                            onSave={(val) => onCellSave(row.id, col.name, val)}
                                        />
                                    </td>
                                ))}

                                {/* Delete button */}
                                <td className="py-1 px-2">
                                    <button
                                        onClick={() => onDeleteRow(row.id)}
                                        className={`text-slate-300 hover:text-red-400 transition-all text-base ${hoveredRow === row.id ? 'opacity-100' : 'opacity-0'
                                            }`}
                                        title="Row delete karo"
                                    >
                                        🗑️
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}

                    {/* Add Row Button row */}
                    <tr>
                        <td colSpan={columns.length + 2} className="py-1 px-2">
                            <button
                                onClick={onAddEmptyRow}
                                className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors w-full"
                            >
                                <span className="text-lg leading-none">+</span>
                                <span>Row add karo</span>
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
};

export default SpreadsheetTable;