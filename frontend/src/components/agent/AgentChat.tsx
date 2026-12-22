import { useState, useRef, useEffect, useCallback } from 'react';
import api from '../../lib/axios';
import type { Row } from '../../store/datasetStore';
import { useVoice } from '../../hooks/useVoice';
import MicButton from './MicButton';
import VoiceIndicator from './VoiceIndicator';

interface Message {
    id: string;
    role: 'user' | 'agent';
    text: string;
    action?: string;
    rowsAdded?: number;
    timestamp: Date;
    error?: boolean;
    isVoice?: boolean;
}

// Conversation history item for Claude context
interface HistoryItem {
    role: 'user' | 'assistant';
    content: string;
}

interface Props {
    datasetId: string;
    onRowsAdded: (rows: Row[]) => void;
    onRowUpdated: (row: Row) => void;
    onRowDeleted: (rowId: string) => void;
    onUndo: (deletedRowIds: string[]) => void;
}

const SUGGESTIONS = [
    '3 rows add karo',
    'Undo karo',
    'Last row delete karo',
    'Pehli row edit karo',
];

const ACTION_ICONS: Record<string, string> = {
    add: '➕',
    edit: '✏️',
    delete: '🗑️',
    undo: '↩️',
};

const AgentChat = ({ datasetId, onRowsAdded, onRowUpdated, onRowDeleted, onUndo }: Props) => {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '0',
            role: 'agent',
            text: 'Assalamualaikum! Main AI Data Entry Agent hoon. Mujhe kaho:\n• "Ahmed add karo age 28"\n• "Pehli row edit karo"\n• "Last row delete karo"\n• "Undo karo"\n\nYa 🎤 mic se bolo!',
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [conversationHistory, setConversationHistory] = useState<HistoryItem[]>([]);
    const bottomRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendCommand = useCallback(
        async (command: string, isVoice = false) => {
            if (!command.trim() || loading) return;

            const userMsg: Message = {
                id: Date.now().toString(),
                role: 'user',
                text: command.trim(),
                timestamp: new Date(),
                isVoice,
            };

            setMessages((prev) => [...prev, userMsg]);
            setInput('');
            clearTranscript();
            setLoading(true);

            try {
                const { data } = await api.post(`/datasets/${datasetId}/agent/command`, {
                    command: command.trim(),
                    conversationHistory,
                });

                // Conversation history update karo
                setConversationHistory((prev) => [
                    ...prev,
                    { role: 'user', content: command.trim() },
                    { role: 'assistant', content: JSON.stringify({ action: data.action }) },
                ]);

                // Action ke hisaab se store update karo
                if (data.action === 'add' && data.rows) {
                    onRowsAdded(data.rows);
                } else if (data.action === 'edit' && data.row) {
                    onRowUpdated(data.row);
                } else if (data.action === 'delete' && data.rowId) {
                    onRowDeleted(data.rowId);
                } else if (data.action === 'undo' && data.deletedRowIds) {
                    onUndo(data.deletedRowIds);
                }

                const agentMsg: Message = {
                    id: (Date.now() + 1).toString(),
                    role: 'agent',
                    text: data.message,
                    action: data.action,
                    rowsAdded: data.rowsAdded,
                    timestamp: new Date(),
                };

                setMessages((prev) => [...prev, agentMsg]);
            } catch (err: any) {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: (Date.now() + 1).toString(),
                        role: 'agent',
                        text: err.response?.data?.message || 'Kuch gadbad ho gayi',
                        timestamp: new Date(),
                        error: true,
                    },
                ]);
            } finally {
                setLoading(false);
                textareaRef.current?.focus();
            }
        },
        [loading, datasetId, conversationHistory, onRowsAdded, onRowUpdated, onRowDeleted, onUndo]
    );

    const handleFinalTranscript = useCallback(
        (text: string) => sendCommand(text, true),
        [sendCommand]
    );

    const {
        isListening,
        transcript,
        error: voiceError,
        startListening,
        stopListening,
        clearTranscript,
        isSupported,
    } = useVoice(handleFinalTranscript);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendCommand(input);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">

            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-white flex items-center gap-2 flex-shrink-0">
                <div className="w-7 h-7 bg-indigo-600 rounded-full flex items-center justify-center text-sm">
                    🤖
                </div>
                <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-700">AI Agent</p>
                    <p className="text-xs text-slate-400">
                        {isListening ? '🔴 Sun raha hoon...' : 'Add · Edit · Delete · Undo'}
                    </p>
                </div>
                {loading && (
                    <div className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                            <div
                                key={i}
                                className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"
                                style={{ animationDelay: `${i * 0.15}s` }}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0">
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        {msg.role === 'agent' && (
                            <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-xs mr-2 flex-shrink-0 mt-0.5">
                                🤖
                            </div>
                        )}

                        <div
                            className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${msg.role === 'user'
                                ? 'bg-indigo-600 text-white rounded-tr-sm'
                                : msg.error
                                    ? 'bg-red-50 text-red-600 border border-red-100 rounded-tl-sm'
                                    : 'bg-slate-100 text-slate-700 rounded-tl-sm'
                                }`}
                        >
                            {/* Voice badge */}
                            {msg.isVoice && (
                                <span className="inline-flex items-center gap-1 text-xs bg-white/20 rounded-full px-1.5 py-0.5 mb-1 mr-1">
                                    🎤
                                </span>
                            )}

                            {/* Action badge */}
                            {msg.action && ACTION_ICONS[msg.action] && (
                                <span className="inline-flex items-center gap-1 text-xs bg-white/20 rounded-full px-1.5 py-0.5 mb-1">
                                    {ACTION_ICONS[msg.action]} {msg.action}
                                </span>
                            )}

                            <p className="whitespace-pre-line">{msg.text}</p>

                            {msg.rowsAdded && msg.rowsAdded > 0 && (
                                <div className="mt-1.5">
                                    <span className="text-xs bg-green-100 text-green-600 px-2 py-0.5 rounded-full font-medium">
                                        +{msg.rowsAdded} row{msg.rowsAdded > 1 ? 's' : ''} ✓
                                    </span>
                                </div>
                            )}

                            <p className={`text-xs mt-1 ${msg.role === 'user' ? 'text-indigo-200' : 'text-slate-400'
                                }`}>
                                {msg.timestamp.toLocaleTimeString('en-PK', {
                                    hour: '2-digit', minute: '2-digit',
                                })}
                            </p>
                        </div>
                    </div>
                ))}

                {/* Typing indicator */}
                {loading && (
                    <div className="flex justify-start">
                        <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-xs mr-2">
                            🤖
                        </div>
                        <div className="bg-slate-100 px-4 py-3 rounded-2xl rounded-tl-sm">
                            <div className="flex gap-1.5">
                                {[0, 1, 2].map((i) => (
                                    <div
                                        key={i}
                                        className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
                                        style={{ animationDelay: `${i * 0.15}s` }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Voice indicator */}
            <VoiceIndicator
                isListening={isListening}
                transcript={transcript}
                error={voiceError}
            />

            {/* Suggestions */}
            <div className="px-4 py-2 flex gap-2 overflow-x-auto flex-shrink-0 border-t border-slate-50">
                {SUGGESTIONS.map((s) => (
                    <button
                        key={s}
                        onClick={() => sendCommand(s)}
                        disabled={loading || isListening}
                        className="text-xs whitespace-nowrap px-2.5 py-1 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 text-slate-400 border border-slate-200 rounded-full transition-colors disabled:opacity-40"
                    >
                        {s}
                    </button>
                ))}
            </div>

            {/* Input */}
            <div className="px-3 py-3 border-t border-slate-100 flex-shrink-0">
                <div className="flex gap-2 items-end">
                    <MicButton
                        isListening={isListening}
                        isSupported={isSupported}
                        onStart={startListening}
                        onStop={stopListening}
                        disabled={loading}
                    />
                    <textarea
                        ref={textareaRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={isListening ? '🎤 Sun raha hoon...' : 'Command likhو ya mic se bolo...'}
                        disabled={loading || isListening}
                        rows={1}
                        className="flex-1 px-3 py-2.5 text-sm border border-slate-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-60 bg-slate-50"
                        style={{ maxHeight: 100 }}
                    />
                    <button
                        onClick={() => sendCommand(input)}
                        disabled={loading || !input.trim() || isListening}
                        className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl transition-colors"
                    >
                        <svg className="w-4 h-4 rotate-90" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                        </svg>
                    </button>
                </div>
                <p className="text-xs text-slate-300 mt-1.5 text-center">
                    Enter = send · 🎤 = voice · Shift+Enter = new line
                </p>
            </div>
        </div>
    );
};

export default AgentChat;