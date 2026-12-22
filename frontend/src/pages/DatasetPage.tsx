import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../lib/axios';
import { useDatasetStore, type Row } from '../store/datasetStore';
import SpreadsheetTable from '../components/spreadsheet/SpreadsheetTable';
import AgentChat from '../components/agent/AgentChat';


const DatasetPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { current, loading, setCurrent, setLoading, addRow, addRows, updateRow, deleteRow, bulkDeleteRows } =
    useDatasetStore();
  const [saving, setSaving] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [showAgent, setShowAgent] = useState(true);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  useEffect(() => {
    const fetchDataset = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/datasets/${id}`);
        setCurrent(data.dataset);
      } catch {
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchDataset();
  }, [id]);

  const handleCellSave = async (rowId: string, colName: string, value: any) => {
    if (!current) return;
    const row = current.rows.find((r) => r.id === rowId);
    if (!row) return;

    const updatedData = { ...row.data, [colName]: value };
    setSaving(rowId);
    try {
      await api.put(`/datasets/${id}/rows/${rowId}`, { data: updatedData });
      updateRow(rowId, updatedData);
      showToast('✓ Saved');
    } catch {
      showToast('❌ Save nahi hua');
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteRow = async (rowId: string) => {
    if (!confirm('Yeh row delete karna chahte ho?')) return;
    try {
      await api.delete(`/datasets/${id}/rows/${rowId}`);
      deleteRow(rowId);
      showToast('Row delete ho gayi');
    } catch {
      showToast('❌ Delete nahi hua');
    }
  };

  const handleAddEmptyRow = async () => {
    if (!current) return;
    const emptyData: Record<string, any> = {};
    current.columns.forEach((col) => {
      emptyData[col.name] = col.type === 'BOOLEAN' ? false : '';
    });
    try {
      const { data } = await api.post(`/datasets/${id}/rows`, { data: emptyData });
      addRow(data.row);
    } catch (err: any) {
      showToast(err.response?.data?.message || '❌ Row add nahi hui');
    }
  };

  const handleAgentRowsAdded = (rows: Row[]) => {
    rows.forEach((row) => addRow(row));
    showToast(`✓ ${rows.length} row(s) AI ne add ki!`);
  };

  const handleAgentRowUpdated = (row: Row) => {
    updateRow(row.id, row.data);
    showToast('✓ Row AI ne update ki!');
  };

  const handleAgentRowDeleted = (rowId: string) => {
    deleteRow(rowId);
    showToast('🗑️ Row AI ne delete ki');
  };

  const handleAgentUndo = (deletedRowIds: string[]) => {
    bulkDeleteRows(deletedRowIds);
    showToast(`↩ Undo ho gaya!`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">Dataset load ho raha hai...</div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">

      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 flex-shrink-0">
        <div className="px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="text-slate-400 hover:text-slate-600 text-sm transition-colors"
            >
              ← Back
            </button>
            <div className="w-px h-5 bg-slate-200" />
            <div className="flex items-center gap-2">
              <span className="text-xl">📊</span>
              <span className="font-bold text-slate-800">{current.name}</span>
              {current.description && (
                <span className="text-slate-400 text-sm hidden md:block">
                  — {current.description}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {saving && (
              <span className="text-xs text-indigo-500 animate-pulse hidden sm:block">
                Saving...
              </span>
            )}
            <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full">
              {current.rows.length} rows
            </span>

            {/* Agent toggle */}
            <button
              onClick={() => setShowAgent((v) => !v)}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${showAgent
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
            >
              🤖 AI Agent {showAgent ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
      </nav>

      {/* Split Layout */}
      <div className="flex-1 flex overflow-hidden">

        {/* Spreadsheet side */}
        <div className={`flex-1 overflow-auto p-4 sm:p-6 transition-all ${showAgent ? 'lg:pr-3' : ''
          }`}>
          {/* Column tags */}
          <div className="flex flex-wrap gap-2 mb-4">
            {current.columns.map((col) => (
              <span
                key={col.id}
                className="text-xs px-2.5 py-1 bg-white border border-slate-200 rounded-full text-slate-600 font-medium"
              >
                {col.name}
                <span className="text-slate-300 mx-1">·</span>
                <span className="text-slate-400">{col.type}</span>
                {col.required && <span className="text-red-400 ml-0.5">*</span>}
              </span>
            ))}
          </div>

          <SpreadsheetTable
            columns={current.columns}
            rows={current.rows}
            onCellSave={handleCellSave}
            onDeleteRow={handleDeleteRow}
            onAddEmptyRow={handleAddEmptyRow}
          />

          <p className="text-center text-xs text-slate-300 mt-4">
            Cell pe click karo edit karne ke liye · Enter se save · Escape se cancel
          </p>
        </div>

        {/* Agent side panel */}
        {showAgent && (
          <div
            className="w-full lg:w-96 flex-shrink-0 border-l border-slate-200 p-4 flex flex-col"
            style={{ height: 'calc(100vh - 56px)' }}
          >
            <AgentChat
              datasetId={id!}
              onRowsAdded={handleAgentRowsAdded}
              onRowUpdated={handleAgentRowUpdated}
              onRowDeleted={handleAgentRowDeleted}
              onUndo={handleAgentUndo}
            />
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-sm px-5 py-2.5 rounded-full shadow-lg z-50">
          {toast}
        </div>
      )}
    </div>
  );
};

export default DatasetPage;