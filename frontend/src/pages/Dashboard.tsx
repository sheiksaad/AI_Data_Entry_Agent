import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axios';
import { useAuthStore } from '../store/authStore';

interface Column {
    id: string;
    name: string;
    type: string;
    required: boolean;
    order: number;
}

interface Dataset {
    id: string;
    name: string;
    description?: string;
    createdAt: string;
    columns: Column[];
    _count: { rows: number };
}

const COLUMN_TYPES = ['TEXT', 'NUMBER', 'EMAIL', 'DATE', 'BOOLEAN'];

const typeColors: Record<string, string> = {
    TEXT: 'bg-blue-50 text-blue-600',
    NUMBER: 'bg-green-50 text-green-600',
    EMAIL: 'bg-purple-50 text-purple-600',
    DATE: 'bg-amber-50 text-amber-600',
    BOOLEAN: 'bg-pink-50 text-pink-600',
};

const Dashboard = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();

    const [datasets, setDatasets] = useState<Dataset[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState('');

    const [newDataset, setNewDataset] = useState({
        name: '',
        description: '',
        columns: [{ name: '', type: 'TEXT', required: false, order: 1 }],
    });

    const fetchDatasets = async () => {
        try {
            const { data } = await api.get('/datasets');
            setDatasets(data.datasets);
        } catch {
            console.error('Datasets load nahi hue');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchDatasets(); }, []);

    const addColumnField = () => {
        setNewDataset((prev) => ({
            ...prev,
            columns: [...prev.columns, {
                name: '', type: 'TEXT', required: false,
                order: prev.columns.length + 1,
            }],
        }));
    };

    const removeColumnField = (index: number) => {
        setNewDataset((prev) => ({
            ...prev,
            columns: prev.columns.filter((_, i) => i !== index),
        }));
    };

    const updateColumn = (index: number, field: string, value: any) => {
        setNewDataset((prev) => ({
            ...prev,
            columns: prev.columns.map((col, i) =>
                i === index ? { ...col, [field]: value } : col
            ),
        }));
    };

    const handleCreate = async () => {
        setError('');
        if (!newDataset.name.trim()) { setError('Dataset ka naam required hai'); return; }
        if (newDataset.columns.some((c) => !c.name.trim())) { setError('Saare columns ke naam fill karo'); return; }

        setCreating(true);
        try {
            await api.post('/datasets', newDataset);
            await fetchDatasets();
            setShowModal(false);
            setNewDataset({ name: '', description: '', columns: [{ name: '', type: 'TEXT', required: false, order: 1 }] });
        } catch (err: any) {
            setError(err.response?.data?.message || 'Dataset nahi bana');
        } finally {
            setCreating(false);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`"${name}" delete karna chahte ho?`)) return;
        try {
            await api.delete(`/datasets/${id}`);
            setDatasets((prev) => prev.filter((d) => d.id !== id));
        } catch { alert('Delete nahi hua'); }
    };

    return (
        <div className="min-h-screen bg-slate-50">

            {/* Navbar */}
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
                <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-2xl">🤖</span>
                        <span className="font-bold text-slate-800">AI Data Entry Agent</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-slate-500 hidden sm:block">👋 {user?.name}</span>
                        <button
                            onClick={() => { logout(); navigate('/login'); }}
                            className="text-sm px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-slate-600"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </nav>

            {/* Main */}
            <main className="max-w-6xl mx-auto px-4 py-8">

                {/* Header */}
                <div className="flex items-start justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Tumhare Datasets</h1>
                        <p className="text-slate-500 text-sm mt-1">
                            {datasets.length} dataset{datasets.length !== 1 ? 's' : ''} available hain
                        </p>
                    </div>
                    <button
                        onClick={() => setShowModal(true)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                    >
                        <span>+</span> Naya Dataset
                    </button>
                </div>

                {/* Dataset Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
                                <div className="h-4 bg-slate-100 rounded w-2/3 mb-3" />
                                <div className="h-3 bg-slate-100 rounded w-full mb-2" />
                                <div className="h-3 bg-slate-100 rounded w-1/2" />
                            </div>
                        ))}
                    </div>
                ) : datasets.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="text-6xl mb-4">📋</div>
                        <p className="font-semibold text-slate-700 mb-1">Koi dataset nahi hai abhi</p>
                        <p className="text-slate-400 text-sm">
                            "Naya Dataset" se apna pehla spreadsheet banao
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {datasets.map((ds) => (
                            <div
                                key={ds.id}
                                className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md hover:border-indigo-200 transition-all group"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <span className="text-3xl">📊</span>
                                    <button
                                        onClick={() => handleDelete(ds.id, ds.name)}
                                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-all text-sm p-1"
                                    >
                                        🗑️
                                    </button>
                                </div>

                                <h3 className="font-bold text-slate-800 mb-1">{ds.name}</h3>

                                {ds.description && (
                                    <p className="text-slate-400 text-xs mb-3 line-clamp-2">{ds.description}</p>
                                )}

                                <div className="flex flex-wrap gap-1.5 mb-4">
                                    <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-medium">
                                        {ds.columns.length} columns
                                    </span>
                                    <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
                                        {ds._count.rows} rows
                                    </span>
                                </div>

                                <button
                                    onClick={() => navigate(`/dataset/${ds.id}`)}
                                    className="w-full py-2 text-sm font-semibold text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors"
                                >
                                    Kholo →
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Create Dataset Modal */}
            {showModal && (
                <div
                    className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
                    onClick={() => setShowModal(false)}
                >
                    <div
                        className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-auto shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                            <h2 className="text-lg font-bold text-slate-800">Naya Dataset Banao</h2>
                            <button
                                onClick={() => setShowModal(false)}
                                className="text-slate-400 hover:text-slate-600 text-xl leading-none"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="px-6 py-5 space-y-4">
                            {error && (
                                <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg">
                                    {error}
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Dataset ka Naam <span className="text-red-400">*</span>
                                </label>
                                <input
                                    placeholder="jaise: Employee Records"
                                    value={newDataset.name}
                                    onChange={(e) => setNewDataset({ ...newDataset, name: e.target.value })}
                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Description <span className="text-slate-400">(optional)</span>
                                </label>
                                <input
                                    placeholder="Yeh dataset kis liye hai"
                                    value={newDataset.description}
                                    onChange={(e) => setNewDataset({ ...newDataset, description: e.target.value })}
                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Columns <span className="text-red-400">*</span>
                                </label>
                                <div className="space-y-2">
                                    {newDataset.columns.map((col, index) => (
                                        <div key={index} className="flex gap-2 items-center">
                                            <input
                                                placeholder="Column naam"
                                                value={col.name}
                                                onChange={(e) => updateColumn(index, 'name', e.target.value)}
                                                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            />
                                            <select
                                                value={col.type}
                                                onChange={(e) => updateColumn(index, 'type', e.target.value)}
                                                className="px-2 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            >
                                                {COLUMN_TYPES.map((t) => (
                                                    <option key={t} value={t}>{t}</option>
                                                ))}
                                            </select>
                                            <label className="flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={col.required}
                                                    onChange={(e) => updateColumn(index, 'required', e.target.checked)}
                                                    className="accent-indigo-600"
                                                />
                                                Req.
                                            </label>
                                            {newDataset.columns.length > 1 && (
                                                <button
                                                    onClick={() => removeColumnField(index)}
                                                    className="text-slate-300 hover:text-red-400 transition-colors text-sm px-1"
                                                >
                                                    ✕
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <button
                                    onClick={addColumnField}
                                    className="mt-2 text-sm text-indigo-600 hover:text-indigo-700 border border-dashed border-indigo-200 hover:border-indigo-400 px-3 py-1.5 rounded-lg transition-colors"
                                >
                                    + Column add karo
                                </button>
                            </div>

                            {/* Column type legend */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {COLUMN_TYPES.map((t) => (
                                    <span key={t} className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[t]}`}>
                                        {t}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
                            <button
                                onClick={() => setShowModal(false)}
                                className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-slate-600"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreate}
                                disabled={creating}
                                className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold rounded-lg transition-colors"
                            >
                                {creating ? 'Ban raha hai...' : 'Dataset Banao'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;