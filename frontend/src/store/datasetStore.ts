import { create } from 'zustand';

export interface Column {
    id: string;
    name: string;
    type: 'TEXT' | 'NUMBER' | 'EMAIL' | 'DATE' | 'BOOLEAN';
    required: boolean;
    order: number;
}

export interface Row {
    id: string;
    data: Record<string, any>;
    createdAt: string;
}

export interface Dataset {
    id: string;
    name: string;
    description?: string;
    columns: Column[];
    rows: Row[];
    _count: { rows: number };
}

interface DatasetState {
    current: Dataset | null;
    loading: boolean;
    setCurrent: (dataset: Dataset) => void;
    setLoading: (v: boolean) => void;
    addRow: (row: Row) => void;
    addRows: (rows: Row[]) => void;
    updateRow: (rowId: string, data: Record<string, any>) => void;
    deleteRow: (rowId: string) => void;
    bulkDeleteRows: (rowIds: string[]) => void;
}

export const useDatasetStore = create<DatasetState>((set) => ({
    current: null,
    loading: false,

    setCurrent: (dataset) => set({ current: dataset }),
    setLoading: (v) => set({ loading: v }),

    addRow: (row) =>
        set((state) => ({
            current: state.current
                ? { ...state.current, rows: [row, ...state.current.rows] }
                : null,
        })),

    addRows: (rows) =>
        set((state) => ({
            current: state.current
                ? { ...state.current, rows: [...rows, ...state.current.rows] }
                : null,
        })),

    updateRow: (rowId, data) =>
        set((state) => ({
            current: state.current
                ? {
                    ...state.current,
                    rows: state.current.rows.map((r) =>
                        r.id === rowId ? { ...r, data } : r
                    ),
                }
                : null,
        })),

    deleteRow: (rowId) =>
        set((state) => ({
            current: state.current
                ? { ...state.current, rows: state.current.rows.filter((r) => r.id !== rowId) }
                : null,
        })),

    bulkDeleteRows: (rowIds) =>
        set((state) => ({
            current: state.current
                ? {
                    ...state.current,
                    rows: state.current.rows.filter((r) => !rowIds.includes(r.id)),
                }
                : null,
        })),
}));