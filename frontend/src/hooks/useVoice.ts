import { useState, useRef, useCallback } from 'react';

interface UseVoiceReturn {
    isListening: boolean;
    transcript: string;
    error: string;
    startListening: () => void;
    stopListening: () => void;
    clearTranscript: () => void;
    isSupported: boolean;
}

export const useVoice = (onFinalTranscript?: (text: string) => void): UseVoiceReturn => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [error, setError] = useState('');
    const recognitionRef = useRef<any>(null);

    const isSupported =
        typeof window !== 'undefined' &&
        ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

    const startListening = useCallback(() => {
        if (!isSupported) {
            setError('Tumhara browser voice input support nahi karta. Chrome use karo.');
            return;
        }

        setError('');
        setTranscript('');

        const SpeechRecognition =
            (window as any).SpeechRecognition ||
            (window as any).webkitSpeechRecognition;

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;

        // Config
        recognition.lang = 'ur-PK'; // Urdu + Roman Urdu
        recognition.interimResults = true; // Live transcript dikhao
        recognition.maxAlternatives = 1;
        recognition.continuous = false;

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onresult = (event: any) => {
            let interimText = '';
            let finalText = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    finalText += result[0].transcript;
                } else {
                    interimText += result[0].transcript;
                }
            }

            setTranscript(finalText || interimText);

            if (finalText && onFinalTranscript) {
                onFinalTranscript(finalText.trim());
            }
        };

        recognition.onerror = (event: any) => {
            setIsListening(false);
            switch (event.error) {
                case 'no-speech':
                    setError('Koi awaaz nahi aayi — dobara try karo');
                    break;
                case 'not-allowed':
                    setError('Mic ka permission do — browser settings mein jakar allow karo');
                    break;
                case 'network':
                    setError('Network error — internet connection check karo');
                    break;
                default:
                    setError('Voice input mein masla aaya — dobara try karo');
            }
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.start();
    }, [isSupported, onFinalTranscript]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            setIsListening(false);
        }
    }, []);

    const clearTranscript = useCallback(() => {
        setTranscript('');
        setError('');
    }, []);

    return {
        isListening,
        transcript,
        error,
        startListening,
        stopListening,
        clearTranscript,
        isSupported,
    };
};