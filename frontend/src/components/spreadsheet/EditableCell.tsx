import { useState, useRef, useEffect } from 'react';

interface Props {
    value: any;
    type: string;
    required: boolean;
    onSave: (value: any) => void;
}

const EditableCell = ({ value, type, required, onSave }: Props) => {
    const [editing, setEditing] = useState(false);
    const [val, setVal] = useState(value ?? '');
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (editing) inputRef.current?.focus();
    }, [editing]);

    const handleSave = () => {
        setEditing(false);
        if (val !== value) onSave(val === '' ? null : val);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSave();
        if (e.key === 'Escape') { setVal(value ?? ''); setEditing(false); }
    };

    const inputType =
        type === 'NUMBER' ? 'number' :
            type === 'EMAIL' ? 'email' :
                type === 'DATE' ? 'date' : 'text';

    if (type === 'BOOLEAN') {
        return (
            <div className="flex items-center justify-center h-full">
                <input
                    type="checkbox"
                    checked={!!val}
                    onChange={(e) => { setVal(e.target.checked); onSave(e.target.checked); }}
                    className="w-4 h-4 accent-indigo-600 cursor-pointer"
                />
            </div>
        );
    }

    if (editing) {
        return (
            <input
                ref={inputRef}
                type={inputType}
                value={val}
                onChange={(e) => setVal(e.target.value)}
                onBlur={handleSave}
                onKeyDown={handleKeyDown}
                required={required}
                className="w-full h-full px-2 py-1 text-sm border-2 border-indigo-400 rounded focus:outline-none bg-white"
            />
        );
    }

    return (
        <div
            onClick={() => setEditing(true)}
            className="w-full h-full px-2 py-1 text-sm cursor-pointer hover:bg-indigo-50 rounded transition-colors min-h-[32px] flex items-center group"
        >
            {val !== '' && val !== null && val !== undefined ? (
                <span className="truncate">{String(val)}</span>
            ) : (
                <span className="text-slate-300 group-hover:text-slate-400 text-xs italic">
                    click karo...
                </span>
            )}
        </div>
    );
};

export default EditableCell;