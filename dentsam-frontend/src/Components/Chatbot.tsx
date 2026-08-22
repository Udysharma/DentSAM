import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { apiUrl } from '../config/api';
import { useTheme } from '../context/ThemeContext';

interface Message {
    role: 'user' | 'bot';
    text: string;
    time: string;
    id: number;
}

const QUICK_REPLIES = [
    'What is a cavity?',
    'How is an OPG read?',
    'Signs of gum disease?',
    'When to extract a tooth?',
];

const MAX_CHARS = 350;
const STORAGE_KEY = 'dentsam_chat_history';
let msgCounter = Date.now();

function nowTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function makeInitialMessages(): Message[] {
    return [{ role: 'bot', text: '👋 Hi! I am **DentSAM Assistant**. Ask me anything about dental health!', time: nowTime(), id: msgCounter++ }];
}

/* ─── Markdown-lite renderer ──────────────────────────────────
   Supports: **bold**, *italic*, `code`, - bullet lists, newlines */
function renderMarkdown(text: string): React.ReactNode {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];

    lines.forEach((line, li) => {
        const isBullet = /^[-•*]\s/.test(line.trim());
        const content = isBullet ? line.trim().slice(2) : line;

        // Inline: bold, italic, code
        const parts = content.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
        const inline = parts.map((p, i) => {
            if (p.startsWith('**') && p.endsWith('**'))
                return <strong key={i}>{p.slice(2, -2)}</strong>;
            if (p.startsWith('*') && p.endsWith('*'))
                return <em key={i}>{p.slice(1, -1)}</em>;
            if (p.startsWith('`') && p.endsWith('`'))
                return <code key={i} style={{ fontFamily: 'monospace, monospace', fontSize: '0.82em', padding: '0 3px', borderRadius: 3, background: 'rgba(128,128,128,0.15)' }}>{p.slice(1, -1)}</code>;
            return p;
        });

        if (isBullet) {
            elements.push(
                <div key={li} style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginTop: li === 0 ? 0 : 2 }}>
                    <span style={{ color: 'var(--app-accent)', flexShrink: 0, marginTop: 1 }}>•</span>
                    <span>{inline}</span>
                </div>
            );
        } else if (content.trim() === '') {
            elements.push(<div key={li} style={{ height: 6 }} />);
        } else {
            elements.push(<div key={li}>{inline}</div>);
        }
    });

    return <>{elements}</>;
}

export default function Chatbot() {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved) as Message[];
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch { /* ignore */ }
        return makeInitialMessages();
    });
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [showScrollBtn, setShowScrollBtn] = useState(false);
    const [showClearConfirm, setShowClearConfirm] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesAreaRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Persist to localStorage whenever messages change
    useEffect(() => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages)); } catch { /* ignore */ }
    }, [messages]);

    // Scroll detection for "scroll to bottom" pill
    const handleMsgScroll = useCallback(() => {
        const el = messagesAreaRef.current;
        if (!el) return;
        const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        setShowScrollBtn(distFromBottom > 80);
    }, []);

    const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
        messagesEndRef.current?.scrollIntoView({ behavior });
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, loading, scrollToBottom]);

    // Auto-focus input when chat opens
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 120);
        }
    }, [isOpen]);

    const sendMessage = async (text?: string) => {
        const userMessage = (text ?? input).trim();
        if (!userMessage || loading) return;

        setInput('');
        setShowClearConfirm(false);
        setMessages(prev => [...prev, { role: 'user', text: userMessage, time: nowTime(), id: msgCounter++ }]);
        setLoading(true);

        try {
            const res = await axios.post(apiUrl('/api/chat'), { message: userMessage });
            setMessages(prev => [...prev, { role: 'bot', text: res.data.reply, time: nowTime(), id: msgCounter++ }]);
        } catch {
            setMessages(prev => [...prev, {
                role: 'bot',
                text: '❌ Sorry, something went wrong. Please try again!',
                time: nowTime(),
                id: msgCounter++
            }]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const copyMessage = async (text: string, id: number) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 1800);
        } catch { /* ignore */ }
    };

    const clearChat = () => {
        const fresh = makeInitialMessages();
        setMessages(fresh);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch { /* ignore */ }
        setShowClearConfirm(false);
    };

    // Auto-resize textarea
    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        if (val.length > MAX_CHARS) return;
        setInput(val);
        e.target.style.height = 'auto';
        e.target.style.height = Math.min(e.target.scrollHeight, 96) + 'px';
    };

    /* ── Colors ── */
    const bg        = isDark ? '#0b1220' : '#ffffff';
    const msgArea   = isDark ? '#06090f' : '#f8fafc';
    const botBubble = isDark ? '#111a2c' : '#ffffff';
    const botText   = isDark ? '#e6edf3' : '#1e293b';
    const border    = isDark ? 'rgba(148,163,184,0.14)' : '#e2e8f0';
    const inputBg   = isDark ? 'rgba(255,255,255,0.05)' : '#ffffff';
    const inputBorder = isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0';
    const inputText = isDark ? '#e6edf3' : '#0f172a';
    const timeCol   = isDark ? '#475569' : '#94a3b8';
    const quickBg   = isDark ? '#111a2c' : '#f1f5f9';
    const quickBdr  = isDark ? 'rgba(148,163,184,0.14)' : '#e2e8f0';
    const quickText = isDark ? '#94a3b8' : '#64748b';
    const userIcon  = isDark ? '#1e293b' : '#e2e8f0';
    const charPct   = input.length / MAX_CHARS;
    const charColor = charPct > 0.9 ? '#ef4444' : charPct > 0.7 ? '#f59e0b' : 'var(--app-muted-2)';

    return (
        <>
            <style>{`
                .chat-fab-wrap {
                    position: fixed; bottom: 28px; right: 28px; z-index: 9999;
                }
                .chat-fab-pulse {
                    position: absolute; inset: -6px; border-radius: 50%;
                    border: 2px solid rgba(8,145,178,0.5);
                    animation: fabPulse 2.2s ease-in-out infinite;
                    pointer-events: none;
                    will-change: transform, opacity;
                }
                @keyframes fabPulse {
                    0%,100% { transform: scale(1); opacity: 0.6; }
                    50%     { transform: scale(1.25); opacity: 0; }
                }
                .chat-fab {
                    position: relative; width: 60px; height: 60px; border-radius: 50%;
                    background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
                    border: none; cursor: pointer;
                    display: flex; align-items: center; justify-content: center;
                    font-size: 1.6rem; z-index: 1;
                    box-shadow: 0 8px 24px rgba(8,145,178,0.45);
                    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
                    will-change: transform;
                }
                .chat-fab:hover { transform: scale(1.1) translateY(-2px); box-shadow: 0 14px 32px rgba(8,145,178,0.5); }
                .chat-window {
                    position: fixed; bottom: 100px; right: 28px;
                    width: 380px; height: 560px;
                    border-radius: 22px;
                    box-shadow: 0 24px 64px rgba(0,0,0,0.25);
                    display: flex; flex-direction: column; overflow: hidden;
                    z-index: 9998;
                    animation: chatSlideUp 0.36s cubic-bezier(0.16,1,0.3,1) both;
                    border: 1px solid ${border};
                    background: ${bg};
                    will-change: transform, opacity;
                }
                @keyframes chatSlideUp {
                    from { opacity: 0; transform: translateY(24px) scale(0.96); }
                    to   { opacity: 1; transform: translateY(0) scale(1); }
                }
                .chat-header {
                    background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
                    padding: 14px 16px; display: flex; align-items: center;
                    justify-content: space-between; flex-shrink: 0;
                }
                .chat-header-info { display: flex; align-items: center; gap: 10px; }
                .chat-avatar {
                    width: 38px; height: 38px; background: rgba(255,255,255,0.18);
                    border-radius: 50%; display: flex; align-items: center; justify-content: center;
                    font-size: 1.15rem; border: 1.5px solid rgba(255,255,255,0.25);
                }
                .chat-header-text h4 { color: white; margin: 0; font-size: 0.95rem; font-weight: 700; }
                .chat-header-text p  { color: rgba(255,255,255,0.78); margin: 0; font-size: 0.72rem; }
                .chat-header-actions { display: flex; align-items: center; gap: 6px; }
                .chat-icon-btn {
                    background: rgba(255,255,255,0.15); border: none; color: white;
                    width: 30px; height: 30px; border-radius: 50%; cursor: pointer;
                    font-size: 0.82rem; display: flex; align-items: center; justify-content: center;
                    transition: background 0.2s; flex-shrink: 0;
                }
                .chat-icon-btn:hover { background: rgba(255,255,255,0.28); }
                .chat-messages {
                    flex: 1; overflow-y: auto; padding: 14px;
                    display: flex; flex-direction: column; gap: 10px;
                    background: ${msgArea};
                    position: relative;
                }
                .chat-messages::-webkit-scrollbar { width: 4px; }
                .chat-messages::-webkit-scrollbar-thumb { background: ${border}; border-radius: 999px; }
                .message { display: flex; gap: 8px; align-items: flex-end; }
                .message.user { flex-direction: row-reverse; }
                .msg-col { display: flex; flex-direction: column; gap: 3px; max-width: 80%; position: relative; }
                .message.user .msg-col { align-items: flex-end; }
                .message-bubble {
                    padding: 10px 14px; border-radius: 16px;
                    font-size: 0.875rem; line-height: 1.58; word-break: break-word;
                }
                .message.bot .message-bubble {
                    background: ${botBubble}; color: ${botText};
                    border-bottom-left-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                }
                .message.user .message-bubble {
                    background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
                    color: white; border-bottom-right-radius: 4px;
                }
                .msg-time { font-size: 0.62rem; color: ${timeCol}; padding: 0 4px; font-family: monospace; }
                .message-icon {
                    width: 28px; height: 28px; border-radius: 50%;
                    display: flex; align-items: center; justify-content: center;
                    font-size: 0.85rem; flex-shrink: 0;
                }
                .bot-icon  { background: linear-gradient(135deg, #0891b2, #0e7490); color: white; }
                .user-icon { background: ${userIcon}; }

                /* Copy button on bot messages */
                .msg-copy-btn {
                    position: absolute; top: -8px; right: -8px;
                    width: 24px; height: 24px; border-radius: 50%;
                    background: ${isDark ? '#1e293b' : '#e2e8f0'};
                    border: 1px solid ${border}; cursor: pointer;
                    display: none; align-items: center; justify-content: center;
                    font-size: 0.62rem; color: ${isDark ? '#94a3b8' : '#64748b'};
                    transition: all 0.18s; z-index: 1;
                }
                .msg-col:hover .msg-copy-btn { display: flex; }
                .msg-copy-btn:hover { background: #0891b2; color: white; border-color: #0891b2; transform: scale(1.1); }
                .msg-copy-btn.copied { background: #10b981; color: white; border-color: #10b981; display: flex; }

                /* Typing indicator */
                .typing-indicator {
                    display: flex; gap: 5px; padding: 12px 16px;
                    background: ${botBubble}; border-radius: 16px; border-bottom-left-radius: 4px;
                    width: fit-content; box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                }
                .typing-dot {
                    width: 7px; height: 7px; background: #94a3b8;
                    border-radius: 50%; animation: typingBounce 1.3s infinite;
                }
                .typing-dot:nth-child(2) { animation-delay: 0.18s; }
                .typing-dot:nth-child(3) { animation-delay: 0.36s; }
                @keyframes typingBounce {
                    0%,60%,100% { transform: translateY(0); }
                    30%         { transform: translateY(-7px); }
                }

                /* Scroll to bottom pill */
                .scroll-to-bottom-pill {
                    position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);
                    background: #0891b2; color: white;
                    border: none; border-radius: 999px;
                    padding: 5px 14px; font-size: 0.72rem; font-weight: 600;
                    cursor: pointer; z-index: 10;
                    display: flex; align-items: center; gap: 5px;
                    box-shadow: 0 4px 12px rgba(8,145,178,0.4);
                    animation: fadeUp 0.2s ease both;
                    white-space: nowrap;
                }
                .scroll-to-bottom-pill:hover { background: #0e7490; transform: translateX(-50%) translateY(-1px); }

                /* Clear confirm banner */
                .clear-confirm-bar {
                    background: rgba(239,68,68,0.08); border-top: 1px solid rgba(239,68,68,0.2);
                    padding: 8px 14px; display: flex; align-items: center; justify-content: space-between;
                    gap: 8px; flex-shrink: 0; font-size: 0.78rem; color: #ef4444;
                    animation: chatSlideDown 0.2s ease both;
                }
                @keyframes chatSlideDown {
                    from { opacity: 0; transform: translateY(-8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                .clear-confirm-actions { display: flex; gap: 6px; }
                .clear-btn-yes, .clear-btn-no {
                    padding: 3px 10px; border-radius: 6px; border: none; cursor: pointer;
                    font-size: 0.72rem; font-weight: 600; transition: all 0.15s;
                }
                .clear-btn-yes { background: #ef4444; color: white; }
                .clear-btn-yes:hover { background: #dc2626; }
                .clear-btn-no { background: ${isDark ? '#1e293b' : '#f1f5f9'}; color: ${isDark ? '#94a3b8' : '#64748b'}; }
                .clear-btn-no:hover { background: ${isDark ? '#334155' : '#e2e8f0'}; }

                /* Quick replies */
                .quick-replies {
                    display: flex; flex-wrap: wrap; gap: 6px;
                    padding: 8px 14px 6px;
                    background: ${msgArea}; border-top: 1px solid ${border}; flex-shrink: 0;
                }
                .quick-chip {
                    padding: 5px 11px; border-radius: 999px;
                    background: ${quickBg}; border: 1px solid ${quickBdr};
                    color: ${quickText}; font-size: 0.72rem; cursor: pointer;
                    transition: all 0.18s ease; font-family: 'Inter', sans-serif;
                    font-weight: 500; white-space: nowrap;
                }
                .quick-chip:hover:not(:disabled) {
                    background: rgba(8,145,178,0.12);
                    border-color: rgba(8,145,178,0.35);
                    color: #0891b2; transform: translateY(-1px);
                }
                .quick-chip:disabled { opacity: 0.45; cursor: not-allowed; }

                /* Input area */
                .chat-input-area {
                    padding: 10px 12px 12px; background: ${bg};
                    border-top: 1px solid ${border};
                    display: flex; flex-direction: column; gap: 6px; flex-shrink: 0;
                }
                .chat-input-row { display: flex; gap: 8px; align-items: flex-end; }
                .chat-input {
                    flex: 1; padding: 9px 13px;
                    border: 1.5px solid ${inputBorder};
                    border-radius: 12px; font-size: 0.875rem; outline: none;
                    transition: border-color 0.2s, box-shadow 0.2s;
                    font-family: 'Inter', sans-serif; resize: none;
                    background: ${inputBg}; color: ${inputText};
                    min-height: 38px; max-height: 96px; overflow-y: auto;
                    line-height: 1.5;
                }
                .chat-input:focus { border-color: #0891b2; box-shadow: 0 0 0 3px rgba(8,145,178,0.12); }
                .chat-input::placeholder { color: ${isDark ? '#475569' : '#94a3b8'}; }
                .chat-input-meta {
                    display: flex; justify-content: space-between; align-items: center;
                    padding: 0 2px;
                }
                .chat-char-count { font-size: 0.62rem; font-family: monospace; color: ${charColor}; }
                .chat-hint { font-size: 0.62rem; color: ${isDark ? '#334155' : '#cbd5e1'}; }
                .send-btn {
                    width: 38px; height: 38px;
                    background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
                    border: none; border-radius: 10px; cursor: pointer;
                    display: flex; align-items: center; justify-content: center;
                    font-size: 1rem; transition: all 0.2s; flex-shrink: 0; color: white;
                }
                .send-btn:hover:not(:disabled) { transform: scale(1.08); box-shadow: 0 4px 14px rgba(8,145,178,0.4); }
                .send-btn:disabled { opacity: 0.45; cursor: not-allowed; }

                @media (max-width: 480px) {
                    .chat-window { width: calc(100vw - 32px); right: 16px; bottom: 90px; height: min(520px, 80dvh); }
                }
            `}</style>

            {/* Floating Action Button */}
            <div className="chat-fab-wrap">
                <div className="chat-fab-pulse" />
                <button className="chat-fab" onClick={() => setIsOpen(!isOpen)} aria-label="Open dental assistant chat">
                    {isOpen ? '✕' : '🦷'}
                </button>
            </div>

            {/* Chat Window */}
            {isOpen && (
                <div className="chat-window">
                    {/* Header */}
                    <div className="chat-header">
                        <div className="chat-header-info">
                            <div className="chat-avatar">🦷</div>
                            <div className="chat-header-text">
                                <h4>DentSAM Assistant</h4>
                                <p>{loading ? '✍️ Typing…' : '🟢 Online — Dental AI'}</p>
                            </div>
                        </div>
                        <div className="chat-header-actions">
                            <button
                                className="chat-icon-btn"
                                onClick={() => setShowClearConfirm(v => !v)}
                                title="Clear chat history"
                            >🗑</button>
                            <button className="chat-icon-btn" onClick={() => setIsOpen(false)} title="Close">✕</button>
                        </div>
                    </div>

                    {/* Clear confirm bar */}
                    {showClearConfirm && (
                        <div className="clear-confirm-bar">
                            <span>Clear all chat history?</span>
                            <div className="clear-confirm-actions">
                                <button className="clear-btn-no" onClick={() => setShowClearConfirm(false)}>Cancel</button>
                                <button className="clear-btn-yes" onClick={clearChat}>Clear</button>
                            </div>
                        </div>
                    )}

                    {/* Messages */}
                    <div
                        className="chat-messages"
                        ref={messagesAreaRef}
                        onScroll={handleMsgScroll}
                    >
                        {messages.map((msg) => (
                            <div key={msg.id} className={`message ${msg.role}`}>
                                <div className={`message-icon ${msg.role === 'bot' ? 'bot-icon' : 'user-icon'}`}>
                                    {msg.role === 'bot' ? '🦷' : '👤'}
                                </div>
                                <div className="msg-col">
                                    <div className="message-bubble">
                                        {renderMarkdown(msg.text)}
                                    </div>
                                    <span className="msg-time">{msg.time}</span>
                                    {msg.role === 'bot' && (
                                        <button
                                            className={`msg-copy-btn${copiedId === msg.id ? ' copied' : ''}`}
                                            onClick={() => copyMessage(msg.text, msg.id)}
                                            title="Copy message"
                                        >
                                            {copiedId === msg.id ? '✓' : '⎘'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="message bot">
                                <div className="message-icon bot-icon">🦷</div>
                                <div className="typing-indicator">
                                    <div className="typing-dot" />
                                    <div className="typing-dot" />
                                    <div className="typing-dot" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />

                        {/* Scroll to bottom pill */}
                        {showScrollBtn && (
                            <button className="scroll-to-bottom-pill" onClick={() => scrollToBottom()}>
                                ↓ Latest
                            </button>
                        )}
                    </div>

                    {/* Quick Reply Chips */}
                    <div className="quick-replies">
                        {QUICK_REPLIES.map((q) => (
                            <button key={q} className="quick-chip" onClick={() => sendMessage(q)} disabled={loading}>
                                {q}
                            </button>
                        ))}
                    </div>

                    {/* Input */}
                    <div className="chat-input-area">
                        <div className="chat-input-row">
                            <textarea
                                ref={inputRef}
                                className="chat-input"
                                rows={1}
                                placeholder="Ask about dental health… (Shift+Enter for newline)"
                                value={input}
                                onChange={handleInputChange}
                                onKeyDown={handleKeyDown}
                                disabled={loading}
                            />
                            <button
                                className="send-btn"
                                onClick={() => sendMessage()}
                                disabled={loading || !input.trim()}
                                aria-label="Send message"
                            >
                                ➤
                            </button>
                        </div>
                        <div className="chat-input-meta">
                            <span className="chat-hint">Shift+Enter for newline · Enter to send</span>
                            <span className="chat-char-count">{input.length} / {MAX_CHARS}</span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}