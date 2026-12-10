import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles, Trash2, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { api } from '@/lib/api';
import type { CopilotMessage } from '@/types';

const QUICK_PROMPTS = [
  'Who can teach me based on my goals?',
  'Give me a 7-day study roadmap',
  'How can I earn more Skill Credits?',
];

/**
 * Floating SkillSwap AI Career & Study Copilot drawer inside the Student Portal.
 */
export function AiCopilotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [configured, setConfigured] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setIsLoading(true);
    api
      .get<{ messages: CopilotMessage[]; configured: boolean }>('/ai/copilot')
      .then((res) => {
        setMessages(res.messages);
        setConfigured(res.configured);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [open]);

  const sendQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setInput('');
    setIsSending(true);
    try {
      const res = await api.post<{
        userMessage: CopilotMessage;
        assistantMessage: CopilotMessage;
        configured: boolean;
      }>('/ai/copilot/ask', { message: trimmed });

      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setConfigured(res.configured);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch {
      // Keep simple inline recovery
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleClear = async () => {
    await api.delete('/ai/copilot').catch(() => {});
    setMessages([]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI Study Copilot"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-primary-600 px-4 py-2.5 text-xs font-semibold text-white shadow-modal transition-transform hover:scale-105 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:bottom-6 sm:right-6"
      >
        <Bot className="h-4 w-4" />
        <span>AI Copilot</span>
      </button>

      {/* Chat Drawer */}
      {open && (
        <div className="fixed bottom-16 right-4 z-50 flex h-[480px] max-h-[75dvh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-modal dark:border-surface-800 dark:bg-surface-900 sm:bottom-20 sm:right-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-surface-100 bg-primary-600 px-4 py-3 text-white dark:border-surface-800">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <div>
                <p className="text-xs font-bold">SkillSwap AI Copilot</p>
                <p className="text-[10px] text-primary-100">
                  {configured ? 'Powered by Gemini + Campus Matches' : 'Campus Match Advisor'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear chat"
                  className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Copilot"
                className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-surface-50/50 p-3 dark:bg-surface-950/50">
            {isLoading ? (
              <p className="py-10 text-center text-xs text-surface-400">Loading chat...</p>
            ) : messages.length === 0 ? (
              <div className="space-y-3 py-4">
                <div className="rounded-xl border border-primary-100 bg-white p-3 text-xs text-surface-700 dark:border-surface-800 dark:bg-surface-900 dark:text-surface-200">
                  Ask me about study roadmaps, matching campus tutors, or how to grow your Skill Credits!
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      className="rounded-full border border-primary-200 bg-white px-2.5 py-1 text-[11px] font-medium text-primary-700 hover:bg-primary-50 dark:border-primary-900 dark:bg-surface-900 dark:text-primary-300"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'USER' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      m.role === 'USER'
                        ? 'rounded-br-sm bg-primary-600 text-white'
                        : 'rounded-bl-sm border border-surface-200 bg-white text-surface-800 dark:border-surface-800 dark:bg-surface-900 dark:text-surface-100'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {isSending && (
              <div className="flex justify-start">
                <Badge variant="secondary" className="text-[11px]">
                  Thinking...
                </Badge>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-surface-100 bg-white p-2.5 dark:border-surface-800 dark:bg-surface-900"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SkillSwap Copilot..."
              className="h-9 flex-1 rounded-xl border border-surface-200 bg-surface-50 px-3 text-xs text-surface-900 placeholder:text-surface-400 focus:border-primary-500 focus:bg-white focus:outline-none dark:border-surface-700 dark:bg-surface-800 dark:text-white"
            />
            <Button type="submit" size="sm" disabled={!input.trim() || isSending}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
