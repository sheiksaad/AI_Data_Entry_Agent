interface Props {
    isListening: boolean;
    transcript: string;
    error: string;
}

const VoiceIndicator = ({ isListening, transcript, error }: Props) => {
    if (!isListening && !transcript && !error) return null;

    return (
        <div className={`mx-3 mb-2 px-3 py-2.5 rounded-xl text-sm transition-all ${error
                ? 'bg-red-50 border border-red-100 text-red-500'
                : isListening
                    ? 'bg-indigo-50 border border-indigo-100'
                    : 'bg-green-50 border border-green-100 text-green-700'
            }`}>
            {error ? (
                <div className="flex items-center gap-2">
                    <span>❌</span>
                    <span>{error}</span>
                </div>
            ) : isListening ? (
                <div className="flex items-center gap-2">
                    {/* Sound wave animation */}
                    <div className="flex items-end gap-0.5 h-4">
                        {[1, 2, 3, 4, 3, 2, 1].map((h, i) => (
                            <div
                                key={i}
                                className="w-0.5 bg-indigo-500 rounded-full animate-pulse"
                                style={{
                                    height: `${h * 4}px`,
                                    animationDelay: `${i * 0.1}s`,
                                    animationDuration: '0.8s',
                                }}
                            />
                        ))}
                    </div>
                    <span className="text-indigo-600 font-medium">
                        {transcript ? (
                            <span>"{transcript}"</span>
                        ) : (
                            'Sun raha hoon... bolo'
                        )}
                    </span>
                </div>
            ) : (
                <div className="flex items-center gap-2">
                    <span>✓</span>
                    <span className="font-medium">Suna: "{transcript}"</span>
                </div>
            )}
        </div>
    );
};

export default VoiceIndicator;