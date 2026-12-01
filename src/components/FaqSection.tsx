import React, { useState } from 'react';
import { Sparkles, Send, ChevronDown, MessageCircle, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { FAQ_CATEGORIES, FAQ_ITEMS, FaqCategory } from '../data/faq';
import { QUICK_CUSTOMER_QUESTIONS, INTENT_LABELS } from '../features/chat/constants';
import { useTravelChat } from '../features/chat/ChatContext';
import { FormattedReply } from '../features/chat/FormattedReply';
import { SITE_CONFIG, getWhatsAppLink } from '../config/site';

export const FaqSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('all');
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({
    'kahan-jaana-chahiye': true,
  });
  const [inlinePrompt, setInlinePrompt] = useState('');

  const {
    messages,
    isLoading,
    error,
    sendMessage,
    selectedModel,
    setSelectedModel,
    models,
    setIsWidgetOpen,
  } = useTravelChat();

  // Filter FAQ list by selected category
  const visibleFaqs =
    selectedCategory === 'all'
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter(item => item.category === selectedCategory);

  const toggleFaq = (id: string) => {
    setOpenFaqIds(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Get latest Q&A pair (excluding initial welcome message) to display inline right inside the top AI box
  const interactiveMessages = messages.filter(m => m.id !== 'welcome');
  const latestUserMsg = [...interactiveMessages].reverse().find(m => m.role === 'user');
  const latestAssistantMsg = [...interactiveMessages].reverse().find(m => m.role === 'assistant');

  const handleAskInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlinePrompt.trim() || isLoading) return;
    const prompt = inlinePrompt.trim();
    setInlinePrompt('');
    await sendMessage(prompt);
  };

  const handleQuickChip = async (prompt: string) => {
    if (isLoading) return;
    setInlinePrompt('');
    await sendMessage(prompt);
  };

  return (
    <section id="faq" className="section bg-bg border-t border-line-soft">
      <div className="container-page max-w-[1040px]">
        {/* Section Header */}
        <div className="section-head text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-text tracking-tight">
            Honest answers before you book
          </h2>
          <p className="mt-3 text-secondary">
            Ask our AI trip advisor in English or Hinglish, or browse the real answers travellers ask us every day.
          </p>
        </div>

        {/* ── 1. EMBEDDED AI ASSISTANT RIGHT AT TOP OF FAQ SECTION ─────────────── */}
        <div className="mb-12 rounded-card border border-line bg-surface p-5 sm:p-8 shadow-sh-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-line-soft">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-btn bg-accent text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-semibold text-text">
                    Ask AadiYatra AI Advisor
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent text-xs font-semibold">
                    <span className="w-2 h-2 rounded-full bg-accent animate-pulse" aria-hidden="true" />
                    English / Hinglish
                  </span>
                </div>
                <p className="text-sm text-text-2 mt-1">
                  Get instant clarity on routes, hotel photos, live road status, split payments, and driver safety.
                </p>
              </div>
            </div>

            {/* Model Switcher matching Reflow UX */}
            <div className="shrink-0 flex items-center gap-2">
              <label htmlFor="faq-ai-model" className="text-xs font-medium text-text-2">
                Model
              </label>
              <select
                id="faq-ai-model"
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value)}
                className="min-h-[44px] px-3 rounded-input border border-line bg-white text-sm font-medium text-text cursor-pointer"
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Clickable Real Customer Question Chips */}
          <div className="mt-5">
            <p className="text-xs font-semibold text-text-2 mb-3">
              Popular traveller questions — tap to ask AI:
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_CUSTOMER_QUESTIONS.map(chip => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleQuickChip(chip.prompt)}
                  className="min-h-[44px] px-4 py-2 rounded-pill border border-line bg-white hover:border-text hover:bg-bg text-sm font-medium text-text transition-colors cursor-pointer disabled:opacity-60 text-left"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Inline AI Prompt Input */}
          <form onSubmit={handleAskInline} className="mt-5 flex flex-col sm:flex-row gap-3">
            <label htmlFor="faq-ai-input" className="sr-only">
              Ask a question about your Himalayan trip
            </label>
            <input
              id="faq-ai-input"
              type="text"
              value={inlinePrompt}
              onChange={e => setInlinePrompt(e.target.value)}
              placeholder='Ask e.g. "Hotel asli me kaisa hoga?" or "Pay half in starting?"'
              className="flex-1 min-h-[52px] px-4 rounded-btn border border-line bg-white text-base text-text placeholder:text-text-3 focus-visible:ring-2 focus-visible:ring-text"
            />
            <button
              type="submit"
              disabled={isLoading || !inlinePrompt.trim()}
              className="btn btn-primary shrink-0 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{isLoading ? 'Thinking...' : 'Ask AI'}</span>
            </button>
          </form>

          {/* Inline Live Answer Output */}
          {(isLoading || latestAssistantMsg || error) && (
            <div className="mt-5 rounded-card border border-line-soft bg-white p-5 sm:p-6 space-y-3">
              {latestUserMsg && (
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-line-soft">
                  <p className="text-sm font-semibold text-text">
                    You asked: “{latestUserMsg.content}”
                  </p>
                  {latestAssistantMsg?.intent && !isLoading && (
                    <span className="shrink-0 px-2.5 py-1 rounded-pill bg-surface border border-line-soft text-xs font-medium text-text-2">
                      {INTENT_LABELS[latestAssistantMsg.intent] || 'Trip Advisor'}
                    </span>
                  )}
                </div>
              )}

              {isLoading ? (
                <div className="flex items-center gap-3 py-2 text-text-2 text-base">
                  <span className="w-2.5 h-2.5 rounded-full bg-accent animate-ping" />
                  <span>Checking AadiYatra route & policy details...</span>
                </div>
              ) : error ? (
                <div className="p-3.5 rounded-input bg-notice-bg border border-notice-line text-sm text-text space-y-2">
                  <p>{error}</p>
                  <a
                    href={getWhatsAppLink('Hi AadiYatra, I have a question about a Himalayan trip.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-accent underline"
                  >
                    Ask on WhatsApp ({SITE_CONFIG.displayPhone})
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              ) : latestAssistantMsg ? (
                <div className="space-y-4">
                  <div className="text-base text-text">
                    <FormattedReply content={latestAssistantMsg.content} />
                  </div>

                  <div className="pt-3 border-t border-line-soft flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-text-3">
                      Answered via {latestAssistantMsg.modelUsed || selectedModel}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setIsWidgetOpen(true)}
                        className="min-h-[44px] px-4 rounded-btn border border-line bg-surface hover:bg-bg text-sm font-semibold text-text flex items-center gap-2 cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4 text-accent" />
                        <span>Continue in full chat</span>
                      </button>
                      <a
                        href={getWhatsAppLink(`Hi AadiYatra, I asked AI: "${latestUserMsg?.content || ''}" and would like to confirm details.`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-4 rounded-btn bg-accent-soft text-accent hover:bg-accent hover:text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <span>Verify on WhatsApp</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* ── 2. CATEGORY CHIPS + STRUCTURED FAQ ACCORDION ────────────────────── */}
        <div className="mb-8 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {FAQ_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className="chip shrink-0"
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="divide-y divide-line-soft border-y border-line-soft">
          {visibleFaqs.map(item => {
            const isOpen = Boolean(openFaqIds[item.id]);
            return (
              <div key={item.id} className="py-5 sm:py-6">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleFaq(item.id)}
                  className="w-full flex items-start justify-between gap-4 text-left cursor-pointer min-h-[44px]"
                >
                  <div>
                    <h3 className="text-lg sm:text-xl font-semibold text-text leading-snug">
                      {item.question}
                    </h3>
                    {item.subtitle && (
                      <p className="text-sm text-text-2 mt-1">{item.subtitle}</p>
                    )}
                  </div>
                  <span
                    className={`w-10 h-10 rounded-full border border-line flex items-center justify-center shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 bg-surface border-text' : 'bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    <ChevronDown className="w-5 h-5 text-text" />
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-4 pr-0 sm:pr-12 space-y-4">
                    <p className="text-base text-text leading-relaxed">
                      {item.answer}
                    </p>

                    {item.highlights && item.highlights.length > 0 && (
                      <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {item.highlights.map((hl, idx) => (
                          <li
                            key={idx}
                            className="p-3.5 rounded-input bg-surface border border-line-soft text-sm text-text flex items-start gap-2"
                          >
                            <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsWidgetOpen(true);
                          sendMessage(item.promptForAi);
                        }}
                        className="min-h-[44px] px-4 rounded-btn border border-line bg-white hover:border-text text-sm font-semibold text-text inline-flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-accent" />
                        <span>Ask follow-up to AI</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
