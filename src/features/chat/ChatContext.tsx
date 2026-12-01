import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { PACKAGES } from '../../data/packages';
import { DEFAULT_CHAT_MODEL, FALLBACK_MODELS, ModelOption } from './constants';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  intent?: string;
  modelUsed?: string;
  summaryUsed?: boolean;
  timestamp: number;
}

interface ChatContextValue {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  isWidgetOpen: boolean;
  setIsWidgetOpen: (open: boolean) => void;
  openWidgetWithPrompt: (prompt?: string) => void;
  selectedModel: string;
  setSelectedModel: (modelId: string) => void;
  models: ModelOption[];
  sendMessage: (text: string) => Promise<ChatMessage | null>;
  clearChat: () => void;
  pageContextLabel: string;
  lastSummaryUsed: boolean;
}

const ChatContext = createContext<ChatContextValue | null>(null);

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Namaste! Main AadiYatra AI Advisor hoon. Ask anything in Hinglish or English — destination advice, real hotel photos, live road status, hidden charges, split payment, ya emergency support ke baare me puchiye.',
  intent: 'general_trip',
  timestamp: Date.now(),
};

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);
  const [models, setModels] = useState<ModelOption[]>(FALLBACK_MODELS);
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_CHAT_MODEL);
  const [lastSummaryUsed, setLastSummaryUsed] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Derive friendly page context for the AI so it knows what package the visitor is looking at
  const pageContextLabel = React.useMemo(() => {
    if (location.pathname.startsWith('/package/')) {
      const slug = location.pathname.replace('/package/', '').split('/')[0];
      const pkg = PACKAGES.find(p => p.slug === slug);
      if (pkg) {
        return `Package page: ${pkg.name} (${pkg.duration}, route: ${pkg.route})`;
      }
      return `Package customisation page (${slug})`;
    }
    if (location.pathname.startsWith('/packages')) {
      return `Package Search Results page (${location.search || 'all packages'})`;
    }
    if (location.pathname.startsWith('/cabs')) {
      return 'Private Outstation Cab Booking page (dedicated vehicles, 48h advance, no shared cabs/airports)';
    }
    if (location.pathname.startsWith('/my-bookings')) {
      return 'Customer Cab Bookings & Status Tracker';
    }
    return 'AadiYatra Home Page';
  }, [location.pathname, location.search]);

  // Fetch live Groq models from /api/models on mount
  useEffect(() => {
    let active = true;
    fetch('/api/models')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!active || !data) return;
        if (Array.isArray(data.models) && data.models.length > 0) {
          setModels(data.models);
        }
        if (data.defaultModel) {
          setSelectedModel(data.defaultModel);
        }
      })
      .catch(() => {
        // Fallback models already initialized
      });
    return () => {
      active = false;
    };
  }, []);

  const sendMessage = useCallback(
    async (rawText: string): Promise<ChatMessage | null> => {
      const text = rawText.trim();
      if (!text || isLoading) return null;

      setError(null);
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: Date.now(),
      };

      const historySnapshot = messages
        .filter(m => m.id !== 'welcome')
        .map(m => ({ role: m.role, content: m.content }));

      setMessages(prev => [...prev, userMsg]);
      setIsLoading(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            history: historySnapshot,
            model: selectedModel,
            pageContext: pageContextLabel,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || 'Could not reach AadiYatra AI right now.');
        }

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          intent: data.intent,
          modelUsed: data.modelUsed,
          summaryUsed: Boolean(data.summaryUsed),
          timestamp: Date.now(),
        };

        setLastSummaryUsed(Boolean(data.summaryUsed));
        setMessages(prev => [...prev, assistantMsg]);
        setIsLoading(false);
        return assistantMsg;
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setIsLoading(false);
          return null;
        }
        const errText =
          err?.message || 'Connection issue. Please try again or reach our team on WhatsApp +91 8295865880.';
        setError(errText);
        setIsLoading(false);
        return null;
      }
    },
    [isLoading, messages, pageContextLabel, selectedModel]
  );

  const openWidgetWithPrompt = useCallback(
    (prompt?: string) => {
      setIsWidgetOpen(true);
      if (prompt && prompt.trim()) {
        sendMessage(prompt);
      }
    },
    [sendMessage]
  );

  const clearChat = useCallback(() => {
    abortRef.current?.abort();
    setMessages([{ ...WELCOME_MESSAGE, timestamp: Date.now() }]);
    setError(null);
    setLastSummaryUsed(false);
  }, []);

  return (
    <ChatContext.Provider
      value={{
        messages,
        isLoading,
        error,
        isWidgetOpen,
        setIsWidgetOpen,
        openWidgetWithPrompt,
        selectedModel,
        setSelectedModel,
        models,
        sendMessage,
        clearChat,
        pageContextLabel,
        lastSummaryUsed,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export function useTravelChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useTravelChat must be used inside a ChatProvider');
  }
  return ctx;
}
