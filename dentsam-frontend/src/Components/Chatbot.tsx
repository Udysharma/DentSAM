import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { apiUrl } from '../config/api';

interface Message {
  role: 'user' | 'bot';
  text: string;
  time: string;
  id: number;
}

const QUICK_REPLIES = [
  'How to interpret OPG radiolucency?',
  'BDC vs Caries vs Impacted treatment?',
  'Pre vs post-op OPG follow-up tips',
];

const MAX_CHARS = 350;
const STORAGE_KEY = 'dentsam_chat_history';
let msgCounter = Date.now();

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function makeInitialMessages(): Message[] {
  return [
    {
      role: 'bot',
      text: 'DentSAM Clinical Assistant ready. Ask about dental anomalies, OPG readings, or treatment workflows.',
      time: nowTime(),
      id: msgCounter++,
    },
  ];
}

function renderMarkdown(text: string): React.ReactNode {
  const cleaned = text
    .replace(/<br\s*\/?>/gi, '\n')
    .split('\n')
    .filter((line) => !/^\s*\|?[\s:-]+\|[\s|:-]*$/.test(line));
  const elements: React.ReactNode[] = [];

  cleaned.forEach((rawLine, li) => {
    const trimmed = rawLine.trim();
    const isBullet = /^[-•*]\s/.test(trimmed);
    const isHeading = /^#{1,6}\s+/.test(trimmed);
    let content = isBullet ? trimmed.slice(2) : isHeading ? `**${trimmed.replace(/^#{1,6}\s+/, '')}**` : rawLine;
    if (content.trim().startsWith('|') && content.trim().endsWith('|')) {
      content = content
        .trim()
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean)
        .join(' — ');
    }

    const parts = content.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
    const inline = parts.map((p, i) => {
      if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
      if (p.startsWith('*') && p.endsWith('*')) return <em key={i}>{p.slice(1, -1)}</em>;
      if (p.startsWith('`') && p.endsWith('`')) {
        return (
          <code
            key={i}
            style={{
              fontFamily: 'var(--mono)',
              fontSize: '0.85em',
              padding: '1px 4px',
              border: '1px solid var(--line)',
            }}
          >
            {p.slice(1, -1)}
          </code>
        );
      }
      return p;
    });

    if (isBullet) {
      elements.push(
        <div key={li} style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginTop: li === 0 ? 0 : 3 }}>
          <span style={{ color: 'var(--red)', flexShrink: 0 }}>—</span>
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
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Message[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      /* ignore */
    }
  }, [messages]);

  const handleMsgScroll = useCallback(() => {
    const el = messagesAreaRef.current;
    if (!el) return;
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 80);
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, scrollToBottom]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const sendMessage = async (text?: string) => {
    const userMessage = (text ?? input).trim();
    if (!userMessage || loading) return;

    setInput('');
    setShowClearConfirm(false);
    setMessages((prev) => [...prev, { role: 'user', text: userMessage, time: nowTime(), id: msgCounter++ }]);
    setLoading(true);

    try {
      const res = await axios.post(apiUrl('/api/chat'), { message: userMessage });
      setMessages((prev) => [...prev, { role: 'bot', text: res.data.reply, time: nowTime(), id: msgCounter++ }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: 'Connection error — please verify backend availability and try again.',
          time: nowTime(),
          id: msgCounter++,
        },
      ]);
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
    } catch {
      /* ignore */
    }
  };

  const clearChat = () => {
    const fresh = makeInitialMessages();
    setMessages(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      /* ignore */
    }
    setShowClearConfirm(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length > MAX_CHARS) return;
    setInput(val);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 96) + 'px';
  };

  return (
    <>
      <style>{`
        .ed-chat-fab {
          position: fixed;
          right: 18px;
          bottom: 18px;
          z-index: 9999;
          height: 40px;
          padding: 0 15px;
          border: 1px solid var(--ink);
          background: var(--ink);
          color: var(--bone);
          font-family: var(--mono);
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: background 180ms ease, color 180ms ease, transform 220ms var(--ease);
        }
        .ed-chat-fab:hover {
          background: var(--bone);
          color: var(--ink);
          transform: translateY(-2px);
        }
        .ed-chat-window {
          position: fixed;
          right: 24px;
          bottom: 82px;
          width: min(370px, calc(100vw - 32px));
          height: min(490px, 72svh);
          z-index: 9998;
          display: flex;
          flex-direction: column;
          background: var(--bone);
          color: var(--ink);
          border: 1px solid var(--ink);
          box-shadow: var(--app-shadow-lg);
        }
        .ed-chat-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 18px;
          background: var(--ink);
          color: var(--bone);
          border-bottom: 1px solid var(--line);
        }
        .ed-chat-head-title {
          font-family: var(--mono);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .ed-chat-head-sub {
          font-family: var(--mono);
          font-size: 9px;
          opacity: 0.72;
          margin-top: 2px;
        }
        .ed-chat-icon-btn {
          background: transparent;
          border: 1px solid color-mix(in srgb, var(--bone) 35%, transparent);
          color: var(--bone);
          padding: 4px 9px;
          font-family: var(--mono);
          font-size: 10px;
          cursor: pointer;
        }
        .ed-chat-icon-btn:hover {
          background: var(--bone);
          color: var(--ink);
        }
        .ed-chat-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          touch-action: pan-y;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          background: var(--bone);
          position: relative;
        }
        .ed-msg {
          display: flex;
          flex-direction: column;
          max-width: 88%;
        }
        .ed-msg.user {
          align-self: flex-end;
          align-items: flex-end;
        }
        .ed-msg.bot {
          align-self: flex-start;
          align-items: flex-start;
        }
        .ed-msg-bubble {
          padding: 12px 14px;
          font-size: 13px;
          line-height: 1.5;
          border: 1px solid var(--line);
          background: var(--paper);
          color: var(--ink);
        }
        .ed-msg.user .ed-msg-bubble {
          background: var(--ink);
          color: var(--bone);
          border-color: var(--ink);
        }
        .ed-msg-meta {
          margin-top: 4px;
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: var(--mono);
          font-size: 9px;
          color: var(--muted);
          text-transform: uppercase;
        }
        .ed-msg-copy {
          background: none;
          border: 0;
          padding: 0;
          color: var(--muted);
          cursor: pointer;
          font-family: var(--mono);
          font-size: 9px;
          text-transform: uppercase;
        }
        .ed-msg-copy:hover { color: var(--red); }
        .ed-chat-quick {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          padding: 10px 14px;
          border-top: 1px solid var(--line);
          background: var(--paper);
        }
        .ed-quick-chip {
          padding: 5px 10px;
          border: 1px solid var(--line);
          background: var(--bone);
          color: var(--ink-soft);
          font-family: var(--mono);
          font-size: 10px;
          cursor: pointer;
          transition: border-color 150ms ease, color 150ms ease;
        }
        .ed-quick-chip:hover:not(:disabled) {
          border-color: var(--ink);
          color: var(--ink);
        }
        .ed-chat-foot {
          padding: 12px 14px;
          border-top: 1px solid var(--line);
          background: var(--bone);
        }
        .ed-chat-input-row {
          display: flex;
          gap: 10px;
          align-items: flex-end;
        }
        .ed-chat-textarea {
          flex: 1;
          border: 0;
          border-bottom: 1px solid var(--ink);
          background: transparent;
          color: var(--ink);
          padding: 6px 0;
          font-size: 13px;
          resize: none;
          outline: none;
          max-height: 96px;
        }
        .ed-chat-textarea:focus {
          border-bottom-color: var(--red);
        }
        .ed-chat-send {
          padding: 8px 14px;
          border: 1px solid var(--ink);
          background: var(--ink);
          color: var(--bone);
          font-family: var(--mono);
          font-size: 10px;
          text-transform: uppercase;
          cursor: pointer;
        }
        .ed-chat-send:disabled { opacity: 0.4; cursor: not-allowed; }
        @media (max-width: 620px) {
          .ed-chat-fab { right: 14px; bottom: 14px; height: 42px; padding: 0 14px; }
          .ed-chat-window { right: 16px; bottom: 68px; }
        }
      `}</style>

      <button
        type="button"
        className="ed-chat-fab"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close dental assistant chat' : 'Open dental assistant chat'}
      >
        <span className="ed-chat-fab__emblem" aria-hidden="true">
          {isOpen ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 4L12 12M12 4L4 12"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M6.8 6.8C6.8 4.6 8.5 3.6 10.1 4.2C11.1 4.6 12.9 4.6 13.9 4.2C15.5 3.6 17.2 4.6 17.2 6.8C17.2 9.8 15.9 12.0 15.3 14.9L14.5 19.3C14.3 20.3 13.0 20.4 12.7 19.3L12.0 15.4L11.3 19.3C11.0 20.4 9.7 20.3 9.5 19.3L8.7 14.9C8.1 12.0 6.8 9.8 6.8 6.8Z"
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M18.6 2.5L19.2 4.4L21.1 5.0L19.2 5.6L18.6 7.5L18.0 5.6L16.1 5.0L18.0 4.4Z"
                fill="#7fb8ea"
              />
              <circle cx="10.8" cy="9.4" r="1.15" fill="#7fb8ea" />
            </svg>
          )}
        </span>
        <span>{isOpen ? 'Close' : 'Ask Chat'}</span>
      </button>

      {isOpen && (
        <div
          className="ed-chat-window"
          data-lenis-prevent
          role="dialog"
          aria-label="DentSAM Clinical Assistant"
        >
          <div className="ed-chat-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="ed-chat-head__emblem" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6.8 6.8C6.8 4.6 8.5 3.6 10.1 4.2C11.1 4.6 12.9 4.6 13.9 4.2C15.5 3.6 17.2 4.6 17.2 6.8C17.2 9.8 15.9 12.0 15.3 14.9L14.5 19.3C14.3 20.3 13.0 20.4 12.7 19.3L12.0 15.4L11.3 19.3C11.0 20.4 9.7 20.3 9.5 19.3L8.7 14.9C8.1 12.0 6.8 9.8 6.8 6.8Z"
                    stroke="currentColor"
                    strokeWidth="1.65"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M18.6 2.5L19.2 4.4L21.1 5.0L19.2 5.6L18.6 7.5L18.0 5.6L16.1 5.0L18.0 4.4Z"
                    fill="#7fb8ea"
                  />
                </svg>
              </span>
              <div>
                <div className="ed-chat-head-title">DentSAM Assistant</div>
                <div className="ed-chat-head-sub">{loading ? 'Generating response…' : 'Groq Clinical Q&A'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="ed-chat-icon-btn"
                onClick={() => setShowClearConfirm((v) => !v)}
                title="Clear history"
              >
                Clear
              </button>
              <button type="button" className="ed-chat-icon-btn" onClick={() => setIsOpen(false)} title="Close">
                ×
              </button>
            </div>
          </div>

          {showClearConfirm && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 14px',
                borderBottom: '1px solid var(--line)',
                background: 'var(--paper)',
                fontFamily: 'var(--mono)',
                fontSize: 10,
              }}
            >
              <span>CLEAR CHAT HISTORY?</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="ed-quick-chip" onClick={() => setShowClearConfirm(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="ed-quick-chip"
                  style={{ background: 'var(--red)', color: '#f1eee6', borderColor: 'var(--red)' }}
                  onClick={clearChat}
                >
                  Confirm
                </button>
              </div>
            </div>
          )}

          <div className="ed-chat-body" ref={messagesAreaRef} onScroll={handleMsgScroll}>
            {messages.map((msg) => (
              <div key={msg.id} className={`ed-msg ${msg.role}`}>
                <div className="ed-msg-bubble">{renderMarkdown(msg.text)}</div>
                <div className="ed-msg-meta">
                  <span>{msg.time}</span>
                  {msg.role === 'bot' && (
                    <button
                      type="button"
                      className="ed-msg-copy"
                      onClick={() => copyMessage(msg.text, msg.id)}
                    >
                      {copiedId === msg.id ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="ed-msg bot">
                <div className="ed-msg-bubble" style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>
                  Analyzing query…
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
            {showScrollBtn && (
              <button
                type="button"
                className="ed-quick-chip"
                style={{ position: 'sticky', bottom: 4, alignSelf: 'center' }}
                onClick={() => scrollToBottom()}
              >
                ↓ Latest
              </button>
            )}
          </div>

          <div className="ed-chat-quick">
            {QUICK_REPLIES.map((q) => (
              <button
                key={q}
                type="button"
                className="ed-quick-chip"
                onClick={() => sendMessage(q)}
                disabled={loading}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="ed-chat-foot">
            <div className="ed-chat-input-row">
              <textarea
                ref={inputRef}
                className="ed-chat-textarea"
                rows={1}
                placeholder="Ask about OPG or dental pathology…"
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                disabled={loading}
              />
              <button
                type="button"
                className="ed-chat-send"
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
              >
                Send ↗
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 6,
                fontFamily: 'var(--mono)',
                fontSize: 9,
                color: 'var(--muted)',
              }}
            >
              <span>ENTER TO SEND · SHIFT+ENTER NEWLINE</span>
              <span>
                {input.length} / {MAX_CHARS}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
