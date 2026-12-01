import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, X, Send, RotateCcw, PhoneCall, MessageCircle } from 'lucide-react';
import { useTravelChat } from '../features/chat/ChatContext';
import { QUICK_CUSTOMER_QUESTIONS, INTENT_LABELS } from '../features/chat/constants';
import { FormattedReply } from '../features/chat/FormattedReply';
import { SITE_CONFIG, getWhatsAppLink } from '../config/site';
import { trackWhatsAppClick } from '../utils/tracking';

export const FloatingChatbot: React.FC = () => {
  const location = useLocation();
  const isPackageDetail = location.pathname.startsWith('/package/');
  const isPackagesList = location.pathname.startsWith('/packages');
  const isReviewOrAuth =
    location.pathname.startsWith('/cabs/review') || location.pathname.startsWith('/login');

  const {
    messages,
    isLoading,
    error,
    isWidgetOpen,
    setIsWidgetOpen,
    selectedModel,
    setSelectedModel,
    models,
    sendMessage,
    clearChat,
    pageContextLabel,
    lastSummaryUsed,
  } = useTravelChat();

  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isWidgetOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isWidgetOpen]);

  // Focus input when opened & support Escape key to minimize
  useEffect(() => {
    if (!isWidgetOpen) return;
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsWidgetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isWidgetOpen, setIsWidgetOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input.trim();
    setInput('');
    await sendMessage(text);
  };

  // Position cleanly above sticky mobile bars (/package/:slug sticky bar & /packages mobile Filters pill)
  const positionClass = isPackageDetail
    ? 'bottom-24 lg:bottom-6 right-4 sm:right-6'
    : isPackagesList
    ? 'bottom-20 sm:bottom-6 right-4 sm:right-6'
    : 'bottom-5 sm:bottom-6 right-4 sm:right-6';

  // Hide WhatsApp button on pages/states where space is tight or a primary WhatsApp CTA already exists
  const hideFloatingWhatsApp = isWidgetOpen || isReviewOrAuth;

  const zIndexClass = isWidgetOpen ? 'z-[60]' : 'z-20';

  return (
    <div className={`fixed ${positionClass} ${zIndexClass} flex flex-col items-end`}>
      {/* ── EXPANDED CHAT WINDOW ───────────────────────────────────────────────── */}
      {isWidgetOpen && (
        <div
          role="dialog"
          aria-label="AadiYatra AI Trip Assistant"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[410px] h-[min(590px,calc(100dvh-130px))] rounded-modal bg-bg border border-line shadow-sh-2 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-surface border-b border-line-soft flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-btn bg-accent text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-semibold text-text truncate">
                    AadiYatra AI
                  </h2>
                  <span
                    className="w-2 h-2 rounded-full bg-accent shrink-0"
                    title="Online"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs text-text-2 truncate">{pageContextLabel}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={clearChat}
                title="Start new conversation"
                aria-label="Clear chat history"
                className="w-10 h-10 rounded-full hover:bg-bg border border-transparent hover:border-line flex items-center justify-center text-text-2 hover:text-text cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsWidgetOpen(false)}
                aria-label="Close AI chatbot"
                className="w-10 h-10 rounded-full hover:bg-bg border border-transparent hover:border-line flex items-center justify-center text-text-2 hover:text-text cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Model Switcher + Emergency Quick Bar */}
          <div className="px-4 py-2 bg-bg border-b border-line-soft flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <label htmlFor="widget-model-select" className="text-xs font-medium text-text-2 shrink-0">
                AI:
              </label>
              <select
                id="widget-model-select"
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value)}
                className="min-h-[34px] max-w-[170px] px-2 py-1 rounded-input border border-line bg-surface text-xs font-medium text-text truncate cursor-pointer"
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <a
              href={getWhatsAppLink('Hi AadiYatra, I want quick help planning my trip.')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-accent hover:text-accent-hover inline-flex items-center gap-1 shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>WhatsApp Help</span>
            </a>
          </div>

          {/* Summary Notice if > 10 messages */}
          {lastSummaryUsed && (
            <div className="px-4 py-1.5 bg-accent-soft text-accent text-xs font-medium border-b border-line-soft shrink-0">
              Earlier messages summarised automatically for faster replies.
            </div>
          )}

          {/* Message List */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map(msg => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-card px-4 py-3 text-sm ${
                      isUser
                        ? 'bg-accent text-white rounded-br-sm'
                        : 'bg-surface border border-line-soft text-text rounded-bl-sm'
                    }`}
                  >
                    <FormattedReply content={msg.content} isUser={isUser} />
                  </div>

                  {!isUser && msg.id !== 'welcome' && (
                    <div className="mt-1 flex items-center gap-2 px-1">
                      {msg.intent && (
                        <span className="text-xs text-text-3">
                          {INTENT_LABELS[msg.intent] || 'Advisor'}
                        </span>
                      )}
                      {msg.modelUsed && (
                        <span className="text-xs text-text-3">· {msg.modelUsed}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start">
                <div className="rounded-card rounded-bl-sm bg-surface border border-line-soft px-4 py-3 text-sm text-text-2 flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-input bg-notice-bg border border-notice-line p-3.5 text-sm text-text space-y-1.5">
                <p>{error}</p>
                <a
                  href={`tel:${SITE_CONFIG.displayPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-accent underline"
                >
                  Call / WhatsApp {SITE_CONFIG.displayPhone}
                </a>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Clickable Quick Questions Bar */}
          <div className="px-4 py-2.5 border-t border-line-soft bg-surface/60 shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {QUICK_CUSTOMER_QUESTIONS.map(chip => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={isLoading}
                  onClick={() => sendMessage(chip.prompt)}
                  className="shrink-0 min-h-[36px] px-3 py-1 rounded-pill border border-line bg-white hover:border-text text-xs font-medium text-text cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Input Area */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-bg border-t border-line-soft flex items-center gap-2 shrink-0"
          >
            <label htmlFor="floating-chat-input" className="sr-only">
              Ask AadiYatra AI a question
            </label>
            <input
              ref={inputRef}
              id="floating-chat-input"
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask in Hinglish or English..."
              className="flex-1 min-h-[48px] px-3.5 rounded-input border border-line bg-surface focus:bg-white text-base text-text placeholder:text-text-3 focus-visible:ring-2 focus-visible:ring-text"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="w-[48px] h-[48px] rounded-btn bg-accent hover:bg-accent-hover text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}

      {/* ── UNIFIED FLOATING DOCK: WHATSAPP + ASK AI IN ONE CONTAINER ──────── */}
      <div className="flex items-center gap-2.5">
        {!hideFloatingWhatsApp && (
          <a
            href={getWhatsAppLink('Hi AadiYatra, I would like to plan a Himalayan tour package.')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsAppClick('floating_button')}
            aria-label="Chat with AadiYatra on WhatsApp"
            title="Chat on WhatsApp"
            className={`${
              isPackageDetail ? 'hidden lg:flex' : 'flex'
            } w-12 h-12 rounded-full bg-[#25D366] text-white items-center justify-center shadow-sh-2 hover:scale-105 transition-transform shrink-0 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#25D366]`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12.031 2c-5.508 0-9.985 4.477-9.985 9.985 0 1.761.459 3.477 1.332 4.989L2 22l5.161-1.354a9.927 9.927 0 0 0 4.87 1.259h.004c5.507 0 9.985-4.477 9.985-9.985C22.02 6.477 17.542 2 12.031 2zm5.82 14.129c-.244.686-1.42 1.309-1.956 1.393-.537.085-1.229.119-1.996-.129-.465-.152-1.066-.35-1.838-.684-3.238-1.405-5.361-4.686-5.523-4.903-.162-.218-1.319-1.756-1.319-3.35 0-1.593.834-2.378 1.131-2.695.298-.318.65-.397.868-.397.217 0 .434.002.624.012.204.01.474-.078.741.564.272.656.925 2.259 1.006 2.424.082.165.136.359.027.576-.109.217-.163.352-.326.543-.163.19-.344.425-.491.571-.163.163-.334.341-.144.667.19.326.845 1.392 1.815 2.256 1.248 1.112 2.301 1.456 2.627 1.62.326.163.517.136.707-.082.19-.217.815-.95 1.032-1.276.218-.326.435-.272.733-.163.299.109 1.898.895 2.224 1.058.326.163.543.245.624.381.082.136.082.788-.162 1.474z" />
            </svg>
          </a>
        )}

        <button
          type="button"
          onClick={() => setIsWidgetOpen(!isWidgetOpen)}
          aria-expanded={isWidgetOpen}
          aria-label={isWidgetOpen ? 'Close AadiYatra AI Assistant' : 'Open AadiYatra AI Assistant'}
          className="min-h-[50px] px-4 sm:px-5 rounded-pill bg-accent hover:bg-accent-hover text-white shadow-sh-2 border border-white/15 flex items-center gap-2.5 cursor-pointer transition-transform active:scale-95"
        >
          {isWidgetOpen ? (
            <>
              <X className="w-5 h-5 shrink-0" />
              <span className="text-sm font-semibold">Close AI</span>
            </>
          ) : (
            <>
              <MessageCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm font-semibold whitespace-nowrap">Ask AadiYatra AI</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
