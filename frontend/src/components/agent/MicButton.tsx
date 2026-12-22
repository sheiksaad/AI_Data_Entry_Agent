interface Props {
    isListening: boolean;
    isSupported: boolean;
    onStart: () => void;
    onStop: () => void;
    disabled?: boolean;
}

const MicButton = ({ isListening, isSupported, onStart, onStop, disabled }: Props) => {
    if (!isSupported) {
        return (
            <button
                disabled
                title="Voice input support nahi hai — Chrome use karo"
                className="p-2.5 rounded-xl bg-slate-100 text-slate-300 cursor-not-allowed"
            >
                <MicOffIcon />
            </button>
        );
    }

    return (
        <button
            onClick={isListening ? onStop : onStart}
            disabled={disabled}
            title={isListening ? 'Stop karo' : 'Voice se command do'}
            className={`relative p-2.5 rounded-xl transition-all disabled:opacity-50 ${isListening
                    ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-200'
                    : 'bg-slate-100 hover:bg-indigo-100 hover:text-indigo-600 text-slate-500'
                }`}
        >
            {/* Pulse ring when listening */}
            {isListening && (
                <>
                    <span className="absolute inset-0 rounded-xl bg-red-400 animate-ping opacity-30" />
                    <span className="absolute inset-0 rounded-xl bg-red-400 animate-pulse opacity-20" />
                </>
            )}
            <span className="relative">
                {isListening ? <MicActiveIcon /> : <MicIcon />}
            </span>
        </button>
    );
};

const MicIcon = () => (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
    </svg>
);

const MicActiveIcon = () => (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
        <path d="M19 10v2a7 7 0 01-14 0v-2H3v2a9 9 0 008 8.94V23H8v2h8v-2h-3v-2.06A9 9 0 0021 12v-2h-2z" />
    </svg>
);

const MicOffIcon = () => (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <line x1="1" y1="1" x2="23" y2="23" strokeLinecap="round" />
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M9 9v3a3 3 0 005.12 2.12M15 9.34V4a3 3 0 00-5.94-.6" />
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M17 16.95A7 7 0 015 12v-2m14 0v2a7 7 0 01-.11 1.23M12 19v4M8 23h8" />
    </svg>
);

export default MicButton;