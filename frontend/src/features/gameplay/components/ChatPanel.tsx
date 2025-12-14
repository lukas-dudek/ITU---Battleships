/**
 * @file ChatPanel.tsx
 * @author Robin Jarůšek (xjarusr00)
 * 
 * In-game chat component.
 */
import { type FormEvent, useState, useRef, useEffect } from 'react';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import type { ChatMessage } from '@/types/match';

export interface ChatPanelProps {
  messages?: ChatMessage[];
  onSend: (message: string) => Promise<void>;
  className?: string; // Allow passing styling
}

export function ChatPanel({ messages = [], onSend, className = '' }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // autoscroll to bottom when new message arrives
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim() || sending) return;

    setSending(true);
    try {
      await onSend(input.trim());
      setInput('');
    } catch (error) {
      console.warn('Failed to send message:', error);
    } finally {
      setSending(false);
    }
  };

  return (
    <Card
      title="Match chat"
      description="Send messages to your opponent."
      className={`flex flex-col h-full ${className}`}
    >
      <div className="flex flex-1 flex-col rounded-2xl border border-white/10 bg-slate-900/70 p-4 min-h-0">
        <div className="flex-1 space-y-2 overflow-y-auto pr-1 text-sm custom-scrollbar">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 text-xs italic">
              No messages yet. Say hello!
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-lg px-3 py-2 ${msg.sender === 'self'
                  ? 'ml-8 bg-brand-mint/20 text-brand-mint'
                  : msg.sender === 'system'
                    ? 'bg-yellow-500/10 text-yellow-300 text-center text-xs'
                    : 'mr-8 bg-white/5 text-slate-200'
                  }`}
              >
                {msg.sender !== 'system' && (
                  <span className="mb-1 block text-xs text-slate-400">
                    {msg.sender === 'self' ? 'You' : 'Opponent'}
                  </span>
                )}
                {msg.body}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
        <form onSubmit={handleSubmit} className="mt-4 flex gap-2 pt-2 border-t border-white/5">
          <input
            className="flex-1 rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white focus:border-brand-mint focus:outline-none placeholder:text-slate-500"
            placeholder="Type a message…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={sending}
          />
          <Button type="submit" variant="secondary" disabled={sending}>
            {sending ? '...' : 'Send'}
          </Button>
        </form>
      </div>
    </Card>
  );
}
